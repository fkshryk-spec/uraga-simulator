import {capeForest} from './cape-forest.js';
import {portForm} from './pier-parts.js';
import * as T from 'three';
import {portPaint} from './paint.js';
import {hasAriakeModel} from './ariake.js';
import {inTatsumiYard} from './tatsumi.js';
function shibauraShed(x,z){
  return (Math.abs(x-881.5)<32&&Math.abs(z+43732.2)<89)||
    (Math.abs(x-883.5)<32&&Math.abs(z+43504.8)<89)||
    (Math.abs(x-779)<25&&Math.abs(z+43490.2)<77);
}
import {inVerny} from './verny.js';
import {martisRoof} from './martis.js';
import {addPlateauMesh} from './plateau-lod2.js';
import {roofStream} from './roof-stream.js';
import coast from '../data/coast.json' with {type:'json'};


// Draw in the same local metre grid and daylight colour space as the coast.
// uv = metres along a wall, metres from the first storey. Horizontal surfaces
// use planar UV. profile.x is a stable seed, abs(profile.y) the roof level.
// A negative height identifies a blind end wall. No extra per-vertex fields.
import {patinaGLSL} from './coast-finish.js';
export function facade(daylight={value:1}) {
  return new T.ShaderMaterial({
    fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),daylight},
    vertexShader:`
      attribute vec2 profile;
      varying vec2 st,meta;
      varying vec3 N,wp;
      void main(){
        st=uv;meta=profile;N=normal;
        vec4 p=modelMatrix*vec4(position,1.);
        wp=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      ${patinaGLSL}
      uniform float fogDensity,daylight;
      uniform vec3 fogColor;
      varying vec2 st,meta;
      varying vec3 N,wp;

      float rand2(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      // Integrate a repeating band over a pixel footprint to avoid distant
      // window grids scintillating as the camera turns.
      float band(float u,float width,float span){
        float a=u+.5*width-.5*span;
        float b=a+span;
        return ((floor(b)-floor(a))*width+min(fract(b),width)-min(fract(a),width))/span;
      }
      void main(){
        float id=meta.x,h=abs(meta.y);
        vec3 V=cameraPosition-wp;
        float dist=length(V);
        V/=max(.001,dist);
        vec3 L=normalize(vec3(-.78,.89,-1.));
        float sun=max(dot(N,L),0.);
        float warm=fract(id*13.31);
        vec3 wall=mix(vec3(.66,.719,.76),vec3(.949,.841,.711),warm);
        wall*=.74+.34*fract(id*31.);
        // Plaster, tile and darker stone. Use the same palette in every
        // frame, and retain a single colour across neighbouring tower faces.
        float finish=fract(id*53.);
        if(h<22.&&id>=0.&&id<1.){
          vec3 pigment=mix(vec3(.47,.64,.64),vec3(.84,.50,.36),smoothstep(.28,.77,finish));
          wall=mix(wall,pigment,.64*smoothstep(.44,.81,fract(id*107.)));
        }
        // Keep adjacent faces consistent in colour, but vary construction,
        // floor spacing and window style by building rather than by camera.
        float palette=fract(id*29.87);
        vec2 metre=max(fwidth(st),vec2(.003));
        float closeFace=1.-smoothstep(.21,1.14,max(metre.x,metre.y));
        if(id>=0.){
          vec3 basePaint=palette<.21?vec3(.91,.882,.792):
            palette<.43?vec3(.622,.709,.756):palette<.65?vec3(.72,.692,.644):
            palette<.84?vec3(.835,.849,.842):vec3(.568,.437,.374);
          wall=mix(wall,basePaint,h<24.?.59:.42);
        }
        vec3 c,emission=vec3(0.);
        if(id<0.){
          // Smooth, painted steel storage tanks with horizontal seams.
          vec3 n=normalize(N);
          float lit=max(dot(n,L),0.);
          c=mix(vec3(.65,.695,.715),vec3(.913,.903,.848),fract(-id*7.));
          if(n.y>.5){
            c*=.78+.09*rand2(floor(st/6.));
          }else{
            float span=max(.001,fwidth(st.y));
            c*=1.-.19*band(st.y*.5,.025,span*.5);
            c*=1.-.34*band((st.y-h+.52)/h,.28/h,span/h);
            c*=mix(.64,1.,smoothstep(0.,2.2,st.y));
            c+=.14*pow(max(dot(reflect(-L,n),V),0.),18.);
          }
          c*=mix(vec3(.62,.695,.76),vec3(1.08,1.04,.975),lit);
        }else if(meta.y<0.){
          // Windowless service walls, precast joints and recessed vents.
          float bay=3.6+3.4*finish;
          float joint=band(st.x/bay,.021,metre.x/bay);
          float jointY=band(st.y/3.4,.024,metre.y/3.4);
          float reveal=band(st.x/bay+.032,.049,metre.x/bay);
          float panel=rand2(floor(st/vec2(bay,3.4))+id*19.);
          c=wall*(.96+(panel-.5)*.107*closeFace-.18*max(joint,jointY)-.06*reveal);
          if(h>6.&&palette>.47){
            float vent=band(st.x/(bay*2.)+.5,.184,metre.x/(bay*2.))
                      *(1.-smoothstep(.37,.62,abs(st.y-h*.78)));
            c=mix(c,vec3(.23,.292,.32)+.12*band(st.y/.18,.27,metre.y/.18),vent);
          }
          c*=1.-.24*exp(-abs(h-st.y-.6)*2.7);
          c*=mix(vec3(.56,.62,.69),vec3(1.18,1.13,1.03),sun);
          c*=.65+.35*smoothstep(.0,3.,st.y);
        }else if(id>2.){
          // Corrugated siding, loading bays and a clerestory on low, broad
          // industrial footprints. The original wall plane remains fixed.
          float seed=id-3.;
          vec2 fp=max(fwidth(st),vec2(.003));
          vec3 trim=mix(vec3(.23,.34,.45),vec3(.60,.31,.24),fract(seed*8.));
          if(N.y>.5){
            c=mix(vec3(.37,.446,.51),vec3(.82,.826,.803),fract(seed*35.));
            c*=1.-.17*band(st.x/2.,.07,fp.x/2.);
            c=mix(c,trim,.44*band(st.y/12.,.16,fp.y/12.));
            float lightwell=band(st.x/9.,.66,fp.x/9.)*band(st.y/15.+.6,.16,fp.y/15.);
            c=mix(c,vec3(.37,.56,.61),lightwell*.7*step(.32,finish));
            if(N.y<.9999){
              // Distances follow the eaves and ridge, even on rotated sheds.
              // Integrate seams over each pixel and fade the narrow ridge cap.
              float crisp=1.-smoothstep(.38,2.,fp.y);
              float cap=(1.-smoothstep(.15,.48,st.y))*crisp;
              c*=mix(vec3(.61,.69,.78),vec3(1.23,1.16,1.10),sun);
              c=mix(c,vec3(.77,.78,.76),.71*cap);
            }
          }else{
            float cap=1.-smoothstep(.4,.65,h-st.y);
            float spacing=7.8+4.*fract(seed*11.);
            float xBay=st.x/spacing;
            float loading=rand2(vec2(floor(xBay+.5),seed*58.));
            float doors=band(xBay,.42+.18*palette,fp.x/spacing)*(1.-smoothstep(3.8,4.2,st.y));
            doors*=mix(.76,smoothstep(.1,.28,loading),closeFace);
            float strip=band(st.x/(2.22+.95*finish),.78,fp.x/(2.22+.95*finish))
                       *(1.-smoothstep(.46,1.12,abs(st.y-h*(.65+.17*palette))))*step(.18,seed);
            c=mix(wall,trim,cap);
            c*=1.-.17*band(st.x/.59,.21,fp.x/.59);
            c=mix(c,vec3(.185,.257,.29),strip*.93);
            emission=vec3(.611,.59,.455)*strip*smoothstep(.75,.83,seed);
            c=mix(c,wall*(.46+.23*finish),doors);
            c*=1.-.185*band(xBay+.5,.041,fp.x/spacing);
            c=mix(c,trim,.54*(1.-smoothstep(.08,.43,abs(st.y-h*.87))));
            // Rolled shutter ribs, recessed loading bays and a low sill.
            float nearBay=doors*(1.-smoothstep(.09,.58,fp.y));
            float edge=band(st.x/spacing,.414,fp.x/spacing);
            c*=1.-nearBay*(.27*(1.-edge)+.17*band(st.y/.32,.24,fp.y/.32));
            c+=.074*nearBay*edge*band((st.y-.09)/5.,.036,fp.y/5.);
            c*=mix(vec3(.61,.673,.76),vec3(1.18,1.13,1.04),sun);
            c*=.68+.32*smoothstep(.0,2.,st.y);
          }
        }else if(N.y>.5){
          c=mix(vec3(.41,.46,.5),vec3(.81,.808,.79),fract(id*117.));
          if(h<12.)c=mix(c,mix(vec3(.169,.242,.313),vec3(.443,.254,.196),warm),.56);
          vec2 sheets=st/vec2(1.42+1.71*palette,3.67+2.41*finish);
          vec2 fp=max(fwidth(sheets),vec2(.002));
          c*=1.-.165*max(band(sheets.x,.045,fp.x),band(sheets.y,.028,fp.y));
          c*=.96+.08*mix(rand2(floor(st/6.)),.5,smoothstep(.25,.9,max(fp.x,fp.y)));
          if(h>13.&&palette>.61){
            float bay=band(sheets.x*.4,.68,fp.x*.4)*band(sheets.y*.55,.29,fp.y*.55);
            c=mix(c,vec3(.25,.369,.426),bay*.45);
          }
          if(N.y<.9999)c*=mix(vec3(.63,.69,.76),vec3(1.21,1.14,1.08),sun);
        }else{
          bool glass=(id<.26 || h>142.&&id<.58) && h>23.;
          bool balcony=!glass && h>12. && id>.61;
          bool ribbon=!glass&&!balcony&&h>9.&&finish>.48;
          float floorHt=glass?3.65+.64*palette:ribbon?3.64:2.84+.62*finish;
          floorHt=h/max(1.,floor(h/floorHt+.5));
          float pitch=glass?1.48+.77*finish:balcony?3.38+.84*palette:ribbon?1.88+.47*palette:2.41+1.43*palette;
          vec2 tile=st/vec2(pitch,floorHt);
          vec2 fp=max(fwidth(tile),vec2(.002));
          float winX=band(tile.x+.5,glass?.954:balcony?.809:ribbon?.926:.39+.23*finish,fp.x);
          float winY=band(tile.y+.5,glass?.808:balcony?.762:ribbon?.46:.39+.2*palette,fp.y);
          // Stair cores and interspersed solid bays break the repeating grid.
          float rhythm=3.+floor(palette*5.);
          float core=band(tile.x/rhythm,.94/rhythm,fp.x/rhythm);
          if(!glass&&finish>.2)winX*=1.-core;
          float floorTint=rand2(vec2(id*74.,floor(tile.y)));
          float cell=rand2(floor(tile)+vec2(id*301.));
          // Stable window occupancy, fading to its average at a distance
          // rather than turning the whole building into a field of sparks.
          float blur=smoothstep(.38,1.5,max(fp.x,fp.y));
          float occupancy=mix(smoothstep(.77,.90,cell),.165,blur);
          float lighting=occupancy*winX*winY*smoothstep(1.6,3.,st.y);
          emission=mix(vec3(1.,.716,.387),vec3(.725,.846,.958),fract(id*71.)*.82)*lighting;
          cell=mix(cell,.5,smoothstep(.37,1.55,max(fp.x,fp.y)));
          // The reflected skyline is lower on the facade as the observer
          // climbs. Integrate thin mullions, spandrels and balcony rails.
          float skyline=.058+.074*rand2(floor(vec2(N.x*9.,id*87.)))+.016*V.z;
          float ref=smoothstep(-.13,.21,-V.y-skyline+st.y*.00086+.05*N.x);
          float grazing=pow(1.-clamp(dot(N,V),0.,1.),3.);
          vec3 pane=mix(vec3(.073,.128,.159),vec3(.489,.702,.839),ref);
          pane*=.67+.38*cell+.25*mix(floorTint,.5,blur);
          pane*=mix(vec3(.84,1.03,1.04),vec3(1.09,.974,.916),palette);
          pane+=vec3(.16,.20,.24)*grazing;
          pane+=vec3(.97,.927,.776)*smoothstep(.84,.95,cell)*.27;
          if(glass)wall=mix(wall,vec3(.275,.417,.49),.82);
          float mullion=band(tile.x+.5,.025,fp.x);
          float lintel=band(tile.y+.25,.13,fp.y);
          c=mix(wall,pane*(1.-.29*lintel),winX*winY*(1.-mullion*.5));
          // Shadow in the window reveals and light catching the lower sill.
          float closePane=winX*(1.-blur);
          c*=1.-.25*closePane*winY*band(tile.y+.32,.145,fp.y);
          c+=.11*closePane*band(tile.y-.19,.048,fp.y);
          float column=band(tile.x/rhythm,.166/rhythm,fp.x/rhythm);
          c=mix(c,wall*1.06,column*.8);
          if(balcony){
            float rail=band(tile.y-.203,.31,fp.y);
            c=mix(c,mix(vec3(.288,.418,.5),wall,fract(id*11.)),rail*.9);
            c*=1.-.40*band(tile.y+.159,.278,fp.y);
            c=mix(c,wall*1.2,max(band(tile.y,.107,fp.y),band(tile.y-.358,.029,fp.y)));
          }else if(glass){
            c+=vec3(.108,.13,.137)*band(tile.x*.25,.049,fp.x*.25);
            c*=1.-.24*band(tile.y/6.,.089,fp.y/6.);
          }
          float seam=band(tile.y,.04,fp.y);
          c*=1.-.20*seam;
          if(!glass&&h>5.&&palette>.59){
            // Recesses at street level, masonry piers, and shop awnings.
            float cover=1.-smoothstep(.11,.52,max(fp.x,fp.y));
            float bays=band(tile.x*.5+.5,.78,fp.x*.5);
            float shade=(1.-smoothstep(2.4,3.1,st.y))*cover*bays;
            vec3 shutters=mix(vec3(.23,.30,.32),vec3(.39,.30,.24),finish);
            c=mix(c,shutters,shade*.62);
            float awning=(1.-smoothstep(.14,.5,abs(st.y-2.88)))*bays*cover;
            c=mix(c,mix(vec3(.18,.46,.51),vec3(.68,.33,.21),warm),awning*.83);
          }
          // Roof fascia and shadow under the cantilevered lip.
          float top=h-st.y;
          c=mix(c,wall*1.17,1.-smoothstep(.32,1.15,top));
          c*=1.-.28*exp(-abs(top-1.18)*3.);
          c*=mix(vec3(.65,.72,.826),vec3(1.34,1.24,1.09),sun);
          c+=vec3(.92,.9,.81)*pow(max(dot(reflect(-L,N),V),0.),26.)*winX*winY*.10;
          c*=.52+.48*smoothstep(0.,min(52.,h*.76),st.y+2.);
          c+=vec3(.10,.09,.075)*smoothstep(.66,1.,st.y/h);
        }
        // Static contact occlusion in facade metres. Fade subpixel lips
        // before they alias. Interior lights are applied after this pass.
        if(N.y<.5){
          if(st.y<0.){
            c=mix(c,vec3(.34,.352,.355)*(.68+.48*sun),smoothstep(.0,.13,-st.y));
            emission*=smoothstep(-.13,.0,st.y);
          }
          float contact=1.-smoothstep(-.12,.84,abs(st.y));
          float lip=1.-smoothstep(.07,.67,abs(h-st.y-.24));
          float visible=1.-smoothstep(.32,1.65,fwidth(st.y));
          c*=1.-visible*(.24*contact+.21*lip);
        }
        if(id>=0. && dist<2400.){
          float footprintM=max(metre.x,metre.y);
          float fineM=1.-smoothstep(.14,1.4,footprintM);
          if(abs(N.y)>.6){
            float pitch=.63+.34*warm;
            float jointM=abs(fract(st.x/pitch)-.5)*pitch;
            float ridge=1.-smoothstep(.008,.018+.56*footprintM,jointM);
            c*=1.+.13*bankField(st*.16)-.21*ridge*fineM;
          }else{
            float run=bankField(st*vec2(.64,.068)+id*51.);
            float dirt=smoothstep(.12,.46,run)*smoothstep(0.,3.,h-st.y);
            c*=1.+.14*run-.21*dirt*fineM-.09*(1.-smoothstep(.1,1.8,st.y));
          }
        }
        float d=dist*fogDensity;
        float fog=1.-exp(-d*(.47+.27*d));
        c*=mix(vec3(.115,.157,.226),vec3(1.),daylight);
        c+=emission*(1.-smoothstep(.05,.86,daylight));
        // Facades output display RGB directly, outside the scene tone mapper.
        // Roll off the peak with one scale for all channels to avoid clipping.
        float peak=max(max(c.r,c.g),c.b);
        float excess=max(peak-.65,0.);
        c*=(peak-excess+excess/(1.+4.*excess))/max(peak,.0001);
        c=mix(c,sRGBTransferOETF(vec4(fogColor,1.)).rgb,fog);
        if(cameraPosition.y<0.)c*=c;
        gl_FragColor=vec4(c,1.);
      }`
  });
}

