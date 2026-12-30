import {auroraField,skyTransmission} from './north-aurora.js';

// Angles stay in geographic space. The camera can turn while the field
// remains over the same bearing. Fine structure is illustrative.
const lights=`
uniform float auroraTime, auroraGain, auroraReflection;
uniform sampler2D auroraOval, auroraRays;
vec3 polarArc(float a,float y,float t,float seed,float height) {
  // A folded lower oxygen line, broad body and narrow magnetic rays.
  float v=a+.58*seed;
  float slope=.095*sin(v*3.+t*.074)+.10*cos(v*2.-t*.11);
  float x=v+slope*y+.018*y*y;
  float bend=sin(x*4.+t*.18+seed)+.63*sin(x*7.-t*.22)+.27*cos(x*13.+t*.26);
  float q=x+bend*.084;
  float pleat=sin(q*19.+t*.43)+.37*cos(q*31.-t*.6);
  float rim=height+.034*bend+.021*pleat+.0035*sin(53.*q+t*.61);
  float h=y-rim;
  float b=sin(x*6.+t*.14+.64*pleat);
  float opening=.56+.26*sin(3.*q+t*.27)+.18*b;
  float envelope=.78+.22*cos(8.*x+seed-t*.15);
  float sheet=.120+.058*opening+.021*sin(18.*q-.27*t);
  float phase=x+.006*pleat+sin(11.*q+t*.48)*.006+.0018*t;
  vec3 n=texture2D(auroraRays,vec2(phase*.477464829,seed*.41+t*.021)).rgb;
  float rays=.35+.38*n.r+.36*n.g+.95*pow(n.b,3.);
  float halo=.17*exp(-abs(h)*18.);
  float onset=smoothstep(-.013,.009,h);
  float lower=.34*exp(-abs(h)*95.);
  float fade=exp(-max(0.,h)/sheet*1.85);
  float body=onset*fade*rays;
  float high=smoothstep(.015,.19,h);
  vec3 gradient=mix(vec3(.165,.985,.63),vec3(.17,.60,.74),smoothstep(.00,.10,h));
  gradient=mix(gradient,vec3(.71,.235,.68),high);
  return (.31+1.09*opening)*envelope*(gradient*body+
    vec3(.06,.74,.48)*halo+vec3(.16,.84,.52)*lower+
    vec3(.61,.15,.49)*onset*exp(-abs(h-.154)*14.)*(.06+.12*n.b));
}
vec3 aurora(vec3 ray) {
  if(auroraGain<=.0001||ray.y<=.006)return vec3(0.);
  float az=atan(ray.x,-ray.z);
  float u=az*.159154943+.5/96.;
  float strength=texture2D(auroraOval,vec2(u,.5)).r;
  float t=auroraTime;
  vec3 tint=polarArc(az,ray.y,t,.0,.138);
  tint+=.58*polarArc(az,ray.y,t,2.72,.268);
  tint+=.31*polarArc(az,ray.y,t,5.38,.078);
  float attenuation=smoothstep(.006,.052,ray.y)*(1.-smoothstep(.55,.87,ray.y));
  return tint*min(.96,1.16*sqrt(strength))*auroraGain*attenuation;
}
`;
function rayMap(T){
  // A wrap-safe texture of slowly correlated strands, with mipmaps to
  // suppress isolated flashing pixels as the camera or field moves.
  const n=1024,m=32,values=new Uint8Array(n*m*4);
  let state=8031;
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  for(let row=0;row<m;row++){
    for(let j=0;j<3;j++){
      const stride=[15,5,2][j],cols=Math.floor(n/stride);
      const data=Array.from({length:cols},random);
      for(let i=0;i<n;i++){
        const x=i/n*cols,ix=Math.floor(x),f=x-ix,h=f*f*(3-2*f);
        values[(row*n+i)*4+j]=255*((1-h)*data[ix]+h*data[(ix+1)%cols]);
      }
    }
  }
  const tex=new T.DataTexture(values,n,m);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
export function curtain(T,env){
  const u=env.uniforms;
  const levels=new Uint8Array(96);
  const oval=new T.DataTexture(levels,levels.length,1,T.RedFormat);
  oval.magFilter=oval.minFilter=T.LinearFilter;oval.wrapS=T.RepeatWrapping;oval.needsUpdate=true;
  Object.assign(u,{auroraTime:{value:0},auroraGain:{value:0},auroraOval:{value:oval},auroraRays:{value:rayMap(T)}});
  u.auroraReflection={value:1};
  function append(material,token,extra){
    if(!material.fragmentShader.includes(token))throw Error('Northern sky shader changed');
    material.fragmentShader=lights+material.fragmentShader.replace(token,token+extra);
  }
  append(env.skyBox.material,'col=skyLight(col,rise,opacity,overcast);',`
    col+=aurora(view)*(1.-.91*opacity)*(1.-.94*deck)*(1.-.48*filaments);`);
  // Soft reflected light only; use the local wave normal, not a screen overlay.
  append(env.water.material,'reflection=skyLight(reflection,rise,cloud,overcast);',`
    if(auroraReflection>.5)reflection+=aurora(r)*.37*(1.-overcast);`);
  let field,prev,then=-Infinity,tick=-Infinity;
  return (s,w,record,now,clock,detail=0)=>{
    u.auroraReflection.value=detail===3?0:1;
    if(!field||prev!==record||Math.abs(s.epoch-then)>60000||now-tick>=1||s.rate!==field.rate){
      field=auroraField(s,record);field.rate=s.rate;
      prev=record;then=s.epoch;tick=now;
      for(let i=0;i<levels.length;i++)levels[i]=Math.round(255*field.strength(i*360/levels.length));
      oval.needsUpdate=true;
    }
    field.sunY=u.sunVector.value.y;
    field.gain=skyTransmission(field.sunY,u.moonlight.value,w.cloud,w.visibility);
    u.auroraTime.value=clock;
    u.auroraGain.value=field.gain;
    return field;
  };
}
