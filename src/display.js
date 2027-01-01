import {makeView} from './view.js';
import {makeChart} from './instruments.js';
import {coverRatio,renderRatio,sailingQuality} from './webgl.js';

const $=id=>document.getElementById(id);

// The simulation owns the voyage. Graphics recovery must not construct a new one.
export function createDisplay(terrain,coast,freeze,refresh,chartContinues){
  let surface=$('scene'),engine,backup,lastFrame,delay;
  let qualityTimer;
  const quality=sailingQuality();
  let detailedCover=false,level=0;
  const modal=$('graphicsPanel'),map=$('chartBackup');
  let offline=false,attempt=false,chartChosen=false,reason='',lastLoss=-Infinity,failures=0;
  const previewing=()=>document.body.classList.contains('launchSetup');
  const en=()=>document.documentElement.lang==='en';
  const disabled=error=>error?.code==='WEBGL_DISABLED';
  const blockedReason=()=>en()?
    'The browser has disabled WebGL 2. This page cannot enable it.':
    'ブラウザー側で WebGL 2 が無効になっています。この画面からは有効にできません。';
  function issue(stage,error){
    if(disabled(error))return blockedReason();
    const labels={
      webgl:['WebGL 2 の接続が切れました','WebGL 2 context lost'],
      init:['3D の初期化に失敗しました','3D initialization failed'],
      draw:['3D の描画中にエラーが発生しました','3D rendering failed'],
      resize:['3D の画面サイズ変更に失敗しました','3D resize failed'],
      retry:['3D の再試行に失敗しました','3D retry failed']
    };
    const detail=String(error?.message??error??'').replace(/\s+/g,' ').trim().slice(0,150);
    return labels[stage][en()?1:0]+(detail?' ('+detail+')':'');
  }
  function mode(lost){
    if(lost){clearTimeout(qualityTimer);level=0;detailedCover=false;quality.reset();}
    offline=lost;
    map.hidden=!lost;
    document.body.classList.toggle('chartOnly',lost);
    $('recoverSea').hidden=!lost;
  }
  function plan(){
    if(!lastFrame||previewing())return;
    backup??=makeChart(map,coast);
    backup.draw(lastFrame[0],lastFrame[3]);
  }
  function message(error){
    const status=$('graphicsStatus');
    const blocked=disabled(error)||(!error&&browserBlocked);
    const action=blocked?(en()?
      'Your voyage log stays in this tab. Continue on the chart.':
      '航海記録はこのタブに残ります。海域図で続けられます。'):
      attempt?(en()?'Restoring graphics with your position held…':'現在位置を保ったまま、3D描画を復旧しています。'):
      (en()?'Retry 3D or continue on the chart.':'3Dを再試行するか、海域図で続けられます。');
    status.style.whiteSpace='pre-line';
    status.style.overflowWrap='anywhere';
    status.textContent=[blocked?blockedReason():reason,!blocked&&error&&issue('retry',error),action].filter(Boolean).join('\n');
    if(!modal.open)modal.showModal();
  }
  let browserBlocked=false;
  function lost(stage,error){
    if(offline)return;
    // The cover has a still image. Only a voyage needs a pause and recovery UI.
    if(previewing()){mode(true);return;}
    reason=issue(stage,error);
    if(error)console.error('3D '+stage,error);
    // Bound a rapid failure loop, not the total number of recoveries per voyage.
    const now=performance.now();
    if(now-lastLoss>30000)failures=0;
    lastLoss=now;
    browserBlocked=disabled(error);
    attempt=!browserBlocked&&++failures<=2;
    mode(true);
    // The full-screen nautical chart has its own canvas and helm controls.
    // Keep it running and allow a native restore (or manual retry after exit).
    if(chartContinues?.()){attempt=false;return;}
    freeze();
    try{plan();}catch(cause){console.warn('Chart fallback unavailable',cause);}
    message();
    if(attempt)delay=setTimeout(()=>{if(attempt)rebuild();},3500);
  }
  function ready(){
    // Don't dismiss the warning until the new renderer has drawn a frame.
    if(!engine||engine.isLost())throw Error(issue('webgl'));
    if(lastFrame)engine.draw(...lastFrame);
    if(engine.isLost())throw Error(issue('webgl'));
    clearTimeout(delay);mode(false);attempt=false;browserBlocked=false;
    backup=null;
    map.width=map.height=1;
    if(modal.open)modal.close();
    refresh();
    scheduleQuality();
  }
  function copyCanvas(old){
    const next=old.cloneNode(false);
    next.onwheel=old.onwheel;
    return next;
  }
  function scheduleQuality(wait=3500){
    clearTimeout(qualityTimer);
    if(offline||!engine?.reduced||!lastFrame)return;
    qualityTimer=setTimeout(()=>{
      if(offline||!engine?.reduced)return;
      if(document.hidden){scheduleQuality(wait);return;}
      const next=copyCanvas(surface);
      try{
        const result=engine.upgrade(next,lastFrame);
        if(result){
          if(result!==surface){
            surface.replaceWith(result);
            surface=result;
            watch(surface,'webgl2');
          }
          refresh();
          return;
        }
      }catch(error){console.debug('Retaining current rendering quality',error);}
      // Back off on unsupported devices. No reset, voyage pause or AIS query.
      scheduleQuality(Math.min(120000,wait*4));
    },wait);
  }
  function mount(reduced,backend='webgl2'){
    detailedCover=false;
    engine=makeView(surface,terrain,coast,reduced,backend);
    watch(surface,backend);
  }
  // Present the native frame first. Repaint the still preview once, after
  // a full display interval, only if this selection is still on screen.
  function refineCover(frame){
    const view=engine;
    const current=()=>!offline&&view===engine&&!view.reduced&&!detailedCover&&
      lastFrame===frame&&previewing()&&!document.hidden&&!document.body.classList.contains('watching');
    requestAnimationFrame(()=>{
      if(!current())return;
      // The first rAF timestamp may predate the initial shader compilation.
      const start=performance.now();
      requestAnimationFrame(()=>{
        if(!current()||view.isLost())return;
        const w=surface.clientWidth,h=surface.clientHeight,dpr=globalThis.devicePixelRatio;
        const ratio=coverRatio(w,h,dpr,navigator,performance.now()-start);
        if(ratio<=renderRatio(w,h,dpr))return;
        try{
          view.resize(ratio);
          view.draw(...frame);
          detailedCover=true;
        }catch{
          // A larger buffer is optional. Keep a working native preview.
          try{view.resize();view.draw(...frame);}catch(error){lost('draw',error);}
        }
      });
    });
  }
  function releaseCover(){
    if(!detailedCover)return;
    detailedCover=false;
    if(!offline)try{engine.resize(undefined,level);}catch(error){lost('resize',error);}
  }
  // Apply changes only immediately before rendering. Resizing an idle canvas
  // would erase the paused image. Never use sailing levels for a preview.
  function fitBuffers(cover){
    if(cover)quality.reset();
    const mode=cover?'auto':quality.mode;
    if(surface.dataset&&surface.dataset.quality!==mode)surface.dataset.quality=mode;
    const next=cover||engine.reduced?0:quality.level;
    if(next===level&&(!detailedCover||cover))return;
    const mirrorOnly=!detailedCover&&level<=1&&next<=1;
    engine.resize(undefined,next,mirrorOnly);
    level=next;
    detailedCover=false;
  }
  function watch(el,backend){
    const prefix=backend==='canvas'?'':'webgl';
    el.addEventListener(prefix+'contextlost',e=>{
      e.preventDefault();
      if(el===surface)lost('webgl',e.statusMessage);
    });
    el.addEventListener(prefix+'contextrestored',()=>{
      // A late native restore is safe even when the rebuild budget is
      // exhausted, unless the operator explicitly chose to stay on the map.
      if(el!==surface||!offline||chartChosen||previewing())return;
      try{engine.recover(true);ready();}
      catch(error){
        console.warn('Native WebGL recovery failed',error);
        if(attempt)rebuild();else if(!chartContinues?.())message(error);
      }
    });
  }
  function discardView(){
    const previous=engine;
    engine=null;
    try{previous?.dispose();}
    catch(error){console.warn('3D cleanup failed',error);}
  }
  function replaceView(backend){
    clearTimeout(delay);
    const old=surface;
    surface=copyCanvas(old);
    old.replaceWith(surface);
    $('labels').replaceChildren();
    discardView();
    mount(true,backend);
    ready();
  }
  function restore3D(){
    // One context type per canvas. Test a complete frame (including the
    // current vessels) before accepting a backend, not just getContext().
    for(const backend of ['webgl2','webgl1','canvas']){
      try{replaceView(backend);return;}
      catch(error){
        if(backend==='canvas')throw error;
        console.debug('Skipping unavailable renderer:',backend,error);
      }
    }
  }
  function prepareDeparture(){
    // Reuse a healthy preview. Otherwise try each renderer before
    // committing the route or fetching any AIS.
    if(!offline&&engine&&!engine.isLost())return true;
    mode(true);
    chartChosen=false;
    try{restore3D();return true;}
    catch(error){
      browserBlocked=disabled(error);
      reason=issue('init',error);
      chartChosen=true;
      discardView();
      console.warn('3D unavailable at departure',error);
      return false;
    }
  }
  function rebuild(){
    if(!offline)return;
    chartChosen=false;
    if(!attempt)freeze();
    try{restore3D();}
    catch(error){
      console.error('3D rebuild failed',error);
      attempt=false;message(error);
    }
  }
  function useChart(){
    clearTimeout(delay);attempt=false;chartChosen=true;
    if(modal.open)modal.close();
    refresh();
  }
  modal.oncancel=e=>{e.preventDefault();useChart();};
  $('retryView').onclick=$('recoverSea').onclick=rebuild;
  $('chartOnly').onclick=useChart;
  try{mount(false);}
  catch{
    // The first renderer is optional until the user presses Start.
    mode(true);
  }
  return {
    get chartMode(){return offline;},
    get visibleContacts(){return offline?null:engine?.visibleContacts;},
    pickContact:(x,y)=>offline?null:engine?.pickContact(x,y),
    pickAid:(x,y)=>offline?null:engine?.pickAid(x,y),
    highlightContact:id=>{if(!offline)engine?.highlightContact(id);},
    get streaming(){return !offline&&!!engine?.streaming;},
    nearFleet:()=>offline?null:engine?.nearFleet(),
    prepareDeparture,
    releaseCover,
    setQuality:mode=>quality.set(mode),
    frameTime(seconds){
      if(!offline&&!engine?.reduced&&!previewing()&&!document.hidden)quality.sample(seconds);
    },
    // The full chart skips draw(). Keep its aircraft clock on the active
    // renderer without calling a lost context or replaying a 3D frame.
    stepAir(sim){
      if(offline||!engine)return;
      try{
        if(engine.isLost()){lost('webgl');return;}
        engine.stepAir(sim);
      }catch(error){
        lost(engine.isLost()?'webgl':'draw',error);
      }
    },
    retry:rebuild,
    get windOverride(){return engine?.windOverride??null;},
    get defaultWind(){return engine?.defaultWind??8;},
    resize(){
      if(offline)return;
      detailedCover=false;
      try{engine?.resize(undefined,level);}catch(error){lost('resize',error);}
    },
    zoom:n=>engine?.zoom(n),orbit:(x,y,bridge)=>engine?.orbit(x,y,bridge),
    resetLook:side=>engine?.resetLook(side),
    saveSight:()=>engine?.saveSight(),
    restoreSight:s=>s&&engine?.restoreSight(s),
    opticalZoom:n=>engine?.opticalZoom(n),
    opticalState:()=>engine?.opticalState(),
    get opticalContacts(){return engine?.opticalContacts??[];},
    inScope:(t,field)=>!!engine?.inScope(t,field),
    wide:()=>engine?.wide(),center:()=>engine?.center(),
    draw(...args){
      lastFrame=args;
      if(offline){plan();return;}
      if(!engine)return;
      try{
        if(engine.isLost()){lost('webgl');return;}
        fitBuffers(args[0].cover);
        engine.draw(...args);
        if(engine.isLost())lost('webgl');
        else if(args[0].cover&&!detailedCover&&!engine.reduced&&previewing())refineCover(args);
      }catch(error){
        if(offline)return;
        if(previewing()){mode(true);return;}
        if(engine.isLost()){lost('webgl',error);return;}
        // If the context survived, retry the same state without shadows or
        // reflections before interrupting the voyage.
        console.warn('3D frame failed, retrying in reduced mode',error);
        try{
          engine.recover();
          level=0;
          engine.draw(...args);
          if(engine.isLost())lost('webgl',error);
          else scheduleQuality();
        }catch(retryError){
          console.error('Reduced 3D draw failed',retryError);
          lost(engine.isLost()?'webgl':'draw',error);
        }
      }
    }
  };
}
