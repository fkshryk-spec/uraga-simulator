import {gl} from './ghost-language.js';
import {aliasWords} from './ghost-alias.js';

export const keyLayouts={
  qwerty:['1234567890','qwertyuiop','asdfghjkl','zxcvbnm'],
  abc:['abcdefghi','jklmnopqr','stuvwxyz','1234567890']
};
export function filterKeys(value){
  return value.replace(/[^A-Za-z0-9 _.'-]/g,'').slice(0,20);
}
export function shipKeys(host,field,result,apply){
  let caps=false,order='qwerty';
  const pad=document.createElement('details');
  pad.innerHTML=`<summary style="font-size:14px;cursor:pointer;color:#96f1db">画面で入力　キーボード順 / ABC順</summary>
    <div style="display:flex;gap:5px;margin:6px 0"><button type="button" data-layout="qwerty">キーボード順</button><button type="button" data-layout="abc">ABC順</button></div>
    <div data-choices style="display:flex;gap:4px;overflow:auto;margin-bottom:6px;min-height:34px"></div>
    <div data-keys style="display:grid;gap:4px"></div>
    <div style="display:flex;flex-wrap:wrap;gap:5px;margin:6px 0"><button type="button" data-upper>大文字</button><button type="button" data-del>1字消す</button><button type="button" data-wipe>全消し</button><button type="button" data-end style="background:#96f1db;color:#082635">決定</button></div>`;
  host.after(pad);
  const choices=pad.querySelector('[data-choices]'),board=pad.querySelector('[data-keys]');
  const hint=()=>{
    choices.replaceChildren();
    const typed=field.value;
    const stem=typed.match(/[A-Za-z]*$/)[0],head=typed.slice(0,typed.length-stem.length);
    const items=aliasWords.filter(w=>w.startsWith(stem.toLowerCase())&&w.length>stem.length&&head.length+w.length<=20);
    for(const word of items.slice(0,7)){
      const button=document.createElement('button');
      button.type='button';button.style.cssText='font-size:13px;min-height:32px;padding:2px 9px;flex-shrink:0;border-radius:16px;color:#a4ebd9';
      const suggestion=stem+word.slice(stem.length);
      button.textContent=suggestion;
      button.onclick=()=>set(head+suggestion);
      choices.append(button);
    }
    if(!items.length)choices.textContent=gl('登録語を区切って入力　例　Sea Star7',"Try a listed word, e.g. Sea Star7");
  };
  function set(s){
    const clean=filterKeys(s);
    field.value=clean;
    field.removeAttribute('aria-invalid');
    result.textContent=s===clean?gl('編集中　',"Editing  ")+clean.length+' / 20':s.length>20?gl('20文字までです',"Maximum 20 characters."):gl('使えない文字を削除しました。半角の英数字と空白、_ - . \' が使えます。',"Invalid characters removed. Use ASCII letters, digits, space, _ - . or an apostrophe.");
    result.style.color=s===clean?'#ace9db':'#ffd185';
    hint();
  }
  function draw(){
    board.replaceChildren();
    for(const b of pad.querySelectorAll('[data-layout]')){
      b.setAttribute('aria-pressed',b.dataset.layout===order);
      b.style.cssText='flex:1;min-width:0;padding:4px 2px;font-size:13px;'+(b.dataset.layout===order?'background:#96f1db;color:#092531':'');
    }
    for(const line of [...keyLayouts[order],"_-. '"]){
      const row=document.createElement('div');
      row.style.cssText='display:grid;gap:3px;grid-template-columns:repeat('+line.length+',minmax(0,1fr))';
      for(const letter of line){
        const ch=caps?letter.toUpperCase():letter;
        const key=document.createElement('button');key.type='button';key.dataset.char=ch;
        key.textContent=ch===' '?gl('空白',"Space"):ch;
        key.style.cssText='font:600 '+(ch===' '?'12':'16')+'px/1.15 monospace;padding:0;min-width:0;min-height:38px;width:100%;border-radius:6px;touch-action:manipulation';
        key.onclick=()=>set(field.value+ch);
        row.append(key);
      }
      board.append(row);
    }
  }
  pad.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{order=b.dataset.layout;draw();});
  const upper=pad.querySelector('[data-upper]');
  upper.onclick=()=>{caps=!caps;upper.textContent=caps?gl('小文字',"Lowercase"):gl('大文字',"Uppercase");draw();};
  for(const b of pad.querySelectorAll('[data-upper],[data-wipe],[data-del],[data-end]'))b.style.cssText+=';flex:1;padding:4px 1px;min-width:48px;font-size:12px';
  pad.querySelector('[data-wipe]').onclick=()=>set('');
  pad.querySelector('[data-del]').onclick=()=>set(field.value.slice(0,-1));
  pad.querySelector('[data-end]').onclick=()=>{if(apply())pad.open=false;};
  pad.ontoggle=()=>{if(pad.open){draw();hint();}};
  field.inputMode='none';
  field.onclick=()=>{pad.open=true;};
  field.oninput=e=>{if(!e.isComposing)set(field.value);};
  field.oncompositionend=()=>set(field.value);
  field.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();if(apply())pad.open=false;}};
  return ()=>{pad.open=false;choices.replaceChildren();};
}
