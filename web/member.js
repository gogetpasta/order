let me=null,ready=false,nonce='',busy=false,version=0
const dt=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Bangkok'})
async function api(op,args={}){
let r=await fetch('/api',{method:'POST',headers:{'x-pasta':'1','Content-Type':'application/json'},body:JSON.stringify({op,...args})})
if(!r.ok)throw Error('เชื่อมต่อระบบไม่ได้')
let x=await r.json()
if(x.expired){if(!args.staff){me=null;profile=null};home()}
if(x.error)throw Error(x.error)
return x}
function home(){version++;orders=[];tab(0);el('account').textContent=me?displayName():'เข้าสู่ระบบ';el('gear').hidden=false;el('tools').hidden=true;el('account').hidden=false;el('customerNav').hidden=false}
async function init(){
try{let x=await api('info');me=x.me;profile=x.profile;lineConfig=x.config;source.value=x.link;await loadMenu(x.link?'link':'sample');ready=true;home();await resumeLine()}
catch(e){el('notice').textContent='เชื่อมต่อไม่ได้ กรุณาโหลดหน้าใหม่';el('menu').replaceChildren()}}
function account(){if(!me)return chooseLogin()
show('สมาชิก '+esc(displayName()),'<p>สมัครเมื่อ '+dt(me.joined)+'<br>เข้าสู่ระบบล่าสุด '+dt(me.lastlogin)+'<br>เข้าสู่ระบบ '+me.visits+' ครั้ง</p><button class="wide" onclick="pop.close();historyPage()">ประวัติการสั่งอาหาร</button><button class="wide soft" onclick="editProfile()">ชื่อและเบอร์ติดต่อ</button><button class="wide soft" onclick="leave(false)">ออกจากระบบ</button>')}
async function gear(){try{let x=await api('info',{staff:true});auth(true,x.setup)}catch(e){alert(e.message)}}
function auth(staff,reg,after='history'){
let title=staff?(reg?'ตั้งรหัสร้านครั้งแรก':'เข้าสู่โหมดร้านค้า'):(reg?'สมัครสมาชิก':'เข้าสู่ระบบ')
show(title,'<form id="authForm">'+(staff?'<p>'+(reg?'เจ้าของร้านตั้งรหัสก่อนเปิดให้ผู้อื่นใช้งาน':'ยืนยันรหัสเพื่อจัดการคิวและเมนู')+'</p>':'<label>ชื่อผู้ใช้<input name="user" required minlength="3" maxlength="32" autocomplete="username" placeholder="ชื่อเล่นอย่างน้อย 3 ตัวอักษร"></label>')+'<label>รหัสผ่าน<input name="pass" required type="password" autocomplete="'+(reg?'new':'current')+'-password" minlength="8" maxlength="100" placeholder="อย่างน้อย 8 ตัวอักษร"></label>'+(reg?'<label>ยืนยันรหัสผ่าน<input name="again" required type="password" autocomplete="new-password"></label><small>ใช้รหัสเฉพาะสำหรับเว็บทดลองนี้ ยังไม่มีระบบกู้รหัสผ่าน</small>':'')+'<p id="err" role="alert"></p><button class="wide">'+title+'</button></form>'+(staff?'':'<button class="wide soft" id="swap">'+(reg?'มีบัญชีแล้ว เข้าสู่ระบบ':'ยังไม่มีบัญชี สมัครสมาชิก')+'</button>'))
if(staff&&reg)el('authForm').insertAdjacentHTML('afterbegin','<label>OWNER_SETUP_KEY<input name="setupKey" type="password" required autocomplete="off"></label>')
if(staff&&!reg)el('authForm').insertAdjacentHTML('afterbegin','<label>บัญชีพนักงาน<input name="user" autocomplete="username" placeholder="เจ้าของร้านเว้นว่างได้"></label>');if(!staff)el('swap').onclick=()=>auth(false,!reg,after)
el('authForm').onsubmit=async e=>{
e.preventDefault();let f=e.target,fd=new FormData(f),password=fd.get('pass'),msg=el('err')
if(reg&&password!==fd.get('again')){msg.textContent='รหัสผ่านทั้งสองช่องไม่ตรงกัน';return}
f.querySelector('button').disabled=true
try{await api(reg?'register':'login',{staff,setupKey:fd.get('setupKey'),name:fd.get('user'),password});pop.close()
if(staff){await staffTools();await refresh(2)}
else{let info=await api('info');me=info.me;profile=info.profile;home();if(after==='checkout')check();else historyPage()}}
catch(e){if(pop.open)msg.textContent=e.message;else alert(e.message)}
finally{f.querySelector('button').disabled=false}}}
async function leave(staff){try{await api('logout',{staff});pop.close();if(!staff){me=null;profile=null;rows=[];nonce='';forget();render()}home()}catch(e){alert(e.message)}}
async function historyPage(){await refresh(1)}
async function refresh(v,auto=false){
let ver=version
try{let x=await api('list',{staff:v===2});if(ver!==version)return
if(auto&&JSON.stringify(x.orders)===JSON.stringify(orders))return
orders=x.orders
if(auto){draw();return}
version++;tab(v);el('tools').hidden=v!==2;el('customerNav').hidden=v===2;el('account').hidden=v===2;el('gear').hidden=v===2}
catch(e){if(!auto)alert(e.message)}}
async function finish(){
if(busy)return
let customer=el('buyer').value.trim(),phone=el('phone').value.replace(/[ -]/g,'');if(!customer||!/^0[0-9]{8,9}$/.test(phone))return alert('กรุณาตรวจชื่อและเบอร์โทร')
if(!rows.length||+slot.value<Date.now()+lead()*60000-1000){pop.close();times();alert('กรุณาเลือกเวลารับอีกครั้ง');return}
busy=true
try{nonce=nonce||crypto.randomUUID()
let x=await api('create',{order:{customer,phone,nonce,start:+slot.value-(lead()-10)*60000,pick:+slot.value,items:rows.map(r=>[r.n,data[r.i][0],r.t,esc(r.m),r.unit,r.i,r.opts,r.id||''])}})
remember(customer,phone);orders=x.orders;nonce='';pop.close();rows=[];render();tab(1);receipt(x.createdId)}catch(e){alert(e.message)}finally{busy=false}}
async function act(id,next){
if(next===3&&!el('ok'+id).checked)return alert('โปรดยืนยันการตรวจยอดก่อน')
if(next===7&&!confirm('ปฏิเสธรายการนี้หรือไม่'))return
let ver=version
try{let x=await api('act',{staff:view===2,id,next});if(ver===version){orders=x.orders;draw()}}catch(e){alert(e.message)}}
async function storeMenu(sampleMode){
let link=sampleMode?'':source.value.trim()
await loadMenu(link?'link':'sample')
if(!sampleMode&&el('share').hidden)return
try{await api('menu',{staff:true,link});source.value=link;statusBox.textContent='บันทึกเมนูแล้ว'}catch(e){statusBox.textContent=e.message}}
setInterval(()=>{if(view&&!document.hidden)refresh(view,true)},10000)
init()