// Only an estimated roof profile. Reject non-convex, skew or narrow plans.
// Ridge endpoints lie on the two shorter sides of the measured footprint.
function warehousePitch(ring,height,seed){
  if(ring.length!==4||height<6.5||seed>.78)return null;
  const side=ring.map((p,i)=>ring[(i+1)%4].clone().sub(p));
  const len=side.map(s=>s.length());
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    if(len[i]<12||side[i].cross(side[j])<.99*len[i]*len[j])return null;
    if(len[i]>1.11*len[(i+2)%4])return null;
  }
  const axis=len[0]>len[1]?0:1;
  const width=(len[1-axis]+len[3-axis])*.5;
  if(len[axis]<1.24*width||len[axis]>8*width)return null;
  const rise=Math.min(4.2,height*.26,width*(.065+.033*seed));
  return {axis,rise};
}

export function cityBlock(rows,material,site=null,roofDetail=true){
  const pos=[],dir=[],uv=[],profile=[],indices=[];
  // Preserve the exact triangle span for reversible near-field replacements.
  // A roof patch keeps its existing terrain height and map registration.
  const lots=[];
  let pending;
  function vertex(x,y,z,nx,ny,nz,u,v,id,h){
    pos.push(x,y,z);
    dir.push(nx,ny,nz);
    uv.push(u,v);
    profile.push(id,h);
  }
  function shell(ring,base,height,seed,skirt=0,tank=null,pitch=null){
    const start=pos.length/3;
    const eave=height-(pitch?.rise??0);
    let longest=0,longSide;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      if(!pitch)vertex(a.x,base+height,a.y,0,1,0,a.x,a.y,seed,height);
      const len=a.distanceTo(b);
      if(len>longest){longest=len;longSide=[a,b];}
    }
    if(pitch){
      for(let i=pitch.axis;i<4;i+=2){
        const a=ring[i],b=ring[(i+1)%4];
        const p=a.clone().lerp(ring[(i+3)%4],.5),q=b.clone().lerp(ring[(i+2)%4],.5);
        const k=pos.length/3,len=a.distanceTo(b);
        const half=(a.distanceTo(p)+b.distanceTo(q))*.5;
        const slope=Math.hypot(half,pitch.rise),scale=pitch.rise/(slope*len);
        const nx=(b.y-a.y)*scale,ny=half/slope,nz=(a.x-b.x)*scale;
        vertex(a.x,base+eave,a.y,nx,ny,nz,0,slope,seed,height);
        vertex(p.x,base+height,p.y,nx,ny,nz,0,0,seed,height);
        vertex(q.x,base+height,q.y,nx,ny,nz,len,0,seed,height);
        vertex(b.x,base+eave,b.y,nx,ny,nz,len,slope,seed,height);
        indices.push(k,k+1,k+2,k,k+2,k+3);
      }
    }else{
      if(longSide&&!tank){
        // Orient seams with the building rather than north. Align to a
        // local origin as well, avoiding metre UV precision loss offshore.
        const [a,b]=longSide,tx=(b.x-a.x)/longest,tz=(b.y-a.y)/longest;
        for(let i=0;i<ring.length;i++){
          const x=ring[i].x-a.x,z=ring[i].y-a.y;
          uv[2*(start+i)]=x*tx+z*tz;
          uv[2*(start+i)+1]=z*tx-x*tz;
        }
      }
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(ring,[])){
        indices.push(start+a,start+c,start+b);
      }
    }
    let s=0;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],length=a.distanceTo(b);
      if(length<.01)continue;
      const nx=(b.y-a.y)/length,nz=(a.x-b.x)/length;
      let ax=nx,az=nz,bx=nx,bz=nz;
      if(tank){
        const ra=Math.hypot(a.x-tank[1],a.y-tank[2])||1;
        const rb=Math.hypot(b.x-tank[1],b.y-tank[2])||1;
        ax=(a.x-tank[1])/ra; az=(a.y-tank[2])/ra;
        bx=(b.x-tank[1])/rb; bz=(b.y-tank[2])/rb;
      }
      const k=pos.length/3;
      const gable=pitch&&i%2!==pitch.axis;
      const [u,v]=longSide;
      const endWall=Math.abs(nx*(v.x-u.x)+nz*(v.y-u.y))>.82*longest;
      const blind=!tank&&(height<3.2||length<3.8||gable||
        (endWall&&length<longest*.74&&(seed>.33||height<18)));
      const h=(gable?height:eave)*(blind?-1:1);
      vertex(a.x,base-skirt,a.y,ax,0,az,s,-skirt,seed,h);
      vertex(a.x,base+eave,a.y,ax,0,az,s,eave,seed,h);
      vertex(b.x,base+eave,b.y,bx,0,bz,s+length,eave,seed,h);
      vertex(b.x,base-skirt,b.y,bx,0,bz,s+length,-skirt,seed,h);
      indices.push(k,k+1,k+2,k,k+2,k+3);
      if(gable){
        vertex((a.x+b.x)/2,base+height,(a.y+b.y)/2,nx,0,nz,s+length/2,height,seed,h);
        indices.push(k+1,k+4,k+2);
      }
      s+=length;
    }
    return longSide;
  }
  for(const row of rows){
    if(pending){pending.end=indices.length;pending=null;}
    const [height,cx,cz]=row;
    if(inVerny(cx,cz)||martisRoof(cx,cz))continue;
    site?.accept?.(row);
    const ring=[];
    for(let k=3;k<row.length;k+=2)ring.push(new T.Vector2(cx+row[k]/2,cz+row[k+1]/2));
    // Neighbouring roof patches often form parts of the same tower.
    const scale=height<18?9:site?15:48;
    const seed=((Math.imul(Math.floor(cx/scale),73856093)^Math.imul(Math.floor(cz/scale),19349663))>>>0)%65521/65521;
    // Projected 3D Tiles and vector tiles can have opposite ring winding.
    // Keep the stored footprint untouched while making wall normals face out.
    const signedArea=T.ShapeUtils.area(ring),area=Math.abs(signedArea);
    if(signedArea<0)ring.reverse();
    if(!row.lod2&&roofDetail&&area>=340&&area<22000&&height>=5&&height<=38&&ring.length<=10&&!site?.tanks?.has(row)){
      pending={row,start:indices.length,area,seed};
      lots.push(pending);
    }
    let roof,edge;
    if(site){
      const tank=site.tanks.has(row);
      const ground=site.ground(cx,cz);
      let bottom=ground,top=ground;
      for(const p of ring){
        const y=site.ground(p.x,p.y);
        bottom=Math.min(bottom,y);
        top=Math.max(top,y);
      }
      // A level terrace on sloping ground, measured against the visible mesh.
      if(site.ground.bounds)[bottom,top]=site.ground.bounds(ring,bottom,top);
      else if(roofDetail&&area>100){
        // In the bay view only a height sampler is available. Check long
        // facades between corners for terrain crossing the skirt or eaves.
        for(let k=0;k<ring.length;k++){
          const a=ring[k],b=ring[(k+1)%ring.length];
          const steps=Math.min(10,Math.ceil(a.distanceTo(b)/22));
          for(let j=1;j<steps;j++){
            const t=j/steps,y=site.ground(a.x+t*(b.x-a.x),a.y+t*(b.y-a.y));
            bottom=Math.min(bottom,y);
            top=Math.max(top,y);
          }
        }
      }
      const base=site.ground.bounds?top+.04:Math.max(ground,top-Math.min(1,height*.12));
      // One LOD1 envelope used the tallest point across the whole mall,
      // giving it a second facade of invented windows over the gable.
      // Draw its backing up to the observed lower eaves. The waterfront
      // GLB carries the stepped silhouette. Keep the survey row unchanged.
      if(cx===-7960&&cz===-3664&&!row.lod2&&height>37.9&&height<38.3){
        shell(ring,base,Math.max(1,19.57-base),3+seed,base-bottom+.65);
        continue;
      }
      if(pending){pending.base=bottom-.42;pending.height=height+base-pending.base;}
      if(roofDetail&&row.lod2&&addPlateauMesh(row,base,bottom,seed,pos,indices,vertex))continue;
      const hall=(area>1050&&height<20)||(area>2900&&height<26&&seed<.67);
      const pitch=roofDetail&&site.gables!==false&&!tank&&(hall||height<14&&area>180&&seed<.47)?warehousePitch(ring,height,seed):null;
      edge=shell(ring,base,height,tank?-1-seed:hall?3+seed:seed,base-bottom+.65,tank?row:null,pitch);
      roof=base+height;
      if(pitch||!roofDetail||tank||height<13||area<1200)continue;
    }else{
      if(roofDetail&&row.lod2&&addPlateauMesh(row,3.2,0,seed,pos,indices,vertex))continue;
      const hall=area>1050&&height<20;
      if(pending){pending.base=.3;pending.height=height+2.9;}
      const pitch=roofDetail&&height<20&&(hall||height<13&&area>180&&seed<.47)?warehousePitch(ring,height,seed):null;
      edge=shell(ring,.3,height+2.9,hall?3+seed:seed,0,null,pitch);
      roof=height+3.2;
      if(!roofDetail||height<18||pitch)continue;
    }
    if(!edge||height>195)continue;
    if(area<780)continue;
    // Low rooftop plant enclosures, aligned with the longest edge. Avoid
    // bridging narrow, irregular roofs by checking their inscribed radius.
    const center=new T.Vector2(cx,cz);
    let radius=Infinity,inside=false;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],d=b.clone().sub(a);
      if(d.lengthSq()<.01)continue;
      const t=T.MathUtils.clamp(center.clone().sub(a).dot(d)/d.lengthSq(),0,1);
      radius=Math.min(radius,a.clone().addScaledVector(d,t).distanceTo(center));
      if((a.y>cz)!==(b.y>cz) && cx<a.x+d.x*(cz-a.y)/d.y)inside=!inside;
    }
    if(!inside||radius<6)continue;
    const u=edge[1].clone().sub(edge[0]).normalize();
    const v=new T.Vector2(-u.y,u.x),w=Math.min(13,radius*.73),l=w*(.4+.36*seed);
    const box=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([x,z])=>center.clone().addScaledVector(u,x).addScaledVector(v,z));
    const plantHeight=1.7+seed*2.25;
    shell(box,roof-.02,plantHeight,1-seed);
    if(radius>11&&height>32){
      // Secondary ventilation housings nested entirely within the first.
      for(const side of [-1,1]){
        const vent=box.map(p=>p.clone().lerp(center,.69).addScaledVector(u,w*side*.49));
        shell(vent,roof+plantHeight-.04,.8+seed*.94,seed);
      }
    }
  }
  const geom=new T.BufferGeometry();
  for(const [name,array,size] of [['position',pos,3],['normal',dir,3],['uv',uv,2],['profile',profile,2]]){
    geom.setAttribute(name,new T.Float32BufferAttribute(array,size));
  }
  geom.setIndex(indices);
  geom.computeBoundingSphere();
  const block=new T.Mesh(geom,material);
  if(pending)pending.end=indices.length;
  if(lots.length)block.userData.harborPlots=lots;
  return block;
}

