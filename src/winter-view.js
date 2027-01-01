import {visitCameraStart,faceY4,toBay,localPoint,fleet,lineState,stationsAlong,fenderStations,skinGap} from './winter-call.js';
import {tourPoint,tourView} from './winter-tour.js';
import {winterLights} from './winter-lights.js';
import {drawDress,dressKind,dressPhase} from './full-dress.js';
import {apparentAir} from './flag-fabric.js';
import {sternColours} from './stern-colours.js';
import {applyWinterMarkings} from './winter-markings.js';
import {navalOutfit} from './naval-workwear.js';
// These are water particles, not solid hulls. The normal wake shader follows
// the centre track. A separate pair of washes remains visible at zero way.
function washField(T,root){
 const capacity=3100,g=new T.BufferGeometry();
 const p=new T.BufferAttribute(new Float32Array(capacity*3),3);
 const a=new T.BufferAttribute(new Float32Array(capacity),1);
 g.setAttribute('position',p);g.setAttribute('density',a);
 const foam=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:`attribute float density;varying float opacity;
   void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
     gl_PointSize=clamp(460./max(2.,-v.z),2.1,14.);opacity=density;}`,
   fragmentShader:`varying float opacity;
   void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(.76,.93,.96,opacity*exp(-dot(q,q)*3.8));}`}));
 foam.frustumCulled=false;foam.renderOrder=3;root.add(foam);
 const noise=i=>{const v=Math.sin(i*92.339+1.2)*7754.898;return v-Math.floor(v)};
 return (b,s)=>{
  let count=0;
  function jet(obj,n,force,x,z,dir,length,rad){
    if(force<.02)return;
    const C=Math.cos(obj.heading),S=Math.sin(obj.heading);
    for(let i=0;i<n;i++){
      const age=(noise(i+7)+s.elapsed*(.146+.12*noise(i*4)))%1;
      const width=(.32+.68*age)*rad,r=(noise(5*i+23)*2-1)*width;
      const u=x+r+Math.sin(15*age+noise(4*i)*2)*.38;
      const v=z+dir*age*length+(noise(i+58)-.5)*2;
      p.setXYZ(count,obj.x+C*u+S*v,.047+noise(7*i+31)*.18,obj.z+S*u-C*v);
      a.setX(count++,Math.min(1,force)*(.97-.89*age));
    }
  }
  const strength=Math.min(1,Math.abs(b.yawRate)*112+Math.abs(b.speed)*.35);
  for(const side of [-1,1]){
    const thrust=side<0?b.portThrust:b.starboardThrust;
    const opposite=thrust<-.004;
    const load=Math.min(1,Math.max(strength,Math.abs(thrust)*3));
    jet(b,700,load,side*(opposite?8.2:3),opposite?-72:-69,opposite?1:-1,21,5.3);
  }
  for(const [i,t] of s.tugs.entries()){
    const load=Math.min(1,Math.abs(s.forces[i])*84+Math.hypot(t.vx,t.vz)*.29);
    const back=s.forces[i]<-.0008;
    jet(t,610,load,back?4:0,-13,back?1:-1,12,3.75);
  }
  jet(s.launch,340,s.launch.speed*.24,0,-3.8,-1,9,1.5);
  g.setDrawRange(0,count);p.needsUpdate=a.needsUpdate=true;
 };
}
const midnight=Date.parse('2027-01-01T00:00:00+09:00');
export function makeWinterView(T,scene){
  const root=new T.Group();root.name='Y4';scene.add(root);
  let pending=false,paint=null,failed=false;
  const prepare=async()=>{
    const packs=await Promise.all([WINTER_TOOLS_GLB,WINTER_FLEET_GLB,WINTER_LAUNCH_GLB,WINTER_QUAY_GLB,WINTER_STERN_GLB,WINTER_OPV_GLB].map(p=>scene.userData.decodeLandmark(p)));
    const catalog=new Map();
    for(const group of packs)group.traverse(mesh=>{
      if(mesh.isMesh&&applyWinterMarkings(T,mesh)){
        mesh.material=new T.MeshLambertMaterial({color:0xffffff,vertexColors:!!mesh.geometry.attributes.color,side:T.DoubleSide});
        catalog.set(mesh.name,mesh);
      }
    });
    const model=(id,parent=root)=>{
      if(!catalog.has(id))throw Error('Missing in visit GLB: '+id);
      const m=catalog.get(id).clone();parent.add(m);return m;
    };
    const fixture=(x,y,z,parent=root)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
    const guest=fixture(0,0,0),quay=fixture(-8845.925,0,-4382.168);
    quay.rotation.y=-30.35*Math.PI/180;
    for(const key of catalog.keys())if(key.startsWith('Guest_'))model(key,guest);
    for(const id of ['Pier12','South-pier-links-port-service','Hemi-quay-gates','Light12'])model(id,quay);
    const tip=toBay(0,-faceY4.half),finger=fixture(tip.x,0,tip.z);
    finger.rotation.y=-faceY4.h;
    model('Pier34',finger);
    // Keep one berth in the existing manifest, with the same unmarked mesh as the helm.
    const hulls=fleet.map(o=>model(o.id==='visitor07'?'opv90':o.id));
    const arrival=[model('SecondTug'),model('BerthTug')],boat=model('VisitLaunch');
    const guards=[model('Buffer'),model('Buffer')];
    const wash=washField(T,root);
    const fx=winterLights(root,n=>catalog.get(n));
    const white=new T.MeshBasicMaterial({color:0xffdfa3});
    const pin=()=>{const m=model('Lamp');m.material=white;return m};
    const markers=hulls.map(()=>[pin(),pin()]);markers.push([pin(),pin()]);
    // Only the two ships' line handlers. VisitLaunch has its own older outfit.
    const outfit=navalOutfit(T);
    for(const id of ['Handler','Sleeves'])outfit.fit(catalog.get(id));
    const crews=stationsAlong.map(()=>[0,1].map(()=>{
      const group=fixture(0,0,0);model('Handler',group);const arms=model('Sleeves',group);arms.position.y=1.31;
      const post=model('Bitt');return {group,arms,post};
    }));
    const base=catalog.get('Braid').geometry,source=base.attributes.position;
    const lines=[];
    function drape(i,p,q,sag,r,c=0xe2d6b8,alpha=1){
      let m=lines[i];
      if(!m){
        m=lines[i]=model('Braid');m.geometry=base.clone();m.frustumCulled=false;
        m.material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:alpha<1,depthWrite:alpha>=1});
      }
      m.visible=true;m.material.color.setHex(c);m.material.opacity=alpha;
      const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z;
      const a=new T.Vector3(x,y,z).normalize(),b=new T.Vector3(-z,0,x);
      if(b.lengthSq()<1e-5)b.set(1,0,0);
      b.normalize().multiplyScalar(r);
      const d=a.cross(b);
      const out=m.geometry.attributes.position;
      for(let j=0;j<out.count;j++){
        const u=source.getX(j),v=source.getY(j),t=-source.getZ(j);
        out.setXYZ(j,p.x+t*x+u*b.x+v*d.x,p.y+t*y+u*b.y+v*d.y-4*sag*t*(1-t),p.z+t*z+u*b.z+v*d.z);
      }
      out.needsUpdate=true;
    }
    const pos=(m,p,y,heading=0)=>{m.position.set(p.x,y,p.z);m.rotation.y=-heading};
    const pt=(b,x,d,y)=>({...localPoint(b,x,d),y});
    const snub=(i,item,start,end,height)=>{
      drape(i,pt(item,start[0],start[1],height+.45),pt(item,end[0],end[1],height+.12),.1,.048);
    };
    let solid;
    return (sim,body,offset,day,weather)=>{
      const s=sim.visit,b=sim.own,t=s.elapsed,host=fleet[0],gs=sim.time*.76;
      finger.position.y=quay.position.y=-offset;
      if(solid!==s.solid){
        solid=s.solid;
        guest.children.forEach(m=>{
          if(!m.material)return;
          m.material.transparent=!solid;m.material.opacity=solid?1:.41;
          m.material.depthWrite=solid;m.material.needsUpdate=true;
        });
      }
      if(body){body.visible=false;guest.position.copy(body.position);guest.rotation.copy(body.rotation)}
      guest.position.x=b.x;guest.position.z=b.z;guest.rotation.y=-b.heading;
      lines.forEach(l=>{if(l)l.visible=false});
      for(const [i,ship] of fleet.entries()){
        pos(hulls[i],ship,.023*Math.sin(gs+i),ship.heading);
        hulls[i].rotation.z=.002*Math.sin(gs*.88+i);
      }
      const running=fleet.concat(s.solid?[{id:'guest',spec:b.spec,x:b.x,z:b.z,heading:b.heading}]:[]);
      for(let i=0;i<markers.length;i++)for(let j=0;j<2;j++){
        const m=markers[i][j],e=running[i];
        m.visible=!!e&&day<.63&&(i<hulls.length||s.phase===7);
        if(m.visible){
          const f=e.spec;
          pos(m,localPoint(e,0,(j?-.44:.42)*f.length),(j?(f.sternHeight??4.7)+2:(f.bowHeight??10)+3));
          m.scale.setScalar(.22);
        }
      }
      // Visible head lines of the two ships already alongside. Their endpoints
      // match the four caps across the rebuilt pier head, adjusted for tide.
      for(const [i,ship] of [fleet[0],fleet[1]].entries()){
        const x=i?16.882:0,side=i?-1:1;
        for(let j=0;j<2;j++){
          const q=toBay(x+side*(j?5.57:1.23),faceY4.half-(j?.87:1.07));
          const k=i?(-ship.spec.length*.44+j*2):(ship.spec.length*.46-j*2);
          drape(34+i*2+j,pt(ship,i?3.54:2.10,k,i?5.4:8.85),{...q,y:3.51-offset},.36,.063,0xded8c9);
        }
      }
      const now=sim.epoch+sim.time*1000,yearTime=(now-midnight)/1000;
      fx(sim,running,yearTime);
      const scene=dressPhase(sim.dressScene,now,day);
      // Existing year-end lights already cover the fleet for this interval.
      const phase=scene==='lamps'&&yearTime>=-10800&&yearTime<3600?'off':scene;
      fleet.forEach((v,i)=>drawDress(T,hulls[i],v.spec,dressKind(v.spec,true,true),phase,sim.time,
        phase==='flags'&&weather?apparentAir(sim,v,weather):null));
      const air=weather&&apparentAir(sim,b,weather);
      drawDress(T,guest,b.spec,'navy',s.solid?phase:'off',sim.time,air);
      if(air)sternColours(T,guest,sim,air,day,s.solid);
      const u=s.launch;
      pos(boat,u,.11+.065*Math.sin(gs*3),u.heading);
      for(let i=0;i<2;i++){
        const tug=s.tugs[i],m=arrival[i];
        pos(m,tug,.04*Math.sin(gs*2+i),tug.heading??b.heading);
        m.rotation.z=.009*Math.sin(gs*1.3+i);
        if(s.fast&&s.phase<7){
          const q=pt(b,i?-6.92:-7.44,tug.k,i?7.02:6.23);
          drape(i,pt(tug,0,11.58,2.68),q,tug.ease>.18?.16:.49,.082);
        }
        const f=fenderStations[i],k=f.k;
        const d=s.phase>=5?Math.max(.4,Math.min(f.diameter,skinGap(b,f))):f.diameter;
        const arm=localPoint(host,-f.host-d*.5,k);
        pos(guards[i],arm,2.23,host.heading);
        guards[i].scale.set(d/1.08,1.39,f.diameter/1.08);
        drape(i+2,{...arm,y:3.98},pt(host,i?-6.54:-6.96,k,i?6.69:5.24),.07,.045);
      }
      wash(b,s);

      stationsAlong.forEach(({fair,end},i)=>{
        const {age,send,receive,tight}=lineState(s,i);
        const ha=[7.74,5.58,8.29,5.55,8.72,5.51][i],hb=[6.43,4.91,11.02,4.82,11.25,4.82][i];
        const x1=[6.47,7.25,5.05,6.97,3.53,6.35][i];
        const x2=[-6.82,-6.93,-2.16,-6.07,-1.25,-5.64][i];
        const a=pt(b,x1,fair,ha),z=pt(host,x2,end,hb);
        for(const [j,ship] of [b,host].entries()){
          const {group,arms,post}=crews[i][j];
          const h=j?hb:ha,d=j?end:fair,x=j?x2:x1;
          group.visible=age>=-8&&age<24;post.visible=!!j||s.solid;
          pos(post,localPoint(ship,x-(j?-1:1)*(j&&i<2?.1:.73),d),h-.42,ship.heading);
          if(!group.visible)continue;
          pos(group,localPoint(ship,x+(j?1:-1)*(j&&i<2?.21:1.02),d+(i%2?-1:1)*.84),h-.42,ship.heading+(j?-1:1)*Math.PI/2);
          arms.rotation.x=age>0&&age<8?-.41+.72*Math.sin(age*2+j):.34;
          snub(20+i*2+j,ship,[x-(j?-1:1)*.73,d],[x,d],h-.12);
        }
        if(age<0)return;
        const mix=v=>({x:a.x+(z.x-a.x)*v,z:a.z+(z.z-a.z)*v,y:a.y+(z.y-a.y)*v});
        if(receive<1){
          const tail=mix(send);tail.y+=4*send*(1-send)*3;
          drape(5+i,mix(receive),tail,.54,.032,0xffe28f);
        }
        if(receive>0){
          drape(12+i,a,mix(receive),(.26+(1-tight)*1.16)*receive,.052);
          for(const [j,ship] of [b,host].entries()){
            if(j&&receive<1)continue;
            const h=j?hb:ha,d=j?end:fair,x=j?x2:x1;
            snub(20+i*2+j,ship,[x-(j?-1:1)*.73,d],[x,d],h-.12);
          }
        }
      });
    };
  };
  return {
    draw(sim,body,offset,day,weather){
      root.visible=!!sim.visit&&!sim.cover;
      scene.userData.visitFinger.value=root.visible&&!!paint;
      if(!root.visible)return false;
      if(!pending&&!paint&&!failed){
        pending=true;
        prepare().then(fn=>{paint=fn}).catch(e=>{failed=true;console.error(e)}).finally(()=>pending=false);
      }
      if(paint){paint(sim,body,offset,day,weather);sim.visit.loaded=true;}
      if(failed)sim.visit.error=true;
      return pending;
    },
    setCamera(cam,sim){
      const s=sim.visit;if(!s||!s.angle||sim.cover)return;
      const b=sim.own,t=s.tugs[s.angle===7?1:0];
      const presets=[
        null,[tourPoint(8),5.6,toBay(-75,602),8,36],
        [toBay(-135,204),96,b,12,51],
        [toBay(-99,-149),62,b,10,33],
        [localPoint(b,21,74),33,localPoint(b,9,36),6,46],
        [toBay(-238,310),56,toBay(183,2),42,51],
        [localPoint(s.launch,-24,-28),6,s.launch,1.9,39],
        [localPoint(t,-28,19),13,t,4.9,43],
        [localPoint(t,29,19),14,t,5.1,42],
        [toBay(10,-3),374,toBay(10,0),0,47],
        [toBay(-158,119),31,toBay(-8,0),10,43],
        [tourPoint(6),5.6,toBay(440,-190),14,32],
        [toBay(-244,210),113,toBay(92,-10),14,60],
        [toBay(47,338),47,b,12,52],
        [toBay(-120,-158),40,toBay(-12,-10),12,36],
        [toBay(-170,337),19,b,12,48],
        [toBay(-103,132),20,localPoint(b,-2,26),9,30],
        [localPoint(b,19,-82),23,localPoint(b,10,-43),5.5,39],
        [toBay(-108,-94),26,toBay(-12,-19),8,45],
        [localPoint(b,-18,-114),25,localPoint(b,-3,-58),4,43],
        [toBay(-90,372),428,toBay(-90,373),0,43],tourView(s),
        [toBay(11,213),5.9,toBay(8,88),5.2,24]];
      const focus=fleet[s.angle-visitCameraStart];
      if(focus){
        const L=focus.spec.length;
        // Elevate across nested vessels. Keep the entire hull in frame on portrait devices.
        const distance=L*Math.max(1.08,1.4/cam.aspect);
        presets[s.angle]=[localPoint(focus,focus.viewSide*distance,.36*distance),
          distance*.58+7,focus,L*.065,42];
      }
      const [p,h,q,lens,fov]=presets[s.angle]||presets[1];
      cam.position.set(p.x,h,p.z);cam.near=.24;cam.fov=fov;
      cam.lookAt(q.x,lens,q.z);cam.updateProjectionMatrix();
    }
  };
}
