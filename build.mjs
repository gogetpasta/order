import fs from 'node:fs'
fs.mkdirSync('dist',{recursive:true})
fs.copyFileSync('web/index.html','dist/index.html')
let assets={}
for(let f of fs.readdirSync('web'))assets['/'+f]=fs.readFileSync('web/'+f,(f.endsWith('.jpg')||f.endsWith('.png'))?'base64':'utf8')
let catalog=assets['/index.html'].split('\n').find(v=>v.startsWith('let data='))+'\n'+assets['/sync.js'].split('function paint')[0]
fs.writeFileSync('dist/_worker.js',fs.readFileSync('api.mjs','utf8')+'\n'+catalog+'\nconst assets='+JSON.stringify(assets))
