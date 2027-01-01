import {unproject} from './coordinates.js';
import {gridDepth} from './depth.js';
import {depth} from '#area-data';

// Decorative light transmission only. No gameplay fairway floors or tide
// corrections. Keep a separate validity mask so missing soundings do not
// turn into bright shoals. A single 2,178 byte RG8 tile, north up.
const N=33,STEP=64,STRIDE=4*STEP,SIDE=N*STEP;
export function waterFinish(T,read=gridDepth){
  const data=new Uint8Array(N*N*2),tile=new T.DataTexture(data,N,N,T.RGFormat);
  tile.minFilter=tile.magFilter=T.LinearFilter;
  const state=new T.Vector4(0,0,0,0);
  let lastX,lastZ,lastGrid,available=false;
  return {
    uniforms:{waterFinish:{value:state},bedLight:{value:tile}},
    dispose(){tile.dispose();},
    update(option,eye){
      state.x=option?.sparkle?1:0;state.y=0;
      if(!option?.depthColor||!(eye.y<800))return;
      const x=Math.round(eye.x/STRIDE)*STRIDE,z=Math.round(eye.z/STRIDE)*STRIDE;
      const grid=depth.grids.at(-1);
      if(lastX!==x||lastZ!==z||grid!==lastGrid){
        lastX=x;lastZ=z;lastGrid=grid;
        state.z=x;state.w=z;available=false;
        for(let i=0;i<N*N;i++){
          const h=read(unproject({x:x+(i%N-16)*STEP,z:z+(Math.floor(i/N)-16)*STEP}));
          const valid=Number.isFinite(h)&&h>0;
          data[i*2]=valid?Math.round(255*Math.exp(-h/11)):0;
          data[i*2+1]=valid?255:0;
          if(valid)available=true;
        }
        if(available)tile.needsUpdate=true;
      }
      state.y=available?1:0;
    }
  };
}

// No additional pass or geometry. The existing moving capillary and
// short-gravity waves drive both the facets and the refracted light.
export const waterLight=`
uniform vec4 waterFinish;
uniform sampler2D bedLight;
vec3 transmittedBed(vec3 base,vec2 p,vec2 slope,float range,float ridge,float cloud,float rough){
  if(waterFinish.y<.5||range>=800.)return base;
  vec2 uv=(p-waterFinish.zw+slope*6.)/${SIDE.toFixed(1)}+.5;
  vec2 bed=texture2D(bedLight,uv).rg;
  float mask=smoothstep(.15,1.,bed.g)*(1.-smoothstep(380.,800.,range));
  float transmission=bed.r/max(.001,bed.g);
  float clearSun=daylight*(1.-.74*cloud)*(1.-.52*rough)*(1.-veil);
  vec3 deep=base*vec3(.72,.84,.97);
  vec3 nearBed=base*vec3(.78,.84,.76)+vec3(.119,.249,.172)*(.87+.26*ridge);
  return mix(base,mix(deep,nearBed,transmission),mask*clearSun*.78);
}
vec3 sunFlecks(float spec,float micro,float crest,float range,float cloud,float shadow,float rough){
  if(waterFinish.x<.5||range>=470.)return vec3(0.);
  float arc=.21+.79*smoothstep(.32,.995,spec);
  float patches=smoothstep(.753,.918,micro*.69+crest*.31);
  float air=smoothstep(.025,.29,solarDir.y)*daylight*(1.-veil)*(1.-cloud);
  float fade=(1.-smoothstep(92.,470.,range))*(1.-.96*shadow)*(1.-.54*rough);
  return vec3(1.,.971,.88)*(.62*air*fade*patches*arc);
}
`;
