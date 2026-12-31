export const CALC_RUNTIME = `
<div class="app calc-app">
  <div class="calc-display"><div id="calc-expr" class="calc-expr">0</div>
  <div id="calc-res" class="calc-res" aria-live="polite"></div></div>
  <div class="calc-pad" id="calc-pad"></div>
  <div class="calc-hist-wrap"><div class="sub-title">历史(点一下回填)</div>
  <div id="calc-hist" class="calc-hist"></div></div>
</div>
<script>
(function(){
  // 安全求值:数字 + - * / % 括号 一元负号;无 eval(复用本体 pcalcEval 口径)
  function genCalcEval(expr){
    var s=String(expr).replace(/\\s+/g,'');var i=0;
    function peek(){return s[i];}
    function pctMod(){var n=s[i+1];return n!==undefined&&/[\\d.(]/.test(n);}
    function parseExpr(){var v=parseTerm();while(peek()==='+'||peek()==='-'){var op=s[i++];var r=parseTerm();v=op==='+'?v+r:v-r;}return v;}
    function parseTerm(){var v=parseFactor();while(peek()==='*'||peek()==='/'||peek()==='%'){var op=s[i++];var r=parseFactor();
      if(op==='*')v*=r;else if(op==='/'){if(r===0)throw new Error('div0');v/=r;}
      else{if(r===0)throw new Error('mod0');v=v%r;}}return v;}
    function parseFactor(){var v;
      if(peek()==='-'){i++;return -parseFactor();}
      if(peek()==='+'){i++;return parseFactor();}
      if(peek()==='('){i++;v=parseExpr();if(peek()!==')')throw new Error('paren');i++;}
      else{var m=s.slice(i).match(/^\\d*\\.?\\d+/);if(!m)throw new Error('num');i+=m[0].length;v=parseFloat(m[0]);}
      while(peek()==='%'&&!pctMod()){i++;v=v/100;}
      return v;}
    var v=parseExpr();if(i<s.length)throw new Error('trailing');
    if(!isFinite(v))throw new Error('inf');
    return Math.round(v*1e10)/1e10;
  }
  window.__genCalcEval=genCalcEval;
  var expr='',justEq=false;
  var exprEl=document.getElementById('calc-expr'),resEl=document.getElementById('calc-res');
  var histEl=document.getElementById('calc-hist');
  function hist(){try{var a=JSON.parse(pfDB.getItem('gen_calc_hist')||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
  function renderHist(){var h=hist();histEl.innerHTML=h.length?h.map(function(x,idx){
    return '<button type="button" class="hist-item" data-hist="'+idx+'">'+genEsc(x.e)+' = <b>'+genEsc(x.r)+'</b></button>';}).join('')
    :'<p class="muted">还没有记录,算一笔试试。</p>';}
  function show(){exprEl.textContent=expr||'0';
    if(expr&&!justEq){try{resEl.textContent='= '+genCalcEval(expr);}catch(e){resEl.textContent='';}}
    else if(!justEq)resEl.textContent='';}
  function press(k){
    if(k==='C'){expr='';justEq=false;resEl.textContent='';}
    else if(k==='⌫'){expr=expr.slice(0,-1);justEq=false;}
    else if(k==='='){if(!expr)return;
      try{var r=genCalcEval(expr);var h=hist();h.unshift({e:expr,r:r});pfDB.setItem('gen_calc_hist',JSON.stringify(h.slice(0,genSetting('calc-history')||30)));
        resEl.textContent=expr+' =';expr=String(r);justEq=true;renderHist();}
      catch(e){resEl.textContent='算式不对,检查一下';return;}}
    else{if(justEq&&/[0-9.(]/.test(k)){expr='';}justEq=false;if(expr.length<40)expr+=k;}
    show();
  }
  var keys=['C','(',')','⌫','7','8','9','÷','4','5','6','×','1','2','3','-','0','.','%','+','='];
  var pad=document.getElementById('calc-pad');
  pad.innerHTML=keys.map(function(k){
    var cls='calc-key'+(k==='='?' eq':(/[÷×+\\-()%]/.test(k)?' op':(k==='C'||k==='⌫'?' fn':'')));
    return '<button type="button" class="'+cls+'" data-key="'+k+'" aria-label="'+k+'">'+k+'</button>';}).join('');
  pad.addEventListener('click',function(ev){var b=ev.target.closest('[data-key]');if(!b)return;
    var k=b.getAttribute('data-key');press(k==='÷'?'/':k==='×'?'*':k);});
  histEl.addEventListener('click',function(ev){var b=ev.target.closest('[data-hist]');if(!b)return;
    var h=hist()[+b.getAttribute('data-hist')];if(h){expr=String(h.r);justEq=true;resEl.textContent=h.e+' =';show();}});
  document.addEventListener('keydown',function(ev){
    var page=document.getElementById('page-calculator');if(!page||page.hidden)return;
    if(/^[0-9.+\\-*/%()]$/.test(ev.key))press(ev.key);
    else if(ev.key==='Enter'||ev.key==='=')press('=');
    else if(ev.key==='Backspace')press('⌫');
    else if(ev.key==='Escape')press('C');});
  renderHist();show();
})();
</script>`;
