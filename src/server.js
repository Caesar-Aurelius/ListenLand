const http = require('http'), fs = require('fs'), path = require('path'), {DatabaseSync}=require('node:sqlite');
const root=process.env.LISTENLAND_MUSIC||'E:\\Music\\download', dbpath=path.join(process.env.APPDATA,'any-listen','AnyListenDatas','anylisten.data.db');
const files=[]; function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){let p=path.join(dir,e.name);if(e.isDirectory())scan(p);else if(/\.(mp3|flac|m4a|wav|ogg|opus)$/i.test(e.name))files.push(p)}} if(fs.existsSync(root))scan(root);
function migrate(){const db=new DatabaseSync(dbpath,{readOnly:true}); const lists=db.prepare("select id,name,type from my_list where id not in ('default','last_played') order by position").all();
const items=db.prepare('select m.list_id,m.name,m.singer,m.interval,m.is_local from my_list_music_info m left join my_list_music_info_order o on m.list_id=o.list_id and m.id=o.music_id order by o."order"').all();
db.close();return lists.map(l=>({name:l.id==="love"?"我喜欢":l.name,items:items.filter(i=>i.list_id===l.id).map(({name,singer,interval})=>({name,singer,interval}))}))}

const snapshot=path.join(__dirname,'歌单.json')
if(!fs.existsSync(snapshot))fs.writeFileSync(snapshot,JSON.stringify(fs.existsSync(dbpath)?migrate():[{name:"我喜欢",items:[]}],null,2))
const playlists=JSON.parse(fs.readFileSync(snapshot))
const key=s=>s.toLowerCase().replace(/[\s\p{P}]/gu,'')
if(!playlists.length) playlists.push({name:"我喜欢",items:[]})
const metadata=fs.existsSync(path.join(__dirname,"meta.json"))?require("./meta.json"):{}
const songs=files.map((f,id)=>{
 const [name,...rest]=path.parse(f).name.split(' - ')
 return {...metadata[path.basename(f)],name,singer:rest.join(' - '),url:'/audio?id='+id,source:path.extname(f).slice(1).toUpperCase()}
})
for(const l of playlists)for(const t of l.items){
 const s=songs.find(s=>key(t.name)===key(s.name)&&key(t.singer)===key(s.singer))
 if(s)Object.assign(t,s)
}
let last=Date.now()
function stream(f,res,opt){
 const s=fs.createReadStream(f,opt)
 res.on('close',()=>s.destroy())
 s.on('error',()=>res.destroy()).pipe(res)
}
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(6500)})
 if(!r.ok)throw Error(r.status)
 return r.json()
}
async function lookup(src,q,host){
 if(src==='radio')return (await json(host+'/json/stations/search?hidebroken=true&limit=20&name='+q)).filter(t=>t.url_resolved?.startsWith('https://')).map(t=>({name:t.name,singer:t.country||'直播',source:'网络电台',url:t.url_resolved}))
 if(src==='wy')return ((await json(host+'/api/search/get?type=1&limit=15&s='+q)).result.songs||[]).map(t=>({name:t.name,singer:t.artists.map(a=>a.name).join('、'),source:'网易云',id:t.id}))
 if(src==='au')return (await json(host+'/v1/tracks/search?limit=12&query='+q)).data.filter(t=>t.is_streamable!==false&&!t.is_stream_gated).map(t=>({name:t.title,singer:t.user.name,source:'Audius',url:host+'/v1/tracks/'+encodeURIComponent(t.id)+'/stream'}))
 return (await json(host+'/search?country=hk&media=music&entity=song&limit=15&term='+q)).results.filter(t=>t.previewUrl?.startsWith('https://')).map(t=>({name:t.trackName,singer:t.artistName,source:'Apple 试听',url:t.previewUrl}))
}
const manager=require('./sources')(json,lookup)
function api(u,res,req){
 const q=encodeURIComponent((u.searchParams.get('q')||'').slice(0,120))
 let job
 const src=manager.active(u.searchParams.get('s'))
 if(u.pathname==='/sources'&&req.headers['x-tingyu']==='1')job=manager.request(u.searchParams)
 else if(u.pathname==='/find')job=src?lookup(src.id,q,src.host):Promise.resolve([])
 else if(u.pathname==='/play'&&/^\d+$/.test(q))job=json('https://music.163.com/api/song/enhance/player/url?ids=['+q+']&br=320000').then(r=>{
 const t=r.data[0]
 if(!t.url||t.freeTrialInfo||!/^https?:\/\/[\w.-]+\.music\.126\.net\//.test(t.url))throw Error()
 return t.url.replace(/^http:/,'https:')
 })
 else if(u.pathname==='/ping'){res.end('tingyu');return true}
 else return false
 res.setHeader('Content-Type','application/json')
 job.then(x=>res.end(JSON.stringify(x))).catch(()=>{res.statusCode=503;res.end('null')})
 return true
}

const server=http.createServer((req,res)=>{if(req.headers.host!=='127.0.0.1:38726'){res.writeHead(403);return res.end()}last=Date.now();let u=new URL(req.url,'http://localhost');if(/^\/art\/\d+$/.test(u.pathname))return stream(__dirname+u.pathname,res);if(api(u,res,req))return;if(u.pathname==='/data'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(JSON.stringify({songs,playlists}))}if(u.pathname==='/audio'){let f=files[Number(u.searchParams.get('id'))];if(!f){res.writeHead(404);return res.end()}let size=fs.statSync(f).size,range=req.headers.range;res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Type',f.endsWith('.flac')?'audio/flac':'audio/mpeg');if(range){let m=/bytes=(\d+)-(\d*)/.exec(range);if(!m){res.writeHead(416);return res.end()}let start=+m[1],end=m[2]?Math.min(+m[2],size-1):size-1;if(start>=size||end<start){res.writeHead(416);return res.end()}res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});return stream(f,res,{start,end})}res.setHeader('Content-Length',size);return stream(f,res)}if(u.pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return fs.createReadStream(path.join(__dirname,'index.html')).pipe(res)}res.writeHead(404);res.end()})
module.exports=server;server.listen(38726,"127.0.0.1",()=>console.log(songs.length,playlists.map(l=>[l.name,l.items.length,l.items.filter(t=>t.url).length])))