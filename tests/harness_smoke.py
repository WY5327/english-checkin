import json, os, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from io import BytesIO

sys.path.insert(0, "server")
import wordmark_ai as ai

class Model(BaseHTTPRequestHandler):
    calls=[]
    def do_POST(self):
        req=json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.calls.append(req)
        print("model route:", self.path, "tools:",len(req.get("tools") or []),flush=True)
        assert self.path.endswith("/v1/messages")
        model=req["model"]
        events=[
            ("message_start", {"message":{"id":"msg_fake","type":"message","role":"assistant","content":[],"model":model,"stop_reason":None,"stop_sequence":None,"usage":{"input_tokens":20,"output_tokens":0}}}),
            ("content_block_start", {"index":0,"content_block":{"type":"text","text":""}}),
            ("content_block_delta", {"index":0,"delta":{"type":"text_delta","text":"模拟回复"}}),
            ("content_block_stop", {"index":0}),
            ("message_delta", {"delta":{"stop_reason":"end_turn","stop_sequence":None},"usage":{"output_tokens":3}}),
            ("message_stop", {}),
        ]
        data="".join("event: "+name+"\ndata: "+json.dumps({"type":name,**fields})+"\n\n" for name,fields in events)
        self.send_response(200)
        self.send_header("Content-Type","text/event-stream")
        self.end_headers()
        self.wfile.write(data.encode())

mock=ThreadingHTTPServer(("127.0.0.1",0),Model)
threading.Thread(target=mock.serve_forever,daemon=True).start()
os.environ["DEEPSEEK_BASE_URL"]=f"http://127.0.0.1:{mock.server_port}"
os.environ["DEEPSEEK_API_KEY"]="local-mock-key"

def call(origin=ai.ORIGIN, role="user", method="POST"):
    messages=[{"role":"user","content":"介绍一下 Wordmark"},{"role":"assistant","content":"它是背词站"},{"role":role,"content":"能用英语复述吗？"}]
    body=json.dumps({"messages":messages}).encode()
    captured=[]
    env={"HTTP_ORIGIN":origin,"REQUEST_METHOD":method,"CONTENT_LENGTH":str(len(body)),"CONTENT_TYPE":"application/json","PATH_INFO":"/chat","wsgi.input":BytesIO(body)}
    res=b"".join(ai.application(env,lambda status,headers:captured.append((status,headers))))
    print(captured[0][0],res.decode(),flush=True)
    return captured[0][0],res

with TemporaryDirectory() as temp:
    ai.DATA=Path(temp)
    ai.DAILY_LIMIT=1
    assert call(origin="https://example.org")[0].startswith("403")
    assert call(method="OPTIONS")[0].startswith("204")
    assert call(role="system")[0].startswith("400")
    status,body=call()
    assert status.startswith("200"), (status,body)
    assert json.loads(body)["reply"]=="模拟回复"
    assert len(Model.calls)==1
    req=Model.calls[0]
    assert not req.get("tools")
    assert "能用英语复述吗" in json.dumps(req["messages"],ensure_ascii=False)
    assert "它是背词站" in json.dumps(req["messages"],ensure_ascii=False)
    assert req.get("max_tokens")==900
    assert call()[0].startswith("429")
    assert len(Model.calls)==1
mock.shutdown()
print("Harness SDK round trip and quota pass")