// The coastline is also the collision line. Keep the coping and deck on the
// landward side of that line, with only the rubber buffers projecting over it.
function* harumiQuay(){
  const group=new T.Group(),poses=[],item=new T.Object3D();
  group.name='晴海ふ頭 護岸';
  // Select the Harumi island by its south-west quay corner rather than relying
  // on the order in which individual polygons were returned by Overpass.
  const shore=coast.polygons.find(r=>r.some(([x,z])=>Math.hypot(x-1773.4,z+44317.9)<2));
  if(!shore)return group;
  let checkpoint=0;
  for(let i=0;i<shore.length;i++){
    if(poses.length-checkpoint>=220){checkpoint=poses.length;yield;}
    const [x,z]=shore[i],[x2,z2]=shore[(i+1)%shore.length];
    const dx=x2-x,dz=z2-z,length=Math.hypot(dx,dz);
    const midX=(x+x2)/2,midZ=(z+z2)/2;
    if(length<5||midX<1560||midX>2820||midZ< -45070)continue;
    const tx=dx/length,tz=dz/length;
    function box(s,inset,y,w,depth,h,color){
      item.position.set(x+tx*s-tz*inset,y,z+tz*s+tx*inset);
      item.rotation.y=-Math.atan2(tz,tx);
      item.scale.set(w,h,depth);
      item.updateMatrix();
      poses.push([item.matrix.clone(),color]);
    }
    box(length/2,2.88,1.03,length,6,2.67,0x92938e);
    box(length/2,.18,.22,length,.68,.9,0x515b59);
    box(length/2,.36,2.355,length,1.12,.26,0xd4d1c3);
    // Expansion joints, rub strips and alternating sections of the curb.
    const bays=Math.max(1,Math.floor(length/15));
    for(let k=0;k<bays;k++){
      const s=(k+.5)*length/bays;
      box(s,.06,1.36,.055,.41,1.64,0x565455);
      box(s,-.34,1.21,1.15,.53,1.99,0x24282b);
      box(s,-.66,1.21,.82,.22,1.78,0x36393a);
      if(k%2===0){
        box(s,1.34,2.45,1.18,.84,.17,0x474646);
        box(s,1.34,2.74,.52,.54,.59,0x272931);
        box(s,1.34,3.02,.95,.58,.19,0xe3a242);
      }
      const count=6,span=length/(bays*count);
      for(let j=0;j<count;j++){
        box(s+(j-2.5)*span,.015,2.22,span-.04,.5,.24,j%2?0x333334:0xe7b045);
      }
    }
    if(length<75)continue;
    for(const y of [2.98,3.49])box(length/2,4.75,y,length,.09,.09,0x9ba1a2);
    const rails=Math.ceil(length/4.5);
    for(let j=0;j<=rails;j++){
      box(j*length/rails,4.75,2.89,.096,.096,1.28,0x696e70);
    }
    for(let s=20;s<length-10;s+=39){
      box(s,5.37,5.93,.16,.16,7.5,0x596368);
      box(s,4.53,9.62,.21,1.85,.12,0x717880);
      box(s,3.75,9.53,.44,.84,.14,0xe9e3cc);
    }
  }
  const mesh=new T.InstancedMesh(portForm(T,'LowRise'),new T.MeshLambertMaterial(),poses.length);
  for(let i=0;i<poses.length;i++){
    if(i%384===0)yield;
    const [matrix,color]=poses[i];
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,portPaint(new T.Color(color)));
  }
  group.add(mesh);
  return group;
}

