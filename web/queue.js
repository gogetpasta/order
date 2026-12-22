let view=0,orders=[]
const desk=el('desk'),labels=['รอร้านยืนยันเวลารับ','รอชำระเงิน','รอพนักงานตรวจสอบสลิป','รับออเดอร์แล้ว','กำลังปรุงอาหาร','พร้อมรับที่ร้าน','รับอาหารแล้ว','ร้านไม่สามารถรับออเดอร์ได้','หมดเวลาชำระเงิน','กรุณาส่งหลักฐานใหม่','ยกเลิกโดยร้านค้า']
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
if([1,2,9].includes(s))controls='<div class="proof">'+(s===2?'ลูกค้าแจ้งโอน '+clock(o.sent)+' น.':'ตรวจสลิปใน LINE ได้ทันที')+'<br>ตรวจเงินเข้าบัญชี ฿'+sum+' • '+code(o)+'</div><label><input type="checkbox" id="ok'+id+'"> ตรวจเงินเข้า ยอดเงิน และสลิปซ้ำแล้ว</label>'+btn(3,'ยืนยันเงินเข้าและรับออเดอร์')+(s===2?btn(9,'ขอหลักฐานใหม่',true):'')
if(s===3)controls=btn(4,'เริ่มปรุงอาหาร')
if(s===4)controls=btn(5,'อาหารพร้อมรับ')
if(s===5)controls=btn(6,'ส่งมอบแล้ว')
if([0,1,2,3,4,5,9].includes(s))controls+='<button class="soft" style="background:#fff2ef;color:#982c24;margin-top:12px" onclick="cancel15('+id+')">ยกเลิกออเดอร์</button>'
}else{
if(s===0)controls='<p>ยังไม่ต้องชำระเงิน รอพนักงานยืนยันเวลารับ</p>'
if(s===2)controls='<p>แจ้งโอนแล้ว รอร้านตรวจสอบ กรุณาอย่าโอนซ้ำ</p>'
controls+='<button onclick="receipt('+id+')">ดูใบสรุป'+(s===1?' / ชำระเงิน':'')+'</button>'
if(s===9)controls+='<p>ส่งสลิปใหม่ทาง LINE โดยไม่ต้องโอนซ้ำ</p>'+btn(2,'ส่งสลิปใหม่แล้ว')
if(s===8)controls+='<p>หากโอนแล้ว โปรดติดต่อร้านก่อนสั่งใหม่</p>'
}
const today=k&&Math.floor((pick+25200000)/86400000)===Math.floor((Date.now()+25200000)/86400000)
const size='font-size:clamp(26px,2.3vw,34px);font-weight:800;line-height:1.3'
const contact=k?'<div style="font-size:22px;font-weight:800;line-height:1.35;color:#31233e">'+esc(o.customer||'สมาชิก')+' <span style="white-space:nowrap;color:#674578">'+esc(o.phone||'')+'</span></div>':''
const when=new Date(pick).toLocaleString('th-TH',{timeZone:'Asia/Bangkok',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const pickup=today?'<div style="background:#382343;color:#ffe358;border-radius:13px;padding:10px 12px;margin:6px 0;'+size+'"><div style="font-size:17px">นัดรับวันนี้ · '+when.split(' ').slice(0,2).join(' ')+'</div>'+clock(pick)+' น.</div>':'<b>นัดรับ '+when+' น.</b>'
return '<div class="order">'+contact+'<small>สั่งเมื่อ '+dt(o.created)+'</small><div class="line"><h2 style="'+(k?size:'')+'">#P'+String(o.dailyNo??id).padStart(3,'0')+'</h2><b>฿'+sum+'</b></div>'+pickup+'<div class="state '+(s>=3&&s<=6?'done':'')+'">'+(k&&s===1?'รอตรวจยอดเงินเข้า':labels[s])+'</div>'+(k&&s<6?'<p id="due'+id+'">ควรเริ่ม '+dt(start)+' น.</p>':'')+o.items.map(([n,a,t,m,u])=>k?'<div class="dish19"><b>'+n+' × '+a+'</b>'+(t?'<div class="opts19">'+t+'</div>':'')+(m?'<div class="note19">หมายเหตุ · '+m+'</div>':'')+'</div>':'<div class="item"><b>'+n+' × '+a+'</b><br><small>'+t+(m?' • '+m:'')+'</small></div>').join('')+controls+'</div>'}
function draw(){
if(view===1&&pop.open&&pop.dataset.active15){
 const x=orders.find(o=>String(o.id)===pop.dataset.active15)
 if(x&&[3,4,5,6].includes(x.s)&&(el('pay')||el('track14')||el('skip'))){
   delete pop.dataset.active15
   show(code(x),'<h2>'+labels[x.s]+'</h2><p>ร้านยืนยันยอดเงินแล้ว กรุณาอย่าโอนซ้ำ</p><button class="wide" onclick="pop.close()">ดูสถานะออเดอร์</button>')
 }
 if(x?.s===10){
   delete pop.dataset.active15
   show('ร้านยกเลิกออเดอร์ '+code(x),'<p>'+esc(x.cancelReason||'')+'</p><p>กรุณาอย่าโอนเงิน หากโอนแล้วให้ติดต่อร้านพร้อมสลิป</p>'+chat14)
 }
}
if(!view)return
let list=view===2?orders.filter(o=>o.s<6||o.s===9).sort((a,b)=>a.start-b.start):orders
desk.innerHTML='<h2>'+(view===2?'คิวครัว • เรียงตามเวลาเริ่มปรุง':'ออเดอร์ของฉัน')+'</h2><p>' + (view===2?'อัปเดตคิวทุก 10 วินาที':(me?esc(displayName()):'ผู้สั่งบนเครื่องนี้')+' · ประวัติ '+orders.length+' ออเดอร์') + '</p><div class="board">'+(list.map(card).join('')||'ยังไม่มีรายการ')+'</div>';tick()}
function tick(){
for(let o of orders){
let due=el('due'+o.id)
if(due&&o.s===3&&o.start<=Date.now()){due.className='state due';due.textContent='ถึงเวลาเริ่มปรุง • '+clock(o.start)+' น.'}}
}
tab(0);setInterval(tick,1000)

async function cancel15(id){
 const o=orders.find(x=>x.id===id)
 if(view!==2||!o||![0,1,2,3,4,5,9].includes(o.s))return
 const expected=o.s
 show('ยกเลิกออเดอร์ '+code(o),`<form id="cancel15">
 <p><b>${esc(o.customer||'ลูกค้า')} · ฿${o.sum}</b><br>${labels[expected]} · นัดรับ ${dt(o.pick)}</p>
 <label>เหตุผลที่ลูกค้าจะเห็น<textarea maxlength="160" required rows="3" style="display:block;width:100%;padding:12px;font:inherit;border:1px solid #ddd;border-radius:12px" placeholder="เช่น วัตถุดิบหมด" name="reason"></textarea></label>
 <p style="color:#962e28">ยกเลิกแล้วจะนำกลับเข้าคิวไม่ได้ ระบบไม่คืนเงินอัตโนมัติ หากลูกค้าโอนแล้ว กรุณาตรวจยอดและติดต่อคืนเงินทาง LINE</p>
 ${[2,3,4,5,9].includes(expected)?'<label><input type="checkbox" style="width:auto" required> ตรวจสอบสถานะเงินโอนแล้ว</label>':''}
 <p id="cancelError15" role="alert"></p>
 <button class="wide" style="background:#9f302c">ยืนยันยกเลิก ${code(o)}</button>
 <button type="button" class="wide soft" onclick="pop.close()">กลับไปคิวครัว</button></form>`)
 pop.scrollTop=0
 const f=el('cancel15'),b=f.querySelector('button'),msg=el('cancelError15')
 f.onsubmit=async e=>{
   e.preventDefault()
   if(b.disabled||view!==2)return
   const reason=f.elements.reason.value.trim()
   if(!reason){msg.textContent='กรุณาระบุเหตุผล';return}
   b.disabled=true
   const ver=version
   try{
     const result=await api('cancelOrder',{staff:true,id,expected,reason})
     if(view!==2||ver!==version)return
     if(result.orders.some(r=>r.id===id))throw Error('ยังยกเลิกไม่สำเร็จ ตรวจสอบการอัปเดต api.mjs')
     version++;orders=result.orders;draw();kitchen.update();kitchen.reportIfOpen()
     if(f.isConnected)pop.close()
     el('event12').textContent='ยกเลิก '+code(o)+' แล้ว · ดูรายละเอียดในประวัติออเดอร์'
   }catch(e){msg.textContent=e.message;b.disabled=false}
 }
}
async function export15(day,b){
 b.disabled=true;b.textContent='กำลังสร้าง PDF…'
 try{
   const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','x-pasta':'1'},body:JSON.stringify({op:'salesPdf',staff:true,day})})
   if(!r.ok)throw Error('เชื่อมต่อไม่ได้')
   if(!r.headers.get('content-type')?.includes('application/pdf')){
     const x=await r.json()
     if(x.expired)home()
     throw Error(x.error||'กรุณาอัปเดต api.mjs')
   }
   const blob=await r.blob()
   if(view!==2||!b.isConnected)return
   const link=document.createElement('a')
   const url=URL.createObjectURL(blob)
   link.href=url;link.download='GO-GET-PASTA-'+day+'.pdf'
   document.body.append(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch(e){alert(e.message)}
 finally{b.disabled=false;b.textContent='ส่งออกยอดขายรายวัน PDF'}
}
