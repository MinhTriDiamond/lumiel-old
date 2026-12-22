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
    session = {"expires_in":3600,"access_token":"fixture","user":{"email":"fixture@example.invalid",
               "factors":[{"id":"sample","factor_type":"totp","status":"verified"}]}}
    if admin:
        session["user"]["factors"]=[]
    result = {
        "/auth/v1/signup":{"id":"example"},
        "/auth/v1/factors":{"id":"sample","totp":{"secret":"fixture","qr_code":"<svg xmlns='http://www.w3.org/2000/svg'/>"}},
        "/auth/v1/token":session, "/auth/v1/factors/sample/challenge":{"id":"test"},
        "/auth/v1/factors/sample/verify":session, "/rest/v1/rpc/lumiel_admin_ready":admin,
        "/rest/v1/lumiel_customer_leads":[{"name":"<b>Sample</b>","goal":"A & B"}],
        "/rest/v1/lumiel_tasks":[{"id":"sample","title":"<b>Demo</b>","status":"waiting_approval","revision":0}],
        "/rest/v1/lumiel_aurelion_plans":[{"id":"plan-sample","revision":1,"title":"Kế hoạch mẫu","goal":"Nghiên cứu nâng cấp website LUMIEL","context":"","expected_result":"","constraints_text":"","priority":"normal","due_at":None,"estimated_cost_usd":0,"budget_cap_usd":0,"risk_summary":"","acceptance_criteria":"Báo cáo rõ ràng và có bằng chứng","status":"needs_revision","planning_source":"tri_manual","related_task_id":None,"approved_revision":None,"approved_snapshot":None,"is_test":True,"decision_note":"Bổ sung kiểm chứng"}],
        "/rest/v1/lumiel_aurelion_plan_steps":[{"id":"step-sample","plan_id":"plan-sample","position":1,"title":"Nghiên cứu hiện trạng","detail":"Đọc dữ liệu công khai","agent_code":"02","agent_name":"SOPHIEL","support_codes":[],"reviewer_code":"05","acceptance_criteria":"Báo cáo có bằng chứng","estimated_cost_usd":0,"risk_text":"Không suy diễn"}],
        "/rest/v1/lumiel_aurelion_plan_decisions":[],
        "/rest/v1/rpc/create_lumiel_aurelion_plan":{},
        "/rest/v1/rpc/update_lumiel_aurelion_plan":{},
        "/rest/v1/rpc/decide_lumiel_aurelion_plan":{}
    }.get(url.path,[])
    route.fulfill(json=result)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which("chromium"))
    page=browser.new_page(service_workers="block")
    page.set_default_timeout(4000)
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
        assert page.locator(".mini-agent").count()==13
        assert page.locator("[data-lead-form] button:disabled").count()==2
        assert page.locator("[data-customer-request-form] button:disabled").count()==1
        assert not page.evaluate("Boolean(window.LUMIEL_CONFIG)")
        assert page.evaluate("document.documentElement.scrollWidth") == w
    page.goto(preview+"/admin.html")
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
        page.click('[data-view="aurelion"]')
        assert page.is_visible("#aurelionPlanForm")
        assert "chưa gọi mô hình AI trả phí" in page.inner_text("#aurelionPanel")
        page.fill("#aurelionPlanForm [name=title]","Kế hoạch mẫu")
        page.fill("#aurelionPlanForm [name=goal]","Nghiên cứu nâng cấp website LUMIEL")
        page.fill("#aurelionPlanForm [name=steps]","Nghiên cứu hiện trạng | 02 | Báo cáo có bằng chứng | 0 | Đọc dữ liệu công khai | Không suy diễn")
        page.fill("#aurelionPlanForm [name=acceptance_criteria]","Báo cáo rõ ràng và có bằng chứng")
        page.click("#aurelionPlanForm button[type=submit]")
        page.wait_for_selector("#aurelionStatus:has-text('chưa gọi mô hình AI trả phí')")
        assert writes[0]["p_plan"]["planning_source"]=="tri_manual"
        assert writes[0]["p_steps"][0]["agent_name"]=="SOPHIEL" and writes[0]["p_steps"][0]["reviewer_code"]=="05"
        assert writes[0]["p_submit"] is True and writes[0]["p_client_request_id"]
        page.get_by_role("button",name="Chỉnh sửa và trình lại").click()
        assert page.inner_text("#aurelionFormTitle")=="Chỉnh sửa kế hoạch AURELION"
        assert "Nghiên cứu hiện trạng" in page.input_value("#aurelionPlanForm [name=steps]")
        page.fill("#aurelionPlanForm [name=goal]","Nghiên cứu nâng cấp website LUMIEL sau khi sửa")
        page.click("#aurelionPlanForm button[type=submit]")
        page.wait_for_selector("#aurelionStatus:has-text('trình Tri duyệt lại')")
        assert writes[1]["p_plan_id"]=="plan-sample" and writes[1]["p_revision"]==1
        assert writes[1]["p_plan"]["goal"].endswith("sau khi sửa") and writes[1]["p_submit"] is True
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
        assert writes[2][0]["reviewer_code"]=="05" and writes[2][0]["primary_code"]=="01"
        page.click("#assignTasksList summary")
        page.click("#assignTasksList button:first-of-type")
        page.wait_for_selector("#assignTasksList details:not([open])")
        assert writes[3]["p_status"]=="approved" and writes[3]["p_revision"]==0
        assert len(writes)==4
        page.click("#signOutBtn")
        page.wait_for_selector("#authForm")
        assert not page.text_content("#assignTasksList")
        assert page.inner_text("#leadsList")=="" and requests[-1]=="/auth/v1/logout"
    page.goto(production)
    with page.expect_request("**/lumiel_agent_events_public?*"):
        page.evaluate("window.dispatchEvent(new Event('online'))")
    assert len(sockets)==2
    assert not errors,errors
    print("Realtime notifications, reconnect, preview isolation, AURELION planning, layout, CSP, mocked admin gate, plain text and logout passed")
    browser.close()
