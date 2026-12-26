const fs=require('node:fs'),path=require('node:path')
module.exports=function brand(base,platform='Windows'){
 for(const dir of ['electron','view-main','view-lyric']){
  const root=path.join(base,'dist',dir)
  for(const file of fs.readdirSync(root).filter(f=>/^(webdav-client|index[\w-]*|main\.worker[\w-]*)\.js$/.test(f))){
   const target=path.join(root,file),raw=fs.readFileSync(target,'utf8')
   if(!raw.includes('Any Listen'))continue
   let locale='zh-cn'
   const out=raw.replace(/locale:\s*["`](en-us|zh-cn|zh-tw)["`]|(?:app_name|settings__about(?:_p1)?|"(?:exts\.webdav\.cache\.description|main\.app_menu\.about_app|winLegacyMessage\.(?:old_os_)?message)"):\s*(["`])((?:\\.|(?!\2)[^\\])*)\2/g,(full,lang,quote,value)=>{
    if(lang){locale=lang;return full}
    if(!value.includes('Any Listen'))return full
    if(full.startsWith('"exts.webdav.cache.description"')&&locale==='zh-cn')return full.replace(value,'播放 WebDAV 歌曲时，听屿音乐会将音频保存到缓存目录。再次播放时优先读取缓存，减少网络流量。')
    const name=locale==='en-us'?'ListenLand':locale==='zh-tw'?'聽嶼音樂':'听屿音乐'
    if(full.startsWith('settings__about_p1:'))return full.replace(value,locale==='en-us'?'ListenLand is a music player for Windows.':locale==='zh-tw'?'聽嶼音樂是 Windows 桌面音樂播放器。':'听屿音乐是一款 Windows 桌面音乐播放器。').replace('Windows',platform)
    return full.replaceAll('Any Listen',name).replace('关于 听屿音乐','关于听屿音乐').replace('關於 聽嶼音樂','關於聽嶼音樂')
   })
   if(out.includes('Any Listen 缓存目录'))throw Error('WebDAV 名称替换失败')
   if(out!==raw)fs.writeFileSync(target,out)
  }
 }
 const title=path.join(base,'dist/view-lyric/index.html')
 fs.writeFileSync(title,fs.readFileSync(title,'utf8').replace('Any Listen Desktop Lyric','听屿音乐 · 桌面歌词'))
}
