// The graphics layer is independent of route geometry, depth tests and weather
// inputs. All coordinates below are metres in the main chart's local plane.
import * as T from 'three';
import {depth} from '#area-data';
import {bayDepth,inBayGrid} from './bay-depth.js';

const cell=80,margin=18;

// Index nearby OSM coast segments only. A 1 m raster of the full bay would
// cost several GB. Here distance to the nearest line is resolved per pixel.
// Straight sections shelter the water more than jagged sections. This is a
// visual estimate, not a classification of actual seawalls.
function edgeTable({polygons,bounds:[w,n,e,s]}){
  const width=Math.ceil((e-w)/cell),height=Math.ceil((s-n)/cell);
  const cells=new Map();
  for(const ring of polygons){
    if(ring.length<2)continue;
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring){
      const dx=u-x,dz=v-z,len2=dx*dx+dz*dz;
      const rim=(x===u&&(x===w||x===e))||(v===z&&(v===n||v===s));
      if(len2>.001&&!rim){
        const a=Math.max(0,Math.floor((Math.min(x,u)-w-margin)/cell));
        const b=Math.min(width-1,Math.floor((Math.max(x,u)-w+margin)/cell));
        const c=Math.max(0,Math.floor((Math.min(z,v)-n-margin)/cell));
        const d=Math.min(height-1,Math.floor((Math.max(z,v)-n+margin)/cell));
        const line=[x,z,dx,dz];
        for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
          const px=w+(i+.5)*cell-x,pz=n+(j+.5)*cell-z;
          const t=Math.max(0,Math.min(1,(px*dx+pz*dz)/len2));
          if((px-dx*t)**2+(pz-dz*t)**2>(margin+cell*Math.SQRT1_2)**2)continue;
          const k=i+j*width;
          if(!cells.has(k))cells.set(k,[]);
          cells.get(k).push(line);
        }
      }
      x=u;z=v;
    }
  }
  let count=0;
  for(const edges of cells.values())count+=edges.length;
  const index=new Uint8Array(width*height*4),h=Math.max(1,Math.ceil(count/512));
  const array=new Float32Array(512*h*4);
  let pos=0;
  for(const [k,edges] of cells){
    if(edges.length>255||pos>0xffffff)throw Error('Coast cell limit');
    index.set([pos&255,(pos>>8)&255,pos>>16,edges.length],k*4);
    for(const line of edges)array.set(line,4*pos++);
  }
  return {
    bayIndex:{value:new T.DataTexture(index,width,height)},
    bayLines:{value:new T.DataTexture(array,512,h,T.RGBAFormat,T.FloatType)}
  };
}

