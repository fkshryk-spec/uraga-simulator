// Ise Bay visual layer. Coordinates in degrees, local dimensions in metres.
// See IRAGO-LAND.md. Physical gates use the same axes in bridge-spans.js.
import works from '../assets/nagoya/works.json' with {type:'json'};
import sites from '../assets/nagoya/sites.json' with {type:'json'};
import {iseSites,ferryYard} from './ise-sites.js';
import {crossings} from './nagoya-decks.js';
export {crossings};
const rad=Math.PI/180;
// Motor pools are illustrative subsets. Rows are deliberately separated by
// clear traffic aisles, never filled to the site's published maximum.
export const pools=[
  ['kinjo',136.8458,35.0354,-71,140,72],
  ['kinjo',136.8449,35.0368,-71,140,70],
  ['kinjo',136.8451,35.038,37,132,48],
  ['kinjo',136.84261,35.0438,-71,98,156],
  ['kinjo',136.84417,35.04312,-48,170,196],
  ['kinjo',136.8469,35.0435,35,95,70],
  ['kinjo',136.8522,35.04955,11,78,98],
  ['shinpo',136.88266,35.047,2,304,176],
  ['shinpo',136.8829,35.0495,3,316,192],
  ['shinpo',136.8872,35.05085,4,352,118]
];
const breakwaters=[
  [[136.78616,35.01946],[136.79765,35.012]],
  [[136.815626,35.00033],[136.81992,34.99755]],
  [[136.82541,34.99398],[136.83682,34.98658]],
  [[137.01822,34.58429],[137.01927,34.5864],[137.0203,34.58758],[137.0199,34.58839],[137.02032,34.58927]],
  [[136.9761,34.54976],[136.9776,34.55059],[136.9804,34.55217]]
];
// Long edges from the same OSM coastline as the playable chart.
export const aprons=[
  [[136.838965,35.030158],[136.837207,35.034413],[136.830904,35.049392]],
  [[136.838028,35.051751],[136.845499,35.033942]],
  [[136.845924,35.033889],[136.84667,35.034809]],
  [[136.847479,35.035919],[136.848164,35.036691]],
  [[136.848878,35.039826],[136.850258,35.040557]],
  [[136.852059,35.043835],[136.854133,35.052]],
  [[136.88121,35.045671],[136.883419,35.045643]],
  [[136.883439,35.045861],[136.885154,35.045845]],
  [[136.885166,35.045699],[136.887171,35.045666]],
  [[136.848164,35.036691],[136.84406,35.041586],[136.845615,35.04283],[136.848878,35.039826]],
  [[136.850258,35.040557],[136.849449,35.04157],[136.846186,35.045503],[136.847729,35.046783],
    [136.848951,35.045665],[136.850988,35.043716]],
  [[136.818009,35.026028],[136.826015,35.027527]]
];
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const along=(p,x,y,a)=>({x:p.x+x*Math.cos(a)-y*Math.sin(a),z:p.z-x*Math.sin(a)-y*Math.cos(a)});
export async function nagoyaModel(T,{scene,decode,readPack,loadSurface}){
  return nagoyaScene(T,scene,await decode(NAGOYA_GLB,readPack),loadSurface(),
    key=>decode(NAGOYA_YARDS[key],readPack));
}
export function nagoyaScene(T,scene,model,surface,loadYard){
  const group=new T.Group(),geo=new Map(),layers=[],lights=[],tanks=[],edges=[];
  const night={value:0};
  group.name='伊勢湾・名古屋港（外観・車両配置は推定）';
  group.visible=false;scene.add(group);
  model.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry;
    g.applyMatrix4(o.matrixWorld);
    if(!g.hasAttribute('normal'))g.computeVertexNormals();
    geo.set(o.name,g);
    o.material.dispose();
  });
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,surface,{harbourNight:night});
    s.vertexShader='varying vec3 ngCoord;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nngCoord=position;');
    s.fragmentShader='uniform sampler2D marineAtlas;uniform float marineReady,harbourNight;varying vec3 ngCoord;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(marineReady>.5){
        vec2 uv=vec2(ngCoord.x+ngCoord.z,ngCoord.y+ngCoord.x*.4);
        vec3 coat=texture2D(marineAtlas,.02+.46*abs(fract(uv/22.)*2.-1.)).rgb;
        diffuseColor.rgb*=clamp(1.+(coat-.68)*.4,.86,1.09);
      }
      if(vColor.r>.85 && vColor.g>.48 && vColor.b<.25)
        totalEmissiveRadiance+=2.4*harbourNight*vColor.rgb;`);
  };
  const batches=new Map(),dummy=new T.Object3D(),colour=new T.Color();
  function place(name,p,y=0,a=0,w=1,h=1,d=1,rgb=0xffffff,pitch=0){
    if(!batches.has(name))batches.set(name,[]);
    dummy.position.set(p.x,y,p.z);dummy.rotation.set(0,a,pitch,'YXZ');
    dummy.scale.set(w,h,d);dummy.updateMatrix();
    batches.get(name).push([dummy.matrix.clone(),rgb]);
  }
  function flush(centre,limit,near=0,far=false){
    for(const [name,items] of batches){
      const mesh=new T.InstancedMesh(geo.get(name),mat,items.length);
      mesh.name='Ise · '+name;
      for(let i=0;i<items.length;i++){
        mesh.setMatrixAt(i,items[i][0]);mesh.setColorAt(i,colour.set(items[i][1]));
      }
      mesh.layers.enable(12);mesh.computeBoundingSphere();
      layers.push({mesh,centre,limit,near,far});group.add(mesh);
    }
    batches.clear();
  }
  let land,initialized=false,disposed=false;
  const yards=[];
  function releaseYard(g){
    g.removeFromParent();
    g.traverse(o=>o.geometry?.dispose());
  }
  function yardAt(x,z){return yards.some(y=>y.inside(x,z));}
  function updateYards(camera,low){
    for(const y of yards){
      const d=dist(camera,y.centre),near=d<(low?2450:3750);
      if(y.g){
        if(d>5500){releaseYard(y.g);y.g=null;}
        else y.g.visible=near;
      }else if(near&&!y.loading&&!y.failed){
        y.loading=true;
        loadYard(y.key).then(g=>{
          g.traverse(o=>{
            if(!o.isMesh)return;
            o.material.dispose();o.material=mat;o.layers.enable(12);
            if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();
          });
          if(disposed){releaseYard(g);return;}
          g.position.set(y.a.x,0,y.a.z);group.add(g);y.g=g;
        }).catch(e=>{y.failed=true;console.warn('Nagoya yard',y.key,e);}).finally(()=>{y.loading=false;});
      }
    }
  }
  const ferryYards=[];
  function setup(project){
    initialized=true;
    if(loadYard)for(const [key,[start,end,sign,len,depth]] of Object.entries(sites)){
      const a=project(...start),b=project(...end);
      const c=(b.x-a.x)/dist(a,b),s=(b.z-a.z)/dist(a,b);
      const centre={x:a.x+c*len/2,z:a.z+s*len/2};
      yards.push({key,a,centre,inside(x,z){
        const u=(x-a.x)*c+(z-a.z)*s,v=((z-a.z)*c-(x-a.x)*s)*sign;
        return u>-4&&u<len+4&&v>=-42&&v<depth+20||
          key==='garden'&&u>-285&&u<-31&&v>42&&v<338;
      }});
    }
    for(const site of iseSites)ferryYards.push(ferryYard(site,project));
    const center=project(136.853,35.05);
    for(const [name,lon,lat,deg] of crossings)place(name,project(lon,lat),0,deg*rad);
    // Short approach viaducts, with a pair of narrower decks at the fork.
    function join(a,b,ya,yb,w=34){
      const n=Math.ceil(dist(a,b)/105),t=Math.atan2(a.z-b.z,b.x-a.x);
      for(let i=0;i<n;i++){
        const f=(i+.5)/n;
        place('Viaduct',along(a,dist(a,b)*f,0,t),ya+(yb-ya)*f,t,
          (Math.hypot(dist(a,b),yb-ya)/n+1)/100,1,w/34,0xffffff,Math.atan2(yb-ya,dist(a,b)));
      }
    }
    const end=(n,s)=>{
      const [,u,v,a,L]=crossings[n];
      return along(project(u,v),s*L/2,0,a*rad);
    };
    const fork=project(136.84325,35.05197);
    for(let n=0;n<2;n++){
      join(end(n,1),along(fork,0,n?-8.5:8.5,0),41,44,16.9);
      join(end(n,-1),project(136.823,35.0521-n*.00048),41,21,15);
    }
    join(fork,end(2,-1),44,57);join(end(2,1),end(3,-1),57,43);
    join(end(3,1),project(136.8917,35.0507),43,21);
    flush(center,17400);
    // The light list rounds to 0.1 minute. Attach the visible lamps to the
    // seaward edge of the model at the listed longitudes.
    for(const [m,h,c,nm] of [[51.5,58,0x24ff94,6],[51.6,59,0xffffef,5],[51.7,58,0xff3a35,4]]){
      const p=project(136+m/60,35+3.2/60),q=project(136.86029,35.0534);
      const lamp=new T.Sprite(new T.SpriteMaterial({color:c,transparent:true,depthWrite:false,toneMapped:false}));
      lamp.position.set(p.x,h,q.z-(p.x-q.x)*Math.tan(6.25*rad)+18);
      lamp.userData.range=nm*1852;
      lights.push(lamp);group.add(lamp);
    }
    for(const [i,path] of [...breakwaters,...aprons].entries()){
      const pts=path.map(p=>project(...p)),quay=i>=breakwaters.length;
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j],l=dist(a,b),n=Math.round(l/20);
        const angle=Math.atan2(a.z-b.z,b.x-a.x);
        for(let k=0;k<n;k++)place(quay?'Wharf':'Seawall',along(a,(k+.5)*l/n,0,angle),0,angle,l/n/20,quay||i<3?1:.62);
        if(quay){
          edges.push({a,angle,l});
          // An apron, setback lane and broken edge paint follow each
          // charted straight. Stop short of the corners of finger piers.
          const strip=(s,t,w,d,h,rgb)=>place('Slab',along(a,s,t,angle),h,angle,w,.08,d,rgb);
          if(l>65){
            strip(l/2,10,l-38,18,2.665,0x9c9c94);
            strip(l/2,14,l-39,8.5,2.716,0x666e72);
            strip(l/2,2,l-39,.32,2.745,0xe8c66e);
            for(let s=24;s<l-22;s+=12)strip(s,14,4.8,.25,2.81,0xe9eadf);
          }
        }
      }
      flush(pts[0],quay?4100:10800);
    }
    const runway=project(136.80539,34.8584145);
    place('Runway',runway,2.69,11.25*rad);
    place('Tower',project(136.814182,34.862655),2.62);
    for(const [lon,lat,angle,w,d] of [[136.81384,34.85859,-11,194,145],[136.81212,34.85835,-11,324,43],
        [136.81351,34.86146,101,493,49],[136.8149,34.85641,101,465,52],[136.81583,34.85274,101,486,31]])
      place('Terminal',project(lon,lat),2.4,angle*rad,w/92,1,d/30);
    flush(runway,14300);
    for(const [lon,lat,r] of works.tank){
      const p=project(lon,lat);tanks.push({...p,r:r*.93});
      place('Tank',p,land.ground(p.x,p.z)-.4,lon*100,r/20,.66+r*.019,r/20);
    }
    for(const [lon,lat,h] of works.stack){
      const p=project(lon,lat);
      place('Stack',p,land.ground(p.x,p.z),0,1,h?h/96:1.13+Math.cos(lat*600)*.4);
    }
    if(!loadYard)for(const p of works.crane)place('Crane',project(...p),2.64,12.6*rad);
    for(const f of [.13,.24,.42,.6,.82]){
      const p=project(136.838631-.007845*f,35.030075+.019245*f);
      if(yardAt(p.x,p.z))continue;
      place('Crane',p,2.64,109*rad);
    }
    flush(project(136.841,35.017),15700);
    let seed=2347;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const tones=[0xffffff,0xf3f1ec,0xe7ebea,0xd6dbdc,0xbcc1c6,0x939da9,0x344657,0x414954,0x6585a4,0xc9554d];
    for(const [,lon,lat,deg,w,d] of pools){
      const p=project(lon,lat),a=deg*rad;
      if(yardAt(p.x,p.z))continue;
      const at=(x,y)=>along(p,x,y,a),cars=[];
      const slab=(x,y,h,width,len,c)=>place('Slab',at(x,y),h,a,width,.14,len,c);
      slab(0,0,2.785,w,d,0x858a8c);
      slab(0,0,2.81,7,d,0x5d666c);
      for(let y=5-d/2;y<d/2-3;y+=10)slab(0,y,2.94,.28,4,0xf3ead5);
      for(const s of [-1,1]){
        slab(s*(w/2-1),0,2.87,.45,d,0xe5e5dd);
        slab(s*3.55,0,2.88,.26,d,0xe9c870);
        slab(0,s*(d/2-1.5),2.87,w-3,.26,0xe7d493);
        for(let x=5-w/2;x<w/2;x+=70)place('Flood',at(x,s*(d/2-2.6)),2.77,a);
      }
      for(let y=9-d/2;y+6<d/2;y+=17){
        for(const side of [-1,1])slab(side*w/4,y,2.87,w/2-8,.22,0xe2dfce);
        for(let x=6-w/2;x<w/2-4;x+=2.39){
          if(Math.abs(x)<4||Math.abs(x)%70>65)continue;
          const tint=tones[Math.floor(random()*tones.length)];
          for(const t of [-1,1])if(random()>.235)
            cars.push([at(x,t*2.83+y),2.87,a+(t<0?Math.PI:0),1,.95+random()*.19,1,tint]);
        }
      }
      flush(p,4800);
      for(const args of cars)place('Auto',...args);
      flush(p,680);
      for(const args of cars)place('DistantAuto',...args);
      flush(p,2700,680,true);
    }
  }
  const occupied=(x,z)=>yardAt(x,z)||ferryYards.some(site=>site.contains(x,z))||
    tanks.some(p=>Math.abs(x-p.x)<p.r&&Math.abs(z-p.z)<p.r);
  const quay=(x,z)=>yardAt(x,z)||ferryYards.some(site=>site.contains(x,z))||edges.some(({a,l,angle})=>{
    const u=x-a.x,v=z-a.z,c=Math.cos(angle),s=Math.sin(angle);
    return Math.abs(u*s+v*c)<70&&Math.abs(u*c-v*s-l*.5)<l*.5+18;
  });
  function detach(){
    if(land?.iragoOccupied===occupied){delete land.iragoOccupied;delete land.iragoQuay;}
    land=null;
  }
  return {
    update(on,camera,day,time,low,project){
      group.visible=!!on;
      if(!on){detach();return;}
      if(!scene.userData.coastalLand){group.visible=false;return;}
      if(land!==scene.userData.coastalLand){
        detach();land=scene.userData.coastalLand;
        land.iragoOccupied=occupied;land.iragoQuay=quay;
      }
      if(!initialized)setup(project);
      updateYards(camera,low);
      night.value=1-day;
      for(const {mesh,centre,limit,near,far} of layers){
        const d=dist(camera,centre);
        mesh.visible=d<(low&&!far&&limit<=680?260:low&&far?1300:limit)&&d>=(low&&far?260:near);
      }
      for(const o of lights){
        const d=dist(camera,o.position);
        o.visible=day<.54&&time%6<3&&d<o.userData.range;
        o.scale.setScalar(Math.max(1,Math.min(18,d*.005)));
      }
    },
    dispose(){
      disposed=true;
      for(const y of yards)if(y.g)releaseYard(y.g);
      detach();group.removeFromParent();mat.dispose();
      for(const {mesh} of layers)mesh.dispose();
      for(const lamp of lights)lamp.material.dispose();
      for(const g of geo.values())g.dispose();
    }
  };
}
