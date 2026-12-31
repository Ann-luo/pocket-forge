/** App authors can use this small DOM kit without a framework dependency. */
export function element<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',text=''){
  const node=document.createElement(tag);
  node.className=cls;
  node.textContent=text;
  return node;
}
export function panel(title:string,...rows:HTMLElement[]){
  const el=element('section','pf-panel');
  el.append(element('h3','',title),...rows);
  return el;
}
export function action(label:string,run:()=>void,kind:'primary'|'ghost'|'danger'='primary'){
  const el=element('button',kind==='danger'?'ghost-btn danger':kind+'-btn',label);
  el.type='button';el.onclick=run;return el;
}
export function empty(message:string){
  const text=element('p','empty-state',message);
  text.setAttribute('role','status');
  return text;
}
