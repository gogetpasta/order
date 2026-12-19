const enc=new TextEncoder(),shop='@store'
async function hash(pass,salt){
let key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveBits'])
return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256))))}
const cookie=(req,key)=>(req.headers.get('cookie')||'').split('; ').find(v=>v.startsWith(key+'='))?.slice(key.length+1)||'-'
export default {async fetch(req,env,ctx){
let url=new URL(req.url),path=url.pathname,now=Date.now()
if(path!='/api'){
let f=path==='/'?'/index.html':path
if(!Object.hasOwn(assets,f))return new Response('404',{status:404})
let img=f.endsWith('.jpg')
return new Response(img?Uint8Array.from(atob(assets[f]),x=>x.charCodeAt(0)):assets[f],{headers:{'Content-Type':img?'image/jpeg':f.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':img?'max-age=86400':'no-store'}})}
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
const protectedOps=['configLine','newStaff','menu']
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
   return json({grant:key,sheetsConfigured:!!(env.SHEETS_SECRET&&env.SHEETS_WEBHOOK?.startsWith('https://script.google.com/macros/s/'))})
 }
 if(typeof grant!=='string'||!await one('SELECT token FROM sessions WHERE token=? AND name=? AND expires>?',grant,scope,now))
   return fail('กรุณาออกจากตั้งค่าและยืนยันรหัสเจ้าของร้านใหม่')
 if(op==='lockSettings'){
   await run('DELETE FROM sessions WHERE token=? AND name=?',grant,scope)
   return json({})
 }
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
if(op==='info')return json({owner,config,profile:me&&!staff?await one('SELECT customer,phone FROM profiles WHERE name=?',me.name):null,me,setup:!(await one('SELECT name FROM users WHERE name=?',shop)),link:(await one("SELECT val FROM config WHERE key='menu'"))?.val||''})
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
let t=crypto.randomUUID(),ttl=staff?1800:604800
await run('DELETE FROM sessions WHERE expires<? OR token=?',now,token)
await run('INSERT INTO sessions VALUES(?,?,?)',t,name,now+ttl*1000)
await record(name,op);return json({name},session(t,ttl))}
let guestCookie,createdId
if(!staff&&!me&&['list','create','act'].includes(op)){
let g=cookie(req,'pguest')
if(!/^[a-f0-9-]{36}$/.test(g)){g=crypto.randomUUID();guestCookie='pguest='+g+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=15552000'}
me={name:'guest:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(g))),n=>n.toString(16).padStart(2,'0')).join('')}}
if(!me)return json({expired:true,error:'กรุณาเข้าสู่ระบบอีกครั้ง'})
if(op==='report'){
  if(!staff||!me.name.startsWith('@'))return fail('สำหรับพนักงานเท่านั้น')
  const {day,before}=JSON.parse(raw)
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return fail('ตรวจสอบวันที่')
  const from=Date.parse(day+'T00:00:00+07:00'),until=from+86400000
  if(!Number.isFinite(from))return fail('ตรวจสอบวันที่')
  if(before===undefined){
    const sales=await one(`SELECT count(*) AS bills,coalesce(sum(json_extract(payload,'$.sum')),0) AS total
      FROM orders WHERE s=6 AND created>=? AND created<?`,from,until)
    return json({sales})
  }
  if(!Number.isSafeInteger(before)||before<1)return fail('ตรวจสอบหน้า')
  const rows=await sql(`SELECT id,created,s,payload FROM orders WHERE created>=? AND created<? AND id<?
    AND (s IN (6,7,8) OR (s=1 AND deadline<=?)) ORDER BY id DESC LIMIT 21`,from,until,before,now).all()
  const history=rows.results.slice(0,20).map(r=>{
    const {sum,pick,items,customer}=JSON.parse(r.payload)
    return {id:r.id,created:r.created,s:r.s===1?8:r.s,sum,pick,customer,items:items.map(([n,a,t])=>[n,a,t])}
  })
  return json({history,more:rows.results.length>20})
}
if(op==='menu'&&owner){if(link&&!/^https:\/\/docs\.google\.com\/spreadsheets\/d\/(e\/)?[\w-]+\/pub\?/.test(link))return fail('ลิงก์ไม่ถูกต้อง');await run("INSERT OR REPLACE INTO config VALUES('menu',?)",link);return json({})}
if(op==='create'&&!staff){
let {pick,items,nonce,customer,phone}=order
if(typeof customer!=='string'||!customer.trim()||customer.length>60||/[<>]/.test(customer)||typeof phone!=='string'||!/^0[0-9]{8,9}$/.test(phone))return fail('กรุณาตรวจชื่อและเบอร์โทร')
if(!Number.isSafeInteger(pick)||pick>now+5*3600000||!Array.isArray(items)||!items.length||items.length>40||typeof nonce!=='string'||nonce.length>80)return fail('ตรวจสอบรายการและเวลารับอีกครั้ง')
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
let selections=d[4].map((g,j)=>g.values[opts[j]])
if(d[0]!==a||selections.map(v=>v[0]).join(' · ')!==t||selections.reduce((x,v)=>x+v[1],d[2])!==u)return fail('เมนูหรือราคาเปลี่ยน กรุณาโหลดเมนูใหม่')
sum+=n*u;prep=Math.max(prep,d[5])}
let start=pick-prep*60000
if(start<=now||sum<=0)return fail('กรุณาตรวจยอดและเลือกเวลารับใหม่')
await run('INSERT OR IGNORE INTO orders(name,created,s,deadline,payload,nonce) VALUES(?,?,1,?,?,?)',me.name,now,Math.min(start,now+600000),JSON.stringify({customer,phone,pick,start,items,sum}),key)}
createdId=(await one('SELECT id FROM orders WHERE nonce=?',key)).id}
if(op==='act'){
let o=await one('SELECT * FROM orders WHERE id=?',id)
if(!o||!(staff?({0:[1,7],2:[3,9],3:[4],4:[5],5:[6]})[o.s]?.includes(next):o.name===me.name&&next===2&&(o.s===9||o.s===1&&o.deadline>now)))return fail('สถานะเปลี่ยนแล้ว กรุณาโหลดใหม่')
let end=next===1?Math.min(now+600000,JSON.parse(o.payload).start):o.deadline
if(next===1&&end<=now)return fail('เลยเวลาเริ่มปรุงแล้ว')
await run('UPDATE orders SET s=?,deadline=?,sent=? WHERE id=? AND s=?',next,end,next===2?now:o.sent,id,o.s)}
let result=await (staff?sql('SELECT * FROM orders WHERE s NOT IN (6,7,8) AND (s!=1 OR deadline>?) ORDER BY id DESC',now):sql('SELECT * FROM orders WHERE name=? ORDER BY id DESC',me.name)).all()
return json({createdId,orders:result.results.map(o=>({...JSON.parse(o.payload),id:o.id,created:o.created,s:o.s===1&&o.deadline<=now?8:o.s,end:o.deadline,sent:o.sent}))},guestCookie)
}catch{return fail('บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง')}}}
