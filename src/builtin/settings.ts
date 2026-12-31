export const SETTINGS_RUNTIME = `
<div class="app settings-app"><div class="pf-topics"></div><input type="search" placeholder="查找设置" id="find-settings"><div id="gen-settings"></div>
<div class="ai-box" id="ai-test-box" hidden>
  <div class="sub-title">AI 接口测试</div>
  <p class="muted">测试只请求模型列表,不生成内容;Key 只存这台小手机本地,不进配方/备份。生成器自身的 AI 辅助与成品接口相互独立,默认不产生费用。</p>
  <button type="button" class="primary-btn" id="ai-test">测试连接</button>
  <p class="muted" id="ai-test-msg" role="status"></p></div>
<details class="pf-fold"><summary>帮助与关于 · 关于项目维护</summary><p class="muted">掌间造物是个人兴趣驱动的免费、非商业实验性项目，现阶段以分享创造成果为主。</p><p class="muted">项目按现状提供，可能存在功能缺失、兼容性问题及 Bug。现为公开测试版，欢迎体验和反馈，但作者不承诺回复每条反馈、修复每个问题、提供技术支持或定期维护。请根据自身需求自行决定是否使用，并注意备份重要数据。</p><p class="muted">后续更新随作者的兴趣、时间和精力而定。</p><p class="muted">希望大家享受自由创造的乐趣。</p>
<p class="muted">没选的功能不会出现对应设置;隐藏的可选设置在生成器里选,成品里用合理默认值。</p></details></div>
<script>
(function(){
  var defs=window.__GEN_SETTING_DEFS__||[];
  var box=document.getElementById('gen-settings');
  function vals(){try{return JSON.parse(pfDB.getItem('gen_settings')||'{}');}catch(e){return{};}}
  function save(v){pfDB.setItem('gen_settings',JSON.stringify(v));}
  function aiCfg(){try{return JSON.parse(pfDB.getItem('gen_ai_cfg')||'{}');}catch(e){return{};}}
  var groups={};defs.forEach(function(d){(groups[d.group]=groups[d.group]||[]).push(d);});
  var html='';
  Object.keys(groups).forEach(function(g){
    html+='<div class="sub-title">'+genEsc(g)+'</div>';
    groups[g].forEach(function(d){
      if(d.id==='sys-backup'){html+='<div class="list-row"><span>'+genEsc(d.label)+'<br><span class="muted">'+genEsc(d.help||'')+'</span></span><span class="muted">始终开启</span></div>';return;}
      var v=vals()[d.id];if(v===undefined)v=d.value;
      if(d.type==='toggle')html+='<label class="check-row"><input type="checkbox" data-set="'+d.id+'"'+(v?' checked':'')+'> <span>'+genEsc(d.label)+(d.help?'<br><span class="muted">'+genEsc(d.help)+'</span>':'')+'</span></label>';
      else if(d.type==='select')html+='<label>'+genEsc(d.label)+'<select data-set="'+d.id+'">'+(d.options||[]).map(function(o){return '<option value="'+genEsc(o.value)+'"'+(String(v)===o.value?' selected':'')+'>'+genEsc(o.label)+'</option>';}).join('')+'</select>'+(d.help?'<span class="muted">'+genEsc(d.help)+'</span>':'')+'</label>';
      else html+='<label>'+genEsc(d.label)+'<input data-set="'+d.id+'" type="'+(d.type==='number'?'number':'text')+'" value="'+genEsc(v)+'"'+(d.min!==undefined?' min="'+d.min+'"':'')+(d.max!==undefined?' max="'+d.max+'"':'')+'>'+(d.help?'<span class="muted">'+genEsc(d.help)+'</span>':'')+'</label>';
    });
    if(g==='AI 接口'&&window.__GEN_AI__)html+='<label>API Key（只存本机）<input id="set-ai-key" type="password" autocomplete="off" placeholder="填你自己的 Key"></label>';
    if(g==='语音'){
      html+='<p class="muted">系统语音由浏览器/设备提供，可能依赖联网服务。麦克风只在点击语音输入时申请；不会自动重试。API 模式可独立配置，录音或文字将发至你填写的服务地址，可能计费。</p>';
      [['stt','语音识别 API（STT）'],['tts','语音合成 API（TTS）']].forEach(function(pair){
        var prefix=pair[0];html+='<div class="voice-fields" data-voice-fields="'+prefix+'" hidden><div class="sub-title voice-sub">'+pair[1]+'</div><label>兼容接口地址（例如 https://服务商/v1）<input data-voice-cfg="'+prefix+'Base" type="url" placeholder="https://你的服务商/v1"></label><label>独立 API Key（仅本机）<input data-voice-cfg="'+prefix+'Key" type="password" autocomplete="off" placeholder="填你自己的 Key"></label><label>模型<input data-voice-cfg="'+prefix+'Model" placeholder="'+(prefix==='stt'?'whisper-1':'tts-1')+'"></label>'+(prefix==='tts'?'<label>音色<input data-voice-cfg="ttsVoice" placeholder="alloy 或服务商音色 ID"></label>':'')+'</div>';
      });
    }
  });
  // AI Key 单独字段:只存本地 gen_ai_cfg,永不进设置默认值/配方/备份
  if(window.__GEN_AI__){
    document.getElementById('ai-test-box').hidden=false;
  }
  box.innerHTML=html||'<p class="muted">还没有可调设置。</p>';
  function voiceFields(){
    ['stt','tts'].forEach(function(k){var el=box.querySelector('[data-voice-fields="'+k+'"]');if(el)el.hidden=genSetting('voice-'+k+'-mode')!=='api'});
  }
  box.querySelectorAll('[data-voice-cfg]').forEach(function(el){var k=el.dataset.voiceCfg;el.value=aiCfg()[k]||'';
    el.addEventListener('change',function(){var c=aiCfg();c[k]=el.value.trim();pfDB.setItem('gen_ai_cfg',JSON.stringify(c));genToast('语音接口配置已保存在本机')})
  });
  voiceFields();
  var keyEl=document.getElementById('set-ai-key');
  if(keyEl){keyEl.value=aiCfg().key||'';
    keyEl.addEventListener('change',function(){var c=aiCfg();c.key=keyEl.value.trim();
      pfDB.setItem('gen_ai_cfg',JSON.stringify(c));genToast('Key 已保存(只存本地)');});}
  box.addEventListener('change',function(ev){
    var el=ev.target.closest('[data-set]');if(!el)return;
    var id=el.getAttribute('data-set');var v=vals();
    var def=defs.filter(function(d){return d.id===id;})[0];
    if(el.type==='checkbox')v[id]=el.checked;
    else if(def&&def.type==='number'){var n=Number(el.value);
      if(def.min!==undefined)n=Math.max(def.min,n);if(def.max!==undefined)n=Math.min(def.max,n);
      v[id]=n;el.value=n;}
    else v[id]=el.value;
    save(v);voiceFields();if(id.startsWith('voice-')&&window.pfStopVoice)window.pfStopVoice();genToast('设置已保存');
    if(window.__genOnSettings)window.__genOnSettings();
  });
  var testBtn=document.getElementById('ai-test');
  if(testBtn)testBtn.addEventListener('click',function(){
    var msg=document.getElementById('ai-test-msg');msg.textContent='正在测试…';
    window.genAiTest().then(function(t){msg.textContent=t;})
      .catch(function(e){msg.textContent='连接失败:'+e.message;});
  });
})();
</script>`;
