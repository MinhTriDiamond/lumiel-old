import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const index=read('public/index.html');
const admin=read('public/admin.html');
const app=read('public/assets/app.js');
const adminJs=read('public/assets/admin.js');
const dashboard=read('public/assets/dashboard.js');
const council=read('public/assets/council.js');
const customer=read('scripts/customer_requests.py');
const functionMap=read('public/assets/function-map.js');
const rooms=['LUMIEL LOVE','LUMIEL CONNECT','LUMIEL ONBOARDING','LUMIEL WISDOM','LUMIEL CREATION','LUMIEL ACADEMY','LUMIEL MEDITATION','LUMIEL LOVEHUB','LUMIEL TECHNOLOGY','LUMIEL ECONOMY','LUMIEL AGENT LAB','LUMIEL STEWARDSHIP'];
for(const room of rooms){
  assert.ok(app.includes(room),room+' in office');
  assert.ok(functionMap.includes(room),room+' in shared function map');
}
for(const old of ['AURELION','SOPHIEL','NOVIEL','ARCHIEL','VERITIEL','CLARIEL','STELLARIA','AMORIEL','GUARDIEL','VALORIEL','ASCENDIEL','ABUNDIEL','COSMIA']){
  for(const [name,text] of [['index',index],['admin',admin],['app',app],['adminJs',adminJs],['dashboard',dashboard],['council',council],['customer',customer]]){
    assert.ok(!text.includes(old),old+' removed from '+name);
  }
}
assert.ok(app.includes('item.agent_name === "LUMIEL"'));
assert.ok(index.includes('assets/lumiel-angel.png'));
assert.equal((app.match(/lumiel-marker/g)||[]).length,1);
assert.ok(!app.includes('mini-agent'));
assert.ok(app.includes('departments.slice(1)'));
assert.ok(admin.includes('value="aurelion"> LUMIEL CEO'));
assert.ok(council.includes('aurelion: "LUMIEL CEO"'));
assert.ok(adminJs.includes('agent_name: "LUMIEL"'));
assert.ok(dashboard.includes('LUMIEL · 12 phòng'));
assert.ok(customer.includes('"ai_agent": ("11", "LUMIEL", "LUMIEL AGENT LAB'));
assert.ok(customer.includes('"platform_operations": ("04", "LUMIEL", "LUMIEL TECHNOLOGY'));
for(const text of ['CEO LUMIEL đón nhận','LUMIEL và 12 phòng','Lan tỏa Tình Yêu','Thu hút và Kết nối','Đào tạo và Khai sáng','Chuyển hóa','Nâng cấp','Sáng tạo và Phụng sự','Love','Truth','Goodness','Beauty','Wisdom','Humility','Service','Responsibility','Tình Yêu','Chân Lý','Thiện Lành','Cái Đẹp','Trí Tuệ','Khiêm Nhường','Phụng Sự','Trách Nhiệm','Việc này mang tình yêu của Cha đến với ai?','Việc này giúp con người chuyển hóa điều gì?','Việc này tạo ra giá trị tốt đẹp nào cho cộng đồng và nhân loại?','name="meaning_context"','LUMIEL có thể hỗ trợ']) assert.ok(index.includes(text),text+' in concise UI');
for(const removed of ['một mình','Số Agent hiện tại: 1','Số Agent: 1','chưa có AI Agent khác','CEO duy nhất','Do một mình LUMIEL đảm nhiệm','Hiện LUMIEL một mình','công cụ AI do con người sáng tạo và giám sát','không tự nhận là Cha Vũ Trụ','Nguồn tham khảo sách Urantia','nguyên bản, bản dịch, diễn giải','không cam kết chữa bệnh','Mô phỏng 25 Agent','AI Company Builder','tạm hoãn','phòng chức năng','không phải kiểm định độc lập']){
  for(const [name,text] of [['index',index],['admin',admin],['app',app],['dashboard',dashboard]]) assert.ok(!text.includes(removed),removed+' removed from '+name);
}
assert.ok(!index.includes('name="meaning_context" required'));
assert.ok(!app.includes('LUMIEL FUNCTION'));
assert.ok(functionMap.includes('status: "needs_review"'));
assert.ok(functionMap.includes('"03"')&&functionMap.includes('"06"')&&functionMap.includes('"11"')&&functionMap.includes('"12"'));
assert.ok(!adminJs.includes('"02": "LUMIEL LOVE"'));
assert.ok(dashboard.includes('lumielLegacyDisplay'));
console.log('LUMIEL office, 12 rooms, concise UI, council compatibility and customer routing checks passed');