// Tokyo's near-level reclaimed land permits a cheap fixed-daylight shadow
// map. Extrude the actual PLATEAU outlines along the scene's sunlight.
// Sampling only on the terrain avoids painting shadows over open water.
function* paintShadows(ctx,size,roofs){
  ctx.scale(size/12288,size/12288);
  ctx.translate(3100,51500);
  ctx.fillStyle='#fff';
  let batch=0;
  for(const row of roofs){
    const dx=row[0]*.78/.89,dz=row[0]/.89;
    let x=row[1]+row.at(-2)*.5,z=row[2]+row.at(-1)*.5;
    ctx.beginPath();
    for(let i=3;i<row.length;i+=2){
      const u=row[1]+row[i]*.5,v=row[2]+row[i+1]*.5;
      if((u-x)*dz>(v-z)*dx){
        ctx.moveTo(x,z);ctx.lineTo(u,v);
        ctx.lineTo(u+dx,v+dz);ctx.lineTo(x+dx,z+dz);
        ctx.closePath();
      }
      x=u;z=v;
    }
    ctx.moveTo(x+dx,z+dz);
    for(let i=3;i<row.length;i+=2)ctx.lineTo(row[1]+row[i]*.5+dx,row[2]+row[i+1]*.5+dz);
    ctx.closePath();ctx.fill();
    if(++batch===96){batch=0;yield;}
  }
  // The terrain reads only the red channel. Upload one byte per pixel, no
  // mip chain, and release the CPU canvas even when a partial job is cancelled.
  const bytes=new Uint8Array(size*size);
  for(let y=0;y<size;y+=32){
    const rgba=ctx.getImageData(0,y,size,32).data;
    for(let j=3,i=y*size;j<rgba.length;j+=4)bytes[i++]=rgba[j];
    yield;
  }
  const tex=new T.DataTexture(bytes,size,size,T.RedFormat);
  tex.minFilter=tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}
