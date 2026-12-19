let profile=null,lineConfig={},sdk
const displayName=()=>profile?.customer||(me.name.startsWith('line:')?'สมาชิก LINE':me.name)
function chooseLogin(){
show('สั่งพาสต้ากับเรา','<button class="wide" style="background:#008844" id="lineButton" '+(lineConfig.liffId?'':'disabled')+'>เข้าสู่ระบบด้วย LINE</button><p>'+(lineConfig.liffId?'เก็บประวัติการสั่งไว้ในบัญชี LINE':'ร้านยังไม่เปิดใช้ LINE Login')+'</p><button class="wide" onclick="pop.close();home()">สั่งต่อโดยไม่สมัครสมาชิก</button><p>ดูประวัติได้ในเบราว์เซอร์นี้จนกว่าจะล้างคุกกี้หรือคุกกี้หมดอายุ</p><button class="wide soft" onclick="auth(false,false)">ใช้ชื่อผู้ใช้และรหัสผ่าน</button>')
el('lineButton').onclick=()=>{sessionStorage.setItem('lineStart','1');sessionStorage.setItem('beforeLine',JSON.stringify({rows,slot:slot.value}));resumeLine()}}
async function resumeLine(){
if(!lineConfig.liffId||(!sessionStorage.getItem('lineStart')&&!location.search.includes('liff.state')))return
try{
if(el('lineButton'))el('lineButton').disabled=true
if(!sdk)sdk=new Promise((resolve,reject)=>{let s=document.createElement('script');s.src='https://static.line-scdn.net/liff/edge/2/sdk.js';s.onload=resolve;s.onerror=reject;document.head.append(s)})
await sdk
await liff.init({liffId:lineConfig.liffId})
if(!liff.isLoggedIn()){
if(sessionStorage.getItem('lineStart')==='redirect'||location.search.includes('error='))throw Error('ยกเลิกการเข้าสู่ระบบ')
sessionStorage.setItem('lineStart','redirect');liff.login({redirectUri:location.origin+'/'});return}
await api('line',{idToken:liff.getIDToken()})
let info=await api('info');me=info.me;profile=info.profile;pop.close();home()
if(!profile)editProfile()
}catch(e){sessionStorage.removeItem('lineStart');alert('ยังเข้าสู่ระบบ LINE ไม่สำเร็จ สั่งต่อแบบไม่สมัครได้');if(el('lineButton'))el('lineButton').disabled=false}
finally{
if(sessionStorage.getItem('lineStart')!=='redirect'||location.search||me){
let draft=JSON.parse(sessionStorage.getItem('beforeLine')||'null')
if(draft?.rows?.every(r=>data[r.i]&&data[r.i][0]===r.dish&&data[r.i][6].id===r.id&&!data[r.i][6].out)){rows=draft.rows;render();if([...slot.options].some(o=>o.value===draft.slot))slot.value=draft.slot}
sessionStorage.removeItem('beforeLine');sessionStorage.removeItem('lineStart');history.replaceState(null,'','/')}}
}
function editProfile(){
show('ข้อมูลผู้รับอาหาร','<form id="prof"><label>ชื่อผู้รับ<input name="customer" maxlength="60" required autocomplete="name"></label><label>เบอร์โทรศัพท์<input name="phone" type="tel" maxlength="16" required autocomplete="tel"></label><p>บันทึกไว้ในบัญชีเพื่อกรอกให้ครั้งถัดไป</p><button class="wide">บันทึกข้อมูล</button></form>')
let f=el('prof');f.customer.value=profile?.customer||'';f.phone.value=profile?.phone||''
f.onsubmit=async e=>{e.preventDefault();let x={customer:f.customer.value.trim(),phone:f.phone.value.replace(/[ -]/g,'')};try{await api('profile',x);profile=x;pop.close();home()}catch(e){alert(e.message)}}}
async function staffTools(){
let x=await api('info',{staff:true})
el('settings').hidden=!x.owner
let box=el('lineTools');box.replaceChildren()
if(!x.owner)return
box.innerHTML='<details><summary>ตั้งค่า LINE Login</summary><p>ใน LINE Developers ตั้ง Endpoint เป็น '+location.origin+'/ เลือก scope openid และ profile</p><form id="lineCfg"><label>LIFF ID<input required name="liffId" placeholder="1234567890-abcdefgh"></label><label>LINE Login Channel ID<input name="channel" required inputmode="numeric"></label><button>บันทึกการเชื่อมต่อ</button></form></details><details><summary>เพิ่มบัญชีพนักงาน</summary><form id="createStaff"><label>ชื่อผู้ใช้<input name="username" required pattern="[a-z0-9._\\-]{3,32}" placeholder="ภาษาอังกฤษตัวเล็ก 3–32 ตัว"></label><label>รหัสผ่าน<input type="password" autocomplete="new-password" name="password" required minlength="8"></label><button>สร้างบัญชี</button></form></details>'
let f=el('lineCfg');f.liffId.value=x.config.liffId||'';f.channel.value=x.config.channel||''
f.onsubmit=async e=>{e.preventDefault();let c={liffId:f.liffId.value.trim(),channel:f.channel.value.trim()};try{await api('configLine',{staff:true,...c});lineConfig=c;alert('บันทึกแล้ว กรุณาทดสอบเข้าสู่ระบบ LINE')}catch(e){alert(e.message)}}
el('createStaff').onsubmit=async e=>{e.preventDefault();let q=e.target;try{await api('newStaff',{staff:true,name:q.username.value.trim(),password:q.password.value});q.reset();alert('สร้างบัญชีแล้ว')}catch(e){alert(e.message)}}}
