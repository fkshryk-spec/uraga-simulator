import {portForm,portRound} from './pier-parts.js';
import {airportAxes} from './airport-axes.js';
import {tokyoForm} from './site-forms.js';
import {project} from './coordinates.js';

// Schematic civil airport scenery only. Runways use the airportAxes source
// and MLIT lengths. Terminal footprints, deck height, lighting density and
// equipment offsets are illustrations. There are no real approach procedures.
// https://www.mlit.go.jp/common/001270241.pdf#page=2
// https://www.mlit.go.jp/koku/haneda/archive/column/control.html
// https://www.pa.qsr.mlit.go.jp/fap/rencho/lib/pdf/panf2.pdf#page=18
export function addHaneda(T,group,toLocal){
  const root=new T.Group(),boxes=[],points=[],colors=[];
  root.name='Haneda';
  const center=toLocal(139.785,35.55);
  root.position.set(center.x,0,center.z);
  const ground=11;
  const local=(lon,lat)=>{
    const p=toLocal(lon,lat);
    return {x:p.x-center.x,z:p.z-center.z};
  };
  function lamp(p,y,color){
    points.push(p.x,y,p.z);colors.push(...new T.Color(color).toArray());
  }
  function axis(center,angle){
    const s=Math.sin(angle),c=Math.cos(angle);
    const at=(along,cross=0)=>({x:center.x+along*s+cross*c,z:center.z-along*c+cross*s});
    function box(dist,side,y,width,height,length,color){
      boxes.push({p:at(dist,side),angle,width,height,length,y,color});
    }
    return {at,box};
  }
  const concrete=0xa5a6a0,edge=0xfffce4,dark=0x484e53,glass=0x314f63,roof=0xe1e2df;
  for(const [id,key,x1,y1,x2,y2,len] of airportAxes){
    if(id!=='RJTT')continue;
    const a=local(x1,y1),b=local(x2,y2);
    const angle=Math.atan2(b.x-a.x,a.z-b.z);
    const {at,box}=axis({x:(a.x+b.x)/2,z:(a.z+b.z)/2},angle);
    const end=len/2;
    box(0,0,ground/2-1,138,ground+1.4,len+56,0x747c76);
    box(0,0,ground-.13,60,.35,len,dark);
    for(const side of [-1,1]){
      box(0,side*28,ground+.1,.9,.15,len-14,roof);
      for(let d=-end+22;d<end;d+=52)lamp(at(d,side*30),ground+.95,edge);
      for(let k=-6;k<=6;k++)if(k)box(side*(end-24),k*3.9,ground+.12,1.9,.2,29,roof);
      // Light bars beyond both ends are a simplified visual cue.
      for(let d=50;d<=740;d+=50){
        const p=side*(end+d);
        box(p,0,ground*.5,.6,ground,1.1,0x756358);
        box(p,0,ground,11,.55,.65,0xe6b394);
        for(const dx of [-4,0,4])lamp(at(p,dx),ground+.8,edge);
        if(d===300)for(const dx of [-17,-12,12,17])lamp(at(p,dx),ground+.8,edge);
      }
    }
    for(let d=-end+80;d<end-70;d+=62)box(d,0,ground+.08,1.2,.17,28,roof);
    const arrival=key==='05'?1:-1;
    for(let k=-30;k<=30;k+=5){
      lamp(at(arrival*end,k),ground+1.05,0xff3939);
      lamp(at(-arrival*end,k),ground+1.05,0x28ffa5);
    }
    const side=key==='16R'?-1:1;
    box(0,side*88,ground*.48,33,ground-.45,len-75,0x808585);
    for(let d=-end+110;d<=end-60;d+=515)box(d,side*57,ground-.22,72,.24,25,0x9b9c96);
  }

  function terminal(lon,lat,face,length,angle=150){
    const {at,box}=axis(local(lon,lat),angle*Math.PI/180);
    box(0,face*45,ground/2-1,260,ground+1,length+110,concrete);
    box(0,0,ground+12,112,24,length*.53,0xb9bdba);
    box(0,0,ground+24.5,122,2,length*.54,roof);
    box(0,face*60,ground+8,34,16,length,concrete);
    box(0,face*60,ground+16,40,2,length,roof);
    box(0,face*77,ground+10,2.5,5,length,glass);
    const n=Math.floor(length/69);
    for(let i=0;i<n;i++){
      const d=(i+.5-n/2)*69;
      box(d,face*92,ground+6,31,4,5,roof);
      box(d,face*108,ground+5,6,8,9,glass);
      lamp(at(d,face*78),ground+13,0xffd78a);
    }
    for(const end of [-1,1]){
      box(end*length*.46,face*36,ground+7,48,14,45,0xbac1bd);
      box(end*length*.46,face*36,ground+15,52,2,49,roof);
    }
  }
  terminal(139.7844,35.5487,1,780);
  terminal(139.7891,35.5505,-1,870);
  terminal(139.7673,35.5442,-1,515,117);
  const t=local(139.784,35.5539);
  const tower=(bottom,top,baseRadius,topRadius,color)=>{
    const part=new T.Mesh(portRound(T,'Post',topRadius,baseRadius,top-bottom),new T.MeshLambertMaterial({color}));
    part.position.set(t.x,ground+(bottom+top)/2,t.z);root.add(part);
  };
  tower(0,94,13,8,0xd0d4d0);
  tower(94,101,8,17,0x949d9f);
  tower(101,111,15,18,glass);
  tower(111,113,19,18,0xced5d3);
  tower(113,115.7,4,4,0xdfe2e1);
  lamp(t,ground+116,0xff3b22);
  const unit=new T.Object3D();
  const structures=new T.InstancedMesh(portForm(T,'LowRise'),new T.MeshLambertMaterial(),boxes.length);
  boxes.forEach(({p,angle,width,height,length,y,color},i)=>{
    unit.position.set(p.x,y,p.z);unit.rotation.y=-angle;
    unit.scale.set(width,height,length);unit.updateMatrix();
    structures.setMatrixAt(i,unit.matrix);structures.setColorAt(i,new T.Color(color));
  });
  structures.name='Haneda runways and terminals';structures.computeBoundingSphere();
  const data=new T.BufferGeometry();
  data.setAttribute('position',new T.Float32BufferAttribute(points,3));
  data.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const lamps=new T.Points(data,new T.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,
    transparent:true,depthWrite:false,toneMapped:false}));
  lamps.name='Runway and approach lights';
  root.add(structures,lamps);group.add(root);
  // The GLB is baked in the Tokyo Bay chart plane. In another projection
  // retain the original georeferenced axes and terminal positions.
  if(toLocal===project)tokyoForm(T,root,'haneda','Airport',new T.MeshLambertMaterial({vertexColors:true}));
  function update(day){
    lamps.visible=day<.72;
    if(lamps.visible)lamps.material.opacity=Math.min(1,(.72-day)*2.5);
  }
  update(1);
  return update;
}

