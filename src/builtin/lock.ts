export const LOCK_RUNTIME = `
<div class="app lock-app">
  <p class="muted">给这台小手机加一道数字密码锁。密码只以加盐哈希存在这台小手机本地,
  明文不落盘、不进配方、不进备份。忘记密码时地址后加 #rescue 进救急页清除,不会锁死。</p>
  <div id="lock-state" class="sub-title"></div>
  <label>新密码(4-8 位数字)<input id="lock-new" type="password" inputmode="numeric"
    maxlength="8" autocomplete="off" placeholder="比如 2468"></label>
  <label>再输一遍确认<input id="lock-confirm" type="password" inputmode="numeric"
    maxlength="8" autocomplete="off"></label>
  <label id="lock-old-wrap" hidden>当前密码(改/删时要验)<input id="lock-old" type="password"
    inputmode="numeric" maxlength="8" autocomplete="off"></label>
  <div class="btn-row">
    <button type="button" class="primary-btn" id="lock-set">设置密码</button>
    <button type="button" class="ghost-btn" id="lock-now">立即锁定</button>
    <button type="button" class="ghost-btn danger" id="lock-remove">删除密码</button>
  </div>
  <p class="muted">切到后台再回来会自动上锁。输错多次会短暂等待,但永远不会永久锁死。</p>
</div>
<script>
(function(){
  function state(){
    var has=window.genLock&&genLock.hasPin();
    document.getElementById('lock-state').textContent=has?'已设置密码,打开小手机要先解锁':'还没有密码,设置后生效';
    document.getElementById('lock-old-wrap').hidden=!has;
    document.getElementById('lock-set').textContent=has?'修改密码':'设置密码';
  }
  function checkOld(){
    if(!genLock.hasPin())return true;
    if(genLock.verify(document.getElementById('lock-old').value))return true;
    genToast('当前密码不对');return false;
  }
  document.getElementById('lock-set').addEventListener('click',function(){
    var a=document.getElementById('lock-new').value;
    var b=document.getElementById('lock-confirm').value;
    if(!/^\\d{4,8}$/.test(a)){genToast('密码要 4-8 位数字');return;}
    if(a!==b){genToast('两次输入不一样');return;}
    if(!checkOld())return;
    try{genLock.setPin(a);}catch(e){genToast(e.message);return;}
    document.getElementById('lock-new').value='';
    document.getElementById('lock-confirm').value='';
    document.getElementById('lock-old').value='';
    state();genToast('密码已设置,下次打开要解锁');
  });
  document.getElementById('lock-now').addEventListener('click',function(){
    if(!genLock.hasPin()){genToast('先设置密码');return;}
    genLock.lockNow();
  });
  document.getElementById('lock-remove').addEventListener('click',function(){
    if(!genLock.hasPin()){genToast('本来就没有密码');return;}
    if(!checkOld())return;
    genLock.clear();state();genToast('密码已删除');
  });
  window.pfRefreshPinSettings=state;state();
})();
</script>`;
