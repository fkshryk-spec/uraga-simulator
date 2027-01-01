import * as T from 'three';
import stops from '../data/embassy-stops.json';
const {sin,cos,PI,hypot,exp}=Math, rad=PI/180;
const memo=new Map();
export function coastKey(key,modern=false){
  return stops[key][2]>138&&stops[key][1]>35?(modern?'bay':'edo'):key;
}
export async function ringsAt(key,modern=false){
  const id=coastKey(key,modern);
  if(!memo.has(id))memo.set(id,fetch('embassy/'+id+'.json').then(r=>{
    if(!r.ok)throw Error('海岸線を取得できません');return r.json();
  }).catch(e=>{memo.delete(id);throw e}));
  return memo.get(id);
}
export function localXY(key,lat,lon){
  const [,a,b]=stops[key];
  return [((lon-b+540)%360-180)*111195*cos(a*rad),(a-lat)*111195];
}
// Rasterize the actual coast within a 12 km window, chamfer transform inland.
// Relief, built form and all vegetation are synthetic. No depth field.
export function terrain(key,rings,period){
  const [,lat,lon,citylat,citylon,type,relief]=stops[key];
  const [cx,cz]=localXY(key,citylat,citylon),japan=coastKey(key)==='edo';
  const modern=period==='modern',yard=period==='works',size=512,step=24,mid=size/2;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  for(const ring of rings){
    ctx.beginPath();
    for(const [lo,la] of ring){
      const [x,z]=localXY(key,la,lo);ctx.lineTo(mid+x/step,mid+z/step);
    }
    ctx.fill();
  }
  const data=ctx.getImageData(0,0,size,size).data;
  const dist=new Float32Array(size*size);
  for(let i=0;i<dist.length;i++)dist[i]=data[4*i+3]>119?size:0;
  for(const d of [1,-1]){
    for(let z=d===1?1:size-2;z>0&&z<size-1;z+=d)for(let x=1;x<size-1;x++){
      const i=z*size+(d===1?x:size-1-x);
      if(dist[i])dist[i]=Math.min(dist[i],dist[i-d]+1,dist[i-size*d]+1,dist[i-size*d-1]+1.414,dist[i-size*d+1]+1.414);
    }
  }
  let seed=Math.abs(Math.floor(lon*14917+lat*11351));
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const dry=type==='dry'||type==='cliff',big=['brick','japan','edo','china','wharves','canal'].includes(type);
  const tropical=['palms','canal','colonial','islandyard'].includes(type);
  const bare=['island','cape','cliff'].includes(type);
  const forest=['#193b2f','#2f5637','#516632','#35513c','#46603b'];
  const index=(x,z)=>Math.round(mid+x/step)+size*Math.round(mid+z/step);
  function rise(x,z,d){
    const hills=.50+.16*sin(x/320+z/617)+.16*cos(z/220-x/414)+.085*cos(z/103+x/164)+.065*sin(x/80-z/73)+.023*sin(z/23+x/51);
    const coast=type==='island'?95:dry?260:850;
    const grade=1-exp(-Math.max(0,d*step-24)/coast);
    const low=bare?1:1-.84*exp(-hypot(x-cx,z-cz)/1120);
    return 1.4+grade*hills*relief*low;
  }
  const shade=new Float32Array(size*size);
  const geom=new T.PlaneGeometry((size-1)*step,(size-1)*step,size-1,size-1);
  geom.rotateX(-PI/2);geom.translate(-step/2,0,-step/2);
  const verts=geom.attributes.position,colors=new Float32Array(verts.count*3);
  const grass=new T.Color(dry?'#9a7751':'#728350'),edge=new T.Color(type==='beach'?'#eacda0':'#af9469');
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),z=verts.getZ(i),d=dist[i],h=d?rise(x,z,d):-2;
    verts.setY(i,h);
    const color=grass.clone().lerp(edge,Math.max(0,1-d*.46));
    color.multiplyScalar((1-.32*Math.min(h/45,1))*(.84+.17*rng()+.086*sin(x/71+z/95))).toArray(colors,3*i);
  }
  // Filter the waterline only. Retain narrow inlets and detached islets.
  const smooth=new Float32Array(dist.length);
  for(let pass=0;pass<2;pass++){
    for(let i=size+1;i<dist.length-size-1;i++){
      if(dist[i]>2)continue;
      let sample=0;
      for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){
        sample+=Math.sign(verts.getY(i+k*size+j))*Math.min(2,Math.abs(verts.getY(i+k*size+j)))*(j?1:2)*(k?1:2);
      }
      smooth[i]=sample/16;
    }
    for(let i=size+1;i<dist.length-size-1;i++)if(dist[i]<=2)verts.setY(i,verts.getY(i)*.15+.85*smooth[i]);
  }
  geom.setAttribute('color',new T.BufferAttribute(colors,3));geom.computeVertexNormals();
  const group=new T.Group();
  const patch=document.createElement('canvas');patch.width=patch.height=1024;
  const paint=patch.getContext('2d');paint.fillStyle='#fff';paint.fillRect(0,0,1024,1024);
  paint.beginPath();paint.rect(2,2,1020,1020);paint.clip();
  const ground=new T.CanvasTexture(patch);
  const uv=geom.attributes.uv;for(let i=0;i<verts.count;i++)uv.setXY(i,.5+(verts.getX(i)-cx)/1536,.5-(verts.getZ(i)-cz)/1536);
  group.add(new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,map:ground})));
  const kinds={wall:new T.BoxGeometry(),tree:new T.DodecahedronGeometry(.58,0),tip:new T.ConeGeometry(.62,1,7),post:new T.CylinderGeometry(.5,.5,1,7)};
  const roof=new T.BufferGeometry();
  roof.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.42,1,0,.42,1,0],3));
  roof.setIndex([0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0]);roof.computeVertexNormals();kinds.roof=roof;
  const batches={};
  function add(shape,color,x,y,z,w,h,l,turn=0,lean=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(0,turn,lean,'YXZ'));
    (batches[shape]??=[]).push([new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,l)),new T.Color(color)]);
  }
  const choose=list=>list[Math.floor(rng()*list.length)];
  const nearest=(a,b)=>Math.abs(a)<6040&&Math.abs(b)<6040?dist[index(a,b)]:0;
  let quay=null,best=Infinity;
  for(let i=0;i<dist.length;i++){
    if(dist[i]!==1)continue;
    const x=(i%size-mid)*step,z=(Math.floor(i/size)-mid)*step,score=hypot(x-cx,z-cz);
    if(score<best){quay=[x,z];best=score}
  }
  // Find the direction of open water at the city's edge.
  let [ax,az]=quay||[cx,cz],nx=0,nz=1,deep=-1;
  for(let i=0;i<60;i++){
    const u=sin(i*PI/30),v=cos(i*PI/30);
    let score=0;
    for(let j=24;j<300;j+=24)score+=(nearest(ax+u*j,az+v*j)?-3:1)+(nearest(ax-u*j,az-v*j)?1:0);
    score-=(u*ax+v*az)/Math.max(1,hypot(ax,az));
    if(score>deep){nx=u;nz=v;deep=score}
  }
  const angle=Math.atan2(nx,nz);
  paint.setTransform(nz/1.5,-nx/1.5,nx/1.5,nz/1.5,512+(ax-cx)/1.5,512+(az-cz)/1.5);
  if(!bare){
    const spacing=big?34:39;
    for(let k=0;k<15;k++){
      paint.fillStyle='#ffd29e';
      paint.fillRect(-890,-k*spacing-19,1780,k%3===0?9:5);
    }
    for(let u=-870;u<871;u+=japan?120:150){
      paint.fillStyle='#ffd29e';paint.fillRect(u,-551,8,565);
    }
    paint.fillStyle='#ffd297';paint.fillRect(-64,-92,128,117);
  }
  function at(u,v){return [ax+u*nz+v*nx,az-u*nx+v*nz]}
  function item(shape,col,u,h,v,w,H,l){
    const [x,z]=at(u,v);add(shape,col,x,h,z,w,H,l,angle);
  }
  const tile=japan?['#454751','#394145','#626166','#333e45']:['#763f30','#9c5039','#59463b','#585758'];
  const walls=japan?['#b4936c','#996741','#d8ccab','#e9d9bc','#755139']:['#e0c19e','#e5d6bc','#bd7e59','#9b604e','#e8dfd1'];
  function house(u,v,w,l,h,special=false){
    const [x,z]=at(u,v),d=nearest(x,z);
    if(d<1.4)return;
    paint.fillStyle='#50423980';
    paint.fillRect(u-w*.54+3,v-l*.5-h*.39,w*1.08,l+h*.39+2);
    shade[index(x,z)]=.28;
    const y=rise(x,z,d),col=modern?'#adb4ad':special?'#eee1c4':choose(walls);
    const block=modern?2+rng()*4:1;h*=block;
    item('wall',col,u,y+h*.45-1,v,w,h*1.1+2,l);
    if(!modern){
      item('wall','#6d5945',u,y+.9,v+l/2+.2,w,1.65,.5);
      item('wall','#523b2b',u,y+1.9,v+l/2+.4,w*.15,3.9,.66);
      if(japan){
        item('wall','#4b4541',u,y+h*.76,v+l/2+.4,w+1,.52,2.7);
        for(const s of [-.46,-.2,.2,.46])item('wall','#503a2d',u+s*w,y+h*.42,v+l/2+.3,.43,h*.95,.67);
      }
    }
    if(!modern)item('roof',choose(tile),u,y+h,v,w+2,Math.min(7,l*.4),l+2);
    for(let i=-1;i<=1;i++)item('wall','#373733',u+i*w*.275,y+h*.6,v+l/2+.18,w*.13,h*.3,.45);
    if(!japan&&!modern){
      for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j++)item('wall','#43382e',u+i*w*.51,y+h*.58,v+j*l*.28,.53,h*.34,l*.145);
      if(h>10){
        item('wall','#875242',u+w*.32,y+h+2,v,1.8,7,2);
        for(let i=-1;i<=1;i++)item('wall','#43382e',u+i*w*.275,y+h*.24,v+l/2+.18,w*.13,h*.18,.55);
      }
      if(tropical){
        item('wall','#eecea3',u,y+h*.69,v+l*.61,w+1,.45,3.8);
        for(let col=-2;col<=2;col++)item('post','#e9dac1',u+col*w*.23,y+h*.34,v+l*.69,.38,h*.73,.38);
      }
    }
    if(special&&!modern){
      item('wall',col,u,y+h*1.35,v,w*.42,h*.78,l*.6);
      if(japan||type==='canal')item('roof','#343d49',u,y+h*1.73,v,w*.55,5,l*.8);
      else item('tip','#4a504c',u,y+h*2.18,v,w*.65,h*.95,w*.65);
    }
  }
  const cityW=key==='onrust'?132:big?900:key==='hashirimizu'?204:480;
  if(!bare&&quay){
    const wharves=key==='yokohama'?2:type==='wharves'||type==='brick'?9:type==='navy'?4:type==='beach'?0:type==='islandyard'?2:3;
    const piers=[];
    for(let i=0;i<wharves;i++){
      const u=(i-(wharves-1)/2)*(key==='onrust'?48:98);
      let start=0;
      while(start>-250&&!nearest(...at(u,start)))start-=8;
      while(start<250&&nearest(...at(u,start)))start+=8;
      if(Math.abs(start)>242)continue;
      const l=modern?148:big?96+rng()*46:44+rng()*28;
      piers.push({u,start,l});
      item('wall',modern?'#919294':'#815b41',u,1.55,start+l/2-16,modern?30:10,1.45,l+22);
      for(let j=0;j<l;j+=10)for(let side of [-1,1])item('post','#493825',u+side*4,1.2,start+j-7,1,3.8,1);
      if(!modern){
        for(let n=0;n<5;n++){
          const p=start+8+rng()*(l-20);
          item('wall',choose(['#967448','#715037','#ce9d60']),u+2,3,p,2,1.5,2.5);
          item('post','#443529',u-2,2.9,p+2,1.4,1.4,1.4);
        }
        item('tree','#4f301e',u+9,1,start+l*.48,4,3.2,18);
        item('wall','#c49963',u+9,2.1,start+l*.48,3,1,13);
      }
      if(key==='yokohama'&&i===0){
        item('post','#745438',u,5,start+l-10,1.5,8,1.5);
        item('wall','#ffedbd',u,9,start+l-10,3,3,3);
        item('roof','#292c34',u,10.5,start+l-10,5,2,5);
      }
      if(type==='navy'||type==='islandyard'||yard){
        for(const side of [-1,1])item('wall','#65513a',u+side*13,2,start+16,6,3,55);
        item('post','#453729',u+8,12,start+17,1.4,23,1.4);
        item('wall','#876740',u,22,start+17,24,.9,1);
      }
    }
    for(let v=30;v<cityW*.66;v+=big?34:39){
      for(let u=-cityW;u<=cityW;u+=japan?24:30){
        if(rng()<(big?.22:.43)||Math.abs(u)<(yard||type==='navy'||type==='dry'?97:50)&&v<97)continue;
        house(u+rng()*5,-v+rng()*6,13+rng()*(japan?7:13),12+rng()*9,
          japan?4+5*rng():type==='brick'?9+rng()*13:6+rng()*6);
      }
    }
    if(key==='yokohama'||type==='canal'||type==='brick'||type==='colonial'||type==='china')
      house(0,-60,38,21,japan?8:14,true);
    if(!modern&&key==='yokohama'){
      for(const side of [-1,1]){
        house(side*33,-56,20,24,6.5);
        item('wall','#ede2bd',side*27,3.2,-31,37,3.8,1.2);
        item('roof','#343437',side*27,5.1,-31,38,1,2.5);
      }
      item('roof','#3f4248',0,7,-31,20,3,9);
      for(const side of [-1,1])item('post','#48341e',side*6,4,-31,1.7,7,1.7);
    }
    if(!modern&&tropical){
      for(let j=0;j<38;j++){
        const u=(rng()-.5)*530,v=-25-rng()*32,[x,z]=at(u,v),d=nearest(x,z);
        if(!d)continue;
        const y=rise(x,z,d),height=11+rng()*7;
        add('post','#75593a',x,y+height/2,z,.64,height,.64);
        for(let b=0;b<7;b++)add('tree',b%2?'#375e2b':'#62813a',x+Math.cos(b*.9)*3,y+height-.6,z+Math.sin(b*.9)*3,8,1.7,2.3,-b*.9,-.22);
      }
    }
    if(yard||type==='navy'||key==='mindelo'){
      for(let i=-1;i<=1;i++)house(i*64,-62,51,33,13);
      if(yard)add('post','#8a422b',ax-90*nx,23,az-90*nz,5,45,5);
    }
    if(key==='shinagawa'&&!modern){
      item('wall','#665f50',160,2,370,141,6,91);
      item('wall','#69834c',160,5,370,135,2,85);
      for(const v of [332,408])item('wall','#a9936b',160,7,v,122,4,7);
    }
    for(let i=0;i<(big?28:10);i++){
      const u=(rng()-.5)*cityW*2.1,v=86+rng()*295,[x,z]=at(u,v);
      if(nearest(x,z)||hypot(x,z)<116||piers.some(p=>Math.abs(u-p.u)<36&&v<p.start+p.l+24))continue;
      const len=8+rng()*(big?24:12),heading=angle+rng()*1.7;
      add('tree','#432e21',x,.9,z,len*.27,len*.16,len,heading);
      if(!modern&&i%3){
        add('post','#694831',x,len*.38,z,.4,len*.86,.4);
        add('wall','#e7d6ab',x,len*.47,z,len*.42,len*.43,.26,heading);
        for(let j=0;j<3;j++)add('wall','#806645',x,len*(.28+.2*j),z,len*.47,.21,.31,heading);
        add('wall','#be9562',x,len*.074,z,len*.23,.49,len*.72,heading);
      }
    }
  }
  for(let i=0;i<(dry?1200:41000);i++){
    const a=rng()*6.283,r=150+4500*rng()**1.45,x=cos(a)*r,z=sin(a)*r,d=nearest(x,z);
    if(!d||!bare&&hypot(x-ax,z-az)<cityW*.73&&rng()<.91)continue;
    const y=rise(x,z,d),s=4+rng()*9;
    shade[index(x,z)]=.36;
    if(r<1800)add('post','#3e3422',x,y+s*.24,z,.53,s*.63,.53);
    if(tropical&&i%4===0){
      add('post','#624e3d',x,y+s*.47,z,s*.06,s,s*.06);
      for(let j=0;j<3;j++)add('tree','#496338',x,y+s,z,s*.93,s*.22,s*.16,j*1.05,.24);
    }else{
      const col=choose(forest);
      add('tree',col,x,y+s*.55,z,s*1.05,s*1.13,s*.91,rng()*4);
      if(r<1200){
        for(let j=0;j<3;j++)add('tree',choose(forest),x+(rng()-.5)*s,y+s*(.65+rng()*.54),z+(rng()-.5)*s,s*.65,s*.82,s*.62,rng()*4);
      }
      if(r<1450)add('tree',choose(forest),x+s*.22,y+s*.78,z,s*.85,s*.75,s*.78);
    }
  }
  for(const [id,list] of Object.entries(batches)){
    const mesh=new T.InstancedMesh(kinds[id],new T.MeshLambertMaterial(),list.length);
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});group.add(mesh);
  }
  for(let i=0;i<shade.length;i++)if(shade[i]){
    for(let j=0;j<3;j++)colors[i*3+j]*=1-shade[i];
  }
  group.userData={ax,az,nx,nz};
  return group;
}
