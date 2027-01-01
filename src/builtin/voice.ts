// PocketForge voice runtime. Separate local-only credentials, no implicit fallback or permission retries.
// Adapted from the author's own small-phone TTS/STT OpenAI-compatible interface.
export const VOICE_RUNTIME = String.raw`
function voiceMode(kind){return set('voice-'+kind+'-mode','system')||'system'}
function voiceField(k){return String(genAiCfg()[k]||'').trim()}
function voiceEndpoint(base,path){
  var u;try{u=new URL(base)}catch(e){throw Error('请填写完整接口地址')}
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error('接口地址格式不正确');
  var b=u.href.replace(/\/+$/,'');return b.endsWith(path)?b:b+path;
}
var voiceAudio=null,voiceUrl='',voiceSpeakCtl=null,voiceSpeakEpoch=0;
function stopSpeak(){voiceSpeakEpoch++;if(voiceSpeakCtl){voiceSpeakCtl.abort();voiceSpeakCtl=null}
  if(window.speechSynthesis)try{speechSynthesis.cancel()}catch(e){}
  if(voiceAudio){voiceAudio.pause();voiceAudio=null}
  if(voiceUrl){URL.revokeObjectURL(voiceUrl);voiceUrl=''}
}
async function speak(t,force){
  if(!has('chat-voice')||voiceMode('tts')==='off'||(!force&&!set('voice-auto',false))||document.hidden||!t)return;
  stopSpeak();var epoch=voiceSpeakEpoch;var mode=voiceMode('tts');
  if(mode==='api'){
    if(!voiceField('ttsBase')||!voiceField('ttsKey')||!voiceField('ttsModel')||!voiceField('ttsVoice')){genToast('请先在语音设置填好 TTS 地址、Key、模型和音色');return}
    var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},45000);voiceSpeakCtl=ctl;
    try{
      var resp=await fetch(voiceEndpoint(voiceField('ttsBase'),'/audio/speech'),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+voiceField('ttsKey')},body:JSON.stringify({model:voiceField('ttsModel'),input:String(t).slice(0,2000),voice:voiceField('ttsVoice'),speed:set('chat-voice-rate',1)||1,response_format:'mp3'}),signal:ctl.signal});
      if(!resp.ok)throw Error('HTTP '+resp.status);
      var blob=await resp.blob();if(epoch!==voiceSpeakEpoch)return;
      if(!blob.size)throw Error('返回空音频');
      voiceUrl=URL.createObjectURL(blob);var a=new Audio(voiceUrl);voiceAudio=a;
      a.onended=function(){if(voiceAudio===a)stopSpeak()};await a.play();
    }catch(e){if(epoch===voiceSpeakEpoch){stopSpeak();genToast('TTS 未播放：'+(e.name==='AbortError'?'请求超时':e.message)+'；不会自动改用其他接口')}}
    finally{clearTimeout(timer);if(voiceSpeakCtl===ctl)voiceSpeakCtl=null}
    return;
  }
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){if(force)genToast('当前浏览器不支持系统朗读，可改用 TTS API');return}
  try{var u=new SpeechSynthesisUtterance(t);u.lang=set('voice-tts-lang','zh-CN')||'zh-CN';u.rate=set('chat-voice-rate',1)||1;
    u.onerror=function(e){if(epoch===voiceSpeakEpoch&&e.error!=='canceled'&&e.error!=='interrupted')genToast('系统朗读不可用，可去语音设置切换')};
    speechSynthesis.speak(u)
  }catch(e){genToast('系统朗读不可用')}
}
var micState='idle',micEpoch=0,micRec=null,micStream=null,micSR=null,micTimer=null,micCtl=null,micButton=document.getElementById('chat-voice-btn');
function micLabel(state){micState=state;var busy=state!=='idle';
  micButton.textContent=state==='recording'||state==='listening'?'⏹':busy?'…':'🎤';if(!busy&&micButton.dataset.idleIcon)micButton.innerHTML=micButton.dataset.idleIcon;micButton.setAttribute('aria-label',state==='recording'||state==='listening'?'停止语音输入':busy?'处理中':'语音输入');micButton.setAttribute('aria-pressed',busy?'true':'false')}
function releaseMic(){clearTimeout(micTimer);micTimer=null;if(micStream){micStream.getTracks().forEach(function(t){t.stop()});micStream=null}}
function cancelMic(){micEpoch++;if(micSR){try{micSR.abort()}catch(e){}micSR=null}
  if(micRec){var r=micRec;micRec=null;try{if(r.state!=='inactive')r.stop()}catch(e){}}
  if(micCtl){micCtl.abort();micCtl=null}releaseMic();micLabel('idle')}
function micError(e){var err=e&&e.name||e;
  if(['NotAllowedError','PermissionDeniedError','not-allowed','service-not-allowed'].includes(err))return '麦克风权限未获准或浏览器不支持当前识别服务。请检查网站/应用权限，或使用键盘语音输入';
  if(['NotFoundError','NotReadableError','audio-capture'].includes(err))return '无法使用麦克风，请确认设备没有被占用';
  if(err==='network')return '系统语音识别网络不可用，可改为识别 API 或键盘语音输入';
  return '语音输入失败，可在设置里切换方式（'+String(err||'未知错误')+'）';
}
function fillVoice(t){if(t){inp.value+=(inp.value?' ':'')+String(t).trim();saveDraft();genToast('已填入输入框，请确认文字后再发送')}}
async function startMic(){
  if(micState==='recording'){if(micRec&&micRec.state==='recording')micRec.stop();return}
  if(micState==='listening'){if(micSR)try{micSR.stop()}catch(e){cancelMic()}return}
  if(micState!=='idle')return;
  var mode=voiceMode('stt');if(mode==='off'){genToast('语音输入已关闭，请去语音设置开启');return}
  var epoch=++micEpoch;
  if(mode==='api'){
    var base=voiceField('sttBase'),key=voiceField('sttKey'),model=voiceField('sttModel');
    if(!base||!key||!model){genToast('请先填好识别 API 地址、Key、模型');return}
    var url;try{url=voiceEndpoint(base,'/audio/transcriptions')}catch(e){genToast(e.message);return}
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){genToast('当前浏览器不支持录音，请使用支持麦克风的浏览器或键盘语音输入');return}
    micLabel('requesting');
    try{
      var stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(epoch!==micEpoch){stream.getTracks().forEach(function(t){t.stop()});return}
      micStream=stream;var rec=new MediaRecorder(stream);micRec=rec;var parts=[];
      rec.ondataavailable=function(e){if(e.data&&e.data.size)parts.push(e.data)};
      rec.onerror=function(e){if(epoch===micEpoch){cancelMic();genToast(micError(e.error))}};
      rec.onstop=async function(){
        if(epoch!==micEpoch)return;
        micRec=null;releaseMic();micLabel('transcribing');
        var type=rec.mimeType||parts[0]?.type||'audio/webm',blob=new Blob(parts,{type:type});
        if(!blob.size){micLabel('idle');genToast('没有录到声音');return}
        var ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':type.includes('wav')?'wav':'webm';
        var fd=new FormData();fd.append('file',blob,'voice.'+ext);fd.append('model',model);
        var ctl=new AbortController(),timer=setTimeout(function(){ctl.abort()},45000);micCtl=ctl;
        try{var res=await fetch(url,{method:'POST',headers:{'Authorization':'Bearer '+key},body:fd,signal:ctl.signal});
          if(!res.ok)throw Error('HTTP '+res.status);var data=await res.json();
          if(epoch===micEpoch){if(typeof data.text==='string'&&data.text.trim())fillVoice(data.text);else genToast('未识别出文字')}
        }catch(e){if(epoch===micEpoch)genToast('识别 API 失败：'+(e.name==='AbortError'?'请求超时':e.message))}
        finally{clearTimeout(timer);if(epoch===micEpoch){micCtl=null;micLabel('idle')}}
      };
      rec.start();micLabel('recording');micTimer=setTimeout(function(){if(epoch===micEpoch&&rec.state==='recording')rec.stop()},60000);
      genToast('录音中 · 再点麦克风停止并发送录音至识别 API（最长 60 秒）');
    }catch(e){if(epoch===micEpoch){cancelMic();genToast(micError(e))}}
    return;
  }
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){genToast('此浏览器不支持系统语音识别，建议用键盘语音输入或识别 API');return}
  micLabel('requesting');
  try{var sr=new SR();micSR=sr;sr.lang=set('voice-stt-lang','zh-CN')||'zh-CN';sr.continuous=false;sr.interimResults=false;
    sr.onstart=function(){if(epoch===micEpoch)micLabel('listening')};
    sr.onresult=function(e){if(epoch===micEpoch){var r=e.results[e.resultIndex||0];if(r&&r[0])fillVoice(r[0].transcript)}};
    sr.onerror=function(e){if(epoch===micEpoch){genToast(micError(e.error));cancelMic()}};
    sr.onend=function(){if(epoch===micEpoch){micSR=null;micLabel('idle')}};
    sr.start();genToast('正在请求系统识别，请说话；再点一次停止');
  }catch(e){if(epoch===micEpoch){cancelMic();genToast(micError(e))}}
}
if(has('chat-voice')){
  micButton.hidden=false;micButton.addEventListener('click',startMic);
  var readButton=document.getElementById('chat-read-btn'),stopButton=document.getElementById('chat-stop-voice');
  readButton.hidden=false;stopButton.hidden=false;
  readButton.addEventListener('click',function(){var m=msgs().slice().reverse().find(function(x){return x.role==='ai'&&x.text&&!x.img});if(m)speak(m.text,true);else genToast('还没有可朗读的回复')});
  stopButton.addEventListener('click',function(){stopSpeak();genToast('朗读已停止')});
  window.pfStopVoice=function(){cancelMic();stopSpeak()};
  document.addEventListener('visibilitychange',function(){if(document.hidden)window.pfStopVoice()});
  window.addEventListener('pagehide',window.pfStopVoice);
}
`;
