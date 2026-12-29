const headers=['NameTH','NameEN','Price','ImageURL','Available','Pasta','Sauce','Protein','Topping','PrepMin','MenuID','Category','Description','Recommended','SpicyLevel','SoldOut','ToppingLimit']
const sample=[headers,...data.map(([a,b,p],i)=>[a,b,p,'','TRUE',i===3?'เพนเน|สปาเกตตี':'สปาเกตตี|เพนเน','','','ไม่เพิ่ม|ชีส+20',15,'M00'+(i+1),'พาสต้า',['เบคอนและพริกไทยดำ','ซอสเนื้อและมะเขือเทศ','กุ้ง กระเทียม และพริกแห้ง','ครีมเห็ดหอมทรัฟเฟิล'][i],i===0,i===2,false]),['จัดพาสต้าของคุณ','Build your own',99,'','TRUE','สปาเกตตี|เพนเน','มะเขือเทศ|ครีม+10','ไม่เพิ่ม|เบคอน+30|กุ้ง+50','ไม่เพิ่ม|ชีส+20',15,'M005','เลือกเอง','เลือกเส้น ซอส และเครื่องได้ตามชอบ',false,true,false]].map(r=>r.join('\t')).join('\n')
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
// Only emit known inline elements. Never copy raw attributes from Sheets.
function menuDescription(raw){
 const stack=[],out=[]
 const close=()=>out.push('</'+stack.pop().tag+'>')
 for(const token of raw.split(/(<[^<>\r\n]*>|\r\n?|\n)/)){
   if(!token)continue
   if(/^(?:<br\s*\/?>|\r\n?|\n)$/i.test(token)){out.push('<br>');continue}
   const simple=token.match(/^<(\/?)(strong|b|i|em|u|s|del|strike|mark|small|sub|sup|span|font)\s*>$/i)
   const color=token.match(/^<span\s+style\s*=\s*(['"])\s*color\s*:\s*([a-z]+|#[a-f0-9]{3}(?:[a-f0-9]{3})?)\s*;?\s*\1\s*>$/i)
     ||token.match(/^<font\s+color\s*=\s*(['"]?)([a-z]+|#[a-f0-9]{3}(?:[a-f0-9]{3})?)\1\s*>$/i)
   if(!simple&&!color){out.push(esc(token));continue}
   const name=simple?simple[2].toLowerCase():token.slice(1,5).toLowerCase()
   if(simple?.[1]){
     if(stack.at(-1)?.name===name)close()
     else out.push(esc(token))
     continue
   }
   if(stack.length>=12){out.push(esc(token));continue}
   const tag=({font:'span',strike:'s',small:'span'})[name]||name
   const style=color?' style="color:'+color[2]+'"':name==='small'?' style="font-size:smaller"':''
   out.push('<'+tag+style+'>')
   stack.push({name,tag})
 }
 while(stack.length)close()
 return out.join('')
}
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
let [id,cat,desc,rec,hot,out,limit]=opts.splice(5)
if(id&&ids.has(id))throw Error('MenuID ซ้ำ แถว '+(i+2))
if(id)ids.add(id)
if(/^(false|0)$/i.test(on))return null
function flag(v,key){if(!/^(true|false|0|1|)$/i.test(v))throw Error(key+' ใช้ TRUE หรือ FALSE แถว '+(i+2));return /^(true|1)$/i.test(v)}
// Preserve the original Google Sheets row order; no ordering column is needed.
let meta={id:esc(id),cat:esc(cat||'อื่น ๆ'),desc:menuDescription(desc),rec:flag(rec,'Recommended'),out:flag(out,'SoldOut')}
if(!a||!/^\d{1,6}$/.test(p)||! /^(true|1)$/i.test(on)||url&&!/^https:\/\/[^\s]+$/i.test(url))throw Error('ตรวจชื่อ ราคาเต็มบาท ลิงก์รูป และ TRUE/FALSE แถว '+(i+2))
let prep=opts.pop()||"15";if(!/^[1-9]\d?$/.test(prep))throw Error("PrepMin ต้องเป็น 1–99 นาที");let groups=opts.map((v,j)=>v?{label:['เส้น','ซอส','โปรตีน','ท็อปปิ้ง'][j],values:v.split('|').map(x=>{let m=x.trim().match(/^([^+]+?)(?:\+(\d{1,5}))?$/);if(!m)throw Error('ตรวจตัวเลือกแถว '+(i+2));return [esc(m[1]),Number(m[2]||0)]})}:null).filter(Boolean)
const topping=groups.find(g=>g.label==='ท็อปปิ้ง')
if(topping&&limit){
 const match=limit.match(/^(\d+)(?:\s*\|\s*([^|:]+?)\s*:\s*(\d+))?$/)
 if(!match||!Number.isSafeInteger(+match[1])||(match[2]&&(!Number.isSafeInteger(+match[3])||+match[3]<+match[1])))throw Error('ตรวจ ToppingLimit แถว '+(i+2))
 topping.max=+match[1]
 if(match[2]){
  topping.extra=esc(match[2].trim())
  topping.total=+match[3]
 }
}
if(flag(hot,'SpicyLevel'))groups.push({label:'ระดับความเผ็ด',values:['เผ็ดปกติ','ไม่เผ็ด','เผ็ดน้อย','เผ็ดมาก'].map(x=>[x,0])})
return [esc(a),esc(b),Number(p),url,groups,+prep,meta]
}).filter(Boolean)}
function toppingLimit(g,keys){
 return g.extra&&keys.some(k=>g.values[k][0].trim()===g.extra)?g.total:(g.max??Infinity)
}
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
show(data[i][0],(data[i][6].desc?'<p>'+data[i][6].desc+'</p>':'')+groups.map(choices19).join('')+'<label>หมายเหตุ<textarea id="note" maxlength="100"></textarea></label><div class="qty"><button onclick="count(-1)">−</button><b id="num">1</b><button onclick="count(1)">+</button></div><button class="wide" id="put"></button>')
let unit,t,opts
window.count=v=>{n=Math.max(1,n+v);opts=groups.map((g,j)=>g.label==='ท็อปปิ้ง'?[...el('opt'+j).querySelectorAll('input:checked')].map(x=>Number(x.value)):+el('opt'+j).value)
groups.forEach((g,j)=>{
 if(g.label!=='ท็อปปิ้ง')return
 const box=el('opt'+j),keys=opts[j]
 box.querySelector('legend b').textContent='ท็อปปิ้ง · เลือกแล้ว '+keys.length+(g.max==null?' อย่าง':'/'+toppingLimit(g,keys))
 for(const input of box.querySelectorAll('input')){
  const next=keys.concat(+input.value)
  input.disabled=!input.checked&&next.length>toppingLimit(g,next)
  input.parentElement.style.opacity=input.disabled?'0.45':'1'
 }
})
let choices=opts.flatMap((key,j)=>[key].flat().map(k=>groups[j].values[k]));unit=choices.reduce((x,y)=>x+y[1],data[i][2]);t=choices.map(x=>x[0]).join(' · ');el('num').textContent=n;el('put').textContent='เพิ่มลงตะกร้า · ฿'+unit*n}
count(0);el('put').onclick=()=>{rows.push({i,n,t,unit,id:data[i][6].id,dish:data[i][0],opts,m:el('note').value.trim()});pop.close();render()}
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
el('notice').textContent=mode==='link'?'':mode==='sample'?'เมนูตัวอย่าง • QR รับเงินจริง กรุณาอย่าโอนขณะทดลอง':'ข้อมูลตัวอย่าง'
}catch(e){if(id!==serial)return;statusBox.textContent=e instanceof TypeError||e.name==='TimeoutError'?'โหลดไม่ได้ ลองเปิด CSV หรือนำข้อมูลมาวางด้านล่าง':e.message;el('settings').open=true;if(mode==='link'){paint([]);el('menu').textContent='ไม่สามารถโหลดเมนูจากชีตได้';el('share').hidden=true}}
}

function pasta19(name){
 const n=name.toLowerCase()
 let shape=''
 const strokes=(paths,w)=>paths.map(d=>'<path d="'+d+'" stroke="#9a5112" stroke-width="'+(w+2)+'"/><path d="'+d+'" stroke="#ffc454" stroke-width="'+w+'"/>').join('')
 if(/penne|rigatoni|เพน|เพ็น|ริกา/.test(n)){
   shape=[0,14].map(x=>'<g transform="translate('+x+' 0)"><path d="M6 38L19 10L30 5L17 33Z" fill="#ffc04b"/><ellipse cx="24.5" cy="7.5" rx="6" ry="2.3" transform="rotate(-24 24.5 7.5)" fill="#ad5814"/><path d="M10 34L21 11M14 32L24 11"/></g>').join('')
 }else if(/fusil|rotini|ฟูซ|ฟูส|เกลียว/.test(n)){
   shape=strokes([0,1].map(i=>'M'+(16+i*16)+' 5q-16 3 0 9t0 9t0 9t0 10'),5)
 }else if(/farfall|ฟาร์ฟ|โบว์/.test(n)){
   shape='<path fill="#ffd060" d="M4 10L24 21L44 10L41 17L45 20L42 24L45 28L41 31L44 38L24 27L4 38L7 31L3 28L6 24L3 20L7 17Z"/><path d="M10 19L24 24L37 19M10 29L24 24L37 29"/>'
 }else if(/macar|มักกะ|มักกะโร|มักโร/.test(n)){
   shape=strokes(['M8 20Q7 3 24 9','M22 38Q42 40 39 21'],10)
 }else if(/fett|taglia|pappard|lingu|เฟต|เฟท|เฟ็ต|ลิงก|ลิงก์|แบน/.test(n)){
   shape=strokes(['M7 14C16 2 41 6 38 14S4 21 8 31S32 45 41 33'],8)
 }else if(/angel|แองเจ|คาเปล/.test(n)){
   shape=strokes(Array.from({length:8},(_,i)=>'M'+(9+i*4)+' 6c10 11 -10 21 0 36'),1.6)
 }else if(/shell|หอย/.test(n)){
   shape='<path d="M4 25Q22 -11 44 25Q39 44 24 38Q9 44 4 25Z" fill="#ffc95b"/><path d="M5 25Q24 18 43 25Q25 40 5 25Z" fill="#b56819"/>'
 }else{
   shape=strokes(Array.from({length:5},(_,i)=>'M'+(6+i*6)+' 39Q'+(7+i*6)+' 18 '+(17+i*6)+' 8'),3.3)
 }
 return '<svg aria-hidden="true" viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="#9a5112" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>'
}
function choices19(g,j){
 if(g.label==='ท็อปปิ้ง')return '<fieldset id="opt'+j+'" style="border:1px solid #ded4e6;border-radius:14px;margin:14px 0;padding:10px"><legend><b>ท็อปปิ้ง</b></legend><small>'+(g.max==null?'เลือกได้ไม่จำกัด':'เลือกได้สูงสุด '+g.max+' อย่าง')+(g.extra&&g.values.some(([v])=>v.trim()===g.extra)?' หรือ '+g.total+' อย่างเมื่อรวม'+g.extra:'')+'<br>ถ้าไม่เพิ่ม ให้เว้นว่าง</small>'+g.values.map(([v,p],k)=>!p&&/^(ไม่เพิ่ม|ไม่ใส่|ไม่มี|ไม่เอา|ไม่รับ|none|-)(ท็อปปิ้ง|ท็อปปิง|topping)?$/i.test(v.replace(/\s/g,''))?'':'<label style="display:flex;align-items:center;gap:10px;min-height:44px;margin:0"><input type="checkbox" style="width:20px;height:20px;margin:0;accent-color:#674578" value="'+k+'" onchange="count(0)">'+v+(p?' +฿'+p:'')+'</label>').join('')+'</fieldset>'
 if(g.label!=='เส้น')return '<label>'+g.label+'<select id="opt'+j+'" onchange="count(0)">'+g.values.map(([v,p],k)=>'<option value="'+k+'">'+v+(p?' +฿'+p:'')+'</option>').join('')+'</select></label>'
 return '<b>เลือกเส้น</b><input type="hidden" id="opt'+j+'" value="0"><div class="pasta19">'+g.values.map(([v,p],k)=>'<button type="button" aria-pressed="'+(k===0)+'" onclick="choose19(this,'+j+','+k+')">'+pasta19(v)+'<span>'+v+(p?' +฿'+p:'')+'</span></button>').join('')+'</div>'
}
function choose19(b,j,k){
 el('opt'+j).value=k
 for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x===b))
 count(0)
}

