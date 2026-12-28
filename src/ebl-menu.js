import {positionText} from './coordinates.js';
import {formatDistance} from './distance.js';
import {plotRows,plotInks,plotDashes,bearingTo,bearingText,chartPoint,setMarkers,trackMarkers,clearMarkers,
  hasMarkers,routeMarkers,markerRows,drawMarkers} from './ebl-chart.js';

// EBL and VRM are set on the full chart, from a menu at the pointer, and read
// there. The small chart shows the lines and rings. The markers live here,
// not on the simulation: the voyage log snapshots sim, and a resumed or
// restarted voyage keeps what was plotted.
export function setupPlot({getSim,tr}){
  const markers={};
  let canvas,menu,list,redraw=()=>{},frame,point,route,adjust,press,timer,shown;
  let held=false,skip=false,touch=false,down=false,lifted=-1e9;
  const at=e=>{
    const box=canvas.getBoundingClientRect();
    return chartPoint(frame,e.clientX-box.left,e.clientY-box.top);
  };
  function readout(own){
    const range=Math.hypot(point.x-own.x,point.z-own.z),cursor=menu.firstChild;
    const text=positionText(point)+'\n'+tr('自船から ','From own ship ')+
      (range*frame.m<4?'—':bearingText(bearingTo(own,point)))+tr('　','  ')+formatDistance(range);
    if(cursor.textContent!==text)cursor.textContent=text;
  }
  function hide(){
    if(!point)return;
    point=null;
    // The keyboard goes back to the chart with the menu.
    const inside=menu.contains(document.activeElement);
    menu.hidden=true;
    if(inside)canvas.focus({preventScroll:true});
  }
  function settle(){
    adjust=null;redraw();
  }
  function cancel(){
    if(!adjust)return;
    plotRows[adjust.row].forEach((name,i)=>{
      if(adjust.before[i])markers[name]=adjust.before[i];
      else delete markers[name];
    });
    settle();
  }
  function open(e){
    if(!frame)return;
    cancel();
    point=at(e);
    for(const row of menu.querySelectorAll('[data-row]'))
      row.lastChild.disabled=!hasMarkers(markers,row.dataset.row);
    menu.lastChild.disabled=!hasMarkers(markers);
    readout(getSim().own);
    menu.hidden=false;
    // Open away from the nearer edges, then stay inside the chart.
    const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
    const w=menu.offsetWidth,h=menu.offsetHeight;
    menu.style.left=Math.max(6,Math.min(box.width-w-6,x+w+6>box.width?x-w:x))+'px';
    menu.style.top=Math.max(6,Math.min(box.height-h-6,y+h+6>box.height?y-h:y))+'px';
    menu.focus({preventScroll:true});
  }
  function choose(e){
    const button=e.target.closest('button');
    // The menu may open under the finger of a long press. Lifting it is not
    // a choice. A key reports no click count.
    if(!button||held&&e.detail)return;
    const {row}=button.parentElement.dataset,{act}=button.dataset,{own}=getSim();
    if(!row)clearMarkers(markers);
    else if(act==='clear')clearMarkers(markers,row);
    else if(act==='ship')setMarkers(markers,row,null,point,own,frame);
    else{
      // The origin stays where it was picked. The marker first passes through
      // own ship, then follows the pointer until a tap fixes it.
      adjust={row,before:plotRows[row].map(name=>markers[name])};
      setMarkers(markers,row,point,own,own,frame);
    }
    hide();redraw();
  }
  // A tap reports whole pixels and never moves. Aim on every press and move,
  // so that the tap only has to fix what is already shown.
  function aim(e){
    if(!adjust||!frame)return;
    trackMarkers(markers,adjust.row,at(e));
    redraw();
  }
  // The readout sits on the chart, with a sample of each line on the halo
  // its line has there.
  function show(){
    const rows=markerRows(markers),{inks,halo}=frame;
    const hint=!adjust?'':touch?tr('タップで確定 · 長押しで取消','Tap to set · long press to cancel'):
      tr('クリックかEnterで確定 · Escで取消','Click or Enter to set · Esc to cancel');
    const key=[inks,hint,...rows.map(r=>r.text)].join();
    if(key===shown)return;
    shown=key;list.hidden=!rows.length;
    list.innerHTML=rows.map(({name,text})=>{
      const set=name.at(-1)-1;
      return '<span><svg width="28" height="8" style="background:'+halo+'" aria-hidden="true"><path d="M2 4H26" stroke="'+
        inks[set]+'" stroke-width="2" stroke-dasharray="'+plotDashes[set].join(' ')+'"/></svg>'+text+'</span>';
    }).join('')+(hint&&'<small>'+hint+'</small>');
  }
  function close(){
    hide();cancel();
  }
  document.addEventListener('pointerdown',e=>{
    // A second finger is not a new press.
    if(!e.isPrimary)return;
    touch=e.pointerType!=='mouse';
    held=false;
    if(!point||menu.contains(e.target))return;
    // The press that dismisses the menu must not also select a target.
    held=e.target===canvas;
    hide();
  },true);
  document.addEventListener('focusin',e=>{
    if(point&&!menu.contains(e.target))hide();
  });
  window.addEventListener('blur',hide);
  window.addEventListener('resize',hide);
  // Escape takes one step back here and goes no further: this listener is
  // ahead of main.js's, which would leave the chart. Enter on the chart
  // keeps a marker as it is shown, for those who cannot tap it, but not
  // while it is still held from choosing in the menu. An open dialog keeps
  // the keys for itself.
  window.addEventListener('keydown',e=>{
    if(!point&&!adjust||document.querySelector('dialog[open]'))return;
    const keep=adjust&&e.key==='Enter'&&!e.repeat&&e.target===canvas;
    if(!keep&&e.key!=='Escape')return;
    e.stopImmediatePropagation();
    if(keep)settle();
    else close();
  });
  return {
    // The full chart builds its page again for another language, so the menu
    // and the readout are made with each canvas.
    attach(target,refresh){
      canvas=target;redraw=refresh;frame=point=null;shown='';
      menu=document.createElement('section');
      menu.id='plotMenu';menu.hidden=true;menu.tabIndex=-1;
      menu.setAttribute('aria-label','EBL / VRM');
      const acts=[['ship',tr('自船から','From ship')],['here',tr('ここを起点','From here')],['clear',tr('消去','Clear')]];
      menu.innerHTML='<p></p>'+Object.keys(plotRows).map(row=>
        '<div role="group" aria-label="'+row+'" data-row="'+row+'"><b>'+row+'</b>'+
        acts.map(([act,label])=>'<button type="button" data-act="'+act+'">'+label+'</button>').join('')+'</div>').join('')+
        '<button type="button">'+tr('すべて消去','Clear all')+'</button>';
      menu.addEventListener('click',choose);
      // The browser's own menu does not open over this one.
      menu.addEventListener('contextmenu',e=>e.preventDefault());
      list=document.createElement('div');
      list.id='plotList';list.hidden=true;
      canvas.after(list);canvas.parentElement.append(menu);
      canvas.addEventListener('contextmenu',e=>{
        e.preventDefault();
        clearTimeout(timer);press=null;
        // Where the menu comes with the press, the lift is not a tap.
        held=true;
        // A key asks without a pointer, and browsers do not agree where that
        // is. The menu then opens on the middle of the chart.
        const box=canvas.getBoundingClientRect();
        open(e.button===2||down||e.timeStamp-lifted<300?e:{clientX:box.left+box.width/2,clientY:box.top+box.height/2});
      });
      canvas.addEventListener('pointerdown',e=>{
        // A second finger ends a long press. Like the chart, the tool then
        // follows the first pointer only.
        clearTimeout(timer);press=null;
        if(!e.isPrimary)return;
        down=true;
        // The button that asks for the menu neither pans nor taps.
        skip=e.button===2;
        aim(e);
        // A long press opens the menu for a finger or a pen, which may have
        // no right button.
        if(e.pointerType==='mouse')return;
        press={clientX:e.clientX,clientY:e.clientY};
        timer=setTimeout(()=>{held=true;open(press);press=null;},550);
      });
      canvas.addEventListener('pointermove',e=>{
        if(!e.isPrimary)return;
        // The chart starts to pan from the same four pixels.
        if(press&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>4){clearTimeout(timer);press=null;}
        // A right button that joins a press is still the button for the menu.
        if(e.buttons&2)skip=true;
        // The press has aimed already. While it lasts the chart may pan, and
        // the point it took stays under the pointer.
        if(!e.buttons)aim(e);
      });
      for(const name of ['pointerup','pointercancel'])canvas.addEventListener(name,e=>{
        if(!e.isPrimary)return;
        clearTimeout(timer);press=null;
        down=false;lifted=e.timeStamp;
      });
      // Lifting the finger of a long press can send the chart a mouse press,
      // which would take the keyboard from the menu.
      canvas.addEventListener('mousedown',e=>{
        if(held)e.preventDefault();
      });
    },
    // True while the press on the chart is the tool's own: the button that
    // asks for the menu, or the press that opened or dismissed it. The chart
    // does not pan with it, and tap() takes its lift.
    owns:()=>skip||held,
    // The chart's tap handler asks here first. True when the tap belonged to
    // the tool: the lift of its own press, or the tap that fixes a marker.
    // The next press clears both flags.
    tap(){
      if(skip||held)return true;
      if(!adjust)return false;
      settle();
      return true;
    },
    // Over the full chart, in the projection and the palette it has just used.
    draw(ctx,f,sim){
      frame={w:f.w,h:f.h,m:f.m,ox:f.w/2,oy:f.h/2,x:f.cx,z:f.cz,full:true,
        inks:plotInks[canvas.closest('[data-palette]')?.dataset.palette]??plotInks.day,halo:f.colors.halo};
      if(point)readout(sim.own);
      drawMarkers(ctx,frame,markers,sim.own);
      show();
    },
    // The small chart only shows what was plotted. The readout is on the
    // full chart.
    overlay(ctx,f,sim){
      drawMarkers(ctx,f,markers,sim.own);
    },
    reset(id){
      close();
      route=routeMarkers(markers,route,id);
    },
    close
  };
}
