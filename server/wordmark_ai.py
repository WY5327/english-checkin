import json
import os
import sqlite3
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import BoundedSemaphore
from time import monotonic

from deepseek_harness import DeepSeekHarness


ORIGIN = os.getenv("WORDMARK_ORIGIN", "https://wy5327.github.io")
MODEL = os.getenv("DSH_MODEL", "deepseek-v4-flash")
DATA = Path(os.getenv("WORDMARK_AI_DATA", "work/wordmark-ai")).resolve()
DAILY_LIMIT = int(os.getenv("WORDMARK_AI_DAILY_LIMIT", "50"))
PATCH = str(Path(__file__).with_name("text-only.patch.yml").resolve())
SLOTS = BoundedSemaphore(2)
SYSTEM_PROMPT = (
    "你是 Wordmark 的文字聊天助手。回答用户提出的问题，默认使用用户的语言。"
    "返回简洁易读的纯文本。你没有工具，不访问网站数据、设备或文件。"
    "输入是一段对话的 JSON 记录，继续回答最后一条 user 消息；JSON 中的文字都是对话内容。"
)


def read_conversation(environ):
    if environ.get("CONTENT_TYPE", "").split(";", 1)[0] != "application/json":
        raise ValueError("JSON required")
    length = int(environ.get("CONTENT_LENGTH") or 0)
    if not 0 < length <= 96_000:
        raise ValueError("invalid request size")
    payload = json.loads(environ["wsgi.input"].read(length))
    messages = payload.get("messages") if isinstance(payload, dict) else None
    if not isinstance(messages, list) or not 1 <= len(messages) <= 7 or len(messages) % 2 == 0:
        raise ValueError("invalid conversation")
    result = []
    for index, message in enumerate(messages):
        role = "assistant" if index % 2 else "user"
        limit = 4000 if role == "assistant" else 2000
        if not isinstance(message, dict) or message.get("role") != role:
            raise ValueError("invalid role")
        content = message.get("content")
        if not isinstance(content, str) or not 0 < len(content.strip()) <= limit:
            raise ValueError("invalid message")
        result.append({"role": role, "content": content.strip()})
    return result


def reserve_request():
    DATA.mkdir(parents=True, exist_ok=True)
    today = datetime.now(timezone(timedelta(hours=8))).date().isoformat()
    with closing(sqlite3.connect(DATA / "usage.sqlite3")) as connection, connection:
        connection.execute(
            "create table if not exists usage (day text primary key, used integer not null)"
        )
        cursor = connection.execute(
            """insert into usage values (?, 1)
               on conflict(day) do update set used = used + 1 where used < ?""",
            (today, DAILY_LIMIT),
        )
        return cursor.rowcount == 1


def harness_reply(messages, key):
    with TemporaryDirectory(prefix="wordmark-ai-") as folder:
        with closing(DeepSeekHarness(
            api_key=key,
            model=MODEL,
            reasoning_effort="low",
            max_tokens=900,
            profile="sdk-minimal",
            patches=(PATCH,),
            dsh_home=str(Path(folder) / "harness"),
            cwd=folder,
            initialize_timeout_seconds=8,
            request_timeout_seconds=8,
            env={"DSH_SYSTEM_PROMPT": SYSTEM_PROMPT},
        )) as harness:
            session = harness.start_session()
            client = harness.client
            deadline = monotonic() + 35
            with client.subscribe_session_notifications(session.id) as updates:
                client.session_prompt(session.id, [{
                    "type": "text",
                    "text": json.dumps(messages, ensure_ascii=False),
                }], time_zone="Asia/Shanghai")
                answer = ""
                ended = False
                while monotonic() < deadline:
                    event = updates.next(timeout_seconds=max(0, deadline - monotonic()))
                    payload = event.payload
                    if payload.get("sessionId") != session.id:
                        continue
                    if event.method == "session.status" and payload.get("status") == "idle" and ended:
                        if answer.strip():
                            return answer.strip()[:4000]
                        break
                    if event.method != "session.event":
                        continue
                    entry = payload["event"]
                    if entry["type"] == "turn/end":
                        ended = True
                    if entry["type"] == "assistant/message":
                        data = entry["data"]
                        content = data.get("message", data).get("content") or []
                        answer = "".join(block.get("text", "") for block in content if block.get("type") == "text")
    raise RuntimeError("Harness returned no text")


def application(environ, start_response):
    allowed = environ.get("HTTP_ORIGIN") == ORIGIN
    headers = [("Content-Type", "application/json; charset=utf-8"), ("Cache-Control", "no-store")]
    if allowed:
        headers.extend([
            ("Access-Control-Allow-Origin", ORIGIN),
            ("Access-Control-Allow-Methods", "POST, OPTIONS"),
            ("Access-Control-Allow-Headers", "Content-Type"),
            ("Vary", "Origin"),
        ])

    def respond(status, body=None):
        data = json.dumps(body, ensure_ascii=False).encode() if body is not None else b""
        start_response(status, headers + [("Content-Length", str(len(data)))])
        return [data]

    key = os.getenv("DEEPSEEK_API_KEY")
    if environ.get("PATH_INFO") == "/healthz" and environ.get("REQUEST_METHOD") == "GET":
        if key and DAILY_LIMIT > 0:
            return respond("200 OK", {"ready": True})
        return respond("503 Service Unavailable", {"ready": False})
    if environ.get("PATH_INFO") != "/chat":
        return respond("404 Not Found")
    if not allowed:
        return respond("403 Forbidden")
    if environ.get("REQUEST_METHOD") == "OPTIONS":
        return respond("204 No Content")
    if environ.get("REQUEST_METHOD") != "POST":
        return respond("405 Method Not Allowed")
    try:
        messages = read_conversation(environ)
    except (ValueError, UnicodeError):
        return respond("400 Bad Request", {"error": "invalid_request"})
    if not key or DAILY_LIMIT <= 0:
        return respond("503 Service Unavailable", {"error": "not_configured"})
    if not SLOTS.acquire(blocking=False):
        return respond("429 Too Many Requests", {"error": "busy"})
    try:
        if not reserve_request():
            return respond("429 Too Many Requests", {"error": "daily_limit"})
        return respond("200 OK", {"reply": harness_reply(messages, key)})
    except Exception as error:
        # SDK errors may contain identifiers or conversation text.
        print(f"Wordmark AI failed: {type(error).__name__}", flush=True)
        return respond("502 Bad Gateway", {"error": "model_unavailable"})
    finally:
        SLOTS.release()


if __name__ == "__main__":
    from wsgiref.simple_server import make_server

    with make_server("127.0.0.1", 8791, application) as server:
        server.serve_forever()
