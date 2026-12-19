let view=0,orders=[]
const desk=el('desk'),labels=['รอร้านยืนยันเวลารับ','รอชำระเงิน','รอพนักงานตรวจสอบสลิป','รับออเดอร์แล้ว','กำลังปรุงอาหาร','พร้อมรับที่ร้าน','รับอาหารแล้ว','ร้านไม่สามารถรับออเดอร์ได้','หมดเวลาชำระเงิน','กรุณาส่งหลักฐานใหม่']
const clock=t=>new Date(t).toLocaleTimeString('th-TH',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit'})
function tab(v){
view=v;document.querySelector('main').hidden=!!v;desk.hidden=!v;el('bag').hidden=!!v
document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',v===i))
visibility();draw();scrollTo(0,0)}
function card(o){
let {s,id,start,pick,sum}=o,k=view===2,btn=(v,t,alt=false)=>'<button class="'+(alt?'soft':'')+'" onclick="act('+id+','+v+')">'+t+'</button>'
let controls=''
if(k){
if(s===0)controls=btn(1,'ยืนยันเวลารับและขอชำระเงิน')+btn(7,'ปฏิเสธ',true)
if(s===2)controls='<div class="proof">แจ้งโอน • P'+id+'<br>฿'+sum+' · ส่ง '+clock(o.sent)+' น.<br>ตรวจสลิปใน LINE และเงินเข้าบัญชี</div><label><input id="ok'+id+'" type="checkbox"> ตรวจบัญชีร้าน ยอดเงิน และรายการซ้ำแล้ว</label>'+btn(3,'ยืนยันเงินเข้าและรับออเดอร์')+btn(9,'ขอหลักฐานใหม่',true)
if(s===3)controls=btn(4,'เริ่มปรุงอาหาร')
if(s===4)controls=btn(5,'อาหารพร้อมรับ')
if(s===5)controls=btn(6,'ส่งมอบแล้ว')
}else{
if(s===0)controls='<p>ยังไม่ต้องชำระเงิน รอพนักงานยืนยันเวลารับ</p>'
if(s===2)controls='<p>แจ้งโอนแล้ว รอร้านตรวจสอบ กรุณาอย่าโอนซ้ำ</p>'
controls+='<button onclick="receipt('+id+')">ดูใบสรุป'+(s===1?' / ชำระเงิน':'')+'</button>'
if(s===9)controls+='<p>ส่งสลิปใหม่ทาง LINE โดยไม่ต้องโอนซ้ำ</p>'+btn(2,'ส่งสลิปใหม่แล้ว')
if(s===8)controls+='<p>หากโอนแล้ว โปรดติดต่อร้านก่อนสั่งใหม่</p>'
}
return '<div class="order"><small>'+(k?(o.customer?esc(o.customer)+' • '+o.phone:'สมาชิก')+' · ':'')+dt(o.created)+'</small><div class="line"><h2>#P'+String(id).padStart(3,'0')+'</h2><b>฿'+sum+'</b></div><b>นัดรับ '+new Date(pick).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' น.</b><div class="state '+(s>=3&&s<=6?'done':'')+'">'+labels[s]+'</div>'+(s===1?'<p id="timer'+id+'"></p>':'')+(k&&s<6?'<p id="due'+id+'">ควรเริ่ม '+clock(start)+' น.</p>':'')+o.items.map(([n,a,t,m,u])=>'<div class="item"><b>'+n+' × '+a+'</b><br><small>'+t+(m?' • '+m:'')+'</small></div>').join('')+controls+'</div>'}
function draw(){
if(!view)return
let list=view===2?orders.filter(o=>o.s<6||o.s===9).sort((a,b)=>a.start-b.start):orders
desk.innerHTML='<h2>'+(view===2?'คิวครัว • เรียงตามเวลาเริ่มปรุง':'ออเดอร์ของฉัน')+'</h2><p>' + (view===2?'อัปเดตคิวทุก 10 วินาที':(me?esc(displayName()):'ผู้สั่งบนเครื่องนี้')+' · ประวัติ '+orders.length+' ออเดอร์') + '</p><div class="board">'+(list.map(card).join('')||'ยังไม่มีรายการ')+'</div>';tick()}
function tick(){
let changed=false
for(let o of orders){
if(o.s===1&&Date.now()>=o.end){o.s=8;changed=true}
let timer=el('timer'+o.id),due=el('due'+o.id)
if(timer){let t=Math.ceil((o.end-Date.now())/1000);timer.textContent='เวลาชำระที่เหลือ '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
if(due&&o.s===3&&o.start<=Date.now()){due.className='state due';due.textContent='ถึงเวลาเริ่มปรุง • '+clock(o.start)+' น.'}}
if(changed){draw()}}
tab(0);setInterval(tick,1000)
