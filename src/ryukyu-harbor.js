import {yoshinobu} from './yoshinobu.js';
import {sakuraLandscape} from './sakura-land.js';
import {inletFrames} from './alternate-inlets.js';
import {sakuraPorts} from './sakura-ports.js';
import {islandFrame,islandModels,fitIslandPort} from './tane-harbor.js';
// Ship, port equipment and the seven local models share one decoder and
// texture atlas. Only the closest island is resident, even at 2,000x.
export function ryukyuHarbors(T,{scene,readPack,decode,loadSurface,packs=RYUKYU_GLB}){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const reef=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.37});
  const surface=loadSurface();
  const launchCoast=packs.yoshinobu&&packs.yoshinobuDem?yoshinobu(T,{scene,readPack,decode,packs,material}):null;
  const volcano=packs.sakuraNature?sakuraLandscape(T,{scene,readPack,decode,packs}):null;
  const ports=packs.sakuraPorts?sakuraPorts(T,{scene,readPack,decode,pack:packs.sakuraPorts,material}):null;
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,surface);
    s.vertexShader='varying vec3 portCoord;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nportCoord=position;');
    s.fragmentShader='uniform sampler2D marineAtlas;uniform float marineReady;uniform float lampLevel;varying vec3 portCoord;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(portCoord),dFdy(portCoord))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?portCoord.xz:vec2(axes.x>axes.z?portCoord.z:portCoord.x,portCoord.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/17.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.7)*.49,vec3(-.16),vec3(.12));
      }
      if(vColor.r>.76&&vColor.g>.56&&vColor.b<.44){
        totalEmissiveRadiance+=lampLevel*vColor.rgb;
      }`);
    s.uniforms.lampLevel=night;
  };
  const night={value:0},failures=new Set();
  let model,now,loading=false,disposed=false,diversion,diversionKey,diversionLoading=false,frames,chartFrame;
  function clear(group){
    if(!group)return;
    group.removeFromParent();
    group.userData.closed=true;
    group.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();});
    group.userData.pierMaterial?.dispose();
  }
  function load(key,centre){
    loading=true;
    const site=islandModels[key];
    decode(packs[site?.asset??key],readPack).then(group=>{
      if(disposed||key!==now){clear(group);return;}
      const disposable=new Set();
      group.traverse(o=>{
        if(!o.isMesh)return;
        disposable.add(o.material);
        o.material=material;o.layers.enable(12);
        const g=o.geometry;
        if(!g.hasAttribute('normal'))g.computeVertexNormals();
        g.computeBoundingBox();
        const p=g.boundingBox.getCenter(new T.Vector3());
        const H=scene.userData.coastalLand?.ground(centre.x+p.x,centre.z+p.z)??2.1;
        o.position.y=o.name==='Quay'?2.92:o.name==='Walk'?2.95:Math.max(2.65,H);
      });
      for(const m of disposable)m.dispose();
      if(site)fitIslandPort(T,group,key,centre,scene.userData.coastalLand,material);
      model=group;
      model.name=key+'・旅客埠頭（推定）';
      model.position.set(centre.x,0,centre.z);
      scene.add(model);
    }).catch(e=>{failures.add(key);console.warn('Ferry terminal',key,e);}).finally(()=>{loading=false;});
  }
  function secondary(chart,camera){
    if(chartFrame!==chart){
      chartFrame=chart;frames=chart?inletFrames(chart):[];
      for(const key of ['nishi','minami'])if(chart?.[key])frames.push({key,...chart.toLocal(...chart[key].origin)});
    }
    const frame=frames?.find(p=>packs[p.key]&&Math.hypot(camera.x-p.x,camera.z-p.z)<(diversionKey===p.key?5600:4900));
    if(frame?.key!==diversionKey){
      clear(diversion);diversion=null;diversionKey=frame?.key;
    }
    if(!frame||diversion||diversionLoading||disposed||failures.has(frame.key))return;
    diversionLoading=true;
    decode(packs[frame.key],readPack).then(group=>{
      if(disposed||diversionKey!==frame.key){clear(group);return;}
      const old=new Set();
      group.traverse(o=>{
        if(!o.isMesh)return;
        old.add(o.material);
        if(o.name==='ReefTint')o.material=reef;
        else{o.material=material;o.layers.enable(12);}
        if(!o.geometry.hasAttribute('normal'))o.geometry.computeVertexNormals();
      });
      for(const m of old)m.dispose();
      group.name=frame.key+' · alternate ferry berth';
      group.position.set(frame.x,0,frame.z);
      diversion=group;
      scene.add(group);
    }).catch(e=>{failures.add(frame.key);console.warn('Alternate ferry berth',e);}).finally(()=>{diversionLoading=false;});
  }
  return {
    update(chart,camera,day,epoch){
      secondary(chart,camera);
      const mountainBusy=volcano?.update(chart,camera,day);
      const coastBusy=launchCoast?.update(chart,camera,epoch);
      const portBusy=ports?.update(chart,camera,day);
      let wanted,centre;
      if(chart)for(const port of chart.ports){
        const {key,lon,lat,taneQuay}=port;
        if(port.pontoon)continue;
        if(frames.some(f=>f.key===key))continue;
        if(!Object.hasOwn(packs,islandModels[key]?.asset??key))continue;
        const p=chart.toLocal(lon,lat);
        if(Math.hypot(camera.x-p.x,camera.z-p.z)<8200){
          wanted=key;centre=taneQuay?islandFrame(chart,port):p;break;
        }
      }
      if(now!==wanted){
        clear(model);model=null;now=wanted;
      }
      if(wanted&&!loading&&!model&&!failures.has(wanted))load(wanted,centre);
      night.value=1-day;
      material.emissive.setScalar(.011*night.value);
      return !!(loading||diversionLoading||mountainBusy||coastBusy||portBusy);
    },
    dispose(){disposed=true;launchCoast?.dispose();volcano?.dispose();ports?.dispose();clear(model);clear(diversion);reef.dispose();material.dispose();}
  };
}
