import json
import os
from pathlib import Path
import subprocess
import tempfile
import time


BINARY = Path(__file__).resolve().parents[1] / "Pixelwarte.app/Contents/MacOS/Pixelwarte"

with tempfile.TemporaryDirectory(prefix="pixel-subagent-approvals-") as directory:
    root = Path(directory)
    sessions = root / "Sessions"
    env = dict(os.environ, CODEX_HOME=str(root / "codex"))

    def event(source, kind, session, **fields):
        payload = dict(hook_event_name=kind, session_id=session, **fields)
        subprocess.run([BINARY, "--session-event", source, sessions],
                       input=json.dumps(payload), text=True, check=True, env=env)

    def snapshot():
        data = subprocess.check_output([BINARY, "--session-snapshot", sessions], env=env)
        return json.loads(data)["agents"]

    for source in ("codex", "claude"):
        event(source, "UserPromptSubmit", "parent")
        event(source, "PermissionRequest", "parent", agent_id="helper", tool_name="Bash")
        event(source, "PermissionRequest", "without-parent", agent_id="helper", tool_name="Bash")
        event(source, "PermissionRequest", "approval", tool_name="Bash")
        event(source, "PreToolUse", "explicit-approval", agent_id="helper", tool_name="request_permissions")
        event(source, "PreToolUse", "explicit", agent_id="helper", tool_name="request_user_input",
              tool_input={"questions": [{"question": "Continue?"}]})

    # Cached hooks past the grace period used to be displayed as confirmed input.
    for path in sessions.glob("*.json"):
        record = json.loads(path.read_text())
        if "inputSince" in record:
            record["inputSince"] = time.time() - 10
            path.write_text(json.dumps(record))

    agents = snapshot()
    for source in ("codex", "claude"):
        tool_hooks = [a for a in agents if a["source"] == source and a["inputKind"] == "permission-request"]
        internal = [a for a in tool_hooks if a["parentId"] and a["status"] == "work"]
        actionable = [a for a in tool_hooks if a["status"] == "input"]
        assert len(internal) == 2 and not any(a["inputConfirmed"] for a in internal)
        assert len(actionable) == 2 and all(a["inputConfirmed"] for a in actionable)
        assert sum(bool(a["parentId"]) for a in actionable) == 1
        questions = [a for a in agents if a["source"] == source and a["inputKind"] == "tool-question"]
        assert len(questions) == 1 and questions[0]["parentId"]
        assert questions[0]["status"] == "input" and questions[0]["inputConfirmed"]

    print("Internal subagent permissions, root approvals and explicit questions verified")
