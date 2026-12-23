let me=null,ready=false,nonce='',busy=false,version=0
const dt=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Bangkok'})
let settingsGrant=''
async function api(op,args={}){
if(args.staff&&['saveHours','menu','configLine','newStaff'].includes(op))args.grant=settingsGrant
let r=await fetch('/api',{method:'POST',headers:{'x-pasta':'1','Content-Type':'application/json'},body:JSON.stringify({op,...args})})
if(!r.ok)throw Error('เชื่อมต่อระบบไม่ได้')
let x=await r.json()
if(x.expired){if(args.staff&&view===2)alert('หมดเวลาเข้าสู่ระบบร้านค้า กรุณาเข้าสู่ระบบอีกครั้ง');if(!args.staff){me=null;profile=null};home()}
if(x.error)throw Error(x.error)
return x}
function home(){kitchen.reset();version++;orders=[];tab(0);el('account').textContent=me?displayName():'เข้าสู่ระบบ';el('gear').hidden=false;el('tools').hidden=true;el('account').hidden=false;el('customerNav').hidden=false}
async function init(){
try{let x=await api('info');shopHours=x.hours;times();me=x.me;profile=x.profile;lineConfig=x.config;source.value=x.link;await loadMenu(x.link?'link':'sample');ready=true;home();await resumeLine()}
catch(e){el('notice').textContent='เชื่อมต่อไม่ได้ กรุณาโหลดหน้าใหม่';el('menu').replaceChildren()}}
function account(){if(!me)return chooseLogin()
show('สมาชิก '+esc(displayName()),'<p>สมัครเมื่อ '+dt(me.joined)+'<br>เข้าสู่ระบบล่าสุด '+dt(me.lastlogin)+'<br>เข้าสู่ระบบ '+me.visits+' ครั้ง</p><button class="wide" onclick="pop.close();historyPage()">ประวัติการสั่งอาหาร</button><button class="wide soft" onclick="editProfile()">ชื่อและเบอร์ติดต่อ</button><button class="wide soft" onclick="leave(false)">ออกจากระบบ</button>')}
async function gear(){
const button=el('gear')
if(button.disabled)return
button.disabled=true
kitchen.prepareSound()
try{
 let x=await api('info',{staff:true})
 if(x.me){await staffTools();await refresh(2)}
 else auth(true,x.setup)
}catch(e){alert(e.message)}finally{button.disabled=false}
}
function auth(staff,reg,after='history'){
let title=staff?(reg?'ตั้งรหัสร้านครั้งแรก':'เข้าสู่โหมดร้านค้า'):(reg?'สมัครสมาชิก':'เข้าสู่ระบบ')
show(title,'<form id="authForm">'+(staff?'<p>'+(reg?'เจ้าของร้านตั้งรหัสก่อนเปิดให้ผู้อื่นใช้งาน':'ยืนยันรหัสเพื่อจัดการคิวและเมนู')+'</p>':'<label>ชื่อผู้ใช้<input name="user" required minlength="3" maxlength="32" autocomplete="username" placeholder="ชื่อเล่นอย่างน้อย 3 ตัวอักษร"></label>')+'<label>รหัสผ่าน<input name="pass" required type="password" autocomplete="'+(reg?'new':'current')+'-password" minlength="8" maxlength="100" placeholder="อย่างน้อย 8 ตัวอักษร"></label>'+(reg?'<label>ยืนยันรหัสผ่าน<input name="again" required type="password" autocomplete="new-password"></label><small>ใช้รหัสเฉพาะสำหรับเว็บทดลองนี้ ยังไม่มีระบบกู้รหัสผ่าน</small>':'')+'<p id="err" role="alert"></p><button class="wide">'+title+'</button></form>'+(staff?'':'<button class="wide soft" id="swap">'+(reg?'มีบัญชีแล้ว เข้าสู่ระบบ':'ยังไม่มีบัญชี สมัครสมาชิก')+'</button>'))
if(staff&&reg)el('authForm').insertAdjacentHTML('afterbegin','<label>OWNER_SETUP_KEY<input name="setupKey" type="password" required autocomplete="off"></label>')
if(staff&&!reg)el('err').insertAdjacentHTML('beforebegin','<label class="rememberStaff"><input type="checkbox" name="remember"><span>Remember Me<small>จดจำการเข้าสู่ระบบ 30 วันบนเครื่องที่ไว้ใจได้</small></span></label>');
if(staff&&!reg)el('authForm').insertAdjacentHTML('afterbegin','<label>บัญชีพนักงาน<input name="user" autocomplete="username" placeholder="เจ้าของร้านเว้นว่างได้"></label>');if(!staff)el('swap').onclick=()=>auth(false,!reg,after)
el('authForm').onsubmit=async e=>{
e.preventDefault();let f=e.target,fd=new FormData(f),password=fd.get('pass'),msg=el('err')
if(reg&&password!==fd.get('again')){msg.textContent='รหัสผ่านทั้งสองช่องไม่ตรงกัน';return}
f.querySelector('button').disabled=true
if(staff)kitchen.prepareSound()
try{await api(reg?'register':'login',{staff,setupKey:fd.get('setupKey'),name:fd.get('user'),password,remember:staff&&!reg&&fd.has('remember')});f.elements.pass.value='';pop.close()
if(staff){await staffTools();await refresh(2)}
else{let info=await api('info');me=info.me;profile=info.profile;home();if(after==='checkout')check();else historyPage()}}
catch(e){if(pop.open)msg.textContent=e.message;else alert(e.message)}
finally{f.querySelector('button').disabled=false}}}
async function leave(staff){try{await api('logout',{staff});pop.close();if(!staff){me=null;profile=null;rows=[];nonce='';forget();render()}home()}catch(e){alert(e.message)}}
async function historyPage(){await refresh(1)}
async function refresh(v,auto=false){
let ver=version
try{let x=await api('list',{staff:v===2});if(ver!==version)return
if(auto&&v===2){kitchen.ok()}
if(auto&&JSON.stringify(x.orders)===JSON.stringify(orders)){if(v===2&&desk.dataset.day!==thaiDay(Date.now()))draw();return}
orders=x.orders
if(auto){draw();if(v===2){kitchen.update();kitchen.reportIfOpen()}return}
version++;tab(v);el('tools').hidden=v!==2;el('customerNav').hidden=v===2;el('account').hidden=v===2;el('gear').hidden=v===2;if(v===2)kitchen.update(true)}
catch(e){if(!auto)alert(e.message);else if(v===2)kitchen.error()}}
async function finish(){
if(busy)return
let customer=el('buyer').value.trim(),phone=el('phone').value.replace(/[ -]/g,'');if(!customer||!/^0[0-9]{8,9}$/.test(phone))return alert('กรุณาตรวจชื่อและเบอร์โทร')
if(!rows.length||+slot.value!==Number(el("checkout").dataset.pick)||+slot.value<Date.now()+300000){pop.close();times();alert('กรุณาเลือกเวลารับอีกครั้ง');return}
busy=true
try{nonce=nonce||crypto.randomUUID()
let x=await api('create',{order:{customer,phone,nonce,pick:+slot.value,items:rows.map(r=>[r.n,data[r.i][0],r.t,esc(r.m),r.unit,r.i,r.opts,r.id||''])}})
remember(customer,phone);orders=x.orders;nonce='';pop.close();rows=[];render();tab(1);receipt(x.createdId)}catch(e){alert(e.message);pop.close();setTimeout(syncHours,0)}finally{busy=false}}
async function act(id,next){
if(next===3&&!el('ok'+id)?.checked)return alert('โปรดยืนยันการตรวจยอดก่อน')
if(next===7&&!confirm('ปฏิเสธรายการนี้หรือไม่'))return
let ver=version
try{let x=await api('act',{staff:view===2,id,next,checked:next===3,expectedCreated:orders.find(o=>o.id===id)?.created});if(ver===version){version++;orders=x.orders;draw();if(view===2)kitchen.update();return true}}catch(e){alert(e.message);return false}}
async function storeMenu(sampleMode){
let link=sampleMode?'':source.value.trim()
await loadMenu(link?'link':'sample')
if(!sampleMode&&el('share').hidden)return
try{await api('menu',{staff:true,link});source.value=link;statusBox.textContent='บันทึกเมนูแล้ว'}catch(e){statusBox.textContent=e.message}}
const kitchen=(()=>{
 const host=el('tools'),prefs=document.createElement('div')
 prefs.append(el('lineTools'),el('settings'))
 host.insertAdjacentHTML('beforeend',`<style>
 body.quiet17{background:#ed001c;min-height:100vh}
 body.quiet17 header,body.quiet17 #tools{background:#fff;border-radius:16px;padding:14px}
 body.quiet17 #desk{color:#fff;font-weight:bold}
 body.quiet17 #desk .order{color:#31233e;font-weight:normal}
 #warning17{background:#a50016;color:white;padding:16px;border-radius:12px;font-weight:800;text-align:center;line-height:1.55}
 #tools .row12{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:14px 0}
 #tools button{font-size:15px;padding:10px 15px}
 #tools .row12 input{width:auto;max-width:100%}
 #tools .chosen{background:#674578;color:white}
 #tools .metric{padding:20px;border-radius:18px;background:white;border:1px solid #e2dfeb}
 #tools .metric b{display:block;font-size:30px;color:#674578;margin-top:6px}
 #tools .metric:first-child{background:#482f59;color:white}
 #tools .metric:first-child b{color:#ffc77a}
 #tools .archive{background:white;border-radius:14px;margin:10px 0;padding:0 16px;overflow-wrap:anywhere}
 #tools .archive summary{line-height:1.7}
 #tools .archive div{padding-bottom:14px}
 #tools #event12{color:#954107;font-weight:bold}
 #tools #gear13{margin-left:auto;font-size:18px;background:transparent;color:#705f7c;padding:3px;width:36px;height:36px}
 #tools #gear13:hover,#tools #gear13.chosen{background:#eae4ef}
 #tools .actions13{justify-content:flex-end}
 #tools #live12{margin-right:auto}
 #bad13{color:#a32132}
 @media(max-width:580px){#tools .tab12{gap:3px}#tools .tab12 button{padding:9px 7px;font-size:13px}#tools #live12{width:100%}}
 #tools .tab12{border-bottom:1px solid #dfdbe6;padding-bottom:12px}
 </style><div class="row12 tab12" id="tabs12"></div>
 <div class="row12 actions13"><small id="live12" role="status"></small><button id="sound12" class="soft">เปิดเสียงแจ้งเตือน</button><button class="soft" id="reload12">รีเฟรช</button></div>
 <div hidden role="alert" id="warning17"></div><div id="event12" aria-live="polite"></div>
 <div id="report12" hidden><div class="row12"><label>วันที่สั่ง <input type="date" id="day12"></label><button id="today12" class="soft">วันนี้</button></div><div id="result12"></div></div>`)
 prefs.insertAdjacentHTML('afterbegin','<p id="sheet13"></p>')
 prefs.hidden=true
 prefs.insertAdjacentHTML('afterbegin',`<form class="order" id="hours14" style="margin:14px 0">
 <h2>เวลาเปิด–ปิดร้าน</h2>
 <label><input style="width:auto" type="checkbox" id="accept14"> เปิดรับออเดอร์ รวมถึงสั่งล่วงหน้าก่อนร้านเปิด</label>
 <fieldset style="min-width:0;margin:16px 0;border:1px solid #d6c9df;border-radius:14px;padding:12px">
 <legend style="font-weight:700;color:#674578">วันเปิดทำการประจำสัปดาห์</legend>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px">
 ${['จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'].map((day,i)=>`<label style="display:flex;align-items:center;gap:8px;padding:10px 8px;background:#f5f1f8;border-radius:10px;cursor:pointer"><input type="checkbox" id="weekday${(i+1)%7}" style="width:20px;height:20px;margin:0;accent-color:#674578">${day}</label>`).join('')}
 </div>
 <small>ติ๊กวันที่รับอาหารได้ มีผลทุกสัปดาห์ วันหยุดยังสั่งล่วงหน้ารับวันพรุ่งนี้ได้หากร้านเปิด ออเดอร์เดิมยังอยู่ในคิว</small>
 </fieldset>
 <p><label><input style="width:auto" type="checkbox" id="all14"> เปิด 24 ชั่วโมง</label></p>
 <div class="row12"><label>เปิด <input type="time" required id="open14"></label>
 <label>ปิด <input type="time" required id="close14"></label></div>
 <p>เริ่มนัดรับหลังเปิดร้าน 15 นาที ระหว่างวันมีรอบด่วนประมาณ 7 นาที ใช้เวลาไทยในวันที่เลือก • ถ้าเวลาปิดเร็วกว่าเวลาเปิด ร้านจะปิดวันถัดไป</p>
 <p>เอาเครื่องหมายเปิดรับออเดอร์ออกเพื่อพักรับชั่วคราว ออเดอร์เดิมยังดำเนินการต่อได้</p>
 <button>บันทึกเวลาร้าน</button> <span role="status" id="result14"></span></form>`)
 host.append(prefs)
 function populate(h){
   for(let i=0;i<7;i++)el('weekday'+i).checked=h.weekdays?.[i]!==false
   el('accept14').checked=h.enabled;el('all14').checked=h.allDay
   el('open14').value=h.open;el('close14').value=h.close
   el('all14').onchange();el('result14').textContent=''
 }
 el('all14').onchange=()=>{el('open14').disabled=el('close14').disabled=el('all14').checked}
 el('hours14').onsubmit=async e=>{
   e.preventDefault()
   const button=e.target.querySelector('button'),status=el('result14')
   button.disabled=true;status.textContent='กำลังบันทึก…'
   try{
     const x=await api('saveHours',{staff:true,hours:{weekdays:Array.from({length:7},(_,i)=>el('weekday'+i).checked),enabled:el('accept14').checked,allDay:el('all14').checked,open:el('open14').value,close:el('close14').value}})
     if(!x.hours)throw Error('กรุณาอัปเดต api.mjs')
     shopHours=x.hours;times();status.textContent='บันทึกแล้ว · '+el('availability').textContent
   }catch(e){status.textContent=e.message}finally{button.disabled=false}
 }
 let page=0,seq=0,ctx,on=false,previous=new Map(),follow=true
 const day=el('day12'),out=el('result12'),sound=el('sound12'),live=el('live12')
 const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10)
 const money=n=>'฿'+n.toLocaleString('th-TH',{maximumFractionDigits:2})
 const number=id=>'#P'+String(id).padStart(3,'0')
 const tabs=['คิวครัว','ประวัติออเดอร์','ยอดขาย','⚙︎'].map((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>select(i);el('tabs12').append(b);return b
 })
 tabs[3].id='gear13'
 tabs[3].title='ตั้งค่าเฉพาะเจ้าของร้าน'
 tabs[3].setAttribute('aria-label',tabs[3].title)
 tabs[3].onclick=()=>{
   if(page===3){select(0);return}
   show('ยืนยันเจ้าของร้าน',`<form id="verify13"><label>รหัสผ่านเจ้าของร้าน<input type="password" required maxlength="100" autocomplete="off"></label><p role="alert" id="bad13"></p><button class="wide">เข้าตั้งค่า</button></form>`)
   const f=el('verify13'),field=f.querySelector('input'),submit=f.querySelector('button')
   field.focus()
   f.onsubmit=async e=>{
     e.preventDefault()
     if(submit.disabled)return
     submit.disabled=true
     try{
       const x=await api('unlockSettings',{staff:true,password:field.value})
       if(view!==2||!pop.open||!f.isConnected||!x.grant)return
       field.value='';pop.close()
       settingsGrant=x.grant;populate(x.hours)
       el('sheet13').textContent='การส่งข้อมูลสมาชิกไป Google Sheets • '+(x.sheetsConfigured?'ตั้งค่าตัวแปรแล้ว โปรดตรวจแถวล่าสุดในชีตเพื่อยืนยันการรับข้อมูล':'ยังตั้งค่าไม่ครบ')+' · ล็อกอัตโนมัติใน 5 นาที'
       select(3)
       lockTimer=setTimeout(()=>{if(page===3)select(0)},300000)
     }catch(err){el('bad13').textContent=err.message;field.value=''}
     finally{submit.disabled=false}
   }
 }
 let lockTimer
 function lock(){
   clearTimeout(lockTimer)
   const grant=settingsGrant;settingsGrant=''
   prefs.hidden=true
   prefs.querySelectorAll('details').forEach(d=>d.open=false)
   el('createStaff')?.reset()
   el('sheet13').textContent=''
   if(grant)api('lockSettings',{staff:true,grant}).catch(()=>{})
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&page===3)select(0)})
 function select(i){
   if(i===3&&!settingsGrant)return
   if(page===3&&i!==3)lock()
   page=i;displaySound();seq++;desk.hidden=i!==0;prefs.hidden=i!==3;el('report12').hidden=i!==1&&i!==2
   tabs.forEach((b,j)=>b.className=i===j?'chosen':'soft')
   if(i===1||i===2)report()
 }
 async function report(before=Number.MAX_SAFE_INTEGER){
   const token=++seq,hist=page===1,first=before===Number.MAX_SAFE_INTEGER
   if(follow)day.value=today()
   if(first)out.textContent='กำลังโหลด…'
   try{
     const x=await api('report',{staff:true,day:day.value,...(hist?{before}:{})})
     if(token!==seq||view!==2)return
     if(!hist){
       const {total,bills}=x.sales
       out.innerHTML='<h2>ยอดขาย · '+esc(day.value)+'</h2><div class="board">'+
       [['ยอดขาย',money(total)],['ส่งมอบแล้ว',bills+' บิล'],['เฉลี่ยต่อบิล',money(bills?total/bills:0)]].map(([a,b])=>'<div class="metric">'+a+'<b>'+b+'</b></div>').join('')+'</div><p>เฉพาะบิลที่ส่งมอบแล้ว แยกตามวันที่สั่ง (เวลาไทย) รวมบิลทดสอบที่ส่งมอบแล้ว</p>'
       if(!tabs[3].hidden){
         const b=document.createElement('button'),date=day.value
         b.textContent='ส่งออกยอดขายรายวัน PDF';b.onclick=()=>export15(date,b);out.append(b)
       }
       return
     }
     if(first)out.innerHTML='<h2>ประวัติออเดอร์</h2>'
     el('more12')?.remove()
     for(const o of x.history){
       const d=document.createElement('details');d.className='archive'
       const title=document.createElement('summary')
       title.textContent=[number(o.dailyNo??o.id),clock(o.created)+' น.',o.customer,money(o.sum),labels[o.s]].join('  ·  ')
       d.append(title)
       for(const line of [...(o.s===10?['เหตุผล • '+o.cancelReason,'ยกเลิกโดย '+o.cancelBy+' · '+dt(o.cancelAt),'สถานะก่อนยกเลิก • '+labels[o.cancelFrom],'หากมีเงินโอนเข้า ให้ตรวจสอบการคืนเงินแยกต่างหาก']:[]),'นัดรับ '+dt(o.pick),...o.items.map(([n,a,t])=>n+' × '+a+' '+t)]){
         const p=document.createElement('div');p.textContent=line;d.append(p)
       }
       if(o.s===8){
         const button=document.createElement('button')
         button.textContent='ตรวจยอดเงินเข้าและรับออเดอร์ที่หมดเวลา'
         button.onclick=async()=>{
           if(!confirm(number(o.dailyNo??o.id)+' · '+money(o.sum)+' · นัดรับ '+dt(o.pick)+'\nยืนยันว่าตรวจเงินเข้าจริง สลิปไม่ซ้ำ และตกลงเวลารับกับลูกค้าแล้ว ต้องการนำกลับเข้าคิวหรือไม่?'))return
           button.disabled=true
           try{
             const v=version
             const x=await api('act',{staff:true,id:o.id,next:3,checked:true,late:true,expectedCreated:o.created})
             if(view!==2||v!==version)return
             version++;orders=x.orders;draw();update();select(0)
           }catch(e){alert(e.message);button.disabled=false}
         }
         d.append(button)
       }
       out.append(d)
     }
     if(!x.history.length&&first)out.append('ไม่มีรายการย้อนหลังในวันนี้')
     if(x.more){
       const b=document.createElement('button');b.id='more12';b.textContent='ดูรายการก่อนหน้า'
       b.onclick=()=>{b.disabled=true;report(x.history.at(-1).id)};out.append(b)
     }
   }catch(e){if(token===seq)out.textContent='โหลดรายงานไม่ได้ กรุณากดรีเฟรช'}
 }
 day.onchange=()=>{follow=false;report()}
 el('today12').onclick=()=>{follow=true;report()}
 el('reload12').onclick=()=>{refresh(2,true);if(page===1||page===2)report()}
 function play(types){
   if(!on||!ctx)return
   let t=ctx.currentTime
   for(const k of types){
     for(const hz of [[660,880],[1046,1318,1568],[880,587,880,587]][k]){
       const osc=ctx.createOscillator(),gain=ctx.createGain()
       osc.frequency.value=hz;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.18,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.27)
       osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.28);t+=.19
     }
     t+=.24
   }
 }
 let wanted=false,active=false
 const warning=el('warning17')
 function displaySound(){
   on=active&&wanted&&ctx?.state==='running'
   const muted=active&&view===2&&!on
   document.body.classList.toggle('quiet17',muted&&page===0)
   warning.hidden=!muted
   warning.textContent=muted?(wanted?'⚠ ยังเล่นเสียงไม่ได้ • กด “เปิดเสียงแจ้งเตือน” เพื่อเริ่มใช้งาน':'⚠ ปิดเสียงแจ้งเตือนอยู่ • กรุณาเฝ้าหน้าจอเพื่อไม่ให้พลาดออเดอร์และการแจ้งโอน'):''
   sound.textContent=on?'ปิดเสียงแจ้งเตือน':'เปิดเสียงแจ้งเตือน'
 }
 function prepareSound(){
   wanted=true
   try{
     if(!ctx||ctx.state==='closed'){
       ctx=new (window.AudioContext||window.webkitAudioContext)()
       ctx.onstatechange=displaySound
     }
     if(ctx.state!=='running')Promise.resolve(ctx.resume()).then(displaySound,displaySound)
   }catch{}
   displaySound()
 }
 function stopSound(){
   wanted=false;nextRing24=0
   const old=ctx;ctx=null
   if(old){old.onstatechange=null;try{old.close().catch(()=>{})}catch{}}
   displaySound()
 }
 sound.onclick=()=>{
   if(view!==2)return
   if(on){stopSound();return}
   prepareSound()
   const current=ctx
   if(on){play([0]);paymentReminder(true)}
   else if(current)current.onstatechange=()=>{
     displaySound()
     if(on&&current===ctx){current.onstatechange=displaySound;play([0]);paymentReminder(true)}
   }
 }
 let nextRing24=0
 function paymentReminder(justPlayed=false){
   const now=Date.now()
   if(view!==2||!active||!on){nextRing24=0;return}
   const pending=orders.filter(o=>o.s===2||o.s===9||o.s===1)
   if(!pending.length){nextRing24=0;return}
   if(justPlayed){nextRing24=now+10000;return}
   if(document.hidden||now<nextRing24)return
   play([pending.some(o=>o.s===2)?1:0])
   nextRing24=now+10000
 }
 function update(initial=false){
   if(initial){
     active=true
     if(!wanted)prepareSound()
     previous.clear();follow=true;day.value=today();select(0)
     tabs[3].hidden=el('settings').hidden;el('event12').textContent=''
   }
   live.textContent='อัปเดตล่าสุด '+clock(Date.now())+' น. · ทุก 10 วินาที'
   const types=new Set(),messages=[],now=new Map()
   for(const o of orders){
     const key=o.s+'/'+o.sent
     if(!initial&&!previous.has(o.id)&&[0,1].includes(o.s)){types.add(0);messages.push('ออเดอร์ใหม่ '+number(o.dailyNo??o.id))}
     if(o.s===2&&previous.get(o.id)!==key){types.add(1);messages.push('รอตรวจสลิป '+number(o.dailyNo??o.id))}
     now.set(o.id,key)
   }
   previous=now
   tabs[0].textContent='คิวครัว ('+orders.filter(o=>o.s<6||o.s===9).length+')'
   if(messages.length)el('event12').textContent=messages.join(' · ')
   else if(!initial)el('event12').textContent=''
   play(types);paymentReminder(types.size>0)
 }
 setInterval(()=>{if(view===2){paymentReminder();if(follow&&page>0&&page<3&&day.value!==today())report()}},1000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view===2)refresh(2,true)})
 return {prepareSound,update,reportIfOpen(){if(page===1||page===2)report()},
   reset(){lock();page=0;seq++;active=false;stopSound();out.replaceChildren();previous.clear()},
   ok(){live.textContent='อัปเดตล่าสุด '+clock(Date.now())+' น. · ทุก 10 วินาที'},
   error(){live.textContent='อัปเดตคิวไม่ได้ • กรุณาตรวจอินเทอร์เน็ตแล้วกดรีเฟรช'}}
})()

setInterval(()=>{if(view&&!document.hidden)refresh(view,true)},10000)
init()
async function syncHours(){
 if(!ready||view!==0||document.hidden||busy)return
 try{
   const x=await api('hours')
   if(view!==0||busy||!x.hours)return
   shopHours=x.hours
   if(!el('checkout')||!pop.open)times()
 }catch{}
}
setInterval(syncHours,60000)
document.addEventListener('visibilitychange',syncHours)
