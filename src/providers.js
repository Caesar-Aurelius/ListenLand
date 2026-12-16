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
function netease(q){return json('https://music.163.com/api/song/enhance/player/url?ids=['+q+']&br=320000').then(r=>{
 const t=r.data[0]
 if(!t.url||t.freeTrialInfo||!/^https?:\/\/[\w.-]+\.music\.126\.net\//.test(t.url))throw Error()
 return t.url.replace(/^http:/,'https:')
 })
}
module.exports={lookup,json,netease}
