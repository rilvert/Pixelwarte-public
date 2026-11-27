#!/usr/bin/env python3
"""Lokale Agentenansicht, Python 3.8+ (macOS/Linux).
Nach dem Entpacken: python3 local_monitor.py
Liest aktive Sitzungen im Benutzerkontext, ohne Antworten oder Befehle zu senden.
Codex: vorhandener App-Server ($CODEX_HOME/app-server-control/app-server-control.sock
oder --codex-socket); alternativ von Codex offen gehaltene JSONL-Dateien (lsof).
Claude Code: 'claude agents --json' aus PATH. Reine Browserchats sind nicht sichtbar.
Die Ersatzquelle erkennt nur im Protokoll aufgezeichnete Rückfragen. Unbekannte
Zustände werden ausgelassen. Sichtbar sind höchstens zehn Sitzungen gleichzeitig.
Quellen: https://developers.openai.com/codex/app-server/
         https://code.claude.com/docs/en/agent-view
"""
import argparse
import base64
import concurrent.futures
import contextlib
import datetime as dt
from functools import lru_cache
import hashlib
import http.client
import io
import json
import mimetypes
import os
from pathlib import Path
import re
import selectors
import shutil
import socket
import struct
import subprocess
import sys
import threading
import time
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

BASE = Path(__file__).resolve().parent
CODEX_DIR = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex").expanduser()
CLAUDE_DIR = Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude").expanduser()
MAX_CANDIDATES = 64
DEFAULT_SOCKET = CODEX_DIR / "app-server-control/app-server-control.sock"
MAX_BYTES = 2 * 1024 * 1024
FRONTEND = ("index.html", "style.css", "locale.js", "app.js", "art.js", "kiesel.js",
            "abenteuer.js", "klassikneu.js", "stretch.js", "atmo.js", "dim.js", "mood.js", "icon.svg")
DOWNLOAD = "pixelwarte-lokal.zip"
TASK = {"work": "Bearbeitet einen Auftrag", "rest": "Bereit für den nächsten Auftrag",
        "input": "Wartet auf deine Eingabe", "open": "Status der Sitzung ist unklar."}
LABELS = {"gpt": "Codex", "claude": "Claude"}
WAITING = {"waitingOnUserInput", "waitingOnApproval"}
STATUS_ORDER = {"input": 0, "work": 1, "rest": 2}
NATIVE_SNAPSHOT = sys.argv[1:2] == ["--snapshot"]


def live_agent(provider, source_id, status, approval=False, context_tokens=None, context_path=None):
    digest = hashlib.sha256((provider + str(source_id)).encode()).hexdigest()
    event_source = "codex" if provider == "gpt" else "claude"
    event_digest = hashlib.sha256(f"{event_source}/{source_id}/".encode()).hexdigest()
    name = LABELS[provider]
    item = {"id": provider + "-" + digest[:16], "provider": provider,
            "index": int(digest[:6], 16) % 10, "name": name + " · " + digest[:4].upper(),
            "role": name + (" Code" if provider == "claude" else "") + "-Sitzung",
            "status": status, "task": TASK[status], "contextTokens": context_tokens,
            "eventId": "session-" + event_digest[:24], "sourceKey": provider}
    if NATIVE_SNAPSHOT and context_path:
        item["contextPath"] = str(context_path)
        item["contextSession"] = str(source_id)
    if status == "input":
        item["question"] = ("Bitte prüfe die Freigabe in " if approval else
                            "Bitte beantworte die Rückfrage in ") + name + "."
    return item


def codex_agent(thread):
    runtime = thread.get("status") or {}
    kind = runtime.get("type")
    if kind not in ("active", "idle"):
        return None
    tokens, context_path = None, None
    location = thread.get("path")
    if isinstance(location, str):
        path = Path(location)
        if path.name.startswith("rollout-") and path.name.endswith("-" + thread["id"] + ".jsonl"):
            context_path = session_transcript(path, CODEX_DIR / "sessions")
            tokens = transcript_context(context_path, "gpt")
    if kind == "active":
        flags = set(runtime.get("activeFlags") or [])
        result = live_agent("gpt", thread["id"], "input" if flags & WAITING else "work",
                            "waitingOnApproval" in flags, tokens, context_path)
        result["inputConfirmed"] = bool(flags & WAITING)
    else:
        result = live_agent("gpt", thread["id"], "rest", context_tokens=tokens, context_path=context_path)
    result["runtimeStatus"] = True
    return result


