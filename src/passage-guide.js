import guide from '../data/signal-guide.json' with {type:'json'};
import quays from '../data/quay-locations.json' with {type:'json'};
import {mountDressOptions} from './full-dress.js';
import {appendPublications} from './route-publications.js';
import {mountTides} from './passage-tides.js';
import {jpRouteAudit} from './jp-route-audit.js';
import {signalById} from './route-signal-table.js';
import {selfIntent} from './route-signal-plan.js';
import {paintFlag,paintHoist} from './route-flag-paint.js';

const routes=Object.values(jpRouteAudit);
const portNames=[...new Set(['関門港','京浜港','阪神港','千葉港',...guide.ports.map(p=>p[0])])];
const eGov='https://laws.e-gov.go.jp/law/';
const jcg='https://www.kaiho.mlit.go.jp/safety/safety-navigation/items/260601_port-law_11-';
function add(box,tag,text,cls){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(text)e.textContent=text;
  box.append(e);
  return e;
}
function link(box,url,label){
  const a=add(box,'a',label);a.href=url;a.rel='noopener noreferrer';a.target='_blank';return a;
}
function pick(box,title,choices,value,onpick){
  const label=add(box,'label',title),select=add(label,'select');
  choices.forEach(([val,name])=>select.add(new Option(name,val)));
  if(value!=null&&choices.some(c=>c[0]===value))select.value=value;
  select.onchange=()=>onpick(select.value);
  return select.value;
}
function action(box,text,fn){
  const b=add(box,'button',text);b.type='button';b.onclick=fn;return b;
}
function names(flags,en){
  return [...flags].map((f,i)=>i===0?(en?'Substitute '+f:'第'+f+'代表旗'):
    /\d/.test(f)?(en?'Numeral '+f:'数字旗'+f):(en?f:f+'旗')).join('  /  ');
}
function signalBox(parent,flags,tr){
  const box=add(parent,'div',null,'pgSignal'),en=tr(false,true);
  if(flags){
    const canvas=add(box,'canvas');paintHoist(canvas,flags);
    canvas.setAttribute('aria-label',names(flags,en));
  }
  const info=add(box,'div');
  add(info,'small',tr('昼間の掲揚順　上から下へ','Day hoist · top to bottom'));
  add(info,'h3',flags?names(flags,en):tr('行先旗の指定なし','No destination hoist'));
  return info;
}
function soundBox(box,seq,tr){
  const strip=add(box,'div',null,'pgBlasts');
  add(strip,'b',tr('夜間の汽笛','Night'));
  seq.forEach((pattern,i)=>{
    if(i)add(strip,'span','→');
    const group=add(strip,'div');
    for(const c of pattern)add(group,'i',c==='-'?tr('長','L'):tr('短','S'),c==='-'?'long':'short');
  });
}
function details(box,title,text,open=false){
  const d=add(box,'details');d.open=open;add(d,'summary',title);add(d,'p',text);return d;
}
function paintLibrary(box,tr){
  const grid=add(box,'div',null,'pgLibrary');
  for(const f of ['1','2','3',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',...[...'0123456789'].map(i=>'n'+i),'red']){
    const cell=add(grid,'div'),canvas=add(cell,'canvas');
    canvas.width=112;canvas.height=72;
    const num=f.startsWith('n');
    paintFlag(canvas.getContext('2d'),f,2,num?9:2,108,num?54:68);
    add(cell,'span',f==='red'?tr('赤旗','Red'):num?tr('数字旗','No. ')+f[1]:
      /\d/.test(f)?tr('第'+f+'代表旗','Substitute '+f):f+tr('旗',''));
  }
  add(box,'p',tr('赤旗とB旗、数字旗と代表旗は別の旗です。行先信号は指定の順に上から読みます。','Read hoists from top to bottom. A red flag differs from B. Substitutes differ from numerals.'));
  link(box,'https://www.kaiho.mlit.go.jp/safety/safety-navigation/items/260401_keikai-tebiki.pdf#page=39',tr('海上保安庁　国際信号旗の図','JCG · Signal flags'));
}
export function setupPassage(getSim,tr,isDay,refresh){
  const dialog=add(document.body,'dialog');dialog.id='passageGuide';dialog.setAttribute('aria-labelledby','pgTitle');
  let planning=false,savedTab=0,tab=0,dispose,sim,port='関門港',district='',target,route,selected,arrival,day;
  function clear(){
    dispose?.();dispose=null;dialog.replaceChildren();
  }
  function paint(){
    clear();
    const en=tr(false,true);
    const title=add(dialog,'div',null,'pgHeader');
    const banner=add(title,'div');
    add(banner,'h2',tr('航路・潮・信号旗','Passage guide')).id='pgTitle';
    add(banner,'small',tr('シミュレーター専用　実航海には使えません','Simulation only · Not for navigation'));
    const close=action(title,'×',()=>dialog.close());
    close.setAttribute('aria-label',tr('閉じる','Close'));
    const nav=add(dialog,'div',null,'pgNav');
    const tabs=[tr('進路信号','Signals'),tr('港と旗','Ports'),tr('潮流・潮汐','Tides'),tr('航路資料','References'),tr('旗一覧','Flags')];
    tabs.forEach((t,i)=>{
      const b=action(nav,t,()=>{if(tab!==i){tab=i;paint();dialog.querySelectorAll('.pgNav button')[i].focus();}});
      b.hidden=planning&&i!==2&&i!==3;
      b.setAttribute('aria-pressed',String(i===tab));
    });
    const box=add(dialog,'section',null,'pgContent');
    if(tab===3){
      add(box,'h3',tr('航路誌・水路通報・灯台表','Sailing directions, notices and lights'));
      appendPublications(box,null,null,null,en);
      box.querySelector('details').open=true;
      return;
    }
    if(tab===2){mountTides(box,{sim,tr,arrival});return;}
    if(tab===4){mountDressOptions(box,sim,en);paintLibrary(box,tr);return;}
    const tools=add(box,'div',null,'pgSelectors');
    const state=selfIntent(sim);
    function mast(active,activate){
      const row=add(box,'div',null,'pgActions');
      const b=action(row,active?tr('参考表示を解除','Clear selection'):tr('自船の参考表示に選ぶ','Use as reference'),()=>{
        sim.showIntentFlag=false;sim.portHoist=null;sim.routeSignalSelection={area:state.area,id:'none'};
        if(!active)activate();
        refresh();paint();
      });
      b.className='pgApply';
      const label=add(row,'label'),toggle=add(label,'input');
      toggle.type='checkbox';toggle.checked=active&&!!sim.showIntentFlag;
      toggle.onchange=()=>{
        if(toggle.checked&&!active)activate();
        sim.showIntentFlag=toggle.checked;refresh();paint();
      };
      label.append(tr('昼に自船マストへ掲揚','Hoist on own mast by day'));
    }
    if(tab===0){
      route=pick(tools,tr('航路','Channel'),routes.map(r=>[r.name,r.name]),route,v=>{route=v;selected=null;paint();});
      const choices=[];
      guide.routes.forEach(([msg],index)=>{
        if(!msg.includes(route))return;
        const n=String(index+1),row=signalById.get(n);
        choices.push([n,(en?'No. '+n:msg.split(' ')[0]+'号')+'　'+tr(row.ja,row.en)]);
      });
      selected=pick(tools,tr('該当する進路','Intended passage'),choices,selected,v=>{selected=v;paint();});
      const [msg,hoist,night]=guide.routes[+selected-1],r=signalById.get(selected);
      const info=signalBox(box,r.flags,tr);
      soundBox(info,r.sounds,tr);
      add(info,'small',tr('長＝長音　短＝短音　→ は別の地点での吹鳴','L = long, S = short. Arrows separate locations.'));
      if(state.area===r.area&&state.eligible){
        mast(state.row?.id===selected&&!sim.portHoist,()=>{
          sim.routeSignalSelection={area:state.area,id:selected};sim.portHoist=null;
        });
      }else add(box,'p',tr('資料を閲覧中。対象海域・船型では自船用に選択できます。','Preview · Select on a qualifying vessel in this area.'),'pgNote');
      add(box,'p',tr('汽笛を備えた総トン数100トン以上の船舶で、該当する進路が対象。参考表示のみで、操船は自由です。','Matching passage, whistle fitted, 100 GT or above. Advisory only.'),'pgNote');
      add(box,'h3',tr('対象と境界','Passage and limits'));
      add(box,'p',msg.replace(/^(\S+) /,'$1号　'));
      details(box,tr('昼　旗を掲げる区間','Day · Hoist interval'),hoist,day);
      details(box,tr('夜　汽笛を鳴らす地点と時機','Night · When to sound the whistle'),night,!day);
      const a=routes.find(r=>r.name===route);
      details(box,tr('通報・速力・通航上の注意','Reporting, speed and traffic'),[a.speed?.note||a.extra,a.vts.note,a.report.note,a.size.note].join('\n'));
      const foot=add(box,'div',null,'pgFooter');
      link(foot,eGov+'348M50000800009',tr('海上交通安全法施行規則 6条・別表第二','JCG rules · Table II'));
      link(foot,eGov+'347AC0000000115',tr('海上交通安全法','Maritime Traffic Safety Act'));
      add(box,'small',tr('鳴門海峡・友ヶ島水道・速吸瀬戸・早崎瀬戸はこの別表の対象外です。','Naruto, Tomogashima, Hayasui and Hayasaki are outside this table.'));
    }else{
      port=pick(tools,tr('港','Port'),portNames.map(n=>[n,n]),port,v=>{port=v;district='';target=null;paint();});
      const all=guide.ports.filter(r=>r[0]===port);
      const areas=[...new Set(all.map(r=>r[1]||r[5]))];
      if(areas.length>1)district=pick(tools,tr('区・進路','District'),areas.map(a=>[a,a]),district,v=>{district=v;target=null;paint();});
      else district=areas[0];
      const subset=all.filter(r=>(r[1]||r[5])===district);
      target=pick(tools,tr('行先・岸壁','Destination'),subset.map((r,i)=>[String(i),r[3].split('に向かって航行')[0].slice(0,68)]),target,v=>{target=v;paint();});
      const [,zone,flags,msg,ais,kind]=subset[+target];
      const info=signalBox(box,flags,tr);
      add(info,'small',tr('AIS 目的地欄','AIS destination'));
      add(info,'strong',ais.startsWith('/')?tr('仕向港記号等の後に ','Append ')+ais:ais||tr('出発港の追加記号なし','No departure suffix'));
      add(box,'h3',[port,zone,kind].filter(Boolean).join('　'));
      add(box,'p',msg);
      if(!flags&&sim.portHoist)action(box,tr('前の港の旗を外す','Clear port hoist'),()=>{sim.portHoist=null;sim.showIntentFlag=false;refresh();paint();});
      if(flags) mast(sim.portHoist?.key===[port,district,target].join(':'),()=>{
        sim.portHoist={key:[port,district,target].join(':'),flags,ja:port+' '+zone+' '+(ais||kind),en:'Port '+(ais||flags)};
        sim.routeSignalSelection={area:state.area,id:'none'};
      });
      if(port==='関門港'){
        const note=add(box,'div',null,'pgNumeric'),c=add(note,'canvas');c.width=100;c.height=50;
        paintFlag(c.getContext('2d'),'n1',0,0,100,50);
        add(note,'span',tr('関門港の総トン数300トン超の船の数字旗1は、進路の第1代表旗とは別です。','Kanmon · Over 300 GT, numeral 1 is separate from substitute 1.'));
      }
      const pins=quays.filter(([id,s])=>ais==='>JP '+id+' '+s);
      if(!pins.length&&kind==='入港')add(box,'small',tr('岸壁位置は未確認','Berth location unverified'));
      for(const [,,name,lon,lat,url] of pins){
        const row=add(box,'div',null,'pgFooter');
        link(row,'https://maps.gsi.go.jp/#17/'+lat+'/'+lon+'/&base=std&ls=std&disp=1&vs=c1m0f1',name+tr('　地理院地図で中心を表示',' · GSI map'));
        link(row,url,tr('位置の出典','Position source'));
      }
      add(box,'p',tr('昼間、対象港内を航行する間に船首などの見やすい場所に掲揚。大きさを問わず、旗を備えない場合や夜間は除きます。AISは入力例のみで送信しません。','Daytime in port, when the flags are carried. AIS examples are not transmitted.'),'pgNote');
      const foot=add(box,'div',null,'pgFooter');
      link(foot,eGov+'323M40000800029','港則法施行規則 11条');
      link(foot,jcg+'2.pdf','海保告示35号　旗');
      link(foot,jcg+'1.pdf','海保告示94号　AIS');
      if(port==='関門港')link(foot,'https://www6.kaiho.mlit.go.jp/kanmon/info/tab/user_guide/ja.pdf','関門海峡海上交通センター');
    }
  }
  function open(){
    sim=getSim();const s=selfIntent(sim);
    selected=s.row?.id;route=routes.find(a=>guide.routes[+selected-1]?.[0].includes(a.name))?.name;
    route??=({akashi:'明石海峡航路',kurushima:'来島海峡航路',bisan:'備讃瀬戸東航路',irago:'伊良湖水道航路'})[s.area];
    arrival=null;day=isDay();
    refresh();paint();dialog.showModal();
  }
  dialog.addEventListener('arrival-tides',e=>{arrival=e.detail;tab=2;paint();});
  dialog.addEventListener('open-planner',()=>{
    if(dialog.open)return;
    savedTab=tab;planning=true;tab=3;arrival=null;
    sim={epoch:Date.now(),time:0,own:{x:0,z:0,heading:0}};
    paint();dialog.showModal();
  });
  dialog.addEventListener('close',()=>{
    if(planning){tab=savedTab;planning=false;}
    clear();
  });
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  for(const id of ['passageOpen','passageTools'])document.getElementById(id).onclick=open;
  return dialog;
}
