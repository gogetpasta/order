const headers=['NameTH','NameEN','Price','ImageURL','Available','Pasta','Sauce','Protein','Topping','PrepMin','MenuID','Category','Description','Recommended','SortOrder','SpicyLevel','SoldOut']
const sample=[headers,...data.map(([a,b,p],i)=>[a,b,p,'','TRUE',i===3?'เพนเน|สปาเกตตี':'สปาเกตตี|เพนเน','','','ไม่เพิ่ม|ชีส+20',15,'M00'+(i+1),'พาสต้า',['เบคอนและพริกไทยดำ','ซอสเนื้อและมะเขือเทศ','กุ้ง กระเทียม และพริกแห้ง','ครีมเห็ดหอมทรัฟเฟิล'][i],i===0,(i+1)*10,i===2,false]),['จัดพาสต้าของคุณ','Build your own',99,'','TRUE','สปาเกตตี|เพนเน','มะเขือเทศ|ครีม+10','ไม่เพิ่ม|เบคอน+30|กุ้ง+50','ไม่เพิ่ม|ชีส+20',15,'M005','เลือกเอง','เลือกเส้น ซอส และเครื่องได้ตามชอบ',false,50,true,false]].map(r=>r.join('\t')).join('\n')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
function parse(raw){
let sep=raw.split('\n')[0].includes('\t')?'\t':',',lines=[],row=[],s='',q=false
for(let i=0;i<=raw.length;i++){let c=raw[i]??'\n'
if(c==='"'){if(q&&raw[i+1]==='"'){s+='"';i++}else q=!q}
else if(!q&&(c===sep||c==='\n')){row.push(s.trim());s='';if(c==='\n'){if(row.some(Boolean))lines.push(row);row=[]}}
else s+=c}
let keys=lines.shift()||[]
if(q||!['NameTH','Price','ImageURL','Available'].every(k=>keys.includes(k)))throw Error('ตรวจหัวตารางให้ตรงกับตัวอย่าง')
let ids=new Set();return lines.map((r,i)=>{
let [a,b,p,url,on,...opts]=headers.map(k=>r[keys.indexOf(k)]||'')
let [id,cat,desc,rec,rank,hot,out]=opts.splice(5)
if(id&&ids.has(id))throw Error('MenuID ซ้ำ แถว '+(i+2))
if(id)ids.add(id)
if(/^(false|0)$/i.test(on))return null
function flag(v,key){if(!/^(true|false|0|1|)$/i.test(v))throw Error(key+' ใช้ TRUE หรือ FALSE แถว '+(i+2));return /^(true|1)$/i.test(v)}
if(rank&&!Number.isFinite(Number(rank)))throw Error('SortOrder ต้องเป็นตัวเลข แถว '+(i+2))
let meta={id:esc(id),cat:esc(cat||'อื่น ๆ'),desc:esc(desc),rec:flag(rec,'Recommended'),rank:rank?Number(rank):Infinity,out:flag(out,'SoldOut')}
if(!a||!/^\d{1,6}$/.test(p)||! /^(true|1)$/i.test(on)||url&&!/^https:\/\/[^\s]+$/i.test(url))throw Error('ตรวจชื่อ ราคาเต็มบาท ลิงก์รูป และ TRUE/FALSE แถว '+(i+2))
let prep=opts.pop()||"15";if(!/^[1-9]\d?$/.test(prep))throw Error("PrepMin ต้องเป็น 1–99 นาที");let groups=opts.map((v,j)=>v?{label:['เส้น','ซอส','โปรตีน','ท็อปปิ้ง'][j],values:v.split('|').map(x=>{let m=x.trim().match(/^([^+]+?)(?:\+(\d{1,5}))?$/);if(!m)throw Error('ตรวจตัวเลือกแถว '+(i+2));return [esc(m[1]),Number(m[2]||0)]})}:null).filter(Boolean)
if(flag(hot,'SpicyLevel'))groups.push({label:'ระดับความเผ็ด',values:['เผ็ดปกติ','ไม่เผ็ด','เผ็ดน้อย','เผ็ดมาก'].map(x=>[x,0])})
return [esc(a),esc(b),Number(p),url,groups,+prep,meta]
}).filter(Boolean).sort((a,b)=>a[6].rank-b[6].rank)}
function paint(list){
data=list;rows=[];render();times()
let cats=[...new Set(data.map(d=>d[6].cat))]
el('cats').innerHTML=cats.length>1?['ทั้งหมด',...cats].map((v,j)=>'<button class="soft" aria-pressed="'+(j===0)+'">'+v+'</button>').join(''):''
Array.from(el('cats').children).forEach((btn,j)=>btn.onclick=()=>{
Array.from(el('cats').children).forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
Array.from(el('menu').children).forEach((card,i)=>card.hidden=!!j&&data[i][6].cat!==cats[j-1])})
el('menu').innerHTML=data.map(([a,b,p,url,,,meta],i)=>{
let k=original.indexOf(a)
return '<article '+(meta.out?'class="unavailable"':'onclick="custom('+i+')"')+'>'+(meta.out||meta.rec?'<span class="tag">'+(meta.out?'หมดวันนี้':'แนะนำ')+'</span>':'')+'<figure '+(url||k<0?'class="blank"':'style="background-position:'+k%2*100+'% '+(k<2?12:88)+'%"')+'>'+(url?'<img referrerpolicy="no-referrer" src="'+esc(url)+'" alt="'+a+'" onerror="this.replaceWith(\'GO GET PASTA!\')">':k<0?'GO GET PASTA!':'')+'</figure><div class="pad"><h2>'+a+'</h2><small>'+b+'</small>'+(meta.desc?'<p>'+meta.desc+'</p>':'')+'<div class="line"><b>฿'+p+'</b><button '+(meta.out?'disabled':'')+' aria-label="เพิ่ม '+a+'">+</button></div></div></article>'}).join('')||'ยังไม่มีเมนูเปิดขาย'
}
function custom(i){
if(data[i][6].out)return;n=1;let groups=data[i][4]
show(data[i][0],(data[i][6].desc?'<p>'+data[i][6].desc+'</p>':'')+groups.map((g,j)=>'<label>'+g.label+'<select id="opt'+j+'" onchange="count(0)">'+g.values.map(([v,p],k)=>'<option value="'+k+'">'+v+(p?' +฿'+p:'')+'</option>').join('')+'</select></label>').join('')+'<label>หมายเหตุ<textarea id="note" maxlength="100"></textarea></label><div class="qty"><button onclick="count(-1)">−</button><b id="num">1</b><button onclick="count(1)">+</button></div><button class="wide" id="put"></button>')
let unit,t
window.count=v=>{n=Math.max(1,n+v);let choices=groups.map((g,j)=>g.values[+el('opt'+j).value]);unit=choices.reduce((x,y)=>x+y[1],data[i][2]);t=choices.map(x=>x[0]).join(' · ');el('num').textContent=n;el('put').textContent='เพิ่มลงตะกร้า · ฿'+unit*n}
count(0);el('put').onclick=()=>{rows.push({i,n,t,unit,id:data[i][6].id,dish:data[i][0],opts:groups.map((g,j)=>+el('opt'+j).value),m:el('note').value.trim()});pop.close();render()}
}
const original=data.map(x=>x[0]),statusBox=el('statusBox'),source=el('source')
async function copyText(v){try{await navigator.clipboard.writeText(v);statusBox.textContent='คัดลอกแล้ว'}catch{el('paste').value=v;el('paste').select();statusBox.textContent='เลือกข้อความแล้ว กดคัดลอกได้เลย'}}
let serial=0
async function loadMenu(mode){
if(rows.length&&!confirm('เปลี่ยนเมนูแล้วตะกร้าจะว่าง ต้องการดำเนินการต่อไหม'))return
let id=++serial,link=source.value.trim()
try{
let raw=sample
if(mode==='link'){
if(!/^https:\/\/docs\.google\.com\/spreadsheets\/d\/(e\/)?[\w-]+\/pub\?/.test(link)||new URL(link).searchParams.get('output')!=='csv')throw Error('ใช้ลิงก์เผยแพร่ CSV จาก Google Sheets')
statusBox.textContent='กำลังอ่านชีต…';el('menu').textContent='กำลังโหลดเมนู…';rows=[];render()
let result=await fetch(link,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)})
if(!result.ok)throw Error('เปิดชีตไม่ได้ ตรวจสิทธิ์เผยแพร่')
raw=await result.text()
}else if(mode==='paste')raw=el('paste').value
if(id!==serial)return
let list=parse(raw);paint(list)
el('share').hidden=mode!=='link'
statusBox.textContent=(mode==='link'?'โหลดจาก Google Sheets แล้ว':mode==='paste'?'ตัวอย่างจากข้อมูลที่วาง ใช้ได้ถึงปิดหรือรีโหลดหน้า':'เมนูตัวอย่าง')+' · '+list.length+' เมนู'
el('notice').textContent=mode==='link'?'เมนูจาก Google Sheets · โหลดหน้าใหม่เพื่ออัปเดต':mode==='sample'?'เมนูตัวอย่าง • QR รับเงินจริง กรุณาอย่าโอนขณะทดลอง':'ข้อมูลตัวอย่าง'
}catch(e){if(id!==serial)return;statusBox.textContent=e instanceof TypeError||e.name==='TimeoutError'?'โหลดไม่ได้ ลองเปิด CSV หรือนำข้อมูลมาวางด้านล่าง':e.message;el('settings').open=true;if(mode==='link'){paint([]);el('menu').textContent='ไม่สามารถโหลดเมนูจากชีตได้';el('share').hidden=true}}
}
