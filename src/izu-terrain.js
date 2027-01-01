import berths from '../data/izu-berths.json' with {type:'json'};
import {izuSlope} from './izu-coast.glsl.js';
import {rimTiles} from './izu-rim.js';

// Visual subdivision of *existing* GSI water/land boundaries. Neither the
// survey arrays nor the simulator's sounding/collision data are modified.
const clips={motomachi:390,miike:324,mikura:344};
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
function refinements(geo,site){
  const grids=rimTiles.filter(r=>r[0]===site).map(([,a,b,c,d,width,h])=>{
    const p=geo.toLocal(a,b),q=geo.toLocal(c,d),height=h.length/width;
    return {p,q,h,width,height,dx:(width-1)/(q.x-p.x),dz:(height-1)/(q.z-p.z)};
  });
  return (x,z,raw)=>{
    for(const {p,q,h,width,height,dx,dz} of grids){
      if(x<=p.x||z<=p.z||x>=q.x||z>=q.z)continue;
      const X=(x-p.x)*dx,Z=(z-p.z)*dz;
      const u=Math.floor(X),v=Math.floor(Z),i=v*width+u;
      const a=h[i],b=h[i+1],c=h[i+width],d=h[i+width+1];
      if(Math.min(a,b,c,d)<0)return raw;
      const first=a+(b-a)*(X-u),last=c+(d-c)*(X-u);
      const blend=smooth(Math.min(X,width-1-X,Z,height-1-Z)/5);
      return raw+blend*(Math.max(2.1,first+(last-first)*(Z-v))-raw);
    }
    return raw;
  };
}
export function izuTerrain(geo,tiles,size){
  if(geo.mode!=='izuRun'||!geo.toLocal)return;
  for(const {key,face,side} of berths){
    if(!clips[key])continue;
    const [a,b]=face.map(p=>geo.toLocal(...p));
    const len=Math.hypot(b.x-a.x,b.z-a.z);
    const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
    const cx=a.x+clips[key]*dx,cz=a.z+clips[key]*dz;
    const miike=key==='miike',mikura=key==='mikura';
    const inset=refinements(geo,key);
    const crater=miike?geo.toLocal(139.526,34.087):null;
    const east=mikura?geo.toLocal(139.625,33.883):null;
    // u is distance along the berth, v is positive landward. The two
    // Kurama-ne rings are fully contained in the existing enclosed pool.
    const u=(x,z)=>(x-a.x)*dx+(z-a.z)*dz,v=(x,z)=>side*((x-a.x)*dz-(z-a.z)*dx);
    const reef=miike?geo.polygons.filter(r=>r.length>=3&&r.length<100&&r.every(([x,z])=>
      u(x,z)>275&&u(x,z)<354&&v(x,z)>-54&&v(x,z)<-4)):[];
    function rock(x,z){
      if(!miike||Math.abs(x-cx)>96||Math.abs(z-cz)>96)return false;
      for(const ring of reef){
        let inside=false;
        for(let i=0,j=ring.length-1;i<ring.length;j=i++){
          const [X,Z]=ring[i],[U,V]=ring[j];
          const cross=(U-X)*(z-Z)-(V-Z)*(x-X);
          if(Math.abs(cross)<.0001&&x>=Math.min(X,U)-1e-5&&x<=Math.max(X,U)+1e-5&&
              z>=Math.min(Z,V)-1e-5&&z<=Math.max(Z,V)+1e-5)return true;
          if((Z>z)!==(V>z)&&x<(U-X)*(z-Z)/(V-Z)+X)inside=!inside;
        }
        if(inside)return true;
      }
      return false;
    }
    function spacing(x,z){
      const d=Math.max(Math.abs(cx-x),Math.abs(cz-z));
      if(miike&&Math.abs(x-crater.x)<590&&Math.abs(z-crater.z+730)<415)return 16;
      if(miike&&d<105)return 8;
      if(mikura&&d<228)return 8;
      if(d<445)return 16;
      if(d<955)return 32;
      if(mikura){
        // The east escarpment folds into several short coves. Limit
        // the coastal triangles here to half a DEM cell.
        if(Math.abs(x-east.x)<1060&&Math.abs(z-east.z)<2060)return 32;
        // Sample the coastal escarpments around the island at approximately
        // the terrain grid spacing. Do not change the 851 m control point.
        const along=u(x,z),across=v(x,z);
        if(along>-480&&along<5850&&Math.abs(across)<3500)return 64;
      }
      return d<1960?64:128;
    }
    function height(x,z,y,bank){
      const along=u(x,z),across=v(x,z);
      if(rock(x,z))return 1.35+.5*Math.sin(.49*along)+.35*Math.cos(.92*across);
      if(!bank)y=inset(x,z,y);
      // The coarse grid interpolates the hills through the sea wall and
      // small finger piers. Level their aprons; blend into the original DEM.
      // The grade and widths of the access terraces are approximate.
      let edge,depth=55;
      if(mikura){
        const grade=smooth((across-48)/195);
        const road=323-grade*21;
        const cut=3.1+grade*3.8;
        const plane=across<-17?321:road+5;
        edge=Math.max(along-plane,-225-across,across-291);
        const back=smooth((along-plane+3)/28)*smooth((across+6)/28)*smooth((280-across)/70);
        const pavement=2.6+smooth((along-299)/22)*(cut-2.6)+back*12;
        return y+(Math.min(y,pavement)-y)*(1-smooth(edge/53));
      }
      if(miike)edge=Math.max(along-432,-77-across,across-20);
      else edge=Math.max(along-402,-67-across,across-81);
      return y+(Math.min(y,3)-y)*(1-smooth(edge/depth));
    }
    function tint(c,x,y,z,slope){
      if(rock(x,z)){c.set(y<0?0x262b2d:0x45433d);return;}
      if(y<3)return;
      if(crater&&Math.hypot(x-crater.x,z-crater.z)<1400){
        // Scarce cover on the caldera rim and inner wall of Oyama. The
        // edge of the ash/vegetation transition is not a land-use survey.
        const barren=smooth((y-522)/150);
        if(barren>0){
          c.r+=(.121-c.r)*barren;c.g+=(.116-c.g)*barren;c.b+=(.102-c.b)*barren;
          return;
        }
      }
      const d=Math.max(Math.abs(cx-x),Math.abs(cz-z));
      if(mikura&&slope<.68&&y>12&&d<628){
        const pocket=smooth((slope-.41)*4)*.88;
        c.r=.122-.076*pocket;c.g=.11-.004*pocket;c.b=.089-.037*pocket;
      }else if(miike&&slope<.85&&d<1820&&y<61)c.set(0x63594e);
    }
    for(const t of tiles)if(Math.abs(t.x+size/2-cx)<size/2+(mikura?7200:miike?5900:2100)&&
      Math.abs(t.z+size/2-cz)<size/2+(mikura?7200:miike?5900:2100))t.izu={spacing,height,tint};
  }
}

