const fs=require('node:fs')
module.exports=(base,view)=>{
 const electron=base+'/dist/electron/'
 fs.copyFileSync('desktop-plus/downloads.cjs',electron+'downloads.cjs')
 fs.appendFileSync(electron+'view-main.preload.js',"\n;window.landDownloads=(op,arg)=>electron.ipcRenderer.invoke('land:downloads',op,arg)\n")
 const f=view+fs.readdirSync(view).find(n=>/^index[\w-]+\.js$/.test(n))
 let code=fs.readFileSync(f,'utf8')
 function insert(anchor,before){
  if(code.split(anchor).length!==2)throw Error('下载入口不匹配 '+anchor)
  code=code.replace(anchor,()=>before+anchor)
 }
 insert('{action:`addTo`,label:n()(`user_list_music_menu__add_to`)}',
  '(!c.musicInfo.isLocal||c.selectedList.some(x=>!x.isLocal))&&{action:"landDownload",label:c.selectedList.length>1?"下载选中…":"下载歌曲…"},')
 insert('case`addTo`:ay(!1,c.listId,c.selectedList.length?', 'case"landDownload":window.landChooseDownload(c.selectedList.length?c.selectedList:[c.musicInfo]);break;')
 insert('F(()=>m=No(p,1,`view-container container svelte-t3lsvn`','p.landTracks=()=>t.list,')
 fs.writeFileSync(f,code)
 fs.appendFileSync(view+'land.js',';\n'+fs.readFileSync('desktop-plus/download-ui.js','utf8'))
 fs.appendFileSync(view+'land.css','\n'+fs.readFileSync('desktop-plus/download.css','utf8'))
}
