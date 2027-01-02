// A single monotonic cursor is shared by rAF, background timers and wake-up.
// Only an inactive page may accrue catch-up time. Do not let rendering stalls
// on a busy foreground page permanently overrun the normal frame budget.
export function voyageClock(maxStep=.2,monotonic=()=>performance.now(),wall=()=>Date.now()){
  let last=monotonic(),stamp=wall(),debt=0,inactive=false,recover=false;
  function reset(now=monotonic()){
    last=now;stamp=wall();debt=0;recover=false;
  }
  function background(value){
    if(inactive!==value)recover=true;
    inactive=value;
  }
  function read(now){
    // rAF timestamps can precede a timer in this same turn. Never rewind.
    // A queued rAF may carry the time from BEFORE a long task. Pair the
    // wall observation with the clock at dispatch, or the next timer will
    // charge the same interval a second time as elapsed monotonic time.
    const at=Math.max(now,last,inactive||recover?monotonic():last),calendar=wall();
    let ms=at-last;
    // On some devices performance.now() also sleeps during a screen lock.
    // Ignore small jitter as well as backwards calendar corrections.
    if((inactive||recover)&&calendar-stamp>ms+1000)ms=calendar-stamp;
    last=at;stamp=calendar;
    return ms/1000;
  }
  function spend(seconds,advance){
    // Bound a single OS suspension to two real minutes. Dispatch at most
    // three seconds per callback, yielding earlier on expensive passages.
    debt=Math.min(120,debt+(inactive||recover?seconds:Math.min(seconds,maxStep)));
    recover=false;
    const start=monotonic();
    for(let i=0;i<Math.floor(3/maxStep)&&debt>1e-9;i++){
      const dt=Math.min(maxStep,debt);
      debt-=dt;
      if(advance(dt)===false){debt=0;break;}
      if(debt>1e-9&&monotonic()-start>=12)break;
    }
    if(debt<1e-9)debt=0;
  }
  return {reset,background,read,spend,get last(){return last;},get pending(){return debt;}};
}

// A visible but unfocused window can lose rAF without a visibility change.
// Let a still-running rAF win, and avoid keeping a closed expedition alive.
export function watchVoyage(clock,pump,wake,signal){
  let timer;
  const stop=()=>{clearInterval(timer);timer=undefined;};
  function start(){
    clock.background(true);
    if(timer===undefined)timer=setInterval(()=>{
      const now=performance.now();
      if(document.hidden||now-clock.last>=250)pump(now);
    },300);
  }
  function update(){
    if(document.hidden||!document.hasFocus())start();
    else{stop();clock.background(false);}
    if(!document.hidden)wake();
  }
  window.addEventListener('blur',start,{signal});
  window.addEventListener('focus',update,{signal});
  window.addEventListener('pageshow',update,{signal});
  document.addEventListener('visibilitychange',update,{signal});
  signal?.addEventListener('abort',stop,{once:true});
  if(document.hidden||!document.hasFocus())start();
}
