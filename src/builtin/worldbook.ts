// 与聊天的 gen_worldbook 字符串数组保持兼容；按现有话题存档隔离。
export const WORLDBOOK_RUNTIME=String.raw`
<div class="app worldbook-app">
  <div class="sub-title">世界设定</div><p class="muted">本话题专属设定，启用聊天 AI 后会随对话发送给你选择的服务商。仅在本机编辑不产生费用。</p>
  <input id="world-search" type="search" placeholder="搜索世界设定" aria-label="搜索世界设定">
  <textarea id="world-entry" rows="4" maxlength="2000" placeholder="写一条世界观、人物关系或背景设定" aria-label="世界书条目"></textarea>
  <div class="btn-row"><button class="primary-btn" id="world-save">添加条目</button><button class="ghost-btn" id="world-cancel" hidden>取消编辑</button></div>
  <div class="btn-row"><button type="button" class="ghost-btn" id="world-export">导出世界书</button><label class="ghost-btn file-btn">导入世界书<input type="file" id="world-import" accept=".json,application/json" hidden></label></div>
  <div class="sub-title" id="world-count"></div><div id="world-list"></div>
</div><script>
(function(){
  var input=document.getElementById('world-entry'),list=document.getElementById('world-list'),search=document.getElementById('world-search'),save=document.getElementById('world-save'),cancel=document.getElementById('world-cancel'),edit=-1;
  function read(){try{var a=JSON.parse(topicDB.getItem('gen_worldbook')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}}
  function write(a){topicDB.setItem('gen_worldbook',JSON.stringify(a))}
  function reset(){edit=-1;input.value='';save.textContent='添加条目';cancel.hidden=true}
  function render(){var a=read(),q=search.value.trim().toLowerCase();
    document.getElementById('world-count').textContent=a.length+' / 100 条设定';
    list.innerHTML=a.map(function(t,i){if(q&&!String(t).toLowerCase().includes(q))return '';
      return '<article class="memo-card"><p class="note-body" style="white-space:pre-wrap;overflow-wrap:anywhere">'+genEsc(t)+'</p><div class="btn-row"><button class="ghost-btn" data-world-edit="'+i+'">编辑</button><button class="ghost-btn danger" data-world-del="'+i+'">删除</button></div></article>'}).join('')||'<div class="empty-state"><div class="empty-icon">✦</div><p>'+(q?'没有匹配条目':'从一条世界设定开始吧')+'</p></div>';
  }
  save.onclick=function(){var t=input.value.trim();if(!t)return;var a=read();
    if(edit<0){if(a.length>=100){genToast('最多 100 条，请先删除不需要的设定');return}a.push(t)}
    else if(edit<a.length)a[edit]=t;else{reset();render();return}
    write(a);reset();render();genToast('世界书已保存')};
  cancel.onclick=reset;search.oninput=render;list.onclick=function(e){var b=e.target.closest('[data-world-edit],[data-world-del]');if(!b)return;var a=read();
    if(b.hasAttribute('data-world-edit')){edit=+b.dataset.worldEdit;input.value=a[edit]||'';save.textContent='保存修改';cancel.hidden=false;input.focus()}
    else if(confirm('删除这条世界设定？')){a.splice(+b.dataset.worldDel,1);write(a);reset();render()}
  };
  document.getElementById('world-export').onclick=function(){genDownload('世界书.json',{kind:'pocketforge-worldbook',version:1,entries:read()})};
  document.getElementById('world-import').onchange=function(e){var input=e.target,f=input.files?.[0];input.value='';if(!f)return;if(f.size>2*1024*1024){genToast('文件过大');return}f.text().then(t=>{var j=JSON.parse(t),a=Array.isArray(j)?j:j.kind==='pocketforge-worldbook'?j.entries:null;if(!Array.isArray(a)||a.some(x=>typeof x!=='string'||!x.trim()||x.length>2000))throw Error('世界书文件格式错误');var old=read(),combined=[...new Set(old.concat(a))];if(combined.length>100)throw Error('合并后超过100条，请整理后再导入');if(!confirm('合并 '+(combined.length-old.length)+' 条设定？已有条目不删除。'))return;write(combined);reset();render();genToast('世界书已导入')}).catch(x=>genToast('导入失败：'+x.message))};
  window.pfRefreshWorld=function(){reset();render()};render();
})();
</script>`;
