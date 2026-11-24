import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile


BINARY = Path(__file__).resolve().parents[1] / "Pixelwarte.app/Contents/MacOS/Pixelwarte"

with tempfile.TemporaryDirectory(prefix="pixel-subagent-completion-") as directory:
    root = Path(directory)
    sessions = root / "Sessions"
    transcripts = root / "codex/sessions"
    transcripts.mkdir(parents=True)
    env = dict(os.environ, CODEX_HOME=str(transcripts.parent))

    def hook(event, agent_id="", source="codex", **fields):
        payload = dict(hook_event_name=event, session_id="parent", agent_id=agent_id, **fields)
        subprocess.run([BINARY, "--session-event", source, sessions],
                       input=json.dumps(payload), text=True, check=True, env=env)

    def transcript(agent, *events):
        path = transcripts / (agent + ".jsonl")
        with path.open("a") as stream:
            for kind, turn in events:
                row = dict(type="event_msg", payload=dict(type=kind, turn_id=turn))
                stream.write(json.dumps(row) + "\n")
        return str(path)

    def visible(source, agent):
        digest = hashlib.sha256(f"{source}/parent/{agent}".encode()).hexdigest()[:24]
        data = subprocess.check_output([BINARY, "--session-snapshot", sessions], env=env)
        return any(row["id"] == "session-" + digest for row in json.loads(data)["agents"])

    hook("UserPromptSubmit")
    for event in ("task_complete", "turn_aborted"):
        path = transcript(event, ("task_started", "child-turn"))
        hook("PreModelRequest", event, turn_id="child-turn", transcript_path=path)
        assert visible("codex", event)
        transcript(event, (event, "child-turn"), ("shutdown_complete", ""))
        assert not visible("codex", event)

    path = transcript("reused", ("turn_aborted", "old-turn"), ("task_started", "new-turn"))
    hook("PreModelRequest", "reused", turn_id="new-turn", transcript_path=path)
    assert visible("codex", "reused")
    hook("Stop")
    assert visible("codex", "reused")

    hook("SubagentStart", "finished", source="claude")
    assert visible("claude", "finished")
    hook("Stop", "finished", source="claude")
    assert not visible("claude", "finished")

    path = transcript("question", ("task_started", "child-turn"))
    hook("PreToolUse", "question", turn_id="child-turn", transcript_path=path,
         tool_name="request_user_input_async", tool_input={"questions": [{"question": "Continue?"}]})
    transcript("question", ("task_complete", "child-turn"))
    assert visible("codex", "question")
    transcript("question", ("turn_aborted", "child-turn"))
    assert not visible("codex", "question")

    print("Completed, interrupted and active subagents verified")