function* quayShadows(roofs){
  const canvas=document.createElement('canvas');
  const size=768;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return null;
  try{
    return yield* paintShadows(ctx,size,roofs);
  }finally{
    canvas.width=canvas.height=1;
  }
}

function removeTile(group,tile){
  group.remove(tile.mesh);
  tile.mesh.geometry.dispose();
  tile.mesh=null;
}

export function makeCity(scene){
  const group=new T.Group(),material=facade(scene.userData.daylight);
  group.name='東京湾岸・PLATEAU 2020';
  // Retain the footprint data for shadows, replacing only the massing above it.
  const stream=roofStream('tokyo',group,(rows,detailed)=>cityBlock(
    rows.filter(([,x,z])=>!hasAriakeModel(x,z)&&!shibauraShed(x,z)&&!inTatsumiYard(x,z)&&!bayTransitOccupied(x,z)),material,null,detailed));
  let shadeVersion=-1;
  const shade=scene.userData.quayShade;
  let quay,quayJob,job,shadow,failed=false;
  function releaseShadows(){
    if(shade)shade.value=null;
    if(job){job.return();job=null;}
    if(shadow){shadow.dispose();shadow=null;}
  }
  function releaseQuay(){
    if(quayJob){quayJob.return();quayJob=null;}
    if(!quay)return;
    group.remove(quay);
    quay.traverse(o=>{
      if(o.isInstancedMesh){o.dispose();o.geometry.dispose();o.material.dispose();}
    });
    quay=null;
  }
  group.userData.stream=(boat,overview=false,offset=0,low=false)=>{
    group.position.y=-offset;
    const until=performance.now()+(low?1:2.5),active=group.visible;
    const pending=stream.update(boat,overview,low,active,until);
    if(shadeVersion!==stream.version){releaseShadows();shadeVersion=stream.version;}
    if(pending&&active)return true;
    if(!active||low){releaseQuay();releaseShadows();}
    if(!active)return false;
    const distance=Math.hypot(boat.x-2200,boat.z+44600);
    const near=!low&&!overview&&distance<5600;
    if(!near&&(distance>6300||quayJob))releaseQuay();
    if(quay)quay.visible=near;
    let pendingShadow=false;
    if(shade){
      const daylight=(scene.userData.daylight?.value??1)>.35;
      const cast=!low&&!overview&&daylight&&distance<9900;
      shade.value=cast?shadow??null:null;
      if(!cast&&job){job.return();job=null;}
      if(!cast&&shadow&&(distance>11000||!daylight))releaseShadows();
      pendingShadow=cast&&!shadow&&!failed&&typeof document!=='undefined';
      if(pendingShadow&&performance.now()<until){
        try{
          job??=quayShadows(stream.rows());
          const step=job.next();
          if(step.done){job=null;shadow=step.value;failed=!shadow;shade.value=shadow;}
        }catch{
          // A failed optional 2D shadow must not interrupt the sea renderer.
          failed=true;releaseShadows();
        }
      }
    }
    if(near&&!quay&&performance.now()<until){
      quayJob??=harumiQuay();
      const step=quayJob.next();
      if(step.done){quay=step.value;quayJob=null;group.add(quay);return true;}
    }
    return (near&&!quay)||pendingShadow;
  };
  scene.add(group);
  return group;
}

