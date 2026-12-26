const fs=require('fs')
module.exports=(json,lookup,file=__dirname+'/sources.json')=>{
const names={wy:'网易云',au:'Audius',radio:'网络电台'}
let state={time:0,rows:Object.entries(names).map(([id,name])=>({id,name,host:({wy:'https://music.163.com',au:'https://api.audius.co',radio:'https://de1.api.radio-browser.info'})[id]}))}
try{state=JSON.parse(fs.readFileSync(file))}catch{}
function save(){fs.writeFileSync(file+'.tmp',JSON.stringify(state,null,2));fs.renameSync(file+'.tmp',file)}
const retained=state.rows.filter(row=>Object.hasOwn(names,row.id))
if(retained.length!==state.rows.length){
 state.rows=retained
 save()
}
let pending
async function probe(row){
 if(row.off)return
 let hosts=[row.host,row.previous].filter(Boolean)
 try{
 if(row.id==='au')hosts.push(...(await json('https://api.audius.co')).data.filter(x=>/^https:\/\/([\w-]+\.)*audius\.co$/.test(x)))
 if(row.id==='radio')hosts.push(...(await require('dns').promises.resolveSrv('_api._tcp.radio-browser.info')).filter(x=>/^[\w-]+\.api\.radio-browser\.info$/.test(x.name)).map(x=>'https://'+x.name))
 }catch{}
 const tests=await Promise.all([...new Set(hosts)].map(async host=>{
 let start=Date.now()
 try{if((await lookup(row.id,'love',host)).length)return {host,ms:Date.now()-start}}catch{}
 }))
 const win=tests.filter(Boolean).sort((a,b)=>a.ms-b.ms)[0]
 if(row.off)return
 if(win){
 if(row.host!==win.host){row.previous=row.host;row.changed=Date.now()}
 Object.assign(row,win,{down:false,fail:0})
 }else row.down=true
 row.checked=Date.now()
}
function refresh(){
 if(!pending)pending=Promise.all(state.rows.map(probe)).then(()=>{state.time=Date.now();save()}).finally(()=>pending=null)
 return pending
}
function due(){if(Date.now()-state.time>=86400000)refresh().catch(console.error)}
due();setInterval(due,60000).unref()
async function request(q){
 const row=state.rows.find(x=>x.id===q.get('id'))
 const action=q.get('action')
 if(action==='check')await refresh()
 if(row){
 if(action==='check'||action==='toggle')delete row.coolUntil
 if(action==='toggle'){row.off=!row.off;if(!row.off)await probe(row)}
 if(action==='rollback'&&row.previous){let test={...row,host:row.previous,previous:null};if((await lookup(row.id,'love',test.host)).length){test.previous=row.host;Object.assign(row,test,{down:false,fail:0})}}
 if(action==='ok'||action==='fail'||action==='verified'){
 row.play=action==='ok'?'已播放':action==='verified'?'音频可达':'播放失败'
 row.fail=action==='fail'?(row.fail||0)+1:0
 if(row.fail>=3){row.coolUntil=Date.now()+300000;refresh().catch(console.error)}
 }
 save()
 }
 return {...state,busy:!!pending}
}
return {request,active:id=>state.rows.find(x=>x.id===id&&!x.down&&!x.off&&!(x.coolUntil>Date.now()))}
}
