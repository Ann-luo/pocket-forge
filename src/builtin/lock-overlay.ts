export const LOCK_OVERLAY = `
<div id="pinlock" hidden role="dialog" aria-label="锁屏密码" data-pf-lock="pin" data-lock-style="__PF_LOCK_STYLE__">
  <!-- pf-lock-scene -->
  <div class="hero-name">输入密码解锁</div>
  <input id="pin-input" type="password" inputmode="numeric" autocomplete="off"
    maxlength="8" placeholder="4-8 位数字密码" aria-label="锁屏密码">
  <div id="pin-msg" class="muted" role="status"></div>
  <button type="button" class="primary-btn pf-lock-action" id="pin-unlock">解锁</button>
  <a href="#rescue" id="pin-forgot" class="pf-lock-rescue">忘记密码？打开救急中心</a><small class="pf-lock-hint">HTML 地址末尾加 #rescue 也能进入救急页。</small>
</div>
<script>
(function(){
  var el=document.getElementById('pinlock');
  var inp=document.getElementById('pin-input');
  var msg=document.getElementById('pin-msg');
  var fails=0,waitUntil=0;
  function show(){if(window.genLock&&genLock.hasPin()&&location.hash!=='#rescue'){
    el.hidden=false;var visual=document.querySelector('.pf-visual-lock');if(visual)visual.hidden=true;inp.value='';}}
  function tryUnlock(){
    var now=Date.now();
    if(now<waitUntil){msg.textContent='试得太快了,等 '+Math.ceil((waitUntil-now)/1000)+' 秒再试';return;}
    if(genLock.verify(inp.value)){fails=0;el.hidden=true;msg.textContent='';genToast('已解锁');}
    else{fails++;inp.value='';
      var wait=Math.min(30,Math.pow(2,Math.max(0,fails-3)));
      if(fails>=3)waitUntil=now+wait*1000;
      msg.textContent='密码不对'+(fails>=3?',等 '+wait+' 秒再试':'')+'。忘记密码可去救急页清除,不会锁死。';
      el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');}
  }
  document.getElementById('pin-unlock').addEventListener('click',tryUnlock);
  inp.addEventListener('keydown',function(e){if(e.key==='Enter')tryUnlock();});
  document.getElementById('pin-forgot').addEventListener('click',function(e){e.preventDefault();pfOpenRescue(true);});
  document.addEventListener('visibilitychange',function(){
    if(document.hidden&&window.genLock)genLock.lockNow();});
  show();
})();
</script>`;