class LocalRPC:
    """One short-lived, read-only JSON-RPC client over the existing Unix websocket."""
    def __init__(self, endpoint):
        self.socket = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.stream = None
        self.seq = 0
        try:
            self.deadline = time.monotonic() + 3
            self.socket.settimeout(2)
            self.socket.connect(str(endpoint))
            key = base64.b64encode(os.urandom(16)).decode()
            self.socket.sendall(("GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\n"
                                 "Connection: Upgrade\r\nSec-WebSocket-Version: 13\r\n"
                                 "Sec-WebSocket-Key: " + key + "\r\n\r\n").encode())
            self.stream = self.socket.makefile("rb")
            if b" 101 " not in self.stream.readline(512):
                raise ValueError("Codex-Verbindung abgelehnt")
            headers = http.client.parse_headers(self.stream)
            expected = base64.b64encode(hashlib.sha1(
                (key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
            if headers.get("Sec-WebSocket-Accept") != expected:
                raise ValueError("Unbekannter Codex-Endpunkt")
        except BaseException:
            self.close()
            raise

    def close(self):
        if self.stream:
            self.stream.close()
        self.socket.close()

    def send(self, body, opcode=1):
        length = len(body)
        if length > 65535:
            raise ValueError("Anfrage zu groß")
        length_field = bytes([0x80 | length]) if length < 126 else b"\xfe" + struct.pack("!H", length)
        mask = os.urandom(4)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(body))
        self.socket.sendall(bytes([0x80 | opcode]) + length_field + mask + masked)

    def message(self):
        data = bytearray()
        while True:
            remain = self.deadline - time.monotonic()
            if remain <= 0:
                raise TimeoutError()
            self.socket.settimeout(min(remain, 2))
            header = self.stream.read(2)
            if len(header) != 2:
                raise EOFError()
            opcode, length = header[0] & 15, header[1] & 127
            if length == 126:
                length = struct.unpack("!H", self.stream.read(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self.stream.read(8))[0]
            if header[1] & 128 or len(data) + length > MAX_BYTES:
                raise ValueError("Ungültiger Rahmen")
            block = self.stream.read(length)
            if len(block) != length or opcode == 8:
                raise EOFError()
            if opcode == 9:
                self.send(block, 10)
            elif opcode in (0, 1):
                data.extend(block)
                if header[0] & 128:
                    return json.loads(data)

    def request(self, method, params):
        self.seq += 1
        self.send(json.dumps({"id": self.seq, "method": method, "params": params}).encode())
        while True:
            reply = self.message()
            if isinstance(reply, dict) and reply.get("id") == self.seq and "method" not in reply:
                return reply.get("result")


def codex_rpc(endpoint):
    with contextlib.closing(LocalRPC(endpoint)) as client:
        if not client.request("initialize", {"clientInfo": {"name": "pixelstudio",
                "title": "Pixelstudio", "version": "1.0"}}):
            raise ValueError("Initialisierung fehlgeschlagen")
        client.send(b'{"method":"initialized"}')
        listing = client.request("thread/loaded/list", {"limit": 64})
        if not isinstance(listing, dict):
            raise ValueError("Sitzungsliste nicht abrufbar")
        result = []
        for thread_id in listing.get("data", [])[:64]:
            summary = client.request("thread/read", {"threadId": thread_id, "includeTurns": False})
            if summary and isinstance(summary.get("thread"), dict):
                agent = codex_agent(summary["thread"])
                if agent:
                    result.append(agent)
        return result


def recent_rows(path, reverse=False):
    """Read at most 2 MiB of the active session; do not retain chat contents."""
    with path.open("rb") as data:
        size = data.seek(0, os.SEEK_END)
        start = max(0, size - MAX_BYTES)
        data.seek(start)
        raw = data.read(MAX_BYTES)
    if start:
        raw = raw.partition(b"\n")[2]
    lines = raw.splitlines()
    for line in (reversed(lines) if reverse else lines):
        try:
            row = json.loads(line)
        except (ValueError, UnicodeError, RecursionError):
            continue
        if isinstance(row, dict):
            yield row


def token_count(value):
    return value if type(value) is int and value >= 0 else None


@lru_cache(maxsize=128)
def context_from_tail(path, provider, fingerprint):
    # The size, inode and modification timestamp in the key invalidate changed files.
    for row in recent_rows(path, reverse=True):
        payload = row.get("payload")
        if provider == "gpt":
            if row.get("type") == "compacted":
                return None
            if row.get("type") != "event_msg" or not isinstance(payload, dict):
                continue
            if payload.get("type") == "context_compacted":
                return None
            if payload.get("type") == "token_count":
                info = payload.get("info")
                usage = info.get("last_token_usage") if isinstance(info, dict) else None
                if isinstance(usage, dict):
                    return token_count(usage.get("total_tokens"))
        else:
            if row.get("type") == "system" and row.get("subtype") == "compact_boundary":
                return None
            message = row.get("message")
            if row.get("type") != "assistant" or not isinstance(message, dict):
                continue
            if row.get("isSidechain") or message.get("model") == "<synthetic>":
                continue
            usage = message.get("usage")
            if isinstance(usage, dict):
                counts = [token_count(usage.get(key)) for key in
                          ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")]
                return sum(counts) if None not in counts else None
    return None


def session_transcript(path, allowed_root):
    """Accept only regular same-tree JSONL transcripts for the currently identified session."""
    try:
        if path.suffix != ".jsonl" or path.is_symlink() or not path.is_file():
            return None
        path = path.resolve(strict=True)
        if allowed_root.resolve() not in path.parents:
            return None
        return path
    except (OSError, ValueError, RuntimeError):
        return None


def transcript_context(path, provider):
    if not path or NATIVE_SNAPSHOT:
        return None
    try:
        stat = path.stat()
        return context_from_tail(path, provider, (stat.st_ino, stat.st_size, stat.st_mtime_ns))
    except (OSError, ValueError):
        return None


def claude_transcript(row):
    ident, cwd = row.get("sessionId"), row.get("cwd")
    if not isinstance(ident, str) or not re.fullmatch(r"[0-9a-fA-F-]{36}", ident):
        return None
    if not isinstance(cwd, str) or not os.path.isabs(cwd):
        return None
    # Standard Claude Code project directory. A nonstandard layout has unknown context usage.
    root = CLAUDE_DIR / "projects"
    project = re.sub(r"[^A-Za-z0-9]", "-", cwd)
    return session_transcript(root / project / (ident + ".jsonl"), root)


def rollout_status(path):
    state, pending = None, {}
    for row in recent_rows(path):
        if not isinstance(row.get("payload"), dict):
            continue
        payload = row["payload"]
        kind = payload.get("type")
        if row.get("type") == "event_msg":
            if kind in ("task_complete", "turn_complete", "turn_aborted", "shutdown_complete"):
                pending.clear()
                state = "rest"
            elif kind in ("task_started", "turn_started", "user_message"):
                pending.clear()
                state = "work"
            elif kind in ("request_user_input", "request_permissions", "exec_approval_request",
                          "apply_patch_approval_request", "elicitation_request"):
                pending[str(payload.get("call_id") or "request")] = True
        elif row.get("type") == "response_item":
            call_id = str(payload.get("call_id") or "")
            if kind == "function_call" and call_id:
                state = "work"
                if (payload.get("name") or "").split(".")[-1] == "request_user_input":
                    pending[call_id] = True
            elif kind in ("function_call_output", "custom_tool_call_output") and call_id:
                pending.pop(call_id, None)
                state = "work"
            elif kind == "message" and payload.get("role") == "assistant":
                if payload.get("phase") == "final_answer":
                    pending.clear()
                    state = "rest"
    # Written requests can outlive their dialogs. Only the runtime reports live approvals.
    return "work" if pending else state


def local_command(args, timeout):
    """Bound client output and total runtime, including on older CLI versions."""
    deadline = time.monotonic() + timeout
    data = bytearray()
    with subprocess.Popen(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, cwd=Path.home()) as proc:
        try:
            with selectors.DefaultSelector() as selector:
                selector.register(proc.stdout, selectors.EVENT_READ)
                while True:
                    left = deadline - time.monotonic()
                    if left <= 0 or not selector.select(left):
                        raise TimeoutError()
                    chunk = os.read(proc.stdout.fileno(), 65536)
                    if not chunk:
                        break
                    data.extend(chunk)
                    if len(data) > MAX_BYTES:
                        raise ValueError("Antwort zu groß")
            code = proc.wait(timeout=max(0.01, deadline - time.monotonic()))
            return code, bytes(data)
        finally:
            if proc.poll() is None:
                proc.kill()


def currently_open_rollouts():
    tool = shutil.which("lsof") or ("/usr/sbin/lsof" if Path("/usr/sbin/lsof").is_file() else None)
    if not tool:
        return [], "Codex-Server nicht erreichbar"
    _, output = local_command([tool, "-nP", "-a", "-u", str(os.getuid()), "-c", "codex",
                               "-c", "Codex", "-F", "fan"], timeout=2.5)
    home = (CODEX_DIR / "sessions").resolve()
    seen, result, access = set(), [], ""
    for field in os.fsdecode(output).splitlines():
        if field.startswith("f"):
            access = ""
        elif field.startswith("a"):
            access = field[1:]
        elif field.startswith("n") and access in ("w", "u"):
            path = Path(field[1:])
            if path in seen or not re.fullmatch(r"rollout-.+\.jsonl", path.name):
                continue
            if home not in path.resolve().parents or path.is_symlink():
                continue
            seen.add(path)
            if len(seen) > MAX_CANDIDATES:
                break
            try:
                status = rollout_status(path)
            except (OSError, ValueError):
                continue
            if status:
                match = re.search(r"([a-fA-F0-9-]{36})\.jsonl$", path.name)
                context_path = session_transcript(path, home)
                tokens = transcript_context(context_path, "gpt")
                result.append(live_agent("gpt", match[1] if match else path.name, status,
                                         context_tokens=tokens, context_path=context_path))
    message = "Offene Codex-Protokolle · Rückfragen je nach Version" if seen else "Kein erreichbarer Codex-Server"
    return result, message


def codex_sessions(endpoint, runtime_only=False):
    try:
        if endpoint.is_socket():
            items = codex_rpc(endpoint)
            return items, "Codex App-Server verbunden", True
    except (OSError, EOFError, ValueError, KeyError, AttributeError, struct.error, http.client.HTTPException):
        pass
    if runtime_only:
        return [], "Codex App-Server nicht erreichbar", False
    items, message = currently_open_rollouts()
    return items, message, bool(items)


def claude_agents(rows):
    agents = []
    for row in rows[:128]:
        if not isinstance(row, dict):
            continue
        state = row.get("state")
        process = row.get("status")
        ident = row.get("sessionId") or row.get("id")
        if not ident and row.get("pid"):
            ident = str(row["pid"]) + ":" + str(row.get("startedAt", ""))
        if not ident or state in ("failed", "stopped") or (state == "done" and not row.get("pid")):
            continue
        waiting_for = row.get("waitingFor")
        confirmed = waiting_for in ("permission prompt", "sandbox request", "input needed")
        if state == "blocked" or process == "waiting":
            status = "input" if confirmed else "open"
        elif process == "busy" or (state == "working" and process != "idle"):
            status = "work"
        elif process == "idle" or state == "done":
            status = "rest"
        else:
            continue
        approval = waiting_for in ("permission prompt", "sandbox request")
        context_path = claude_transcript(row)
        agent = live_agent("claude", ident, status, approval,
                           transcript_context(context_path, "claude"), context_path)
        agent["inputConfirmed"] = status == "input"
        agents.append(agent)
    return agents


def claude_sessions():
    cli = shutil.which("claude")
    if not cli:
        return [], "Claude Code CLI nicht gefunden", False
    code, output = local_command([cli, "agents", "--json"], timeout=5)
    if code:
        return [], "Claude Code unterstützt die Statusabfrage nicht oder ist nicht erreichbar", False
    rows = json.loads(output)
    if not isinstance(rows, list):
        return [], "Unbekanntes Claude-Code-Antwortformat", False
    return claude_agents(rows), "Claude Code verbunden", True


class Monitor:
    def __init__(self, endpoint, sources=("gpt", "claude")):
        self.endpoint = endpoint
        self.sources = sources
        self.lock = threading.Lock()
        self.expiry = 0
        self.last = {}
        self.seats = {}
        self.data = None

    def snapshot(self):
        with self.lock:
            if self.data and time.monotonic() < self.expiry:
                return self.data
            agents, providers = [], {}
            with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
                reads = {}
                if "gpt" in self.sources or "codex-status" in self.sources:
                    reads["gpt"] = pool.submit(codex_sessions, self.endpoint, "gpt" not in self.sources)
                if "claude" in self.sources:
                    reads["claude"] = pool.submit(claude_sessions)
                for key, future in reads.items():
                    try:
                        items, detail, ok = future.result()
                    except (OSError, ValueError, subprocess.SubprocessError, RecursionError):
                        items, detail, ok = [], LABELS[key] + " derzeit nicht erreichbar", False
                    providers[key] = {"available": ok, "message": detail, "count": len(items)}
                    agents.extend(items)
            now = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
            agents.sort(key=lambda agent: (STATUS_ORDER.get(agent["status"], 3), agent["id"]))
            current = {}
            for agent in agents:
                previous = self.last.get(agent["id"], {})
                state = (agent["status"], agent.get("question"))
                updated = previous.get("time") if previous.get("state") == state else now
                agent["updatedAt"] = updated
                current[agent["id"]] = {"state": state, "time": updated}
            self.last = current
            shown = agents[:MAX_CANDIDATES]
            visible = {agent["id"] for agent in shown}
            self.seats = {key: slot for key, slot in self.seats.items() if key in visible}
            free = set(range(MAX_CANDIDATES)) - set(self.seats.values())
            for agent in shown:
                if agent["id"] not in self.seats:
                    slot = agent["index"] if agent["index"] in free else min(free)
                    self.seats[agent["id"]] = slot
                    free.remove(slot)
                agent["index"] = self.seats[agent["id"]]
            self.data = {"connected": True, "agents": shown, "total": len(agents),
                         "providers": providers, "checkedAt": now}
            self.expiry = time.monotonic() + 3
            return self.data


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        host = self.headers.get("Host", "").lower()
        if host not in self.server.hosts:
            self.send_error(403)
            return
        if self.headers.get("Sec-Fetch-Site") == "cross-site" and urlsplit(self.path).path == "/api/agents":
            self.send_error(403)
            return
        request_path = urlsplit(self.path).path
        if request_path == "/api/agents":
            payload = json.dumps(self.server.monitor.snapshot(), ensure_ascii=False).encode()
            mime = "application/json; charset=utf-8"
        else:
            # Serve only bundled frontend assets. Other files beside the script stay private.
            relative = request_path[1:] or "index.html"
            if relative == DOWNLOAD:
                archive = BASE / DOWNLOAD
                if archive.is_file() and not archive.is_symlink():
                    payload = archive.read_bytes()
                else:
                    buffer = io.BytesIO()
                    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as output:
                        for name in (*FRONTEND, "local_monitor.py", "Pixelwarte.command"):
                            asset = BASE / name
                            if asset.is_file() and not asset.is_symlink():
                                output.write(asset, name)
                    payload = buffer.getvalue()
                mime = "application/zip"
            elif relative in FRONTEND and (BASE / relative).is_file() and not (BASE / relative).is_symlink():
                payload = (BASE / relative).read_bytes()
                mime = mimetypes.guess_type(relative)[0] or "application/octet-stream"
            else:
                self.send_error(404)
                return
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        try:
            self.wfile.write(payload)
        except (ConnectionResetError, BrokenPipeError):
            pass

    def log_message(self, *_):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--codex-socket", type=Path, default=DEFAULT_SOCKET)
    parser.add_argument("--no-open", action="store_true", help="Browser nicht automatisch öffnen")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        port = server.server_address[1]
        url = "http://127.0.0.1:" + str(port)
        server.hosts = {"127.0.0.1:" + str(port), "localhost:" + str(port)}
        if port == 80:
            server.hosts.update(("127.0.0.1", "localhost"))
        server.monitor = Monitor(args.codex_socket.expanduser())
        print("Agentenstudio ist erreichbar unter " + url + "/   (Strg+C zum Beenden)", flush=True)
        if not args.no_open:
            webbrowser.open(url + "/")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    if NATIVE_SNAPSHOT:
        sources = set(sys.argv[2:] or ["gpt", "claude"])
        if sources - {"gpt", "claude", "codex-status"}:
            sys.exit("Unknown snapshot source")
        print(json.dumps(Monitor(DEFAULT_SOCKET, sources).snapshot(), ensure_ascii=False))
    else:
        main()
