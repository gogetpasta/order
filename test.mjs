import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import app from './dist/_worker.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('schema.sql','utf8'))
const env={OWNER_SETUP_KEY:crypto.randomUUID(),DB:{prepare(s){let p=db.prepare(s);return{bind(...a){return{first:()=>p.get(...a),run:()=>p.run(...a),all:()=>({results:p.all(...a)})}}}}}}
let cookies={},cookieHeaders={}
async function post(w,op,args={}){let r=await app.fetch(new Request('https://test.example/api',{method:'POST',headers:{'x-pasta':'1',origin:'https://test.example',cookie:cookies[w]||''},body:JSON.stringify({op,staff:w==='owner',...args})}),env)
if(r.headers.has('set-cookie')){cookieHeaders[w]=r.headers.get('set-cookie');cookies[w]=cookieHeaders[w].split(';')[0]}
return r.json()}
let password=crypto.randomUUID()
assert.ok((await post('owner','register',{password,setupKey:'wrong'})).error)
assert.equal((await post('owner','register',{password,setupKey:env.OWNER_SETUP_KEY})).name,'@store')
for(let p of ['/','/food.jpg','/member.js','/receipt.js'])assert.equal((await app.fetch(new Request('https://test.example'+p),env)).status,200)
let order={customer:'Test',phone:'0800000000',pick:Math.ceil((Date.now()+3600000)/900000)*900000,nonce:crypto.randomUUID(),items:[[2,'คาร์โบนารา','สปาเกตตี · ชีส','',179,0,[0,1],'M001']]}
assert.equal((await post('guest','create',{order})).orders[0].sum,358)
assert.equal((await post('other','list')).orders.length,0)
assert.equal((await post('owner','list')).orders.length,1)
// Remember Me is opt-in, staff-only, and stores a revocable token, not a password.
assert.match(cookieHeaders.owner,/Max-Age=1800$/)
const grant=(await post('owner','unlockSettings',{password})).grant
assert.ok(grant)
let staffPassword=crypto.randomUUID()
assert.deepEqual(await post('owner','newStaff',{name:'teststaff',password:staffPassword,grant}),{})
assert.equal((await post('staff','login',{staff:true,name:'teststaff',password:staffPassword,remember:true})).name,'@teststaff')
assert.match(cookieHeaders.staff,/Secure; HttpOnly; SameSite=Lax; Max-Age=2592000$/)
assert.ok(!cookieHeaders.staff.includes(staffPassword))
let info=await post('staff','info',{staff:true})
assert.equal(info.me.name,'@teststaff')
assert.equal(info.owner,false)
assert.ok((await post('staff','unlockSettings',{staff:true,password})).error)
assert.ok((await post('staff','newStaff',{staff:true,name:'otherstaff',password,grant})).error)
const remembered=cookies.staff.slice('pastastore='.length)
const expires=db.prepare('SELECT expires FROM sessions WHERE token=?').get(remembered).expires
assert.ok(expires-Date.now()>2591900000)
db.prepare('UPDATE sessions SET expires=? WHERE token=?').run(Date.now()-1,remembered)
assert.ok(!(await post('staff','info',{staff:true})).me)
assert.equal((await post('staff','login',{staff:true,name:'teststaff',password:staffPassword})).name,'@teststaff')
assert.match(cookieHeaders.staff,/Max-Age=1800$/)
let active=cookies.staff
assert.deepEqual(await post('staff','logout',{staff:true}),{})
assert.match(cookieHeaders.staff,/Max-Age=0$/)
cookies.staff=active
assert.ok(!(await post('staff','info',{staff:true})).me)
assert.equal((await post('owner','login',{password,remember:true})).name,'@store')
assert.match(cookieHeaders.owner,/Max-Age=2592000$/)
assert.ok((await post('owner','saveHours',{hours:{enabled:true,allDay:true}})).error)
assert.ok((await post('owner','unlockSettings',{password})).grant)
// The same parser is used in the storefront and Worker order validation.
const parserSource=fs.readFileSync('web/index.html','utf8').split('\n').find(v=>v.startsWith('let data='))+'\n'+fs.readFileSync('web/sync.js','utf8').split('function paint')[0]
const menu=vm.runInNewContext(parserSource+'\n({parse,headers,sample})')
assert.ok(!menu.headers.includes('RollNumber'))
assert.ok(!menu.headers.includes('SortOrder'))
const csv=lines=>lines.map(r=>r.join(',')).join('\n')
const names=raw=>Array.from(menu.parse(raw),r=>r[0])
const head=['RollNumber','NameTH','Price','ImageURL','Available','MenuID','SortOrder']
assert.deepEqual(names(csv([head,
 ['10','Ten',100,'','TRUE','M001','1'],
 ['2','Two',100,'','TRUE','M002','99'],
 ['','Blank',100,'','TRUE','M003','0'],
 ['2','Two again',100,'','TRUE','M004','-1'],
 ['invalid','Not numeric',100,'','TRUE','M005','bad'],
 ['0','Zero',100,'','TRUE','M006','999'],
 ['1','Hidden',100,'','FALSE','M007','0']
])),['Ten','Two','Blank','Two again','Not numeric','Zero'])
assert.deepEqual(names(csv([
 ['NameTH','Price','ImageURL','Available','SortOrder'],
 ['First',100,'','TRUE','99'],
 ['Second',100,'','TRUE','1']
])),['First','Second'])
assert.deepEqual(names(csv([
 ['NameTH','Price','ImageURL','Available','SoldOut','SpicyLevel','Recommended'],
 ['Third',100,'','TRUE','TRUE','FALSE','TRUE'],
 ['First',100,'','FALSE','FALSE','FALSE','FALSE'],
 ['', '', '', '', '', '', ''],
 ['Second',100,'','TRUE','FALSE','TRUE','FALSE']
])),['Third','Second'])
const example=menu.parse(menu.sample)
assert.equal(menu.headers.length,16)
assert.equal(example.length,5)
assert.equal(example[0][6].rec,true)
assert.equal(example[2][4].at(-1).label,'ระดับความเผ็ด')
assert.equal(example[4][6].out,false)
console.log('PASS')
