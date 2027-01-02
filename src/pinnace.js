// Open pulling boat with a standing bowsprit, two gunter sails and two
// headsails. All geometry is local in metres. The simulated fore-and-aft
// sheets follow the existing rig state and never feed back into dynamics.
const rad=Math.PI/180;
const sailNames=['Jib','Stay','Fore','Main'];
// Tack (z,y), clew, head and optional throat. Also used for the compact
// silhouette while the detailed clinker hull and spars are being decoded.
const corners=[
  [[-6.50,1.45],[-4.6795,1.76],[-2.38,7.26]],
  [[-4.56,1.10],[-2.412,1.30],[-2.41,6.98]],
  [[-2.38,1.52],[1.0245,1.71],[-.27,8.83],[-2.255,6.32]],
  [[1.34,1.77],[5.4022,2.03],[2.66,9.03],[1.46,6.56]]
];
export function pinRig(T,model,lite=false){
  function find(name){
    const o=model.getObjectByName(name);
    if(!o)throw Error('Pinnace part missing '+name);
    return o;
  }
  find('PinHull');find('PinMastFore');find('PinMastMain');
  const parts=sailNames.map((name,i)=>{
    const [a,,c,d=c]=corners[i];
    return {
      jib:i<2,
      axis:new T.Vector3(0,d[1]-a[1],d[0]-a[0]).normalize(),
      sail:find('PinSail'+name),
      boom:i<2?null:find('PinBoom'+name),
      roll:i<2||lite?null:find('PinRoll'+name)
    };
  });
  return boat=>{
    const r=boat.rig;
    const area=Math.min(1,Math.max(0,r?.canvas||0));
    const yard=r?.yard||0;
    // Yard is measured from the beam. A boom sheets out to leeward.
    // Round through the centre as the wind crosses the stern.
    const side=-Math.max(-1,Math.min(1,yard/5));
    const sheet=side*Math.max(0,Math.min(68,90-Math.abs(yard)))*rad;
    const drawing=area>.001;
    for(const {jib,sail,axis,boom,roll} of parts){
      sail.visible=drawing;
      const angle=drawing?sheet*(jib?.54:1):0;
      if(boom)boom.quaternion.setFromAxisAngle(axis,angle);
      if(roll)roll.visible=!drawing;
      if(!drawing)continue;
      // Folding the two headsails along their own luffs keeps their tacks
      // on the stays. Reef the other two vertically above their booms.
      sail.quaternion.setFromAxisAngle(axis,angle);
      const height=jib?Math.sqrt(area):area;
      const draft=Math.max(.015,Math.min(1,(r.ms||0)/3))*(side||.02);
      sail.scale.set(draft*height,height,jib?height:1);
    }
  };
}
const stations=[[-4.65,.028,.98],[-3.72,.742,.818],[-3.22,.931,.773],[-2.55,1.095,.721],
  [-1.9,1.205,.686],[-1.12,1.265,.663],[-.28,1.29,.654],[.55,1.284,.658],
  [1.32,1.25,.675],[2.12,1.19,.704],[2.9,1.105,.74],[3.55,1.005,.777],[4.65,.7,.899]];

export function pinStations(){
  const pairs=[];
  for(let j=0;j<7;j++){
    const seat=-2.94+j*.912,z=seat+.346;
    const i=stations.findIndex(a=>a[0]>=z),a=stations[i-1],b=stations[i];
    const l=(z-a[0])/(b[0]-a[0]);
    const w=a[1]+(b[1]-a[1])*l,h=a[2]+(b[2]-a[2])*l;
    for(const s of [-1,1])pairs.push({s,seat,x:s*(w-.047),y:h+.077,z,length:j===0?4.2:4.3});
  }
  return pairs;
}
export function pinOutline(T,g,material){
  const group=new T.Group();
  function add(name,base){
    const obj=new T.Mesh(g.bake(),material);obj.name='Pin'+name;
    if(base)obj.position.set(0,base[1],base[0]);
    group.add(obj);
  }
  const edge=([z,w,h],s)=>[w*s,h,z];
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    for(const s of [-1,1]){
      g.quad(0xf1f3ec,edge(a,s),edge(b,s),[s*b[1]*.62,-.3,b[0]],[s*a[1]*.62,-.3,a[0]]);
      g.bar(0xb56e34,edge(a,s),edge(b,s),.076);
    }
    g.quad(0x9b754a,[a[1]*.93,.24,a[0]],[b[1]*.93,.24,b[0]],[-b[1]*.93,.24,b[0]],[-a[1]*.93,.24,a[0]]);
  }
  g.quad(0xefefe5,[-.7,.9,4.65],[.7,.9,4.65],[.46,-.17,4.65],[-.46,-.17,4.65]);
  g.bar(0xaf7236,[0,.8,-3.27],[0,1.45,-6.55],.057);
  g.bar(0x594832,[0,.04,-4.52],[0,1.45,-6.55],.013);
  add('Hull');
  for(const [i,z] of [-2.48,1.245].entries()){
    g.bar(0xac7135,[0,.07,z],[0,7.27+i*.2,z+.175],.07);
    add('Mast'+sailNames[2+i]);
  }
  for(const [i,[a,b,c,d=c]] of corners.entries()){
    const local=p=>[0,p[1]-a[1],p[0]-a[0]];
    g.quad(0xfff8e6,[0,0,0],local(b),local(c),local(d));
    if(i>1)g.bar(0xb26f39,local(d),local(c),.045);
    if(i===3)g.bar(0xb26f39,local(c),[0,9.1-a[1],c[0]-a[0]],.025);
    add('Sail'+sailNames[i],a);
    if(i>1){
      g.bar(0x95522d,[0,0,0],local(b),.045);
      add('Boom'+sailNames[i],a);
    }
  }
  group.name='PinnaceOutline';
  const apply=pinRig(T,group,true);
  return {group,trim:b=>{if(group.visible)apply(b);}};
}
