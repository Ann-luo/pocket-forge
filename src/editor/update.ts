// Public Release metadata only. Never install, execute, or replace a local HTML.
export const VERSION='0.8.2';
export const RELEASE_PAGE='https://github.com/Ann-luo/pocket-forge/releases';
const API='https://api.github.com/repos/Ann-luo/pocket-forge/releases/latest';
type Bridge={checkForUpdate?:(token:string,id:string)=>boolean; isTestBuild?:(token:string)=>boolean};
type Release={tag_name?:string,draft?:boolean,prerelease?:boolean,assets?:{name:string,browser_download_url:string}[]};
export function compareVersion(a:string,b:string):number|null{
 const parse=(s:string)=>/^v?(\d+)\.(\d+)\.(\d+)$/.exec(s);
 const x=parse(a),y=parse(b);if(!x||!y)return null;
 for(let i=1;i<4;i++){const d=Number(x[i])-Number(y[i]);if(d)return d>0?1:-1;}return 0;
}
export function releaseResult(r:Release,channel:'test'|'release'|'html',current=VERSION){
 if(!r||r.draft||r.prerelease||typeof r.tag_name!=='string')throw Error('未找到正式发布版本');
 const cmp=compareVersion(r.tag_name,current);if(cmp===null)throw Error('正式版本号格式不支持');
 const candidates=(r.assets||[]).filter(a=>typeof a.name==='string'&&typeof a.browser_download_url==='string'&&a.browser_download_url.startsWith('https://github.com/Ann-luo/pocket-forge/releases/download/')&&!/[?#]/.test(a.browser_download_url)&&!/(test|debug|stage|beta|preview|alpha)/i.test(a.name));
 const asset=channel==='release'?candidates.find(a=>/-release\.apk$/i.test(a.name)):channel==='html'?candidates.find(a=>/\.html$/i.test(a.name)):undefined;
 return {tag:r.tag_name,available:cmp>0,asset:cmp>0?asset?.browser_download_url:undefined,
 message:channel==='test'?'测试版 · 已检测到正式发布 '+r.tag_name+'（'+(cmp>0?'有新版':'当前测试版本不低于正式版')+'），不会下载或安装正式 APK。':cmp>0?'发现新正式版本 '+r.tag_name:cmp===0?'已是最新正式版本 '+r.tag_name:'当前版本比已发布正式版本 '+r.tag_name+' 更新'};
}
export async function getRelease():Promise<Release>{
 const w=window as unknown as {PentNative?:Bridge,__pentBridgeToken?:string,pfUpdateCallback?:(id:string,data:string,error:string)=>void};
 if(w.PentNative?.checkForUpdate&&w.__pentBridgeToken){
   return new Promise((resolve,reject)=>{
     const id=Date.now().toString()+Math.random().toString(36).slice(2),timer=setTimeout(()=>{delete w.pfUpdateCallback;reject(Error('网络请求超时'))},16000);
     w.pfUpdateCallback=(key,data,error)=>{if(key!==id)return;clearTimeout(timer);delete w.pfUpdateCallback;if(error)reject(Error(error));else try{resolve(JSON.parse(data))}catch(e){reject(e)}};
     if(!w.PentNative!.checkForUpdate!(w.__pentBridgeToken!,id)){clearTimeout(timer);delete w.pfUpdateCallback;reject(Error('原生请求不可用'))}
   })
 }
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 try{const res=await fetch(API,{signal:ctl.signal,headers:{Accept:'application/vnd.github+json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error('GitHub HTTP '+res.status);return await res.json()}finally{clearTimeout(timer)}
}
export function updateChannel():'test'|'release'|'html'{
 const w=window as unknown as {PentNative?:Bridge,__pentBridgeToken?:string};
 if(!w.PentNative)return 'html';
 // Old wrappers and unverified channels fail closed.
 try{return w.PentNative.isTestBuild?.(w.__pentBridgeToken||'')===false?'release':'test'}catch{return 'test'}
}
