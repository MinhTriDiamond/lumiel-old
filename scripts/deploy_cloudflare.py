#!/usr/bin/env python3
"""Deploy public/ to Cloudflare Pages project lumiel by Direct Upload API.
Uses stored custom.cloudflare credential through surrogate helper. No secret printed.
"""
import sys, json, hashlib, base64, mimetypes, pathlib, urllib.request, urllib.error, uuid
sys.path.insert(0,"/opt/hatch/workflow-skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request, read_json_response
BASE="https://api.cloudflare.com/client/v4"
ACCT="6083e34ad429331916b93ba8a5ede81d"
PROJ="lumiel"
ROOT=pathlib.Path(__file__).resolve().parent.parent/"public"
def call(method,path,body=None,headers=None,raw=None,surrogate=True):
    data=raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req=urllib.request.Request(BASE+path,data=data,method=method)
    if body is not None: req.add_header("Content-Type","application/json")
    for k,v in (headers or {}).items(): req.add_header(k,v)
    if surrogate: add_surrogate_to_request(req,"custom.cloudflare",allowed_hosts=["api.cloudflare.com"])
    try:
        with urllib.request.urlopen(req,timeout=180) as resp: return read_json_response(resp)
    except urllib.error.HTTPError as e:
        print("HTTP",e.code,e.read().decode()[:1000]); raise SystemExit(2)
files={}
for p in sorted(ROOT.rglob("*")):
    if p.is_file():
        rel="/"+str(p.relative_to(ROOT)); content=p.read_bytes(); ext=p.suffix.lstrip(".")
        h=hashlib.sha256((base64.b64encode(content).decode()+ext).encode()).hexdigest()[:32]
        files[rel]={"path":p,"hash":h,"content":content}
manifest={rel:f["hash"] for rel,f in files.items()}
print("files",manifest)
tok=call("GET",f"/accounts/{ACCT}/pages/projects/{PROJ}/upload-token")["result"]["jwt"]
auth={"Authorization":f"Bearer {tok}"}
hashes=list(set(manifest.values()))
missing=call("POST","/pages/assets/check-missing",{"hashes":hashes},headers=auth,surrogate=False)["result"]
by_hash={f["hash"]:f for f in files.values()}
payload=[{"key":h,"value":base64.b64encode(by_hash[h]["content"]).decode(),"metadata":{"contentType":mimetypes.guess_type(str(by_hash[h]["path"]))[0] or "application/octet-stream"},"base64":True} for h in missing]
if payload: print("upload",call("POST","/pages/assets/upload",payload,headers=auth,surrogate=False).get("success"))
print("upsert",call("POST","/pages/assets/upsert-hashes",{"hashes":hashes},headers=auth,surrogate=False).get("success"))
boundary="----lumiel"+uuid.uuid4().hex
parts=[]
for name,value in [("manifest",json.dumps(manifest)),("branch","main")]:
    parts.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n".encode())
parts.append(f"--{boundary}--\r\n".encode())
res=call("POST",f"/accounts/{ACCT}/pages/projects/{PROJ}/deployments",raw=b"".join(parts),headers={"Content-Type":f"multipart/form-data; boundary={boundary}"})
r=res["result"]; print("DEPLOY",r["id"],r["url"],r["environment"])