// Sample GtTM on the existing coarse texture, keeping GEBCO beyond the tile. Blur the *colour weight* only. Ignore invalid
// depths, gently fading to the preexisting coast tint where no data exists.
function tint(){
  const grid=depth.grids.find(g=>g.name==='tokyo');
  const {width,height,depth:values,col,row}=grid,N=depth.cellsPerDegree;
  const a=new Uint8Array(width*height),temp=new Uint8Array(a.length);
  for(let i=0;i<a.length;i++){
    const p={lon:(col+i%width+.5)/N-180,lat:90-(row+Math.floor(i/width)+.5)/N};
    const h=inBayGrid(p)?bayDepth(p):values[i];
    if(h>0)a[i]=Math.round(255*Math.exp(-h/18));
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    temp[i]=(a[i-(x>0?1:0)]+2*a[i]+a[i+(x<width-1?1:0)]+2)>>2;
  }
  for(let i=0;i<a.length;i++)a[i]=((temp[i-width]??temp[i])+2*temp[i]+(temp[i+width]??temp[i])+2)>>2;
  const tex=new T.DataTexture(a,width,height,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  return {
    bayBank:{value:tex},
    bayFrame:{value:new T.Vector4((col/N-319.75)*91000,(row/N-54.75)*111000,width*91000/N,height*111000/N)}
  };
}

// Only the local bathymetric tint and shore-distance fields need a variant.
export function uragaWater(scene,env,coast){
  const sea=env.water.material;
  sea.uniforms={...sea.uniforms};
  const chibaWater={value:0};
  let active=false,fields;
  function change(enable,chibaBlend=0){
    // Blend in the existing bay program, including while it stays active.
    chibaWater.value=enable?Math.min(1,Math.max(0,chibaBlend)):0;
    if(enable===active)return;
    active=enable;
    if(enable){
      fields={...edgeTable(coast),...tint(),chibaWater};
      for(const {value:t} of Object.values(fields))if(t.isTexture)t.needsUpdate=true;
      Object.assign(sea.uniforms,fields);
    }else{
      for(const [key,{value:t}] of Object.entries(fields)){
        if(t.isTexture)t.dispose();
        delete sea.uniforms[key];
      }
      fields=null;
    }
    if(enable)sea.defines.URAGA_WATER=1;
    else delete sea.defines.URAGA_WATER;
    sea.needsUpdate=true;
  }
  sea.addEventListener('dispose',()=>change(false));
  return change;
}

export const baySea=`
#ifdef CUBA_SHELF
uniform sampler2D cubaBanks;
#endif
#ifdef URAGA_WATER
uniform sampler2D bayIndex,bayLines,bayBank;
uniform vec4 bayFrame;
uniform float chibaWater;
vec2 wetDistance(vec2 p,float d){
  float near2=324.,shelter=0.;
  vec2 tile=(p-extent.xy)/80.;
  if(d<2300.&&all(greaterThanEqual(tile,vec2(0.)))&&all(lessThan(tile,vec2(textureSize(bayIndex,0))))){
    ivec4 data=ivec4(texelFetch(bayIndex,ivec2(tile),0)*255.+.5);
    int first=data.x+256*data.y+65536*data.z;
    for(int i=0;i<data.w;i++){
      int k=first+i;
      vec4 seg=texelFetch(bayLines,ivec2(k%512,k/512),0);
      vec2 q=p-seg.xy;
      float l2=dot(seg.zw,seg.zw);
      q-=seg.zw*clamp(dot(q,seg.zw)/l2,0.,1.);
      float m2=dot(q,q);
      if(m2<near2){near2=m2;shelter=smoothstep(650.,6000.,l2);}
    }
  }
  return vec2(mix(sqrt(near2),18.,smoothstep(1300.,2300.,d)),shelter);
}

vec3 bayColour(vec2 p,float crest,vec4 gust,float littoral){
  vec4 vein=texture2D(tex,p*vec2(.00165,.00243)+gust.rg*.048);
  vec2 off=vec2(vein.b-.5,gust.b-.5)*81.;
  float bank=texture2D(bayBank,(p+off-bayFrame.xy)/bayFrame.zw).r;
  float grain=.21*(vein.b-.5)+.29*(gust.b-.5)+.09*(vein.a-.5);
  float shallow=clamp((bank+.54*littoral*littoral)*(1.+grain),0.,1.);
  vec3 deep=mix(vec3(.031,.143,.211),vec3(.063,.276,.355),crest);
  vec3 medium=mix(vec3(.06,.232,.272),vec3(.121,.394,.402),crest);
  vec3 nearWater=mix(vec3(.122,.301,.275),vec3(.242,.455,.401),crest);
  return mix(mix(deep,medium,shallow),mix(medium,nearWater,shallow),shallow)*(1.+.39*grain);
}

// Narrow, irregular waterline beneath the sides of the ship. Local -Z
// faces the bow. This is shading only, independent of the physical wake.
vec3 chibaWaterline(vec3 base,vec2 local,vec4 chop,vec4 ripple,float rough,float weight){
  float along=local.y/hullSize.y;
  float beam=hullSize.x*(.49-.46*smoothstep(.24,.51,-along)-.13*smoothstep(.35,.5,along));
  float gap=max(abs(local.x)-beam,(abs(along)-.497)*hullSize.y);
  gap+=(chop.b-.5)*.36+(ripple.b-.5)*.19;
  float occlusion=1.-smoothstep(-.4,min(4.,hullSize.x*.22),gap);
  vec3 water=base*(1.-occlusion*vec3(.38,.29,.22));
  float bubbles=smoothstep(.55,.74,.56*ripple.a+.44*chop.a);
  float lap=(1.-smoothstep(.05,.55+rough,gap))*bubbles;
  return mix(base,mix(water,vec3(.64,.79,.77),lap*(.09+.19*rough)),weight);
}

vec3 bayContact(vec3 base,vec2 edge,float rough,float crest,float overcast,vec4 band,vec4 chop,vec4 ripple,float port){
  float wall=edge.y;
  float swash=sin(edge.x*2.16+time*2.25+band.b*4.+chop.g*2.);
  float wet=max(0.,edge.x-.31*wall+((band.b-.5)*2.8+(chop.b-.5)*1.62+(ripple.b-.5)*.9)*(.54+.46*rough));
  float muddy=clamp(.48+1.32*(band.b-.5)+.82*(chop.b-.5),.08,1.);
  float silt=(1.-smoothstep(.16,8.+7.*muddy,wet))*muddy*(1.-smoothstep(14.,17.,edge.x));
  vec3 mineral=mix(vec3(.062,.09,.112),vec3(.36,.414,.31),daylight);
  vec3 colour=mix(base,mineral,silt*(.31+.16*wall)*(1.-.34*overcast)*(1.-.73*port));
  float shade=exp(-wet*mix(.66,.37,wall))*(1.-smoothstep(9.,17.,edge.x));
  colour*=1.-shade*mix(.26,.47,wall)*vec3(1.,.87,.76);
  float wash=1.-smoothstep(.28,mix(6.2,3.1,wall)*(.72+.96*rough),wet);
  float breakup=.29*band.a+.21*chop.a+.29*ripple.a+.21*crest+.078*swash;
  float lace=smoothstep(.443+.007*wall,.647,breakup);
  float froth=.28+.72*smoothstep(.31,.74,ripple.b+.42*(chop.a-.5));
  float swirls=smoothstep(.51,.69,ripple.b*.62+chop.b*.38+.086*swash);
  float foam=wash*(lace*.82+swirls*.34)*(.46+.53*rough)*froth;
  if(port>0.){
    // Sheltered quays show wet reflections and broken flecks of wash.
    // Keep swash close to the wall without painting a solid outline.
    float lap=edge.x+.35*(ripple.b-.5)+.54*(chop.b-.5)+.09*swash;
    colour*=1.-vec3(.32,.23,.17)*port*(1.-smoothstep(.04,1.78,lap));
    float film=(1.-smoothstep(.04,.8+rough,lap))*smoothstep(.48,.68,breakup);
    foam=mix(foam,.19*foam+film*(.13+.25*rough)*froth,port);
  }
  return mix(colour,mix(vec3(.097,.176,.208),vec3(.849,.923,.914),daylight),foam*(1.-.48*overcast));
}

#endif

vec3 surfaceSun(float shine,float rise,float rough,float mask,float overcast,float d,float fres,float noise,float port){
  float intensity=smoothstep(-.015,.09,solarDir.y)*smoothstep(.35,1.,daylight)*(1.-veil)*(1.-.965*overcast)*(1.-.94*mask);
  float farWater=smoothstep(95.,1280.,d)*(.34+.66*rough);
  float arc=(1.-shine)/(.44+.69*rough+farWater);
  float glint=.054*exp(-15.*arc)+.24*exp(-161.*arc)+(.99-.58*farWater)*exp(-1130.*arc);
  glint/=1.+port*glint*(1.42+farWater);
  vec3 tint=mix(vec3(1.,.593,.281),vec3(1.,.951,.881),smoothstep(.025,.54,solarDir.y));
  return tint*intensity*glint*(.68+.28*fres+.36*noise)*smoothstep(.0,.055,rise);
}
`;