// Index the same triangles as the visible terrain. The original DEM alone
// would put shorefront buildings above the sloping triangles at the waterline.
export function* terrainSampler({positions,indices:faces},rendered=false){
  const p=rendered?positions:positions.slice();
  if(!rendered)for(let i=1;i<p.length;i+=3)p[i]=2.1+1.48*p[i];
  const bins=new Map();
  const cell=n=>Math.floor(n/132);
  const key=(x,z)=>x*1024+z;
  for(let i=0;i<faces.length;i+=3){
    if(i&&i%4500===0)yield;
    const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2];
    const x0=cell(Math.min(p[a],p[b],p[c])),x1=cell(Math.max(p[a],p[b],p[c]));
    const z0=cell(Math.min(p[a+2],p[b+2],p[c+2])),z1=cell(Math.max(p[a+2],p[b+2],p[c+2]));
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
      const k=key(x,z);
      let bin=bins.get(k);
      if(!bin)bins.set(k,bin=[]);
      bin.push(i);
    }
  }
  const sample=(x,z)=>{
    const bin=bins.get(key(cell(x),cell(z)));
    if(!bin)return 2.1;
    for(const i of bin){
      const a=3*faces[i],b=3*faces[i+1],c=3*faces[i+2];
      const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2];
      const det=u*t-v*s;
      if(Math.abs(det)<1e-10)continue;
      const dx=x-p[a],dz=z-p[a+2];
      const m=(dx*t-dz*s)/det,n=(dz*u-dx*v)/det;
      if(m>=-1e-7&&n>=-1e-7&&m+n<=1.0000001){
        return (1-m-n)*p[a+1]+m*p[b+1]+n*p[c+1];
      }
    }
    return 2.1;
  };
  // Besides the sampled footprint corners, a terrain triangle can reach
  // an extremum at an interior vertex or where two edges intersect.
  sample.bounds=(ring,lo,hi)=>{
    let l=Infinity,r=-Infinity,t=Infinity,d=-Infinity;
    for(const q of ring){
      l=Math.min(l,q.x); r=Math.max(r,q.x); t=Math.min(t,q.y); d=Math.max(d,q.y);
    }
    for(let x=cell(l);x<=cell(r);x++)for(let z=cell(t);z<=cell(d);z++){
      const bin=bins.get(key(x,z));
      if(!bin)continue;
      for(const i of bin){
        const A=3*faces[i],B=3*faces[i+1],C=3*faces[i+2];
        if(Math.min(p[A],p[B],p[C])>r||Math.max(p[A],p[B],p[C])<l||
          Math.min(p[A+2],p[B+2],p[C+2])>d||Math.max(p[A+2],p[B+2],p[C+2])<t)continue;
        if(Math.max(p[A+1],p[B+1],p[C+1])<=hi&&
           Math.min(p[A+1],p[B+1],p[C+1])>=lo)continue;
        for(let k=0;k<3;k++){
          const a=3*faces[i+k],b=3*faces[i+(k+1)%3];
          const dx=p[b]-p[a],dz=p[b+2]-p[a+2];
          let inside=false;
          for(let j=0;j<ring.length;j++){
            const u=ring[j],v=ring[(j+1)%ring.length];
            const ex=v.x-u.x,ez=v.y-u.y,rx=u.x-p[a],rz=u.y-p[a+2];
            if((rz>0)!=(v.y>p[a+2])&&rx>rz*ex/ez)inside=!inside;
            const det=dx*ez-dz*ex;
            if(Math.abs(det)<1e-9)continue;
            const f=(rx*ez-rz*ex)/det,g=(rx*dz-rz*dx)/det;
            if(f<0||f>1||g<0||g>1)continue;
            const h=p[a+1]+f*(p[b+1]-p[a+1]);
            lo=Math.min(lo,h); hi=Math.max(hi,h);
          }
          if(inside){
            const h=p[a+1];
            lo=Math.min(lo,h); hi=Math.max(hi,h);
          }
        }
      }
    }
    return [lo,hi];
  };
  return sample;
}

