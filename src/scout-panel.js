// A compact, original game display. Lane describes a dark panel, a wheel
// control column and separate fuel gauges on E13A. Our fuel indication is
// aggregated. Scales, locations, engine response and consumption are estimates.
// https://j-aircraft.com/research/richard_lane/jequip.htm
// https://aero.or.jp/isan/heritage/aviation-heritage-type_0_reconnaissance_seaplane-detail.htm
const rad=Math.PI/180,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const num=(x,d=0)=>Number.isFinite(x)?x:d;
const signed=n=>(n>0?'+':'')+n;
const pale='#f1eed2',glow='#f6c56b',steel='#8d9e9b';

export function scoutPanel(container){
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=552;
  canvas.style.cssText='display:block;width:100%;height:auto;max-height:30vh;object-fit:contain;pointer-events:none';
  canvas.setAttribute('role','img');
  container.appendChild(canvas);
  const c=canvas.getContext('2d');
  c.scale(2,2);c.textAlign='center';c.textBaseline='middle';c.lineCap='round';
  const line=(x,y,X,Y,col,w=1)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  };
  const dot=(x,y,r,col)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();
  };
  const text=(label,x,y,size,color=pale,max=100)=>{
    c.fillStyle=color;c.font='600 '+size+'px system-ui,sans-serif';c.fillText(label,x,y,max);
  };
  const rim=c.createLinearGradient(0,-46,0,46);
  rim.addColorStop(0,'#a2b0a8');rim.addColorStop(.45,'#47514e');rim.addColorStop(1,'#121b1a');
  const panel=c.createLinearGradient(0,0,0,276);
  panel.addColorStop(0,'#3d4c49');panel.addColorStop(.6,'#253331');panel.addColorStop(1,'#101b1a');
  function gauge(i,label,value,fraction,compass=false,warning=false){
    const x=66+117*(i%5),y=i<5?61:169;
    c.save();c.translate(x,y);
    dot(0,0,48,'#080e0f');dot(0,0,46,rim);dot(0,0,42,'#12191b');
    for(let k=0;k<=(compass?23:20);k++){
      const a=(compass?k*15:-125+k*12.5)*rad;
      const dx=Math.sin(a),dy=-Math.cos(a),major=k%(compass?3:5)===0;
      const t=major?31:35;
      line(t*dx,t*dy,38*dx,38*dy,major?pale:steel,major?2:1);
      if(compass&&k%6===0)text('NESW'[k/6],24*dx,24*dy,10);
    }
    const a=(compass?fraction*360:clamp(fraction)*250-125)*rad;
    line(-6*Math.sin(a),6*Math.cos(a),34*Math.sin(a),-34*Math.cos(a),warning?'#ff8c69':glow,3);
    dot(0,0,5,'#71796d');dot(0,0,2,'#222c2a');
    c.fillStyle='#11191b';c.fillRect(-31,8,62,19);
    text(value,0,17,17,warning?'#ff9c77':pale,61);
    text(label,0,49,14,pale,112);c.restore();
  }
  let owner,fuel,temp,rpm,lastHdg,turn=0;
  function draw(s,spec,en,heading,dt,render=true){
    const tr=(ja,eng)=>en?eng:ja;
    const kt=Math.max(0,num(s.kt)),vs=num(s.vs),alt=Math.max(0,num(s.y)),bank=num(s.bank);
    const hdg=num(heading)+num(s.yaw),deg=((Math.round(hdg/rad)%360)+360)%360;
    const max=Math.max(1,num(spec.max,220)),climb=Math.max(1,num(spec.climb,8));
    const off=s.phase==='park',sec=Math.max(0,num(dt));
    if(owner!==s||off||dt<0){
      owner=s;fuel=100;temp=22;rpm=0;lastHdg=hdg;turn=0;
    }
    // Engine readouts are a visual estimate only. Never feed them into flight dynamics.
    const throttle=off?0:clamp(num(s.throttle,kt/max+.28*vs/climb));
    const power=off?0:.18+.82*throttle;
    rpm+=((off?0:600+2100*throttle)-rpm)*-Math.expm1(-sec/1.8);
    temp+=(22+power*71-temp)*-Math.expm1(-sec/140);
    fuel=clamp(fuel-sec*power/180,0,100);
    if(sec>0){
      const diff=hdg-lastHdg;
      turn+=(Math.atan2(Math.sin(diff),Math.cos(diff))/rad/sec-turn)*-Math.expm1(-sec/.32);
      lastHdg=hdg;
    }
    if(!render)return;
    c.clearRect(0,0,600,276);
    c.beginPath();c.roundRect(2,2,596,272,18);c.fillStyle=panel;c.fill();
    c.strokeStyle='#70847e';c.lineWidth=2;c.stroke();
    for(const x of [17,583])for(const y of [16,260]){
      dot(x,y,4,steel);line(x-2,y-2,x+2,y+2,'#182220',1.6);
    }
    gauge(0,tr('速度 kt','Speed kt'),Math.round(kt),kt/max,false,alt>10&&kt<num(spec.stall));
    gauge(1,tr('高度 m','Alt m'),Math.round(alt),alt/Math.max(1000,Math.ceil(alt/1000)*1000));
    gauge(2,tr('羅針盤 °','Heading °'),String(deg).padStart(3,'0'),deg/360,true);
    gauge(3,tr('昇降 m/s','V/S m/s'),signed(+vs.toFixed(1)),.5+.5*vs/climb);
    gauge(4,tr('旋回 °/s','Turn °/s'),signed(+turn.toFixed(1)),.5+turn/24);
    gauge(5,tr('燃料 %','Fuel %'),fuel.toFixed(1),fuel/100);
    gauge(6,tr('回転数 rpm','RPM'),Math.round(rpm),rpm/3000);
    gauge(7,tr('吸気圧 kPa','MAP kPa'),Math.round(100-80*power*(1-throttle)+20*power*throttle),(.5-.4*power*(1-throttle)+.1*power*throttle));
    gauge(8,tr('油圧 kPa','Oil kPa'),Math.round(450*rpm/2700),rpm/3000);
    gauge(9,tr('油温 °C','Oil °C'),Math.round(temp),temp/120);
    line(35,248,115,248,'#08100f',8);
    const lever=35+80*throttle;
    line(lever,251,lever,239,steel,5);dot(lever,239,6,'#e17a50');
    text(tr('出力 ','Power ')+Math.round(throttle*100)+'%',75,264,13);
    // Simplified wheel and slip ball, driven by attitude and lateral motion.
    const cx=155,cy=251-clamp(vs/climb,-1,1)*4;
    c.save();c.translate(cx,cy);c.rotate(bank);
    dot(0,0,16,steel);dot(0,0,13,'#16211f');line(-13,0,13,0,pale,2);line(0,0,0,13,pale,2);
    dot(0,0,4,steel);c.restore();
    text(tr('傾斜 ','Bank ')+signed(Math.round(bank/rad))+'°',223,250,14);
    line(279,246,351,246,'#82948e',9);line(307,239,307,253,pale);line(323,239,323,253,pale);
    dot(315+34*clamp(num(s.slip)/rad/15,-1,1),246,5,'#0d1314');
    text(tr('横滑り ','Slip ')+signed(Math.round(num(s.slip)/rad))+'°',315,264,12);
    const note=tr('ゲーム用推定・簡易計器','Estimated game instruments');
    text(note,474,251,14,glow,198);
    canvas.setAttribute('aria-label',note+' · '+Math.round(kt)+' kt · '+Math.round(alt)+' m · '+deg+'°');
  }
  return {draw,dispose(){canvas.remove();}};
}
