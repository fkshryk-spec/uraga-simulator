import {KNOT} from './units.js';
import {foilLift} from './jetfoil.js';

// Meter-scale near-field spray. The normal world-space wake still records
// the actual curved track. These short-lived jets and bubbles are local.
function falloff(T){
  const n=32,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const d=((x+.5)/16-1)**2+((y+.5)/16-1)**2;
    data.set([255,255,255,Math.round(255*Math.max(0,1-d)**2)],4*(y*n+x));
  }
  const tex=new T.DataTexture(data,n,n);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function make(T,scene){
  const root=new T.Group(),tex=falloff(T),layers=[];
  root.name='Jetfoil spray';root.userData.isWake=true;scene.add(root);
  function cloud(name,count,size,color){
    const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(count*3),3);
    p.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',p);
    const mat=new T.PointsMaterial({color,map:tex,size,transparent:true,depthWrite:false});
    const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;cloud.name=name;root.add(cloud);
    layers.push({geo,p,mat,count});
  }
  cloud('Waterjets',612,.93,0xfaffff);
  cloud('Foil spray',444,.52,0xf3fdff);
  cloud('Foam',704,1.48,0xebffff);
  // Low-discrepancy, deterministic seeds. Lower detail takes an evenly
  // distributed prefix, retaining both jets, all struts and the foam layer.
  const seeds=Array.from({length:704},(_,i)=>[(i+.5)*.618034%1,(i+.5)*.4142136%1,
    (i+.5)*.32471796%1,(i+.5)*.75487767%1]);
  function draw(b,time,low,body){
    const speed=Math.max(0,b.speed),knots=speed/KNOT;
    root.visible=knots>4;
    if(!root.visible)return;
    const lift=foilLift(knots),power=Math.min(1,(knots-4)/35);
    const roll=body?.rotation?.z||0,pitch=body?.rotation?.x||0;
    root.position.set(b.x,0,b.z);root.rotation.y=-b.heading;
    for(let k=0;k<layers.length;k++){
      const {geo,p,mat,count}=layers[k],n=low?count/4:count;
      geo.setDrawRange(0,n);
      mat.opacity=Math.min(.9,[.51,.69,.4][k]*(low?1.52:1)*Math.sqrt(power));
      mat.size=(low?1.58:1)*[.93,.52,1.48][k]*(.58+power*.42);
      for(let i=0;i<n;i++){
        const [seed,a,c,d]=seeds[i],side=i%2?1:-1;
        const phase=(seed+time*(.73+.34*a+.23*power)+k*.3)%1;
        let x,y,z;
        if(k===0){
          // Two nozzle exits from the Blender model. Bank changes the
          // discharge height independently at port and starboard.
          const height=Math.max(.15,(body?.position?.y??0)+.12+3.05*lift+2.15*side*Math.sin(roll)-13.45*Math.sin(pitch));
          const vz=5+speed*.91;
          const t=phase*(.54+.79*lift),fall=height+(.12+.35*phase)*(c-.5)+t*(1.66*d-1.35)-4.903*t*t;
          x=2.15*side-3.05*lift*Math.sin(roll)+(a-.5)*(.73+t*3.9);
          y=fall>0?fall:.1+d*Math.max(0,1.2-Math.abs(fall)*.29);
          z=13.45+vz*t;
        }else if(k===1){
          const fore=i%4<2,base=fore?0:2.53;
          const up=(1.2+4.55*c)*Math.sqrt(power),t=phase*2*up/9.80665;
          x=side*(base+.14+(.8+3*a)*t);
          y=.08+up*t-4.903*t*t;
          z=(fore?-10.6:9.8)+speed*t*(.38+d*.58);
        }else{
          const t=phase*(.9+1.18*d);
          x=side*(2.12+(a-.5)*(3.5+1.28*t)+t*1.05);
          y=.085+.16*c;
          z=9.8+t*speed;
        }
        // Short trail bends towards the previous heading while turning.
        const t=Math.max(0,z-9.8)/Math.max(3,speed);
        p.setXYZ(i,x+.5*(b.yawRate||0)*speed*t*t,y,z);
      }
      p.needsUpdate=true;
    }
  }
  return {root,draw,dispose(){
    root.removeFromParent();tex.dispose();
    for(const layer of layers){layer.geo.dispose();layer.mat.dispose();}
  }};
}
export function jetfoilSpray(T,scene){
  let system;
  return {
    update(b,time,low,body){
      if(!b||b.speed<=4*KNOT){if(system)system.root.visible=false;return;}
      system??=make(T,scene);
      system.draw(b,time,low,body);
    },
    dispose(){system?.dispose();system=undefined;}
  };
}
