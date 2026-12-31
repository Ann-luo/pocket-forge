import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {packRecipe} from '../dist/core/pack.js';
import {blankRecipe} from '../dist/core/meta.js';
import {modules as extra} from '../dist/core/extensions.generated.js';
import {REGISTRY} from '../dist/core/registry.js';
import {FEATURES} from '../dist/core/features.js';
import {resolveModules} from '../dist/core/resolve.js';
const errors=[],vc=new VirtualConsole();
vc.on('jsdomError',e=>errors.push(String(e))).on('error',(...e)=>errors.push(e.join(' ')));
const empty=blankRecipe('空白');
const bare=packRecipe(empty,'demo_');
const boot=(html)=>new JSDOM(html,{url:'https://local.test/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc}).window;
for(const m of extra){
  assert(!bare.includes(m.runtime),'未选择却打入 '+m.id);
  const html=packRecipe({...empty,modules:[m.id],features:FEATURES.filter(f=>f.moduleId===m.id&&f.defaultOn).map(f=>f.id)},'demo_');
  assert(html.includes(m.runtime));
  const w=boot(html);
  try{
    w.genOpen(m.id);
    assert(w.document.querySelector('#page-'+m.id+' .pf-mount').childElementCount>0,'无法挂载 '+m.id);
    w.genHome();assert.equal(w.document.querySelector('.pf-mount').childElementCount,0)
  }finally{w.close()}
}
for(const on of [false,true]){
  const features=on?['forum-post','album-import','workshop-templates']:[];
  const t=boot(packRecipe({...empty,modules:['forum','album','workshop'],features}));
  try{
    const gates=[...t.document.querySelectorAll('[data-requires]')];
    assert.equal(gates.length,3);
    assert(gates.every(g=>g.hidden===!on));
    assert.equal(!!t.document.querySelector('[data-set="forum-anon"]'),on);
    if(on){
      const get=s=>t.document.querySelector(s);
      get('#ws-name').value='咖啡';get('#ws-kind').value='counter';get('#ws-add').click();
      get('[data-open-work]').click();get('[data-wplus]').click();get('[data-open-work]').click();
      assert.equal(get('[data-wcnt]').textContent,'1')
    }
  }finally{t.close()}
}
const mood=REGISTRY.find(m=>m.id==='mood');
const saved=mood.requires;
try{
  mood.requires=['mood'];assert.throws(()=>resolveModules(['mood']),/循环/);
  mood.requires=['unknown'];assert.throws(()=>resolveModules(['mood']),/不可用/);
}finally{mood.requires=saved}
assert(resolveModules(['mood']).modules.indexOf('identity-engine')<resolveModules(['mood']).modules.indexOf('mood'));
const html=packRecipe({...empty,modules:['chat-core','todo','memory-engine','memo','mood'],features:['mood-note']},'demo_');
const w=boot(html),db=w.pfDB,$=s=>w.document.querySelector(s);
try{
  w.genOpen('mood');
  assert($('[data-set="mood-count"]'));
  $('.pf-mount textarea').value='<b>晴</b>';
  $('.pf-mount .primary-btn').click();w.genHome();w.genOpen('mood');
  assert.equal($('.pf-mount .past p').textContent,'<b>晴</b>');
  assert.equal($('.pf-mount .past p b'),null);
  assert.equal(w.localStorage.getItem('gen_app_mood'),null);
  assert(w.localStorage.getItem('demo_gen_app_mood'));w.genHome();
  const base={v:3,ls:{'pent_mem3_a::x':JSON.stringify([{id:'m1',text:'月亮'},{id:'m2',text:'月亮'}]),
    'pent_mem3_a::y':JSON.stringify([{id:'m1',text:'月亮'}]),pent_memos:'[{"id":"a","t":"待办","b":"散步"}]'},
    idb:{agents_list:[{id:'a',name:'同学'}],rooms_a:[{id:'x',name:'白天'},{id:'y',name:'夜晚'}],
      room_a_x:{messages:[{id:'wx',role:'user',text:'你好'}],todos:[{id:'tx',text:'想一想'}],unknown:{keep:42}},
      room_a_y:{messages:[{id:'wy',role:'ai',text:'晚安'}]}}};
  base.checksum=w.genChecksum(JSON.stringify({ls:base.ls,idb:base.idb}));
  assert.throws(()=>w.genStageImport({...base,checksum:'bad'}),/校验/);
  const staged=w.genStageImport(base).staged;
  assert.equal(db.getItem('gen_topics'),null);
  w.pfCommit(staged);
  assert.equal(Object.keys(w.genStageImport(base).staged).length,0);
  assert.equal(w.pfRead(w.pfKey('gen_memory','a::x'),[]).length,2);
  assert.equal(w.pfRead(w.pfKey('gen_memory','a::y'),[]).length,1);
  w.pfCurrent='a::x';w.genOpen('mood');
  assert.equal($('.pf-mount .past .memo-card'),null);
  $('.pf-mount .primary-btn').click();w.genHome();
  assert.equal(JSON.parse(w.topicDB.getItem('gen_chat'))[0].role,'me');
  assert.equal(JSON.parse(w.topicDB.getItem('gen_todos'))[0].text,'想一想');
  const mp=w.pfMemoryPack(false);
  assert.equal(mp.topics.length,2);assert.equal(w.pfMemoryPack(true).conv,'a::x');
  assert.throws(()=>w.genStageImport({...mp,checksum:'bad'}),/校验/);
  assert.equal(Object.keys(w.genStageImport(mp).staged).length,0);
  w.pfCommit(w.genStageImport([{id:'m3',text:'星星'}]).staged);
  $('#todo-input').value='看星星';$('#todo-add').click();
  const {out,count}=w.pfReturn(base);
  assert.equal(count,2);assert.equal(out.idb.room_a_x.unknown.keep,42);assert.equal(out.idb.room_a_x.todos.length,2);
  assert(!out.idb.room_a_y);assert.equal(JSON.parse(out.ls['pent_mem3_a::x']).length,3);
  assert.equal(w.pfCheckBase(out).idb.room_a_x.messages[0].role,'user');
  assert.equal(base.idb.room_a_x.todos.length,1);
  if(process.env.PENT_SRC){
    const read=p=>readFileSync(process.env.PENT_SRC+'/js/'+p,'utf8');
    const slice=(s,a,b)=>{assert(s.includes(a)&&s.includes(b));return s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))};
    const source='var BACKUP_SCHEMA=3;'+slice(read('core/hardening.js'),'function checksum(','function stampBackup(')+
      '\nvar phard={checksum,migrateBackup};'+slice(read('desktop/shell/02-desktop-backup.js'),'function _prestoreLsKeyOk(','async function _prestoreApply(')+
      slice(read('memory/04-palace-ui.js'),'function _pmemChecksum(','function pmemExportTopic(')+
      '\n;[_pbackupPrepare(out),_pmemChecksum(mp)]';
    const [result,sum]=runInNewContext(source,{out,mp},{timeout:2000});
    assert.equal(sum,mp.checksum);assert.equal(result.skipped,0);assert.equal(result.lsEntries.length,1);assert.equal(result.idbEntries.length,1);
    console.log('PENT_OK 备份预检和记忆校验与提供的原机源码相符')
  }
  db.setItem('gen_ai_cfg','sensitive');db.setItem('gen_lock_pin','private');
  w.localStorage.setItem('another_gen_chat','outside');
  const data=w.genCollect();
  assert(!JSON.stringify(data).match(/sensitive|private|outside/));
  assert.throws(()=>w.genStageImport({gen_app_mood:'{"v":1,"data":[{}]}'}),/校验/);
  assert.throws(()=>w.genStageImport({gen_app_mood:'{"v":2,"data":[]}'}),/版本/);
  assert.throws(()=>w.genStageImport({gen_chat:'{}'}));
  assert(!w.genStageImport({gen_settings:'{"ai-base":"bad"}'}).staged.gen_settings.includes('bad'));
  const backup={kind:'pocketforge-backup',version:1,data,checksum:w.genChecksum(JSON.stringify(data))};
  const copy=boot(html);
  try{copy.pfCommit(copy.genStageImport(backup).staged);assert.deepEqual({...copy.genCollect()},{...data})}finally{copy.close()}
  const real=db.setItem,old=db.getItem('gen_memos');
  db.setItem=(k,v)=>{if(k==='gen_forum')throw Error('quota');real(k,v)};
  assert.throws(()=>w.pfCommit({gen_memos:'[]',gen_missing:'a',gen_forum:'[]'}),/回滚/);
  assert.equal(db.getItem('gen_memos'),old);assert.equal(db.getItem('gen_missing'),null);
  db.setItem=real;
  assert.deepEqual(errors,[]);
  console.log('FRAMEWORK_OK',extra.length,'extensions, storage, lifecycle, migration, rollback')
}finally{w.close()}
