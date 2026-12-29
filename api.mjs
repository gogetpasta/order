function pickup19(h,now,prep){
 if(!h?.enabled)return []
 const step=900000,day=86400000,base=Math.floor((now+25200000)/day)*day-25200000
 const at=s=>(Number(s.slice(0,2))*60+Number(s.slice(3)))*60000
 const begin=h.allDay?0:at(h.open),stop=h.allDay?day:at(h.close)
 const min=Math.floor(now/60000)*60000+420000,limit=base+day*2,slots=new Set()
 const isOpen=t=>h.weekdays?.[new Date(t+25200000).getUTCDay()]!==false
 for(const d of [-1,0,1]){
   if(!isOpen(base+d*day))continue
   const start=base+d*day+begin,last=base+d*day+stop+(stop<begin?day:0)
   const first=start+(h.allDay?0:step)
   if(last<first||last<min)continue
   if(min>=first&&min<=last&&min<limit)slots.add(min)
   for(let t=first;t<=last&&t<limit;t+=step)if(t>=min)slots.add(t)
   if(last<limit)slots.add(last)
 }
 return [...slots].filter(isOpen).sort((a,b)=>a-b)
}
const enc=new TextEncoder(),shop='@store'
async function hash(pass,salt){
let key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits'])
return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256))))}
const cookie=(req,key)=>(req.headers.get('cookie')||'').split('; ').find(v=>v.startsWith(key+'='))?.slice(key.length+1)||'-'
export default {async fetch(req,env,ctx){
let url=new URL(req.url),path=url.pathname,now=Date.now()
if(path==='/line-webhook')return webhook25(req,env,ctx)
if(path!='/api'){
let f=path==='/'?'/index.html':path
if(!Object.hasOwn(assets,f))return new Response('404',{status:404})
let png=f.endsWith('.png'),img=png||f.endsWith('.jpg')
return new Response(img?Uint8Array.from(atob(assets[f]),x=>x.charCodeAt(0)):assets[f],{headers:{'Content-Type':png?'image/png':img?'image/jpeg':f.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':img?'max-age=86400':'no-store'}})}
let json=(v,c)=>Response.json(v,{headers:{'Cache-Control':'no-store',...(c?{'Set-Cookie':c}:{})}}),fail=error=>json({error})
if(!env.DB)return fail('ยังไม่ได้เชื่อมฐานข้อมูล D1 ชื่อ DB')
if(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('x-pasta')!=='1')return new Response('403',{status:403})
try{
let raw=await req.text();if(raw.length>50000)return fail('ข้อมูลยาวเกินไป')
let {op,staff,name,password,id,next,order,link}=JSON.parse(raw),key=staff?'pastastore':'pastamember',token=cookie(req,key)
const sql=(s,...a)=>env.DB.prepare(s).bind(...a),one=(s,...a)=>sql(s,...a).first(),run=(s,...a)=>sql(s,...a).run()
let me=await one('SELECT u.name,u.joined,u.lastlogin,u.visits FROM sessions t JOIN users u ON t.name=u.name WHERE t.token=? AND t.expires>?',token,now)
if(me&&!!staff!==(me.name.startsWith('@')))me=null
const session=(t,ttl)=>key+'='+t+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+ttl
let config=JSON.parse((await one("SELECT val FROM config WHERE key='line'"))?.val||'{}')
const owner=staff&&me?.name===shop
const protectedOps=['saveHours','configLine','newStaff','menu']
if(op==='unlockSettings'||op==='lockSettings'||protectedOps.includes(op)){
 if(!owner)return fail('เฉพาะเจ้าของร้านเท่านั้น')
 const scope='!settings:'+token
 const {grant}=JSON.parse(raw)
 if(op==='unlockSettings'){
   const limit=await one('SELECT * FROM attempts WHERE name=?',shop)
   if(limit?.count>=6&&limit.untiltime>now)return fail('กรุณารอ 5 นาทีแล้วลองอีกครั้ง')
   const user=await one('SELECT hash,salt FROM users WHERE name=?',shop)
   if(typeof password!=='string'||password.length>100||password.length<8||await hash(password,user.salt)!==user.hash){
     await run('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(name) DO UPDATE SET count=CASE WHEN untiltime<? THEN 1 ELSE count+1 END,untiltime=excluded.untiltime',shop,now+300000,now)
     return fail('รหัสผ่านเจ้าของร้านไม่ถูกต้อง')
   }
   await run('DELETE FROM attempts WHERE name=?',shop)
   await run('DELETE FROM sessions WHERE name=?',scope)
   const key=crypto.randomUUID()
   await run('INSERT INTO sessions VALUES(?,?,?)',key,scope,now+300000)
   return json({hours:await getHours(),grant:key,sheetsConfigured:!!(env.SHEETS_SECRET&&env.SHEETS_WEBHOOK?.startsWith('https://script.google.com/macros/s/'))})
 }
 if(typeof grant!=='string'||!await one('SELECT token FROM sessions WHERE token=? AND name=? AND expires>?',grant,scope,now))
   return fail('กรุณาออกจากตั้งค่าและยืนยันรหัสเจ้าของร้านใหม่')
 if(op==='lockSettings'){
   await run('DELETE FROM sessions WHERE token=? AND name=?',grant,scope)
   return json({})
 }
}
async function getHours(){
 const saved=await one("SELECT val FROM config WHERE key='hours'")
 return saved?JSON.parse(saved.val):{enabled:true,allDay:true,open:'',close:''}
}
if(op==='hours')return json({hours:await getHours()})
if(op==='saveHours'){
 const {enabled,open,close,allDay}=JSON.parse(raw).hours||{}
 const valid=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
 if(typeof enabled!=='boolean'||typeof allDay!=='boolean'||(!allDay&&(!valid(open)||!valid(close)||open===close)))return fail('กรุณาเลือกเวลาเปิดและปิดที่ต่างกัน')
 const {weekdays=(await getHours()).weekdays??Array(7).fill(true)}=JSON.parse(raw).hours
 if(!Array.isArray(weekdays)||weekdays.length!==7||weekdays.some(v=>typeof v!=='boolean'))return fail('กรุณาตรวจสอบวันเปิดทำการ')
 const hours={enabled,allDay,weekdays,open:valid(open)?open:'',close:valid(close)?close:''}
 await run("INSERT OR REPLACE INTO config VALUES('hours',?)",JSON.stringify(hours))
 return json({hours})
}
async function record(username,action){
let eventid=crypto.randomUUID()
await run('INSERT INTO logins VALUES(?,?,?,?)',eventid,username,action,now)
if(env.SHEETS_WEBHOOK&&env.SHEETS_SECRET&&env.SHEETS_WEBHOOK.startsWith('https://script.google.com/macros/s/')){
let profile=await one('SELECT customer,phone FROM profiles WHERE name=?',username)
let u=await one('SELECT joined,lastlogin,visits FROM users WHERE name=?',username)
let body=JSON.stringify({secret:env.SHEETS_SECRET,eventid,username,action,stamp:now,role:username===shop?'Owner':username.startsWith('@')?'Staff':'Customer',...profile,...u})
ctx.waitUntil(fetch(env.SHEETS_WEBHOOK,{method:'POST',headers:{'Content-Type':'application/json'},body}).catch(()=>{}))
}}
if(op==='configLine'&&owner){
let {liffId,channel}=JSON.parse(raw)
if(!/^[0-9]{6,15}-[A-Za-z0-9_-]{3,80}$/.test(liffId)||!/^\d{6,15}$/.test(channel))return fail('ตรวจสอบ LIFF ID และ Channel ID')
await run("INSERT OR REPLACE INTO config VALUES('line',?)",JSON.stringify({liffId,channel}));return json({})}
if(op==='newStaff'&&owner){
if(!/^[a-z0-9._-]{3,32}$/.test(name)||name==='store'||typeof password!=='string'||password.length<8||password.length>100)return fail('ตรวจชื่อบัญชีและรหัสผ่าน')
let salt=crypto.randomUUID()
if(await one('SELECT name FROM users WHERE name=?','@'+name))return fail('มีชื่อผู้ใช้นี้แล้ว')
await run('INSERT INTO users VALUES(?,?,?,?,?,?)','@'+name,await hash(password,salt),salt,now,null,0)
await record('@'+name,'register');return json({})}
if(op==='profile'&&me&&!staff){
let {customer,phone}=JSON.parse(raw)
if(typeof customer!=='string'||!customer.trim()||customer.length>60||/[<>]/.test(customer)||typeof phone!=='string'||!/^0[0-9]{8,9}$/.test(phone))return fail('ตรวจชื่อและเบอร์โทร')
await run('INSERT OR REPLACE INTO profiles VALUES(?,?,?)',me.name,customer.trim(),phone)
await record(me.name,'profile');return json({})}
if(op==='line'&&!staff){
let {idToken}=JSON.parse(raw)
if(!config.channel||!idToken)return fail('ยังไม่ได้เชื่อม LINE')
let res=await fetch('https://api.line.me/oauth2/v2.1/verify',{method:'POST',body:new URLSearchParams({id_token:idToken,client_id:config.channel})})
if(!res.ok)return fail('LINE ไม่สามารถยืนยันบัญชีได้ กรุณาลองใหม่')
let v=await res.json()
if(!/^U[0-9a-f]{32}$/i.test(v.sub)||String(v.aud)!==config.channel||v.iss!=='https://access.line.me'||!(v.exp>now/1000))return fail('บัญชี LINE ไม่ถูกต้อง')
let user='line:'+v.sub,t=crypto.randomUUID()
await run("INSERT INTO users(name,hash,salt,joined,lastlogin) VALUES(?,'','',?,?) ON CONFLICT(name) DO UPDATE SET visits=visits+1,lastlogin=excluded.lastlogin",user,now,now)
await run('INSERT INTO sessions VALUES(?,?,?)',t,user,now+604800000)
await record(user,'line_login');return json({},session(t,604800))}
if(op==='info')return json({hours:await getHours(),owner,config,profile:me&&!staff?await one('SELECT customer,phone FROM profiles WHERE name=?',me.name):null,me,setup:!(await one('SELECT name FROM users WHERE name=?',shop)),link:(await one("SELECT val FROM config WHERE key='menu'"))?.val||''})
if(op==='logout'){if(me)await record(me.name,'logout');await run('DELETE FROM sessions WHERE token=?',token);return json({},session('',0))}
if(staff&&op==='register'){
if(!env.OWNER_SETUP_KEY||env.OWNER_SETUP_KEY.length<24||JSON.parse(raw).setupKey!==env.OWNER_SETUP_KEY)return fail('ตรวจสอบรหัสตั้งค่าครั้งแรก OWNER_SETUP_KEY ใน Cloudflare')}
if(op==='login'||op==='register'){
name=staff?(op==='register'||!name?shop:'@'+String(name).trim().toLowerCase()):String(name||'').trim().toLowerCase()
if(!staff&&!/^[\p{L}\p{M}\d._-]{3,32}$/u.test(name))return fail('ใช้ชื่อ 3–32 ตัวอักษร ภาษาไทย อังกฤษ ตัวเลข หรือ . _ -')
if(typeof password!=='string'||password.length<8||password.length>100)return fail('ใช้รหัสผ่าน 8–100 ตัวอักษร')
let user=await one('SELECT * FROM users WHERE name=?',name)
if(op==='register'&&user)return fail('ชื่อนี้ถูกใช้แล้ว กรุณาเข้าสู่ระบบ')
let limit=await one('SELECT * FROM attempts WHERE name=?',name)
if(limit?.count>=6&&limit.untiltime>now)return fail('กรุณารอ 5 นาทีแล้วลองอีกครั้ง')
let salt=user?.salt||crypto.randomUUID(),h=await hash(password,salt)
if(op==='register')await run('INSERT INTO users(name,hash,salt,joined,lastlogin) VALUES(?,?,?,?,?)',name,h,salt,now,now)
else{
if(!user||h!==user.hash){await run('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(name) DO UPDATE SET count=CASE WHEN untiltime<? THEN 1 ELSE count+1 END,untiltime=excluded.untiltime',name,now+300000,now);return fail('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')}
await run('UPDATE users SET visits=visits+1,lastlogin=? WHERE name=?',now,name)}
await run('DELETE FROM attempts WHERE name=?',name)
// Remember staff login only when explicitly requested. Keep customer and setup lifetimes unchanged.
let t=crypto.randomUUID(),ttl=staff?(op==='login'&&JSON.parse(raw).remember===true?30*86400:1800):604800
await run('DELETE FROM sessions WHERE expires<? OR token=?',now,token)
await run('INSERT INTO sessions VALUES(?,?,?)',t,name,now+ttl*1000)
await record(name,op);return json({name},session(t,ttl))}
let guestCookie,createdId
if(!staff&&!me&&['list','create','act'].includes(op)){
let g=cookie(req,'pguest')
if(!/^[a-f0-9-]{36}$/.test(g)){g=crypto.randomUUID();guestCookie='pguest='+g+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=15552000'}
me={name:'guest:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(g))),n=>n.toString(16).padStart(2,'0')).join('')}}
if(!me)return json({expired:true,error:'กรุณาเข้าสู่ระบบอีกครั้ง'})
// Freeze legacy history once. All new pending orders have a NULL deadline.
if(['list','create','act','cancelOrder','report'].includes(op)&&!await one("SELECT val FROM config WHERE key='noExpiry28'")){
 await run(`UPDATE orders SET s=CASE WHEN deadline<=? AND json_extract(payload,'$.pick')<? THEN 8 ELSE 1 END, deadline=NULL WHERE s=1 AND deadline IS NOT NULL`,now,now)
 await run("INSERT OR IGNORE INTO config VALUES('noExpiry28',?)",String(now))
}
if(op==='cancelOrder'){
 if(!staff||!me.name.startsWith('@'))return fail('เฉพาะพนักงานร้าน')
 const {reason,expected}=JSON.parse(raw)
 if(!Number.isSafeInteger(id)||![0,1,2,3,4,5,9].includes(expected)||typeof reason!=='string'||!reason.trim()||reason.trim().length>160)
   return fail('กรุณาระบุเหตุผลไม่เกิน 160 ตัวอักษร')
 const changed=await one(`UPDATE orders SET s=10,payload=json_set(payload,'$.cancelReason',?,'$.cancelAt',?,'$.cancelFrom',?,'$.cancelBy',?)
   WHERE id=? AND s=? RETURNING id`,reason.trim(),now,expected,me.name,id,expected)
 if(!changed)return fail('สถานะออเดอร์เปลี่ยนแล้ว กรุณารีเฟรชและตรวจสอบอีกครั้ง')
}
if(op==='report'||op==='salesPdf'){
  if(!staff||!me.name.startsWith('@'))return fail('สำหรับพนักงานเท่านั้น')
  const {day,before}=JSON.parse(raw)
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return fail('ตรวจสอบวันที่')
  const from=Date.parse(day+'T00:00:00+07:00'),until=from+86400000
  if(!Number.isFinite(from))return fail('ตรวจสอบวันที่')
  if(op==='salesPdf'){
    if(!owner)return fail('เฉพาะเจ้าของร้านเท่านั้น')
    const data=await sql(`SELECT coalesce(json_extract(payload,'$.dailyNo'),id) AS id,created,json_extract(payload,'$.sum') AS amount,json_extract(payload,'$.pick') AS pick,
      (SELECT sum(json_extract(value,'$[0]')) FROM json_each(orders.payload,'$.items')) AS units
      FROM orders WHERE s=6 AND created>=? AND created<? ORDER BY created,id`,from,until).all()
    const cancelled=await one('SELECT count(*) AS n FROM orders WHERE s=10 AND created>=? AND created<?',from,until)
    return new Response(dailyPdf(day,data.results,cancelled.n),{headers:{'Content-Type':'application/pdf','Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="GO-GET-PASTA-'+day+'.pdf"'}})
  }
  if(before===undefined){
    const sales=await one(`SELECT count(*) AS bills,coalesce(sum(json_extract(payload,'$.sum')),0) AS total
      FROM orders WHERE s=6 AND created>=? AND created<?`,from,until)
    return json({sales})
  }
  if(!Number.isSafeInteger(before)||before<1)return fail('ตรวจสอบหน้า')
  const rows=await sql(`SELECT id,created,s,payload FROM orders WHERE created>=? AND created<? AND id<?
    AND s IN (6,7,8,10) ORDER BY id DESC LIMIT 21`,from,until,before).all()
  const history=rows.results.slice(0,20).map(r=>{
    const {sum,pick,items,customer,cancelBy,cancelAt,cancelReason,cancelFrom}=JSON.parse(r.payload)
    return {dailyNo:JSON.parse(r.payload).dailyNo,cancelBy,cancelAt,cancelReason,cancelFrom,id:r.id,created:r.created,s:r.s,sum,pick,customer,items:items.map(([n,a,t])=>[n,a,t])}
  })
  return json({history,more:rows.results.length>20})
}
if(op==='menu'&&owner){if(link&&!/^https:\/\/docs\.google\.com\/spreadsheets\/d\/(e\/)?[\w-]+\/pub\?/.test(link))return fail('ลิงก์ไม่ถูกต้อง');await run("INSERT OR REPLACE INTO config VALUES('menu',?)",link);return json({})}
if(op==='create'&&!staff){
let {pick,items,nonce,customer,phone}=order
if(typeof customer!=='string'||!customer.trim()||customer.length>60||/[<>]/.test(customer)||typeof phone!=='string'||!/^0[0-9]{8,9}$/.test(phone))return fail('กรุณาตรวจชื่อและเบอร์โทร')
if(!Number.isSafeInteger(pick)||!Array.isArray(items)||!items.length||items.length>40||typeof nonce!=='string'||nonce.length>80)return fail('ตรวจสอบรายการและเวลารับอีกครั้ง')
let key=me.name+':'+nonce
let prior=await one('SELECT id FROM orders WHERE nonce=?',key)
if(!prior){
let link=(await one("SELECT val FROM config WHERE key='menu'"))?.val
let catalog=parse(link?await (await fetch(link,{signal:AbortSignal.timeout(12000)})).text():sample)
let sum=0,prep=10
for(let [n,a,t,m,u,i,opts,menuID] of items){
let d=menuID?catalog.find(x=>x[6].id===menuID):catalog[i]
if(!d||d[6].out||d[6].id!==(menuID||''))return fail('เมนูหมดหรือมีการเปลี่ยนแปลง กรุณาโหลดหน้าใหม่')
if(!d||!Number.isInteger(i)||!Array.isArray(opts)||opts.length!==d[4].length||typeof m!=='string'||m.length>600||/[<>]/.test(m)||!Number.isInteger(n)||n<1||n>99)return fail('ตรวจสอบรายการใหม่')
let selections=[]
for(const [j,g] of d[4].entries()){
 const choice=opts[j]
 const keys=g.label==='ท็อปปิ้ง'&&Array.isArray(choice)?choice:[choice]
 if(keys.length>g.values.length||new Set(keys).size!==keys.length)return fail('ตรวจสอบท็อปปิ้งใหม่')
 for(const k of keys){
  if(!Number.isInteger(k)||k<0||k>=g.values.length)return fail('ตรวจสอบตัวเลือกใหม่')
  selections.push(g.values[k])
 }
 if(g.label==='ท็อปปิ้ง'&&keys.length>toppingLimit(g,keys))return fail('เลือกท็อปปิ้งเกินจำนวนที่กำหนด กรุณาตรวจสอบเมนูอีกครั้ง')
}
if(d[0]!==a||selections.map(v=>v[0]).join(' · ')!==t||selections.reduce((x,v)=>x+v[1],d[2])!==u)return fail('เมนูหรือราคาเปลี่ยน กรุณาโหลดเมนูใหม่')
sum+=n*u;prep=Math.max(prep,d[5])}
let start=pick-prep*60000
const hours=await getHours(),stamp=Date.now()
if(!hours.enabled)return fail('ขณะนี้ร้านปิดรับออเดอร์')
if(hours.weekdays?.[new Date(pick+25200000).getUTCDay()]===false)return fail('ร้านปิดในวันนัดรับนี้ กรุณาเลือกวันรับใหม่')
if(pick<stamp+300000||![stamp,stamp-60000].some(t=>pickup19(hours,t,prep).includes(pick)))return fail('กรุณาเลือกเวลารับใหม่ภายในวันนี้หรือพรุ่งนี้')
start=Math.max(stamp,start)
if(sum<=0)return fail('กรุณาตรวจยอดและเลือกเวลารับใหม่')
const midnight=Math.floor((now+25200000)/86400000)*86400000-25200000
// Allocate and save the daily number in one SQLite write, including cancelled orders.
const added=await one(`INSERT OR IGNORE INTO orders(name,created,s,deadline,payload,nonce)
 VALUES(?,?,1,NULL,json_set(?,'$.dailyNo',(SELECT coalesce(max(coalesce(json_extract(payload,'$.dailyNo'),id)),0)+1 FROM orders WHERE created>=? AND created<?)),?)
 RETURNING json_extract(payload,'$.dailyNo') AS dailyNo`,me.name,now,JSON.stringify({customer,phone,pick,start,items,sum}),midnight,midnight+86400000,key)
if(added)notify25(env,ctx,added.dailyNo,pick,items,sum,customer,phone)}
createdId=(await one('SELECT id FROM orders WHERE nonce=?',key)).id}
if(op==='act'){
let o=await one('SELECT * FROM orders WHERE id=?',id)
if(!o||!(staff?({0:[1,7],1:[3],8:[3],9:[3],2:[3,9],3:[4],4:[5],5:[6]})[o.s]?.includes(next):o.name===me.name&&next===2&&(o.s===9||o.s===1)))return fail('สถานะเปลี่ยนแล้ว กรุณาโหลดใหม่')
if(next===3){
 const {checked,expectedCreated,late}=JSON.parse(raw)
 if(!staff||checked!==true||expectedCreated!==o.created)return fail('ตรวจสอบยอดเงินและเลขออเดอร์อีกครั้ง')
 if(o.s===8&&late!==true)return fail('กรุณายืนยันจากประวัติ')
}
let end=null
if(next===3){
 const paid=await one("UPDATE orders SET s=3,payload=json_set(payload,'$.verifiedAt',?,'$.verifiedBy',?) WHERE id=? AND created=? AND s=? RETURNING id",now,me.name,id,o.created,o.s)
 if(!paid)return fail('สถานะเปลี่ยนแล้ว กรุณาตรวจสอบอีกครั้ง')
}else if(!await one('UPDATE orders SET s=?,deadline=?,sent=? WHERE id=? AND s=? RETURNING id',next,end,next===2?now:o.sent,id,o.s))return fail('สถานะเปลี่ยนแล้ว กรุณารีเฟรชอีกครั้ง')}
let result=await (staff?sql('SELECT * FROM orders WHERE s NOT IN (6,7,8,10) ORDER BY id DESC'):sql('SELECT * FROM orders WHERE name=? ORDER BY id DESC',me.name)).all()
return json({createdId,orders:result.results.map(o=>({...JSON.parse(o.payload),cancelBy:undefined,verifiedBy:undefined,id:o.id,created:o.created,s:o.s,end:null,sent:o.sent}))},guestCookie)
}catch{return fail('บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง')}}}

// Text-only PDF. All dynamic fields come from numbers or an ISO date.
function dailyPdf(day,rows,cancelled){
 const sum=rows.reduce((v,r)=>v+Math.round(r.amount*100),0)
 const fmt=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
 const time=t=>new Date(t+25200000).toISOString().slice(11,16)
 const size=20,pages=Math.max(1,Math.ceil(rows.length/size))
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','',
 '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>']
 const kids=[]
 for(let page=0;page<pages;page++){
   const plum='.25 .14 .31',soft='.38 .34 .43',orange='.93 .39 .04',white='1 1 1'
   let s=''
   const box=(x,y,w,h,c)=>s+=c+' rg '+x+' '+(842-y-h)+' '+w+' '+h+' re f\n'
   const text=(x,y,v,n=11,bold=false,color=plum)=>s+=color+' rg BT /F'+(bold?2:1)+' '+n+' Tf '+x+' '+(842-y)+' Td ('+v+') Tj ET\n'
   const right=(x,y,v)=>text(x-String(v).length*6.12,y,v,11,true)
   box(38,36,24,4,orange)
   text(38,62,'GO GET PASTA!',15,true,plum)
   text(405,62,'BANGKOK   /   UTC +07:00',10,true,soft)
   text(38,108,'Daily sales',30,true)
   text(455,106,day,17,true)
   box(38,130,519,76,plum)
   const metrics=[['SALES   /   THB',fmt(sum)],['COMPLETED BILLS',rows.length],['AVG. BILL   /   THB',fmt(rows.length?sum/rows.length:0)]]
   metrics.forEach(([label,value],i)=>{
     text(52+i*175,154,label,10,true,'.97 .76 .51')
     text(52+i*175,185,value,(''+value).length>12?14:19,true,white)
   })
   text(38,230,'By order date   /   Completed orders only',11,false,soft)
   text(415,230,'Cancelled: '+cancelled,11,true,soft)
   box(38,248,519,28,'.95 .93 .97')
   ;['ORDER','PLACED','PICKUP','ITEMS','AMOUNT  /  THB'].forEach((v,i)=>text([50,151,246,352,458][i],266,v,10,true))
   if(!rows.length)text(50,308,'No completed orders for this date.',12,false,soft)
   rows.slice(page*size,(page+1)*size).forEach((r,i)=>{
     const y=294+i*23
     if(i%2)box(38,y-15,519,23,'.98 .976 .99')
     text(50,y,'#P'+String(r.id).padStart(3,'0'),11,true)
     text(151,y,time(r.created));text(246,y,time(r.pick)+(r.pick>=Date.parse(day+'T00:00:00+07:00')+86400000?' +1':''))
     right(378,y,r.units);right(545,y,fmt(Math.round(r.amount*100)))
   })
   box(38,767,519,1,'.86 .83 .88')
   text(38,789,'Cancelled and expired orders are excluded. All amounts in THB.',10,false,soft)
   text(482,789,'Page '+(page+1)+' / '+pages,10,true)
   const id=objects.length
   kids.push(id+' 0 R')
   objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+s.length+' >>\nstream\n'+s+'endstream')
 }
 objects[2]='<< /Type /Pages /Count '+pages+' /Kids ['+kids.join(' ')+'] >>'
 let pdf='%PDF-1.4\n',xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n'
 for(let i=1;i<objects.length;i++){
   xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n'
   pdf+=i+' 0 obj\n'+objects[i]+'\nendobj\n'
 }
 return pdf+xref+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n'
}

const lineGroup25=s=>typeof s==='string'&&/^C[0-9a-f]{32}$/i.test(s)
async function lineSend25(env,body,reply=false){
 const headers={'Content-Type':'application/json',Authorization:'Bearer '+env.LINE_CHANNEL_ACCESS_TOKEN}
 if(!reply)headers['X-Line-Retry-Key']=crypto.randomUUID()
 for(let n=0;n<(reply?1:3);n++){
   if(n)await new Promise(resolve=>setTimeout(resolve,500*n))
   try{
     const r=await fetch('https://api.line.me/v2/bot/message/'+(reply?'reply':'push'),{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(5500)})
     if(r.ok||(!reply&&r.status===409))return true
     console.error('LINE delivery failed',r.status)
     if(r.status<500)return false
   }catch{console.error('LINE network error')}
 }
 return false
}
async function webhook25(req,env,ctx){
 if(req.method!=='POST')return new Response('POST only',{status:405})
 if(!env.LINE_CHANNEL_SECRET||!env.LINE_CHANNEL_ACCESS_TOKEN)return new Response('Missing LINE settings',{status:503})
 const raw=await req.arrayBuffer()
 try{
   const sig=Uint8Array.from(atob(req.headers.get('x-line-signature')||''),v=>v.charCodeAt(0))
   const key=await crypto.subtle.importKey('raw',enc.encode(env.LINE_CHANNEL_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify'])
   if(!await crypto.subtle.verify('HMAC',key,sig,raw))throw Error()
 }catch{return new Response('Invalid signature',{status:401})}
 const {events}=JSON.parse(new TextDecoder().decode(raw))
 for(const e of events||[]){
   const id=e.source?.groupId
   if(e.mode==='standby'||e.source?.type!=='group'||!lineGroup25(id)||e.message?.type!=='text'||!e.replyToken)continue
   const cmd=e.message.text.trim().toLowerCase()
   if(cmd==='#groupid'&&!env.LINE_GROUP_ID){
     ctx.waitUntil(lineSend25(env,{replyToken:e.replyToken,messages:[{type:'text',text:id}]},true))
   }
   if(cmd==='#test'&&id===env.LINE_GROUP_ID){
     ctx.waitUntil(lineSend25(env,{to:id,messages:[{type:'text',text:'✅ GO GET PASTA! • ทดสอบส่งแจ้งเตือนเข้ากลุ่มครัวสำเร็จ'}]}))
   }
 }
 return new Response('OK')
}
function notify25(env,ctx,id,pick,items,sum,customer,phone){
 if(!env.LINE_CHANNEL_ACCESS_TOKEN||!lineGroup25(env.LINE_GROUP_ID))return
 const thaiDay=ms=>Math.floor((ms+7*3600000)/86400000)
 const delta=thaiDay(pick)-thaiDay(Date.now())
 const day=delta===0?'วันนี้ ':delta===1?'พรุ่งนี้ ':''
 const date=new Date(pick)
 const time=date.toLocaleDateString('th-TH',{timeZone:'Asia/Bangkok',day:'numeric',month:'short'})+' '+date.toLocaleTimeString('th-TH',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const header=`${delta===0?"🔥":""}💚 NEW ORDER!  #P${String(id).padStart(3,'0')}
คุณ ${customer.trim().replace(/\s+/g,' ')} (โทร: ${phone})
นัดรับ ${day}${time} น.

`
 const footer=`

ยอดรวม ฿${sum}

รอตรวจเงินเข้า...`
 const messages=[]
 let text=header
 for(const [n,a,t,m] of items){
   const note=(m||'').trim().replace(/\s+/g,' ')
   const dish='■ '+n+' × '+a.slice(0,90)+(t?' · '+t.slice(0,90):'')+(note?'\n  ★ '+note:'')
   if(text.length+dish.length+footer.length+1>4900){
     if(messages.length===4){text+='\nดูรายการที่เหลือในคิวครัว';break}
     messages.push({type:'text',text})
     text='#P'+String(id).padStart(3,'0')+' (ต่อ)\n'
   }
   text+=(text.endsWith('\n')?'':'\n')+dish
 }
 messages.push({type:'text',text:text+footer})
 ctx.waitUntil(lineSend25(env,{to:env.LINE_GROUP_ID,messages}))
}

