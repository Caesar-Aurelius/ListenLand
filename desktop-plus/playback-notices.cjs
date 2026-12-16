const {AsyncLocalStorage}=require('node:async_hooks')
const playback=new AsyncLocalStorage()
const background=new Set(['musicUrl','musicPic','musicLyric'])
exports.run=(action,params,fn)=>playback.run(params.extensionId==='gdstudio'&&background.has(action),fn)
exports.quiet=(ext,options)=>ext==='gdstudio'&&playback.getStore()===true&&
 options?.type==='error'&&!options.modal&&!options.buttons&&
 /^GD音乐台接口(?:连接失败|异常)/.test(options.detail)
