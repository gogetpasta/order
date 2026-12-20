const style=document.createElement('style')
style.textContent='dialog{max-height:94dvh;padding:18px}#checkout input{margin:4px 0 12px}#checkout input[type=checkbox]{width:auto}#checkout small{display:block;margin-bottom:10px}#slip{width:100%;display:block;border-radius:14px}#pay{text-align:center}#pay img{display:block;width:min(245px,90%);margin:10px auto}#pay strong{font-size:34px;margin:16px}#pay p,dialog p{margin:10px 0}dialog a{color:#674578;font-weight:bold}#pay a{display:block;padding:8px}#pay .warning{color:#a22}#pop:has(#slip) h2{margin:0;font-size:15px;color:#674578}#forget{padding:6px;font-size:14px}#pay input{width:auto}'
document.head.append(style)
function forget(){document.cookie='pastaContact=; Path=/; Max-Age=0; Secure; SameSite=Lax'}
function remember(customer,phone){if(!el('memo').checked)return forget();document.cookie='pastaContact='+encodeURIComponent(JSON.stringify([customer,phone]))+'; Path=/; Max-Age=15552000; Secure; SameSite=Lax'}
function check(){
if(+slot.value<Date.now()+lead()*60000-1000){times();alert('กรุณาเลือกเวลารับใหม่');return}
let buyer='',tel=''
try{[buyer,tel]=JSON.parse(decodeURIComponent(document.cookie.split('; ').find(s=>s.startsWith('pastaContact=')).slice(13)))}catch{}
show('ข้อมูลผู้รับอาหาร','<form id="checkout"><label>ชื่อผู้รับ<input id="buyer" autocomplete="name" maxlength="60" required placeholder="ชื่อสำหรับเรียกรับอาหาร"></label><label>เบอร์ติดต่อ<input type="tel" id="phone" maxlength="16" autocomplete="tel" required placeholder="08X XXX XXXX"></label><label><input type="checkbox" id="memo" checked> จำชื่อและเบอร์ในเครื่องนี้ 180 วัน</label><small>ใช้คุกกี้เพื่อกรอกให้อัตโนมัติครั้งถัดไป <button type="button" class="soft" id="forget">ลบข้อมูลที่จำไว้</button></small>'+listing(false)+'<p>รับที่ร้าน '+slot.selectedOptions[0].text+' น.</p><b>ยอดรวม ฿'+sum+'</b><button class="wide">สร้างใบสรุปออเดอร์</button></form>')
el('buyer').value=profile?.customer||buyer;el('phone').value=profile?.phone||tel
el('forget').onclick=()=>{forget();el('buyer').value='';el('phone').value='';el('memo').checked=false}
el('checkout').dataset.pick=slot.value
el('checkout').onsubmit=e=>{e.preventDefault();finish()}
}
const code=o=>'#P'+String(o.id).padStart(3,'0')
function plain(t){let d=document.createElement('textarea');d.innerHTML=t;return d.value}
function ticket(o){
let c=document.createElement('canvas'),ctx=c.getContext('2d'),w=380,ink='#382340',plum='#674578',orange='#ef7900'
let y=0
function draw(){
ctx.fillStyle='#fbf8f3';ctx.fillRect(0,0,w,c.height)
function line(t,x,y,size,color=ink,align='left',bold=true,width=340){ctx.fillStyle=color;ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';ctx.textAlign=align;ctx.fillText(t,x,y,width)}
function bar(){ctx.fillStyle='#ddd4e0';ctx.fillRect(19,y,342,1);y+=25}
function wrap(s,x,width,size,bold){
ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif'
let str=''
for(let ch of s){if(ctx.measureText(str+ch).width>width||ch==='\n'){line(str,x,y,size,ink,'left',bold,width);str='';y+=size+7}if(ch!=='\n')str+=ch}
line(str,x,y,size,ink,'left',bold,width);y+=size+7}
line(code(o),190,60,58,plum,'center')
line('GO GET PASTA!',190,86,17,orange,'center')
y=103;bar()
line(o.customer||'สมาชิก',19,y,18,ink,'left',true,209);line(o.phone||'',360,y,16,plum,'right')
y+=26;line('นัดรับ  '+dt(o.pick)+' น.',19,y,16);y+=23;line('สั่งเมื่อ  '+dt(o.created)+' น.',19,y,13,plum,'left',false)
y+=15;bar()
for(let [n,a,t,m,u] of o.items){
line('฿'+(n*u),360,y,17,ink,'right');wrap(n+' × '+plain(a),19,254,17,true)
if(t)wrap(plain(t),36,319,14,false)
if(m)wrap('หมายเหตุ  '+plain(m),36,319,14,false)
y+=10}
bar();line('ยอดรวม',19,y,19);line('฿'+o.sum,360,y,25,plum,'right')
y+=31;line('ใบสรุปรายการ • ไม่ใช่หลักฐานการชำระเงิน',190,y,13,plum,'center',false)
y+=18;for(let i=0;i<38;i++){ctx.fillStyle=i%2?plum:orange;ctx.fillRect(i*10,y,10,6)}y+=6}
draw();let scale=Math.min(3,Math.floor(15000/y)||1);c.width=w*scale;c.height=y*scale;ctx.scale(scale,scale);draw()
return c.toDataURL('image/png')}
const chat14='<a class="chat14" href="https://lin.ee/tMdtSod" target="_blank" rel="noopener">เปิด LINE ร้าน</a>'
const note14='ทางร้านยังไม่มีระบบตรวจสอบสลิปอัตโนมัติ เจ้าหน้าที่จะตรวจยอดหลังได้รับสลิป ร้านจะรับออเดอร์และเริ่มเตรียมอาหารเมื่อเจ้าหน้าที่กดยืนยันเท่านั้น'
style.textContent+=`
#pop .tip14{color:#5c3d6e;background:#f4eff9;padding:10px 12px;border-radius:14px;line-height:1.5;font-size:15px}
#pop .chat14{background:#126a49;color:white;text-align:center;display:block;padding:12px;border-radius:14px;text-decoration:none;margin:12px 0}
#pop .steps14{text-align:left;border-top:1px solid #ddd;padding-top:12px;line-height:1.5}
#pop .steps14 ol{padding-left:24px;margin:5px 0}
#pop .fine14{font-size:14px;line-height:1.55;color:#614e62}
#pop .thanks14{text-align:center;padding:16px 4px;overflow:hidden;position:relative}
#pop .thanks14 strong{display:block;color:#674578;font-size:40px}
#pop .thanks14 b{display:inline-block;color:#85430b;background:#fff0d9;border-radius:24px;padding:8px 14px}
#pop .thanks14 i{position:absolute;pointer-events:none;width:7px;height:12px;top:-14px;animation:fall14 1.9s ease-in both}
@keyframes fall14{to{transform:translate(var(--drift),460px) rotate(700deg);opacity:0}}
@media(prefers-reduced-motion:reduce){.thanks14 i{display:none}}
`
let timerPay
pop.addEventListener('close',()=>{if(!pop.open)delete pop.dataset.active15})
function receipt(id){
 clearInterval(timerPay)
 const o=orders.find(x=>x.id===id);if(!o)return
 pop.dataset.active15=String(id)
 const go=o.s===1&&o.end>Date.now()
 show('ใบสรุปออเดอร์','<p class="tip14"><b>แคปหน้าจอใบสรุปนี้ไว้ส่งให้ร้านทาง LINE</b><br>ถ้ารายการยาว ให้แคปหลายภาพจนครบ</p><img id="slip" alt="ใบสรุป '+code(o)+'">'+
 (go?'<button class="wide" id="skip">ถัดไป · ชำระเงินด้วย QR Code</button>':chat14))
 el('slip').src=ticket(o);pop.scrollTop=0
 if(go)el('skip').onclick=()=>payment(id)
}
function thanks14(o){
 pop.dataset.active15=String(o.id)
 clearInterval(timerPay)
 show('GO GET PASTA!',`<div class="thanks14"><strong>ขอบคุณครับ!</strong><h2>${code(o)}</h2>
 <b>รอพนักงานตรวจสลิป</b>
 <p>แจ้งโอนในระบบแล้ว กรุณาอย่าโอนซ้ำ</p>
 <p class="fine14">${note14}</p>
 <button id="track14" class="wide">ดูสถานะออเดอร์</button></div>`)
 pop.scrollTop=0
 el('track14').onclick=()=>{pop.close();historyPage()}
 const box=pop.querySelector('.thanks14')
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let i=0;i<42;i++){
   const bit=document.createElement('i')
   bit.style.cssText='left:'+Math.random()*100+'%;background:'+['#f18b25','#734883','#2a9268','#efb531'][i%4]+';--drift:'+(Math.random()*90-45)+'px;animation-delay:'+Math.random()*.6+'s'
   box.append(bit)
   setTimeout(()=>bit.remove(),2700)
 }
}
async function payment(id){
 try{
 const x=await api('list'),o=x.orders.find(v=>v.id===id)
 if(!pop.open||!el('skip'))return
 if(!o||o.s!==1||o.end<=Date.now()){pop.close();historyPage();alert('ตรวจสอบสถานะก่อนชำระเงิน');return}
 const url='https://promptpay.io/0896905945/'+o.sum
 show('ชำระเงิน '+code(o),`<div id="pay">
 <strong>฿${o.sum.toLocaleString('th-TH',{minimumFractionDigits:2})}</strong>
 <b>ชำระผ่านพร้อมเพย์</b><p id="timeLeft"></p>
 <img id="qrpay" alt="QR พร้อมเพย์สำหรับยอด ${o.sum} บาท">
 <p id="badQR" hidden>โหลด QR ไม่สำเร็จ <button class="soft" id="retry14">ลองอีกครั้ง</button></p>
 <p class="tip14"><b>แคปหน้าจอ QR Code นี้</b><br>เปิดแอปธนาคาร เลือกสแกนจากรูปภาพ<br>ตรวจชื่อผู้รับและยอดเงินก่อนโอน</p>
 <div class="steps14"><b>หลังโอนเงิน ส่ง 2 ภาพทาง LINE ร้าน</b>
 <ol><li>ใบสรุปออเดอร์ ${code(o)}</li><li>สลิปโอนเงินจากแอปธนาคาร</li></ol>
 <p class="fine14">* ${note14}</p></div>${chat14}
 <p class="fine14">ส่งครบแล้วรอร้านยืนยันได้เลย ไม่ต้องกลับมากดปุ่ม หากต้องการแจ้งร้านผ่านเว็บด้วย กดด้านล่าง</p>
 <button class="wide" id="sent">แจ้งโอนผ่านเว็บเพิ่มเติม (ไม่บังคับ)</button>
 <button class="wide soft" onclick="receipt(${id})">กลับไปดูใบสรุปออเดอร์</button></div>`)
 pop.scrollTop=0
 const qr=el('qrpay'),btn=el('sent'),bad=el('badQR')
 qr.onerror=()=>bad.hidden=false;qr.referrerPolicy='no-referrer';qr.src=url
 el('retry14').onclick=()=>{bad.hidden=true;qr.src=url}
 btn.onclick=async()=>{
   btn.disabled=true
   if(await act(id,2)){if(pop.open&&btn.isConnected)thanks14(o)}
   else btn.disabled=false
 }
 clearInterval(timerPay)
 function update(){
   if(!pop.open||!el('timeLeft')){clearInterval(timerPay);return}
   let t=Math.ceil((o.end-Date.now())/1000)
   if(t<=0&&!btn.disabled){clearInterval(timerPay);el('pay').innerHTML='<p>หมดเวลาชำระเงิน หากโอนแล้ว กรุณาส่งสลิปและใบสรุปให้ร้านทาง LINE อย่าโอนซ้ำ</p>'+chat14;return}
   el('timeLeft').textContent='เวลาชำระที่เหลือ '+Math.floor(Math.max(0,t)/60)+':'+String(Math.max(0,t)%60).padStart(2,'0')
 }
 timerPay=setInterval(update,1000);update()
 }catch(e){alert(e.message)}
}