// Break up the straight, triangulated hill silhouettes at water level.
// These are visual canopy samples, not a survey of individual trees.
// Use the height of the actual terrain triangle and omit developed cells.
function* hillsideCanopy(terrain,roofs,daylight={value:1},visitWood={value:false},headland=null,ground=null,rendered=false){
  const {positions:p,indices:f}=terrain;
  const cell=(x,z)=>Math.floor(x/32)*8192+Math.floor(z/32);
  const occupied=new Set();
  for(let r=0;r<roofs.length;r++){
    if(r&&r%1000===0)yield;
    const row=roofs[r];
    if(row[1]===-6885&&row[2]===-3903)continue;
    occupied.add(cell(row[1],row[2]));
    for(let i=3;i<row.length;i+=2)occupied.add(cell(row[1]+row[i]/2,row[2]+row[i+1]/2));
  }
  const tiles=new Map(),side=3000;
  let seed=921845;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<f.length;i+=3){
    if(i&&i%4500===0)yield;
    const a=3*f[i],b=3*f[i+1],c=3*f[i+2];
    if(Math.max(p[a+1],p[b+1],p[c+1])<9)continue;
    const dx=p[b]-p[a],dz=p[b+2]-p[a+2],ex=p[c]-p[a],ez=p[c+2]-p[a+2];
    const area=Math.abs(dx*ez-ex*dz)*.5;
    // Keep extra stands local to the wooded headland. This is a visual
    // density estimate on the existing DEM, not surveyed individual trees.
    const cape=Math.hypot(p[a]+650,p[a+2]+660)<910;
    const count=Math.min(cape?22:4,Math.floor(area/(cape?108:1750)+random()));
    // Supplement wooded slopes behind the ferry ports. Keep the original
    // sequence intact elsewhere and omit occupied and low shoreline cells.
    const ferrySlope=(p[a]>5900&&p[a]<8290&&p[a+2]>7550&&p[a+2]<10280)||
      (p[a]>-4480&&p[a]<-1900&&p[a+2]>1730&&p[a+2]<4170);
    if(ferrySlope){
      let state=18389+i;
      const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
      const clusters=Math.min(36,Math.floor(area/240+rand()));
      for(let j=0;j<clusters;j++){
        let u=rand(),v=rand();
        if(u+v>1){u=1-u;v=1-v;}
        const x=p[a]+dx*u+ex*v,z=p[a+2]+dz*u+ez*v;
        const h=p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v;
        if(h<13||occupied.has(cell(x,z)))continue;
        const ix=Math.floor(x/side),iz=Math.floor(z/side),key=ix*128+iz;
        if(!tiles.has(key))tiles.set(key,{x:(ix+.5)*side,z:(iz+.5)*side,seeds:[]});
        tiles.get(key).seeds.push(x,2.1+h*1.48,z,rand());
      }
    }
    for(let j=0;j<count;j++){
      let u=random(),v=random();
      if(u+v>1){u=1-u;v=1-v;}
      const x=p[a]+dx*u+ex*v,z=p[a+2]+dz*u+ez*v;
      const h=p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v;
      if(h<9||occupied.has(cell(x,z))||inVerny(x,z))continue;
      if(cape&&Math.hypot(x+430,z+678)<21)continue;
      const ix=Math.floor(x/side),iz=Math.floor(z/side),key=ix*128+iz;
      let tile=tiles.get(key);
      if(!tile)tiles.set(key,tile={x:(ix+.5)*side,z:(iz+.5)*side,seeds:[]});
      const noise=random();

      tile.seeds.push(x,rendered?h:ground&&x> -2500&&x<1050&&Math.abs(z+678)<1550?ground(x,z):2.1+h*1.48,z,noise);
    }
  }
  const mat=new T.ShaderMaterial({
    fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),daylight,visitWood,capeReady:headland?.ready??{value:false}},
    vertexShader:`
      uniform float fogDensity;
      attribute vec4 stand;
      uniform bool visitWood,capeReady;
      varying vec3 uvh;
      varying float haze;
      void main(){
        if(visitWood&&stand.x> -9650.&&stand.x< -8000.&&stand.z> -6760.&&stand.z< -5070.){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(capeReady&&length(vec2(max(max(stand.x+429.722,0.),-945.-stand.x),stand.z+678.333))<1080.){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        vec3 diff=cameraPosition-stand.xyz;
        float d=length(diff);
        float side=length(diff.xz);
        if(d>8200.||side<.62*d){gl_Position=vec4(2.,2.,2.,1.);return;}
        float fade=(1.-smoothstep(5600.,8200.,d))*smoothstep(.62,.85,side/d);
        vec2 right=vec2(diff.z,-diff.x)/max(side,.01);
        vec3 q=stand.xyz;
        float habit=fract(stand.w*67.71);
        q.xz+=right*(position.x*(8.+stand.w*7.)+(habit-.5)*2.3*position.y);
        q.y+=mix(-5.,(6.+2.9*stand.w+3.4*habit)*fade,position.y);
        uvh=vec3(position.xy,stand.w);
        float air=d*fogDensity;
        haze=1.-exp(-air*(.47+.27*air));
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`
      uniform float daylight;
      uniform vec3 fogColor;
      varying vec3 uvh;
      varying float haze;
      void main(){
        float u=uvh.x,v=uvh.y,id=uvh.z;
        float habit=fract(id*67.71);
        float top=.89-(.35+.28*habit)*u*u+.086*cos((8.+5.*habit)*u+id*81.)
          +.05*sin(21.*u-id*37.)+.018*cos(69.*u+id*56.)*(1.-smoothstep(.01,.06,fwidth(u)));
        if(v>top)discard;
        float sunlit=smoothstep(.28,.95,id)*.33+.45*smoothstep(.38,max(.4,top+.06),v);
        float clusters=sin(14.*u+9.*v+id*37.)*cos(11.*v-7.*u);
        float leafDetail=1.-smoothstep(.021,.106,max(fwidth(u),fwidth(v)));
        float fleck=sin(45.*u-26.*v+22.7*id)*sin(54.*v+21.*u);
        sunlit+=.16*clusters*(1.-smoothstep(.04,.17,fwidth(u)))+.21*leafDetail*fleck;
        vec3 col=mix(vec3(.049,.115,.102),vec3(.281,.37,.155),sunlit);
        col*=mix(vec3(.51,.57,.62),vec3(1.),smoothstep(.04,.57,v));
        col*=mix(vec3(.76,.95,1.06),vec3(1.29,.97,.78),habit);
        col*=mix(vec3(.108,.156,.244),vec3(1.),daylight);
        col=mix(col,sRGBTransferOETF(vec4(fogColor,1.)).rgb,haze);
        if(cameraPosition.y<0.)col*=col;
        gl_FragColor=vec4(col,1.);
      }`
  });
  function mesh({x,z,seeds}){
    const geo=new T.InstancedBufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
    geo.setAttribute('stand',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
    geo.setIndex([0,1,2,0,2,3]);
    geo.instanceCount=seeds.length/4;
    geo.boundingSphere=new T.Sphere(new T.Vector3(x,250,z),side*.75);
    return new T.Mesh(geo,mat);
  }
  return {tiles,reach:8500+side*.75,mesh,mat};
}

// No terrain lookup or roof scan during renderer construction. The two
// generators are advanced only while this coast is in use, even on the cover.
function advance(job,until,limit){
  for(let i=0;i<limit;i++){
    if(job.next().done)return true;
    if(performance.now()>=until)break;
  }
  return false;
}

import {bayTransitOccupied} from './bay-transit.js';
import {shedOccupied} from './kimitsu-shed.js';

export function makeShore(scene,terrain,rendered=false,packed=false){
  const group=new T.Group(),material=facade(scene.userData.daylight);
  scene.userData.uragaCity={group,material,terrainAt:()=>ground,occupied:(x,z)=>inVerny(x,z)||martisRoof(x,z)||bayTransitOccupied(x,z)||shedOccupied(x,z)||shibauraShed(x,z)};
  group.name='浦賀・東京湾岸の建物';
  scene.add(group);
  let ground,canopy;
  let shoreOverrides;
  const stream=roofStream('shore',group,(rows,detailed,tanks)=>{
    const mapped=rows.filter(([,x,z])=>
      !(shoreOverrides&&x>=-9450&&x<=-8450&&z>=-5860&&z<=-4980&&shoreOverrides.has(x+','+z))&&
      !bayTransitOccupied(x,z)&&!shedOccupied(x,z)&&!shibauraShed(x,z)&&!inTatsumiYard(x,z));
    const m=cityBlock(mapped,material,{ground,tanks},detailed);
    // Only replace a far landmark when its matching city mesh is attached.
    // Partial downloads and evicted tiles must restore the distant silhouette.
    const icons=mapped.filter(([h,x,z])=>h>=100&&x>-10900&&x< -10100&&z> -23200&&z< -22600);
    if(icons.length)m.userData.measuredIcons=icons;
    m.layers.enable(12);
    return m;
  },packed);
  const coastMesh=scene.userData.coastMesh;
  const headland=coastMesh?capeForest(scene,group):null;
  function* index(){ground=yield* terrainSampler(coastMesh??terrain,rendered||!!coastMesh);}
  function* trees(){
    canopy=yield* hillsideCanopy(terrain,stream.rows(),scene.userData.daylight,{get value(){return !!scene.userData.woodRoot?.visible;}},headland,ground,rendered);
  }
  let indexJob=index(),treeJob;
  let lastX=Infinity,lastZ=Infinity,lastOverview,lastLow,active=false;
  let treeQueue=[];
  // Returning true asks the cover or paused view for another render pass.
  return function update(boat,overview=false,offset=0,low=false,enabled=true){
    group.position.y=-offset;
    group.visible=enabled;
    if(!enabled&&!active)return false;
    const until=performance.now()+(low?1:2.5);
    if(enabled&&indexJob){
      if(advance(indexJob,until,low?4:10))indexJob=null;
      return true;
    }
    const loadingTrees=!!headland?.(boat,ground,enabled&&!overview,low);
    // Some tiles can be on screen before the alternate coastal model decodes.
    if(shoreOverrides!==scene.userData.uragaCity.shoreOverrides){
      shoreOverrides=scene.userData.uragaCity.shoreOverrides;
      stream.update(boat,overview,low,false,until);
    }
    const pending=stream.update(boat,overview,low,enabled,until);
    if(enabled!==active||overview!==lastOverview||low!==lastLow||Math.hypot(boat.x-lastX,boat.z-lastZ)>60){
      lastX=boat.x;lastZ=boat.z;lastOverview=overview;lastLow=low;active=enabled;
      treeQueue=[];
      if(canopy)for(const tile of canopy.tiles.values()){
        tile.range=Math.hypot(tile.x-boat.x,tile.z-boat.z);
        const wanted=active&&!low&&!overview&&tile.range<canopy.reach;
        if(tile.mesh&&!wanted)removeTile(group,tile);
        if(!tile.mesh&&wanted)treeQueue.push(tile);
      }
      treeQueue.sort((a,b)=>b.range-a.range);
      if(!active||low){
        canopy?.mat.dispose();
        canopy=null;treeJob=null;
      }
    }
    if(!active)return false;
    if(low||overview||pending)return pending||loadingTrees;
    // Vegetation is optional. Let nearby buildings render first, then
    // generate only the visible instance buffers, a few tiles per frame.
    if(!canopy){
      treeJob??=trees();
      if(performance.now()<until&&advance(treeJob,until,10)){
        treeJob=null;lastX=Infinity;
      }
      return true;
    }
    for(let n=3;n>0&&treeQueue.length&&performance.now()<until;n--){
      const tile=treeQueue.pop();
      tile.mesh=canopy.mesh(tile);
      group.add(tile.mesh);
    }
    return treeQueue.length>0||loadingTrees;
  };
}
