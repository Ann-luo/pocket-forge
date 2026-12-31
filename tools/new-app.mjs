import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const [id,name,scope='topic']=process.argv.slice(2);
if(!/^[a-z][a-z0-9-]{0,36}$/.test(id||'')||!name?.trim()||!['device','topic'].includes(scope))
  throw Error('用法 npm run new:app -- wishes 愿望清单 topic');
if(/^(?:settings|home|rescue|constructor|prototype|custom|custom-.*)$/.test(id)||/(?:^|-)(?:secret|key|token|pin|password|pent)(?:-|$)/i.test(id))
  throw Error('这个编号已保留');
const dir=fileURLToPath(new URL('../src/apps/'+id+'/',import.meta.url));
if(existsSync(dir))throw Error('目录已存在，未覆盖');
mkdirSync(dir);
const manifest={id,name,iconName:'book',version:'1.0.0',description:'本地文字记录',help:'输入一段文字，点击保存。',scope,dataVersion:1,
  requires:['core-platform'],features:[{id:id+'-count',name:name+' · 字数',desc:'显示字数',defaultOn:true,cost:'free'}],
  settings:[{id:id+'-hint',label:'输入提示',type:'text',default:'写点什么…'}]};
writeFileSync(dir+'manifest.json',JSON.stringify(manifest,null,2)+'\n');
writeFileSync(dir+'style.css','.pf-panel {padding:16px;border-radius:var(--radius);background:var(--surface)}\ntextarea {min-height:160px}\n');
writeFileSync(dir+'main.ts',`import type {App} from '../../framework/sdk';
const app:App<string>={
  validate:data=>typeof data==='string'&&data.length<=10000,
  mount(ctx){
    const {root,signal}=ctx;
    root.innerHTML='<div class="pf-panel"><textarea maxlength="10000"></textarea><p class="muted"></p><button class="primary-btn">保存</button></div>';
    const field=root.querySelector('textarea')!;
    field.placeholder=String(ctx.setting('${id}-hint')||'');
    field.value=ctx.read()??'';
    const update=()=>{root.querySelector('p')!.textContent=ctx.enabled('${id}-count')?field.value.length+' 字':''};
    update();
    field.addEventListener('input',update,{signal});
    root.querySelector('button')!.onclick=()=>{ctx.write(field.value);ctx.toast('已保存')};
  }
};
export default app;
`);
console.log('已创建 src/apps/'+id+'，请执行 npm run check 和 npm test。');
