"""Offline browser test. Intercept every request and serve only fixtures."""
from pathlib import Path
import mimetypes, json
from urllib.parse import urlsplit
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "public"
csp = next(line.split(": ",1)[1] for line in (root/"_headers").read_text().splitlines()
           if "Content-Security-Policy:" in line)
production = "https://lumiel-6wf.pages.dev"
preview = "https://codex.lumiel-6wf.pages.dev"
requests, errors = [], []
admin = False
writes = []

def handle(route):
    url = urlsplit(route.request.url)
    if url.hostname in ("lumiel-6wf.pages.dev", "codex.lumiel-6wf.pages.dev"):
        path = root / (url.path.strip("/") or "index.html")
        if path.is_file() and root in path.resolve().parents:
            return route.fulfill(path=path, content_type=mimetypes.guess_type(path)[0],
                                 headers={"Content-Security-Policy":csp})
        return route.fulfill(status=404)
    requests.append(url.path)
    if route.request.method=="POST" and url.path.startswith("/rest/v1/") and not url.path.endswith("admin_ready"):
        writes.append(route.request.post_data_json)
    session = {"expires_in":3600,"access_token":"fixture","user":{"id":"fixture-id","email":"fixture@example.invalid",
               "factors":[{"id":"sample","factor_type":"totp","status":"verified"}]}}
    if admin:
        session["user"]["factors"]=[]
    if url.path.endswith("/lumiel_tasks") and route.request.method=="POST":
        return route.fulfill(json=[{"id":"created"}])
    if route.request.method=="POST" and url.path.startswith("/rest/v1/lumiel_council_"):
        return route.fulfill(json=[dict(row,id="council-id") for row in route.request.post_data_json])
    result = {
        "/rest/v1/lumiel_council_messages":[{"id":"msg","sender_id":"tri","title":"<b>Offline</b>",
            "body":"Sample","priority":"normal","status":"open","is_test":True,"created_at":"2026-01-01T00:00:00Z"}],
        "/rest/v1/lumiel_council_recipients":[{"message_id":"msg","member_id":"codex","status":"unread"}],
        "/rest/v1/lumiel_council_attachments":[{"message_id":"msg","label":"Example","url":"https://example.invalid/"}],
        "/auth/v1/signup":{"id":"example"},
        "/auth/v1/factors":{"id":"sample","totp":{"secret":"fixture","qr_code":"<svg xmlns='http://www.w3.org/2000/svg'/>"}},
        "/auth/v1/token":session, "/auth/v1/factors/sample/challenge":{"id":"test"},
        "/auth/v1/factors/sample/verify":session, "/rest/v1/rpc/lumiel_admin_ready":admin,
        "/rest/v1/lumiel_customer_leads":[{"lead_type":"customer","service":None,"name":"<b>Sample</b>","goal":"A & B"}],
        "/rest/v1/lumiel_tasks":[{"id":"sample","title":"<b>Demo</b>","status":"waiting_approval","revision":0,"is_test":False,"priority":"normal","approval_level":"tri_all","primary_code":"01"}]
    }.get(url.path,[])
    route.fulfill(json=result)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which("chromium"))
    page=browser.new_page(has_touch=True,service_workers="block")
    page.set_default_timeout(15000)
    page.route("**/*",handle)
    sockets=[]
    def listen(ws):
        def receive(frame):
            msg=json.loads(frame)
            if msg["event"]!="phx_join":return
            changes=msg["payload"]["config"]["postgres_changes"]
            assert changes[0]["table"]=="lumiel_outbox"
            sockets.append(ws)
            payload={"status":"ok","response":{"postgres_changes":[dict(changes[0],id=1)]}}
            ws.send(json.dumps(dict(msg,event="phx_reply",payload=payload)))
        ws.on_message(receive)
    page.route_web_socket("**/*",listen)
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda msg:errors.append(msg.text) if "Content Security Policy" in msg.text else None)
    for w in (390,1440):
        page.set_viewport_size({"width":w,"height":900})
        page.goto(preview)
        assert page.locator("#officeImage").evaluate("img=>[img.naturalWidth,img.naturalHeight]")==[1459,786]
        assert page.locator(".lumiel-marker").count()==1
        assert page.locator(".hotspot").count()==14, errors
        assert page.locator(".room-sign").count()==0
        names=set()
        for i in range(2,14):
            room=page.locator(".hotspot").nth(i)
            name=room.get_attribute("aria-label").split(" - ")[0]
            names.add(name)
            if w==390:
                room.tap()
            else:
                room.hover()
            page.wait_for_selector("#roomCard h3")
            assert page.inner_text("#roomCard h3")==name
            page.mouse.move(0,0)
            page.keyboard.press("Escape")
            page.wait_for_selector("#roomCard[hidden][aria-hidden=true]",state="attached")
        assert len(names)==12
        assert "AURELION" not in page.inner_text("body")
        assert page.locator("[data-lead-form] button:disabled").count()==2
        assert page.locator("[data-customer-request-form] button:disabled").count()==1
        assert not page.evaluate("Boolean(window.LUMIEL_CONFIG)")
        assert page.evaluate("document.documentElement.scrollWidth") == w
    page.evaluate("""() => document.querySelectorAll('[data-lead-form],[data-customer-request-form]').forEach(form =>
        form.dispatchEvent(new Event("submit",{cancelable:true})))""")
    page.goto(preview+"/admin.html")
    page.evaluate("document.querySelector('#authForm').dispatchEvent(new Event('submit',{cancelable:true}))")
    assert page.locator("#email").is_disabled() and not requests and not sockets
    page.goto(production+"/admin.html")
    for width in (390,1440):
        page.set_viewport_size({"width":width,"height":900})
        page.fill("#password","fixture")
        for label,kind in [("Hiện","text"),("Ẩn","password")]:
            page.get_by_role("button",name=label+" mật khẩu").click()
            assert page.get_attribute("#password","type")==kind
            assert page.input_value("#password")=="fixture"
        page.click("#togglePassword")
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert page.get_attribute("#password","type")=="password"
    assert not requests
    assert page.is_hidden("#switchMode")
    assert page.is_hidden("#councilForm")
    for admin in (False,True):
        page.fill("#email","fixture@example.invalid")
        page.fill("#password","fixture")
        page.click("#continue")
        page.wait_for_selector("#otp")
        assert page.is_visible("#enrollment")==admin
        page.fill("#otp","123456")
        page.click("#continue")
        if not admin:
            page.wait_for_selector("#authStatus:has-text('Không thể')")
            assert not any('/rest/v1/lumiel_' in path for path in requests)
            continue
        page.wait_for_selector("#leadsList strong",state="attached")
        assert page.text_content("#manual")==""
        assert page.inner_text("#leadsList strong")=="<b>Sample</b>"
        assert page.inner_text("#assignTasksList strong")=="<b>Demo</b>"
        page.wait_for_selector("#syncState:has-text('Trực tiếp')")
        page.wait_for_timeout(500)
        assert len(sockets)==1
        payload={"ids":[1],"data":{"type":"INSERT","schema":"public","table":"lumiel_outbox",
                 "record":{"topic":"admin"},"columns":[{"name":"topic","type":"text"}]}}
        with page.expect_request("**/lumiel_tasks?*"):
            sockets[0].send(json.dumps({"topic":"realtime:lumiel-admin","event":"postgres_changes","payload":payload}))
        page.wait_for_timeout(400)
        page.click('[data-view="council"]')
        assert page.is_visible("#councilForm")
        assert page.locator('[name="councilRecipient"]:checked').count()==3
        page.click('[data-view="work"]')
        page.on("dialog",lambda dialog:dialog.accept())
        for width in (1440,390):
            page.set_viewport_size({"width":width,"height":900})
            assert page.evaluate("document.documentElement.scrollWidth")==width
            page.click("#newTask")
            assert page.evaluate("document.documentElement.scrollWidth")==width
            page.click("#cancelTask")
        page.click("#newTask")
        for key in ("title","detail","expected_result","acceptance_criteria"):
            page.fill("#assignForm [name="+key+"]","Demo")
        page.click("#assignForm button")
        page.wait_for_selector("#workTitle:has-text('Hồ sơ')")
        assert page.locator("#assignForm [name=reviewer]").input_value()=="stewardship"
        assert writes[0][0]["reviewer_code"]=="09" and writes[0][0]["primary_code"]=="01"
        page.click("#assignTasksList summary")
        page.click("#assignTasksList button:first-of-type")
        page.wait_for_selector("#assignTasksList details:not([open])")
        assert writes[1]["p_status"]=="approved" and writes[1]["p_revision"]==0
        assert len(writes)==2
        page.click('[data-view="council"]')
        assert page.inner_text("#councilList h4")=="<b>Offline</b>"
        assert "Codex: chưa nhận" in page.inner_text("#councilList")
        assert page.get_attribute("#councilList a","rel")=="noopener noreferrer"
        page.fill("#councilForm [name=title]","Offline")
        page.fill("#councilForm [name=body]","Fixture only")
        page.check("#councilForm [name=is_test]")
        page.click("#councilForm button")
        page.wait_for_selector("#councilStatus:has-text('Đã gửi')")
        assert writes[2][0]["is_test"] and writes[2][0]["privacy"]=="private"
        assert {r["member_id"] for r in writes[3]}=={"codex","angel_gpt","angel_claude"}
        assert all(r["status"]=="unread" and r["message_id"]=="council-id" for r in writes[3])
        page.click("#signOutBtn")
        page.wait_for_selector("#authForm")
        assert not page.text_content("#councilList")
        assert not page.text_content("#assignTasksList")
        assert page.inner_text("#leadsList")=="" and requests[-1]=="/auth/v1/logout"
    page.goto(production)
    with page.expect_request("**/lumiel_agent_events_public?*"):
        page.evaluate("window.dispatchEvent(new Event('online'))")
    assert len(sockets)==2
    # Negative payload checks run against the actual compiled browser bundle.
    for schema, invalid in [
        ("session", {"access_token":"fixture","expires_in":1,"user":{}}),
        ("session", {"access_token":"fixture","expires_in":0,"user":{"id":"a","email":"b"}}),
        ("challenge", {"id":None}),
        ("enrollment", {"id":"a","totp":{}}),
        ("request", [{"request_code":"<script>"}]),
        ("tasks", [{"id":"a","title":"a","revision":-1,"priority":"normal","status":"working",
                    "is_test":False,"approval_level":"tri_all"}]),
        ("attachments", [{"message_id":"a","label":"b","url":"javascript:void(0)"}]),
        ("events", [None]),
        ("assignment", dict(writes[0][0],budget_cap=-1)),
        ("assignment", dict(writes[0][0],budget_cap=0.001)),
    ]:
        assert not page.evaluate("([k,v])=>window.lumielAPI[k].safeParse(v).success",[schema,invalid]), schema
    assert page.evaluate("v=>window.lumielAPI.assignment.safeParse(v).success",dict(writes[0][0],budget_cap=0.29))
    assert not errors,errors
    print("Realtime notifications, reconnect, preview isolation, layout, CSP, mocked admin gate, plain text and logout passed")
    browser.close()
