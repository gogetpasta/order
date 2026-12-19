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
function receipt(id){
let o=orders.find(x=>x.id===id);if(!o)return
let go=o.s===1&&o.end>Date.now()
show('ใบสรุปออเดอร์','<img id="slip" alt="ใบสรุป '+code(o)+'"><button class="wide" id="capture">บันทึกภาพออเดอร์'+(go?' และไปชำระเงิน':'')+'</button><p>หากบันทึกไม่ได้ ให้กดค้างที่ภาพหรือแคปหน้าจอ แล้วส่งให้ร้านทาง LINE</p>'+(go?'<button class="wide soft" id="skip">แคปแล้ว ไปชำระเงิน</button>':'')+'<p><a target="_blank" rel="noopener" href="https://lin.ee/tMdtSod">เปิด LINE ร้าน</a></p>')
let png=ticket(o);el('slip').src=png;pop.scrollTop=0
el('capture').onclick=()=>{let a=document.createElement('a');a.download='GO-GET-PASTA-'+code(o).slice(1)+'.png';a.href=png;document.body.append(a);a.click();a.remove();if(go)payment(id)}
if(go)el('skip').onclick=()=>payment(id)}
let timerPay
async function payment(id){
try{
let x=await api('list'),o=x.orders.find(v=>v.id===id)
if(!pop.open)return
if(!o||o.s!==1||o.end<=Date.now()){pop.close();historyPage();alert('ตรวจสอบสถานะก่อนชำระเงิน');return}
let url='https://promptpay.io/0896905945/'+o.sum
show('ชำระเงิน '+code(o),'<div id="pay"><strong>฿'+o.sum.toLocaleString('th-TH')+'.00</strong><b>พร้อมเพย์ 089-690-5945</b><p id="timeLeft"></p><img id="qrpay" alt="QR พร้อมเพย์สำหรับยอด '+o.sum+' บาท"><p id="badQR" hidden>โหลด QR ไม่สำเร็จ โปรดลองเปิดลิงก์ด้านล่าง</p><a href="'+url+'" rel="noopener noreferrer" target="_blank">เปิด QR เพื่อบันทึก</a><p class="warning">QR รับเงินจริง ตรวจสอบชื่อผู้รับและยอดก่อนโอน</p><p>ส่งภาพออเดอร์พร้อมสลิปให้ร้านทาง LINE เพื่อให้พนักงานตรวจยอดก่อนเริ่มปรุง</p><a href="https://lin.ee/tMdtSod" target="_blank" rel="noopener">เปิด LINE ร้าน</a><button class="wide" id="sent">โอนและส่งสลิปใน LINE แล้ว</button><button class="wide soft" onclick="receipt('+id+')">กลับไปดูภาพออเดอร์</button></div>')
pop.scrollTop=0;el('qrpay').onerror=()=>{el('badQR').hidden=false};el('qrpay').referrerPolicy='no-referrer';el('qrpay').src=url
el('sent').onclick=async()=>{el('sent').disabled=true;await act(id,2);pop.close();historyPage()}
clearInterval(timerPay)
function update(){if(!pop.open||!el('timeLeft')){clearInterval(timerPay);return}
let t=Math.ceil((o.end-Date.now())/1000)
if(t<=0){clearInterval(timerPay);el('pay').innerHTML='<p>หมดเวลาชำระเงิน หากโอนแล้ว กรุณาส่งสลิปและเลขออเดอร์ให้ร้าน อย่าโอนซ้ำ</p><a href="https://lin.ee/tMdtSod">เปิด LINE ร้าน</a>';return}
el('timeLeft').textContent='เวลาชำระที่เหลือ '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
timerPay=setInterval(update,1000);update()
}catch(e){alert(e.message)}}
