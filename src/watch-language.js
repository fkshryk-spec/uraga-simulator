// Keep the viewer, renderer, selected vessel, history cursor and in-flight
// requests alive on language changes. Only text and accessible labels change.
export function watchLanguage(isEnglish){
  const tr=(ja,en)=>isEnglish()?en:ja;
  const listeners=[];
  tr.onChange=fn=>listeners.push(fn);
  tr.refresh=()=>listeners.forEach(fn=>fn());
  tr.message=node=>{
    let render;
    function refresh(){if(render)node.textContent=render();}
    tr.onChange(refresh);
    return label=>{render=label;refresh();};
  };
  tr.html=(root,template)=>{
    // Both versions have identical controls. Record only differences in
    // literal template text before adding dynamic nodes or binding events.
    const a=document.createElement('template'),b=document.createElement('template');
    a.innerHTML=template(ja=>ja);b.innerHTML=template((_,en)=>en);
    function bind(node,alt){
      if(node.nodeType===3){
        const ja=node.data,en=alt.data;
        if(ja!==en)tr.onChange(()=>node.data=tr(ja,en));
        return;
      }
      for(const attr of ['aria-label','title','placeholder']){
        const ja=node.getAttribute?.(attr),en=alt.getAttribute?.(attr);
        if(ja!==en)tr.onChange(()=>node.setAttribute(attr,tr(ja,en)));
      }
      node.childNodes.forEach((child,i)=>bind(child,alt.childNodes[i]));
    }
    const start=listeners.length;
    bind(a.content,b.content);
    if(isEnglish())for(let i=start;i<listeners.length;i++)listeners[i]();
    root.replaceChildren(a.content);
  };
  return tr;
}

const lights={'観音埼灯台':'Kannon Saki','海獺島灯台':'Ashika Shima','第二海堡灯台':'Daini Kaiho',
 '剱埼灯台':'Tsurugi Saki','友ケ島灯台':'Tomogashima','門埼灯台':'Kado Saki','鳴門飛島灯台':'Naruto Tobishima'};
export const needsLatin=text=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text);
export function watchPlace(p){
  if(p.en&&!needsLatin(p.en))return p.en;
  if(lights[p.name])return lights[p.name]+' Lighthouse';
  const beacon=/^中ノ瀬航路第(\d+)号灯標$/.exec(p.name);
  if(beacon)return 'Nakanose Route Beacon No. '+beacon[1];
  return needsLatin(p.name)?'':p.name;
}
