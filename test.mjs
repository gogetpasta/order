import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import app from './dist/_worker.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('schema.sql','utf8'))
const env={OWNER_SETUP_KEY:crypto.randomUUID(),DB:{prepare(s){let p=db.prepare(s);return{bind(...a){return{first:()=>p.get(...a),run:()=>p.run(...a),all:()=>({results:p.all(...a)})}}}}}}
let cookies={}
async function post(w,op,args={}){let r=await app.fetch(new Request('https://test.example/api',{method:'POST',headers:{'x-pasta':'1',origin:'https://test.example',cookie:cookies[w]||''},body:JSON.stringify({op,staff:w==='owner',...args})}),env)
if(r.headers.has('set-cookie'))cookies[w]=r.headers.get('set-cookie').split(';')[0]
return r.json()}
let password=crypto.randomUUID()
assert.ok((await post('owner','register',{password,setupKey:'wrong'})).error)
assert.equal((await post('owner','register',{password,setupKey:env.OWNER_SETUP_KEY})).name,'@store')
for(let p of ['/','/food.jpg','/member.js','/receipt.js'])assert.equal((await app.fetch(new Request('https://test.example'+p),env)).status,200)
let order={customer:'Test',phone:'0800000000',pick:Date.now()+3600000,nonce:crypto.randomUUID(),items:[[2,'คาร์โบนารา','สปาเกตตี · ชีส','',179,0,[0,1],'M001']]}
assert.equal((await post('guest','create',{order})).orders[0].sum,358)
assert.equal((await post('other','list')).orders.length,0)
assert.equal((await post('owner','list')).orders.length,1)
console.log('PASS')