// Reuse the Blender relief atlas. Vary its angle, scale and aspect across
// the slope. Steep faces are mapped by elevation rather than stretching
// one row of grass through a vertical wall. All details are synthetic.
export const izuFinish=`
  vec3 tp=terrainLocal;
  vec3 aX=dFdx(tp),aY=dFdy(tp);
  float px=max(length(aX),length(aY));
  // Continuous projection across the shared edges of steep triangles.
  vec2 mainUV=tp.xz+tp.y*vec2(.32,-.24);
  vec2 grainUV=mainUV*mat2(.88,.47,-.47,.88);
  vec4 f=texture2D(groundRelief,grainUV/26.);
  vec4 coarse=texture2D(groundRelief,mainUV/109.);
  vec3 rgb=diffuseColor.rgb;
  float moss=smoothstep(.004,.058,rgb.g-rgb.r);
  float inland=smoothstep(2.7,11.,tp.y);
  float visible=1.-smoothstep(3.,15.,px);
  if(groundReady>.5){
    float green=(f.r-.5)*.71+(coarse.r-.5)*.47+(f.b-.5)*.31;
    float stone=(f.g-.5)*.38+(coarse.b-.5)*.26;
    vec3 relief=mix(rgb*(1.+stone),rgb*(1.+green),moss);
    if(shoreQuality>.5&&visible>.01&&inland>.03){
      float patches=bankField(grainUV*.035);
      float leaf=bankField(mainUV*.155+patches*.9);
      float fold=smoothstep(-.28,.29,leaf+.7*patches);
      vec3 canopy=relief*mix(vec3(.64,.72,.74),vec3(1.29,1.14,.93),fold);
      vec2 wall=vec2(dot(tp.xz,vec2(.687,.727)),tp.y);
      float shelf=bankField(wall*vec2(.045,.17)+patches);
      float shadow=smoothstep(.1,.35,shelf+patches*.4);
      vec3 rock=relief*vec3(1.04,1.,.92)*(1.+shelf*.52+leaf*.21-shadow*.26);
      relief=mix(relief,mix(rock,canopy,moss),inland*visible);
    }
    diffuseColor.rgb=relief;
  }
${izuSlope}
`;
