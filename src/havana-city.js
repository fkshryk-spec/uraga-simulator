import {portForm,portRound} from './pier-parts.js';
import {addNeighbourhoods} from './havana-neighbourhoods.js';
// Western bank of Havana. Streets, shore vertices and building envelopes
// © OpenStreetMap contributors, ODbL (data/cuba.json). Architectural reference:
// https://whc.unesco.org/en/list/204/ and https://archimages.uprrp.edu/items/show/34
// https://www.geonames.org/6956651/el-capitolio.html
// El Templete: https://cultureandhistory.revistas.csic.es/index.php/cultureandhistory/article/download/412/971?inline=1
// Historic landmarks in OSM ways 23870781, 23870813 and 31868962.
// Facade bays, interiors of blocks, heights without tags, trees, street
// furniture and quay profiles are illustrative. No images or live traffic.
const chalk=0xf6e7ce, shadow=0x665e54, ink=0x27393c, ochre=0xd8bb8c, copper=0x70948b;
const colours=[0xeeddbf,0xe0b198,0xe1bc82,0xe2e5d9,0xd99177,0xb5ced7,0x9ccdca,
  0xebc3ad,0xe6c28a,0xd9b89d,0xcbd7b2,0xeaded0,0xf1e3cb,0x9cbac6,0xe2b6ad];
const pi=Math.PI;
function sequence(seed){
  return ()=>((seed=seed*16807%2147483647)/2147483647);
}

// Local procedural facade atlas. Crop by whole bays / storeys, never stretch
// one giant doorway over the full width of a block. Mipmaps retain average tone.
function plaster(T){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d'),r=sequence(372);
  function rect(x,y,w,h,tint){g.fillStyle=tint;g.fillRect(x,y,w,h);}
  for(let style=0;style<8;style++){
    g.save();g.translate(style%2*512,Math.floor(style/2)*256);
    g.beginPath();g.rect(0,0,512,256);g.clip();
    rect(0,0,512,256,'#fffdf9');
    // Pigment loss, limewash mottling and salt staining near ground.
    for(let i=0;i<650;i++)rect(512*r(),256*r(),1+15*r(),3+30*r(),'rgba(130,96,62,.048)');
    for(let f=0;f<5;f++){
      const b=254-50*f;
      const wash=g.createLinearGradient(0,b-50,0,b);
      wash.addColorStop(0,'rgba(60,38,11,.35)');
      wash.addColorStop(.33,'rgba(112,89,49,.02)');
      wash.addColorStop(1,'rgba(73,61,44,.09)');
      rect(0,b-50,512,50,wash);
      rect(0,b-49,512,4,'#b6ab9b');
      rect(0,b-46,512,4,'#ddd3c6');
      rect(0,b-50,512,2,'#fffdf5');
      for(let i=0;i<12;i++){
        const x=4+i*42;
        if(style%2===0||i%2===0){
          rect(x,b-48,3,48,'#fffbee');rect(x+3,b-47,1.5,45,'#b4a894');
        }
        const w=[24,20,19,26,27,18,23,21][style],a=x+20-w/2;
        rect(a-2,b-39,w+8,38,'rgba(88,63,41,.21)');
        rect(a-2,b-40,w+4,38,'#fffaee');
        const pane=r()<.18?'#8a9b92':r()<.4?'#344950':'#5b6d6f';
        if(!f&&style!==2){
          g.beginPath();g.arc(a+w/2,b-25,w/2,pi,2*pi);
          g.fillStyle='#3e3c36';g.fill();
          rect(a,b-25,w,25,'#494a46');rect(a+3,b-22,w-6,22,pane);
          rect(a-1,b-27,w+2,2,'#b79e80');
          rect(a+w/2-1,b-22,2,22,'#d2c3aa');
        }else{
          rect(a,b-38,w,32,'#353d3d');rect(a+2,b-35,w-4,28,pane);
          if(style!==3)for(let j=0;j<6;j++)rect(a+2,b-32+4*j,w-4,1,'#293f44');
          rect(a+w/2-1,b-35,2,29,'#adab96');
          if(style===1||style===5||style===6){
            const tone=style===1?'#507a72':style===5?'#816956':'#52697d';
            for(const xx of [a-6,a+w]){
              rect(xx,b-38,6,31,tone);
              for(let j=0;j<9;j++)rect(xx,b-36+j*3.2,6,1,'#334745');
            }
          }
          if(style===3||style===7){
            rect(a+2,b-29,w-4,1.8,'#aba996');
            rect(a+2,b-24,w-4,1.4,'#aba996');
            rect(a+2,b-18,w-4,1.4,'#aba996');
          }
          rect(a-3,b-7,w+6,3,'#fffbea');rect(a,b-4,w+4,3,'#ab9d87');
          if((style+f)%3){
            rect(a-4,b-15,w+8,2,'#35444a');rect(a-4,b-6,w+8,1,'#403931');
            for(let j=-4;j<w+4;j+=4)rect(a+j,b-14,1,8,'#425055');
          }
        }
        if(i%2===0&&style%3!==0){
          rect(a-3,b-42,w+6,3,'#fffcf0');rect(a-2,b-39,w+6,2,'#918b82');
        }
      }
    }
    g.restore();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;return map;
}

export function crownGeometry(T,segments=7){
  const foliage=new T.BufferGeometry();
  // Stagger the two rings so that each crown has shoulders instead of
  // four identical straight edges. All trees still share one mesh.
  const vertices=[.044,.47,.015,-.032,-.5,.018],indices=[];
  for(let j=0;j<segments;j++){
    const a=j*2*pi/segments,b=a+pi/segments;
    const top=.436+.036*Math.sin(3*a+1.2),low=.45+.042*Math.cos(2*b-.45);
    vertices.push(top*Math.cos(a),.243+.044*Math.cos(a*3),top*Math.sin(a),
      low*Math.cos(b),-.136+.051*Math.sin(b*2),low*Math.sin(b));
    const u=2+2*j,v=2+2*((j+1)%segments);
    indices.push(0,v,u,1,u+1,v+1,u,v,u+1,v,v+1,u+1);
  }
  foliage.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  foliage.setIndex(indices);foliage.computeVertexNormals();
  return foliage;
}
export function havanaCity({T,root,project,ground,inland,env,shore=[],buildings=[],canopy,terrain,scene}){
  const pivot=project(-82.355,23.142),east=project(-82.345,23.142),south=project(-82.355,23.132);
  const metresX=(east.x-pivot.x)*100,metresZ=(south.z-pivot.z)*100;
  function occupied(x,z){
    const lon=(x-pivot.x)/metresX-82.355,lat=23.142-(z-pivot.z)/metresZ;
    return lat>23.127&&lat<23.1472&&lon> -82.384&&lon<Math.min(-82.3446,-82.348-(lat-23.141)*.95);
  }
  function local(ll){
    const p=project(...ll);return [p.x-pivot.x,p.z-pivot.z];
  }
  const height=([x,z])=>ground(x+pivot.x,z+pivot.z);
  const dry=([x,z])=>inland(x+pivot.x,z+pivot.z);
  let random=sequence(5719);
  const pick=a=>a[Math.floor(random()*a.length)];
  const meshes=[],draws=[[],[],[],[],[]],obj=new T.Object3D();
  const map=plaster(T),walls=new T.MeshLambertMaterial({map,vertexColors:true});
  const plain=new T.MeshLambertMaterial(),lit=new T.MeshLambertMaterial({emissive:0xffc983});
  const cube=portForm(T,'LowRise'),tube=portRound(T,'Post',.5,.5,1),foliage=crownGeometry(T);
  const trees=canopy?.(T,env);
  const geom=[cube,tube,cube,foliage,cube];
  function publish(mesh,range,x=0,z=0){
    mesh.name='La Habana · 沿岸市街（推定）';mesh.position.set(pivot.x,0,pivot.z);
    mesh.layers.enable(12);mesh.receiveShadow=true;
    root.add(mesh);meshes.push({mesh,range,x:pivot.x+x,z:pivot.z+z});
  }
  function box([x,z],y,w,h,d,col,angle=0,kind=0,tilt=0,roll=0){
    obj.position.set(x,y,z);obj.rotation.set(tilt,angle,roll,'YXZ');
    obj.scale.set(w,h,d);obj.updateMatrix();
    draws[kind].push([obj.matrix.clone(),col]);
  }
  function street(a,theta=0){
    const c=Math.cos(theta),s=Math.sin(theta);
    const at=(x=0,z=0)=>[a[0]+c*x-s*z,a[1]+s*x+c*z];
    return {at,angle:-theta,
      put:(x,y,z,w,h,d,col,kind=0,rot=0,tilt=0,roll=0)=>box(at(x,z),y,w,h,d,col,-theta+rot,kind,tilt,roll)};
  }
  function line(a,b){
    const x=b[0]-a[0],z=b[1]-a[1];
    return {...street(a,Math.atan2(z,x)),L:Math.hypot(x,z)};
  }

  // Static textured surfaces are batched, using a local origin so balustrades
  // and cornices remain stable under the packed geographic projection.
  const batch=()=>({v:[],uv:[],c:[],ix:[]});
  const fronts=batch(),blocks=batch(),leaves=batch();
  const colour=new T.Color();
  function quad(buf,points,tint,style=0,n=4,f=3,ambient=.7,skipArcade=false){
    const start=buf.v.length/3;
    const u=(style%2*512+4)/1024;
    const u2=u+Math.min(n,12)*42/1024;
    // Atlas rows run down in canvas coordinates, up in WebGL.
    const low=.75-Math.floor(style/2)/4+.002+(skipArcade&&f<5?50/1024:0);
    const high=low+Math.min(f,5)*50/1024;
    buf.uv.push(u,low,u2,low,u2,high,u,high);
    colour.set(tint);
    for(let j=0;j<4;j++){
      const k=j<2?ambient:1;
      buf.c.push(colour.r*k,colour.g*k,colour.b*k);
      buf.v.push(...points[j]);
    }
    buf.ix.push(start,start+1,start+2,start,start+2,start+3);
  }
  function surface(buf,material,range){
    if(!buf.ix.length)return;
    const geo=new T.BufferGeometry();
    for(const [key,a,size] of [['position',buf.v,3],['uv',buf.uv,2],['color',buf.c,3]])
      geo.setAttribute(key,new T.Float32BufferAttribute(a,size));
    geo.setIndex(buf.ix);geo.computeVertexNormals();geo.computeBoundingSphere();
    publish(new T.Mesh(geo,material),range);
  }
  const crownMaterial=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  // One shared, soft contact patch follows the slope under each trunk.
  // Its height and tangent are sampled once on creation, never per frame.
  const roots=[];
  function rootShade(p,h,r){
    const [x,z]=p,dx=height([x+r,z])-h,dz=height([x,z+r])-h;
    if(Math.max(Math.abs(dx),Math.abs(dz))>.64*r)return;
    const m=obj.matrix.clone().makeScale(r,1,r);
    m.elements[1]=dx;m.elements[9]=dz;
    m.setPosition(x,h+.12,z);
    roots.push(m);
  }
  function palm(p,h){
    if(!dry(p))return;
    const base=height(p),lean=random()*.9-.45;
    rootShade(p,base,h*.17);
    box(p,base+h/2-.3,.44,h+.8,.4,0x705338,0,0,0,-lean/h);
    const top=base+h;
    for(let j=0;j<11;j++){
      const a=j*2.39996+lean,c=Math.cos(a),s=Math.sin(a),l=2.9+random()*2;
      const slope=j%3===0?1.25:-1.4-random();
      const pt=(u,v)=>[p[0]+lean/2+l*c*u+s*v,top+slope*u+1.1*Math.sin(pi*u),p[1]+l*s*u-c*v];
      const tint=pick([0x486430,0x7e933b,0x657c38,0x405f2d]);
      quad(leaves,[pt(0,-.1),pt(0,.1),pt(.52,.52),pt(.52,-.52)],tint);
      quad(leaves,[pt(.52,-.52),pt(.52,.52),pt(1,.03),pt(1,-.03)],tint);
    }
  }
  function tree(p,r){
    if(!dry(p))return;
    // Consume exactly the original three samples: reworking a tree must
    // not move any street, house or later tree in the seeded layout.
    const tone=pick([0x425f3e,0x67814b,0x385b3b,0x507547,0x7d8d46,0x527054]);
    const u=random(),v=random(),a=v*pi*2;
    const y=height(p),h=y+r*(.89+.74*u),w=r*(1.76+.45*v),d=r*(1.65+.4*u);
    const trunk=Math.min(.56,.16+.059*r);
    rootShade(p,y,.88*r);
    box(p,y+(h-y)*.47,trunk,h-y+.44,trunk,0x493b2c,a,0,.075*(2*u-1));
    box(p,h,w,r*(1.27+.85*u),d,tone,a,3,.37*(u-.5),.35*(v-.5));
    if(v>.3){
      const lobe=r*(.84+.53*u),offset=.56*r;
      box([p[0]+Math.cos(a)*offset,p[1]+Math.sin(a)*offset],
        h-r*(.10+.33*v),lobe,lobe*.82,lobe*1.13,tone,a+2,3,.5*u);
    }
  }

  const avoid=[],ornament=sequence(1828);
  const protect=(p,r)=>avoid.push([...p,r]);
  function reserved([x,z],r){
    return avoid.some(([a,b,d])=>(a-x)**2+(b-z)**2<(d+r)**2);
  }
  const oldTown=[];
  function building(p,w,d,h,theta,front=false,hillside=null,nearQuay=false){
    if(!nearQuay||!scene?.userData.harborKit||oldTown.length>=18||w<12||w>=35||d<9||d>=26||h<8||h>21)
      return shell(p,w,d,h,theta,front,hillside,false);
    // Consume the original seeded detail choices so replacing one house
    // never recolours neighbouring blocks or moves their rooftop fixtures.
    const used=oldTown.length,counts=draws.map(list=>list.length);
    const geometry=[fronts,blocks,leaves].flatMap(o=>[o.v,o.uv,o.c,o.ix]);
    const offsets=geometry.map(list=>list.length);
    shell(p,w,d,h,theta,front,hillside,true);
    if(oldTown.length>used){
      draws.forEach((list,i)=>list.length=counts[i]);
      geometry.forEach((list,i)=>list.length=offsets[i]);
    }
  }
  function shell(p,w,d,h,theta,front,hillside,nearQuay){
    const {at,put}=street(p,theta),y=height(p);
    const corners=[at(w/2,-d/2),at(-w/2,-d/2),at(-w/2,d/2),at(w/2,d/2)];
    if(!corners.every(dry))return;
    const tint=hillside?.tint??pick(colours),style=Math.floor(random()*8);
    const levels=corners.map(height);
    const bottom=Math.min(y-.6,...levels)-.12;
    const top=hillside?Math.max(y+h,Math.max(...levels)+2):y+h;
    if(nearQuay&&Math.max(...levels)-bottom<2.4){
      oldTown.push({x:p[0],z:p[1],angle:-theta,width:w,depth:d,base:bottom,height:top-bottom,tint});
    }
    const point=([x,z],elev)=>[x,elev,z];
    // The uphill wall can be much shorter than the downhill one. Leave
    // the foundation solid so the field of windows is never stretched.
    const sill=hillside?Math.max(bottom,top-h-.25):bottom;
    for(let j=0;j<4;j++){
      const a=corners[j],b=corners[(j+1)%4],width=j%2?d:w;
      if(sill>bottom)quad(leaves,[point(a,bottom),point(b,bottom),point(b,sill),point(a,sill)],0x998978);
      const tiers=Math.ceil(h/21),rise=(top-sill)/tiers;
      for(let k=0;k<tiers;k++){
        const y0=sill+rise*k,y1=y0+rise;
        quad(front?fronts:blocks,[point(a,y0),point(b,y0),point(b,y1),point(a,y1)],
            tint,style,Math.max(1,Math.round(width/(hillside?3.05+style*.26:3.8))),
            Math.max(1,Math.round(h/tiers/3.6)),k ? .93 : .57,hillside&&style<5);
      }
    }
    const roof=hillside?.roof??pick([0xb1a48e,0xbba592,0xc98862,0xe1cfab,0xb98d76,0x998b7b]);
    // Top face points up.
    quad(leaves,corners.map(p=>point(p,top)),roof,0,1,1,.94);
    const oldRoof=hillside?hillside.trim:w>=8&&d>=6&&h<18&&p[0]>-1250&&p[1]<830&&ornament()<.38;
    if(hillside?hillside.gable:oldRoof&&d<24&&ornament()<.54){
      // Weathered tile roofs. Close both gables and keep the ridge parallel
      // to the street. Use the double-sided surface batch, including at LOD.
      const rise=Math.min(2.4,d*.12),tile=hillside?roof:ornament()<.47?0xb67759:0xc68a6b;
      const ridge=x=>point(at(x,0),top+rise);
      for(const sign of [-1,1]){
        const eave=x=>point(at(x,sign*d/2),top);
        quad(leaves,[eave(-w/2),eave(w/2),ridge(w/2),ridge(-w/2)],tile,0,1,1,.82);
        const x=sign*w/2,r=ridge(x);
        quad(leaves,[point(at(x,-d/2),top),point(at(x,d/2),top),r,r],tint,0,1,1,.86);
      }
      put(0,top+rise,0,w+.2,.23,.27,0xab654a,2);
    }else if(front||oldRoof||random()<.13){
      put(0,top+.12,0,w+.58,.64,d+.65,chalk,2);
      put(0,top+.46,0,w-.65,.15,d-.75,roof,2);
      if(random()<.65)put(-w*.18,top+1.5,1,w*.37,2.3,d*.45,pick(colours),2);
      if(oldRoof&&ornament()<.6){
        put(.33*w,top+1.05,.23*d,1.6,1.45,1.6,0x626b6c,1);
        put(.33*w,top+1.86,.23*d,1.34,.22,1.34,0x92918b,2);
      }
    }
    if(hillside&&hillside.trim){
      put(0,top-.17,0,w+.46,.32,d+.46,0xffebc5);
      if(hillside.balcony&&h>6.3){
        const step=h/Math.round(h/3.45),width=w*.78;
        put(0,top-step, d*.5+.44,width,.22,1.22,chalk,2);
        put(0,top-step+.96,d*.5+1,width,.13,.13,ink,2);
        for(let j=0;j<6;j++)put((j/5-.5)*width,top-step+.49,d*.5+1,.11,.9,.11,ink,2);
      }else if(w<35){
        // Sloping sunshade and box lintels on the seaward wall. Derive
        // details from the existing style, independent of the old town RNG.
        const span=Math.min(9,w*.63),run=d*.5+.44;
        put(-.11*w,top-1,run,span,.18,1.28,style%2?0x557e79:0xd28b6c,2,0,.19);
        for(const end of [-.46,.46])put(-.11*w+end*span,top-1.48,run,.083,.96,.09,ink,2,0,-.82);
      }
      if(!hillside.gable&&style%3===1&&w>=9&&d>=8){
        put(w*.24,top+.98,-d*.18,2.6,1.83,2.6,0x685e51,1);
        put(w*.24,top+1.94,-d*.18,2.7,.21,2.7,0xe8d4b0,1);
      }
    }
    if(!front)return;
    // Deep arcades, storm shutters, cornices, cantilevered balconies and awnings.
    const floors=Math.max(2,Math.round(h/3.65)),step=h/floors;
    const z=-d/2,trim=pick([0xe5d7b9,0xdfcaab,0xf9edd8,0xf3ddac]);
    const n=Math.max(2,Math.round(w/3.8)),bay=w/n;
    for(let j=0;j<=n;j++){
      const x=-w/2+.2+j*(w-.4)/n;
      put(x,y+step*.5,z-.64,.42,step,.61,trim,2);
      put(x,y+.35,z-.64,.65,.7,.82,0xae9e81,2);
      put(x,y+step-.62,z-.64,.67,.26,.86,chalk,2);
      if(j===n||style===2)continue;
      const radius=(w-.4)/(2*n),lift=Math.min(radius,step*.36);
      for(let i=0;i<6;i++){
        const a=(i+.5)*pi/6,dx=radius*Math.cos(a),dy=lift*Math.sin(a);
        put(x+radius+dx,y+step-lift-.26+dy,z-.66,radius*.59,.32,.57,trim,2,0,0,
          Math.atan2(-lift*Math.cos(a),radius*Math.sin(a)));
      }
    }
    put(0,y+step,z-.68,w+.27,.46,1.68,trim);
    for(let k=1;k<floors;k++){
      const level=y+k*step;
      if(k>1)put(0,level,z-.07,w,.20,.35,trim,2);
      if(k===1||random()<.46){
        const bw=random()<.42?w*.6:w-.35;
        put(0,level+.1,z-.56,bw,.22,1.17,trim,2);
        put(0,level+.93,z-1.08,bw,.11,.14,ink,2);
        for(let x=-bw/2;x<=bw/2;x+=2.4)put(x,level+.57,z-1.08,.11,.88,.11,ink,2);
      }
    }
    if(random()<.55){
      const hue=pick([0x086c73,0xc1684a,0xb97947,0x438b83,0x356780]);
      put(0,y+step-.68,z-1.25,w-.8,.19,1.74,hue,2,0,-.25);
      put(0,y+step-.98,z-2.06,w-.8,.33,.11,hue,2);
    }
    for(let k=0;k<3;k++)put(0,top-.7+k*.37,z-.13,w+.4,.16,.61,trim,2);
    if(random()<.36)put(.26*w,top+1.32,-.14*d,1.58,1.59,1.58,0x89776a,1);
  }
  // Civic landmarks. Keep the main silhouettes when the small details drop out.
  function dome(ll,scale,tint,isCapitol){
    const p=local(ll),y=height(p),{put}=street(p,-1.47);
    protect(p,scale*65);
    const tier=(u,w,h,col)=>put(0,y+u*scale,0,w*scale,h*scale,w*scale,col,1);
    put(0,y+11*scale,0,154*scale,23*scale,72*scale,chalk);
    put(0,y+23*scale,0,157*scale,2*scale,75*scale,ochre);
    put(0,y+18*scale,31*scale,45*scale,25*scale,23*scale,ochre);
    for(const side of [-1,1]){
      put(0,y+7*scale,side*36*scale,148*scale,scale,1.6*scale,ochre);
      for(let i=-72;i<=72;i+=6){
        put(i*scale,y+13*scale,side*36*scale,3.4*scale,8*scale,.56*scale,shadow);
        put(i*scale,y+19*scale,side*36*scale,2.6*scale,2*scale,.56*scale,ink);
      }
    }
    tier(29,42,15,chalk);tier(39,36,7,ochre);tier(48,32,14,shadow);
    for(let j=0;j<24;j++){
      const a=j*pi/12;
      put(16*scale*Math.cos(a),y+48*scale,16*scale*Math.sin(a),1.7*scale,15*scale,1.7*scale,chalk);
    }
    tier(56,38,3,chalk);tier(59,36,3,ochre);
    for(let j=0;j<14;j++)tier(61+j*1.45,35*Math.sqrt(1-(j/14)**2),1.62,tint);
    tier(81,11,3,ochre);tier(85,7,6,lightStone);tier(89,6,2,tint);tier(91,1.8,3,isCapitol?0xc5984b:ink);
  }
  const lightStone=0xe3d2b6;
  dome([-82.35940,23.13530],1,0xd6b66f,true);
  dome([-82.35669,23.14159],.59,0x6c9b90,false);
  function church(ll,scale,twin){
    const p=local(ll),{put}=street(p,-.38),y=height(p);
    protect(p,31*scale);
    const bit=(x,u,z,w,h,d,col,kind=0)=>put(x*scale,y+u*scale,z*scale,w*scale,h*scale,d*scale,col,kind);
    bit(0,9,0,34,19,48,ochre);
    for(const side of [-1,1]){
      bit(side*17,15,0,1.36,.64,49,lightStone);
      bit(side*17,18,0,1.85,.85,49,lightStone);
      for(let z=-21;z<=21;z+=6){
        bit(side*17,8,z,1.1,16,1.52,lightStone);
        bit(side*17,10,z+2.7,.45,6.5,2.2,shadow);
      }
    }
    for(let j=-2;j<=2;j++)bit(j*5.6,9,-24,.95,17,1.4,lightStone);
    for(let j=-2;j<=1;j++)bit(j*5.6+2.8,11,-24,3.2,6,.7,shadow);
    for(const i of [-1,1])put(i*8*scale,y+20*scale,0,18*scale,.8*scale,49*scale,0xb96d48,0,0,0,-i*.19);
    bit(0,19,-6,16,7,16,ochre,1);
    for(let j=0;j<7;j++)bit(0,23+j,-6,16*Math.sqrt(1-(j/7)**2),1.2,16*Math.sqrt(1-(j/7)**2),copper,1);
    for(const j of twin?[-1,1]:[1]){
      // Unequal bell towers with open belfries. Preserve the contrast in
      // width even at a distance when the pilasters and balusters vanish.
      const h=twin?(j===1?32:28):39,w=twin?(j===1?9.2:6.1):8;
      bit(j*13,(h-7)/2,19,w,h-7,w,0xcba678);
      for(const m of [h-16,h-9,h-7,h-.8,h])bit(j*13,m,19,w+1,.68,w+1,lightStone);
      for(const a of [-1,1])for(const b of [-1,1]){
        const x=j*13+a*(w/2-.88),z=19+b*(w/2-.88);
        bit(x,h-3.8,z,1.76,6.6,1.76,ochre);
        bit(x,h-1.38,z,2.22,.84,2.22,lightStone);
        bit(x,h+1,z,.48,2,.48,lightStone);
        bit(x,h+2,z,.75,.6,.75,chalk,1);
        bit(x,h-11,z,.36,5.6,1.91,lightStone);
      }
      bit(j*13,h-2.55,19,1.5,2.91,1.5,ink,1);
      bit(j*13,h-3.95,19,2.25,.54,2.25,shadow,1);
      bit(j*13,h+1,19,w*.79,2.1,w*.79,ochre,1);
      bit(j*13,h+2.6,19,w*.55,1.3,w*.55,lightStone,1);
      bit(j*13,h+4.9,19,.39,4,.4,shadow);
      bit(j*13,h+5.6,19,2.3,.4,.4,shadow);
    }
  }
  church([-82.3518553,23.1413504],1,true);church([-82.348423,23.137043],1,false);
  // El Templete, OSM 31868962 (not the restaurant to its east). The six
  // Doric columns face the plaza. Its scale is deliberately kept small.
  {
    const p=local([-82.34894,23.140567]),{put,at}=street(p,1.154),y=height(p);
    protect(p,21);
    for(let i=0;i<3;i++)put(0,y-.22+i*.22,0,13.4-i,.8,9.5-.55*i,lightStone);
    put(0,y+3.38,-1.1,10.92,5.8,5.35,chalk);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*1.95;
      put(x,y+3.28,3.04,.65,5.49,.65,0xf8ebce,1);
      put(x,y+5.91,3.04,.91,.48,.91,chalk);
      put(x,y+.91,3.04,.83,.62,.83,ochre,1);
    }
    put(0,y+2.63,1.6,2.5,4,.48,0x56483d);
    put(0,y+6.29,0,11.67,.8,8.25,lightStone);
    put(0,y+6.86,0,12.13,.37,8.67,chalk);
    for(let i=-2;i<=2;i++)put(2.03*i,y+3.4,-3.81,.38,5.7,.23,0xe1d3b6);
    for(const side of [-1,1]){
      put(side*2.96,y+7.79,0,6.33,.32,8.75,0xb9714e,0,0,0,-side*.255);
      const l=at(-5.98,4*side),r=at(5.98,4*side),a=at(0,4*side);
      const up=[a[0],y+8.5,a[1]];
      quad(leaves,[[l[0],y+7,l[1]],[r[0],y+7,r[1]],up,up],lightStone);
    }
    tree(at(-9,9),5.6);
    put(0,y+.06,10,15,.34,12,0xd4bd99);
    for(const x of [-7.4,7.4]){
      put(x,y+.46,9,.39,.72,14,lightStone);
      for(let z=3;z<17;z+=2.5)put(x,y+1.2,z,.19,1.8,.19,ink,2);
      put(x,y+1.67,9,.1,.13,14,ink,2);
    }
  }

  // The rounded corner and stepped white balconies at Prado and Malecón.
  {
    const p=local([-82.358692,23.145269]),y=height(p),{put}=street(p,-.763);
    protect(p,43);
    put(0,y+13,0,63,28,36,lightStone);
    for(let j=0;j<8;j++){
      const h=y+2+j*3.35,tone=j%2?0x497073:0x405e68;
      put(0,h,0,64,2.8,37,tone);
      put(27,h,0,36,2.82,36,tone,1);
      put(0,h+1.5,0,68,.78,40,chalk);
      put(27,h+1.5,0,40,.83,40,chalk,1);
      for(let i=-31;i<27;i+=4)put(i,h,-18.64,.37,3,.42,lightStone,2);
      for(let i=0;i<12;i++){
        const a=i*.235-1.3;
        put(27+18*Math.cos(a),h,18*Math.sin(a),.34,3,.33,chalk,2);
      }
    }
    put(-3,y+28.2,0,59,1.7,32,lightStone);
    put(-13,y+30.2,2,27,3.1,17,chalk);
    put(6,y+29.8,-4,17,1.66,11,0x79827f);
  }

  // Historical masonry silhouettes at La Punta. A low continuous cap,
  // clipped corners and open courtyard leave the waterfront visible.
  {
    const p=local([-82.357499,23.146189]),{put,at}=street(p),y=height(p)+6.35;
    protect(p,60);
    // Simplified OSM outline in metres. The two narrow tips face the water;
    // the short inland corners have circular caps.
    const ring=[[19.6,45],[5,38],[7.6,31],[-3,28],[-24,25],[-24,29.5],[-43.4,29.5],
      [-39.7,4.5],[-30.7,4.4],[-32.3,-24.3],[-39.1,-24.3],[-46.6,-47.3],
      [-26.1,-41.5],[-24.7,-29.3],[19.4,-6.5],[26.5,-14],[46.6,-7.6],
      [30.5,6.9],[24,2.4],[14.4,20.2],[22.5,24.5]];
    ring.forEach(([x,z],i)=>{
      const {put,L}=line(at(x,z),at(...ring[(i+1)%ring.length]));
      put(L/2,y/2-.7,.52,L+1.2,y+1.4,5.5,pick([0xcdb68c,0xbaa280,0xbd9d73]));
      put(L/2,y,.45,L+1.2,.44,6,lightStone);
      put(L/2,y+.42,-1.65,L+.55,.72,.92,ochre);
      put(L/2,y-1.32,-2.46,L+.55,.21,.63,shadow,2);
      put(L/2,y-3.95,-2.41,L+1.2,5.2,.92,0x997653,0,0,.105);
      for(let j=0;j<5;j++){
        const base=y-6.08+j*.91;
        put(L/2,base,-3.13+j*.09,L+.29,.095,.24,0x775f4d,2);
        for(let a=1+(j%2)*1.11;a<L;a+=2.38)
          put(a,base+.41,-3.09+j*.09,.086,.77,.18,0x91775c,2);
      }
      for(let k=2;k<L;k+=4.2)put(k,y-.77,-2.26,.34,.42,.36,shadow,2);
      if([0,6,11,16].includes(i)){
        put(0,y-.63,-1.3,4.4,2.3,4.4,lightStone,1);
        put(0,y+1.24,-1.3,3.1,2.78,3.1,ochre,1);
        put(0,y+1.77,-1.3,3.24,.72,.43,ink,2);
        put(0,y+1.77,-1.3,.43,.72,3.24,ink,2);
        put(0,y+2.67,-1.3,3.73,.4,3.73,lightStone,1);
        put(0,y+3.08,-1.3,2.67,.63,2.67,0xb89665,1);
        put(0,y+3.51,-1.3,1.45,.44,1.45,0xb89665,1);
      }
    });
    put(-6,y-1,6,46,2,24,ochre);
    put(-4,y+.95,14,27,3.1,9,lightStone);
    for(const side of [-1,1])put(-4,y+3,14+side*2.5,28,.42,5.2,0xac7052,0,0,side*.2);
    for(let j=-16;j<9;j+=3.85)put(j,y+.8,9.5,1.45,1.92,.4,ink,2);
    put(-4,y+2.31,9.37,28,.38,.65,chalk,2);
    put(-16,y-.4,-6,19,.83,15,0x95795a);
    for(let i=0;i<52;i++){
      const a=at(113*random()-76,32+70*random());
      if(reserved(a,1))continue;
      if(i%4)tree(a,2+3*random());else palm(a,7+6*random());
    }
  }

  // Individual stretches follow the OSM wet/dry edge. Seaward stone
  // courses extend beneath the water plane so no gap opens at the tide line.
  const westBank=([lon,lat])=>lon> -82.376&&lon<= -82.348&&lat>23.1383&&lat<23.1472&&
    (lat<23.1424||lon< -82.3495-(lat-23.1424)*1.34);
  for(const path of shore)for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    if(!westBank(a)||!westBank(b))continue;
    const {at,put,L}=line(local(a),local(b));
    if(L<1||L>750)continue;
    const n=Math.ceil(L/17),w=L/n;
    for(let i=0;i<n;i++){
      const u=(i+.5)*w;
      const sign=dry(at(u,2))?1:-1;
      const y=Math.max(1.5,height(at(u,sign*3))+.38);
      put(u,y/2-1,sign*.52,w+.54,y+2,2.4,pick([0xb2a087,0xb8aa94,0xab9f88]));
      put(u,.46,0,w+.7,1.2,2.25,0x615e53);
      put(u,y+.12,sign*.52,w+.46,.46,2.72,lightStone);
      put(u,y-.36,sign*.38,w+.23,.16,2.59,shadow,2);
      if(a[0]>-82.359&&a[1]>23.1415&&dry(at(u,sign*6.5))){
        const walk=height(at(u,sign*4.15))+.062;
        put(u,walk-.115,sign*3.84,w+.59,.33,5.2,0xcebba4);
        put(u,walk+.092,sign*6.12,w+.39,.085,.37,0x937a60,2);
        put(u,walk+.082,sign*4.2,.12,.06,4.24,0x947960,2);
        put(u,y-1.04,-sign*.65,.17,1.23,.41,shadow,2);
        put(u,y-1.67,-sign*.91,.81,.31,.37,0x665642,2);
        if(w>9){
          for(const k of [-.3,.3]){
            put(u+w*k,y+.07,-sign*.128,.27,.57,1.9,0xb3a28b,2);
            put(u+w*k,y-.82,-sign*.69,.16,1.07,.37,0x93836d,2);
          }
          if(a[1]>23.1456){
            put(u,walk+.53,sign*2.5,.53,1.1,.53,ink,2);
            put(u,walk+1.11,sign*2.5,.76,.19,.73,shadow,2);
          }
        }
      }
      if(a[0]<-82.3582){
        put(u,y+.58,sign*.14,w+.36,.87,.88,0xab9881);
        put(u,y+1.04,sign*.14,w+.37,.16,1.13,0xdac9ae);
        // The seafront walk hugs the coastline, including the small elbows
        // where a road-axis sidewalk alone would leave bare map triangles.
        if(dry(at(u,sign*5))){
          const walk=height(at(u,sign*4));
          put(u,walk-.08,sign*3.87,w+.36,.46,5.58,0xbaa98f);
          put(u,walk+.152,sign*5.85,w+.37,.045,.22,0x877462,2);
          for(const ratio of [-.33,0,.33])put(u+w*ratio,walk+.152,sign*3.6,.076,.037,4.8,0x9a8b7a,2);
          put(u,y-.74,-sign*.67,w+.31,.15,1.13,0x7d7561,2);
          if(w>7)put(u,y-.9,-sign*.84,.31,.39,.97,0x373f44,2);
        }
        for(let m=0;m<3;m++){
          const r=1.5+random()*2.9;
          box(at(u+(random()-.5)*w,-sign*(1+random()*3)),.12,r,r*.52,r*1.15,
            pick([0x665e53,0x756858,0x524d43]),pi*random(),3,random()*.76);
        }
      }
    }
  }

  // Locally sampled road grades with a raised paseo, lamp posts, lane
  // markings and occasional two-tone cars. Roads can select facade detail
  // on existing footprints, but never generate extra buildings.
  const streets=[];
  function avenue(points){
    for(let i=1;i<points.length;i++){
      const a=local(points[i-1]),b=local(points[i]);
      const {put,at,L}=line(a,b);
      streets.push({a,L,ux:(b[0]-a[0])/L,uz:(b[1]-a[1])/L});
      const n=Math.ceil(L/13),step=L/n;
      for(let k=0;k<n;k++){
        const x=(k+.5)*step,p=at(x);
        if(!dry(p))continue;
        const y=height(p)+.28;
        put(x,y/2-.5,0,step+.62,y+1,18,0x726e68);
        if(!k||k===n-1){
          // Round asphalt and sidewalk joins at each change of bearing.
          const end=k===0?0:L;
          put(end,y-.17,0,18.2,.37,18.2,0x726e68,1);
          for(const side of [-1,1])put(end,y+.093,side*10.7,7.28,.494,4.1,0xd4c5ad);
        }
        put(x,y+.045,0,step,.08,.38,0xe9debe,2);
        for(const side of [-1,1]){
          put(x,y+.11,side*10.7,step+.34,.49,4.05,0xd4c5ad);
          for(let j=0;j<2;j++)put(x+j*step/2,y+.052,side*4.25,step*.24,.06,.18,0xd8c29b,2);
        }
        if(k%2===0){
          put(x,y+4,-9.4,.21,8,.21,ink);
          put(x,y+7.85,-8.6,.18,.16,1.94,ink);
          put(x,y+7.67,-7.78,.65,.35,1.12,chalk,4);
          put(x,y+.86,-9.4,.42,1.7,.43,ink,2);
          const verge=at(x,11.5+random()*2);
          if(random()<.57)palm(verge,8+6*random());else tree(verge,2.4+2.12*random());
        }
        if(random()<.26){
          const lane=(random()>.5?1:-1)*(2.55+4.5*Math.round(random()));
          put(x,y+.74,lane,5.14,.84,1.92,pick([0x95d2d4,0xd79b51,0xb9503c,0xc1b292,0x839ba8,0x6e9a90]),2);
          put(x,y+1.37,lane,2.69,.51,1.76,ink,2);
          put(x,y+1.66,lane,2.41,.14,1.82,chalk,2);
          put(x,y+.068,lane,5.22,.096,1.95,0x494942,2);
          for(const side of [-1,1]){
            put(x+side*1.59,y+.39,lane,.69,.65,2,0x282921,2);
            put(x+side*2.56,y+.46,lane,.22,.15,1.98,chalk,2);
          }
        }
      }
    }
  }
  function streetside([x,z],w,d,angle){
    if(w<7||d<6)return;
    for(const {a,L,ux,uz} of streets){
      const dx=x-a[0],dz=z-a[1],s=dx*ux+dz*uz,t=dz*ux-dx*uz;
      if(s<0||s>L||t<10||t>46)continue;
      // Rotate the local frame to face the street, keeping the OSM box.
      const turn=Math.round((Math.atan2(uz,ux)-angle)/(pi/2));
      const [width,depth]=turn%2?[d,w]:[w,d];
      if(t-depth/2<9||t-depth/2>27)continue;
      return [width,depth,angle+turn*pi/2];
    }
  }
  avenue([[-82.37304,23.14149],[-82.37054,23.14162],[-82.36898,23.14162],[-82.3667,23.14192],
    [-82.36479,23.1421],[-82.36314,23.14264],[-82.36145,23.14359],[-82.35991,23.14469],
    [-82.35889,23.14556],[-82.3586,23.14574]]);
  avenue([[-82.3586,23.14574],[-82.35814,23.14544],[-82.35711,23.14537],[-82.35553,23.14563]]);
  avenue([[-82.35553,23.14563],[-82.35504,23.14524],[-82.35353,23.14434],[-82.3502,23.14226],
    [-82.34934,23.14178],[-82.34851,23.14109],[-82.34826,23.14056],[-82.34801,23.13952],
    [-82.34805,23.13879],[-82.34781,23.13702]]);

  // Estimated planting and walks on the Prado and Plaza
  // waterfront. Keep paths and borders clear of the tidal face. Use a
  // separate seed here so the OSM plaster palette does not depend on parks.
  const state=random;
  random=sequence(4973);
  function waterfrontPark(from,to){
    const {at,put,L}=line(local(from),local(to)),step=L/Math.ceil(L/9);
    for(let j=0;j<Math.round(L/step);j++){
      const x=step*(j+.5);
      for(let k=0;k<6;k++){
        const z=-17-k*8.5;
        if(![at(x-4,z-5),at(x+4,z-5),at(x,z+5)].every(dry))break;
        if(reserved(at(x,z),.5))continue;
        const p=at(x,z),h=height(p);
        const walk=k===0||k===3||j%7===0;
        const tint=walk?(j%2?0xd6bf9d:0xd2ba94):pick([0x949857,0x849450,0x8d9e5d,0x82944a]);
        put(x,h-.17,z,step-.03,.62,8.47,tint);
        if(walk){
          put(x,h+.18,z,step,.05,.22,0x967457,2);
          if(j%3===1&&k===0){
            put(x,h+.56,z-2.3,2.9,.37,.75,shadow,2);
            put(x,h+.98,z-2.66,2.9,.65,.18,0x806044,2);
          }
        }else{
          if(k===1||k===4){
            put(x,h+.25,z+4,step,.28,.34,lightStone,2);
            put(x,h+.53,z+3.22,step-.28,.74,1.38,0x586630,2);
            if(j%2)palm(p,8+4*random());else tree(p,2.4+2.22*random());
          }else if(random()<.38)tree(p,2.35+random()*2.8);
        }
      }
    }
  }
  waterfrontPark([-82.3581,23.14544],[-82.35705,23.14546]);
  waterfrontPark([-82.35705,23.14546],[-82.35554,23.14563]);
  waterfrontPark([-82.3555,23.14558],[-82.35506,23.14524]);
  // Garden on the landward side of the seawall north of La Punta.
  for(const [ll,w,d] of [
    [[-82.35776,23.14657],77,39],[[-82.35685,23.14623],38,33],
    [[-82.35546,23.14579],27,12],[[-82.35318,23.14445],21,10]
  ]){
    const {at,put}=street(local(ll),.09);
    const nx=Math.ceil(w/11),nz=Math.ceil(d/10);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=w*((i+.5)/nx-.5),z=d*((j+.5)/nz-.5),p=at(x,z);
      if(reserved(p,1)||![-1,1].every(u=>[-1,1].every(v=>dry(at(x+u*w/(nx*2),z+v*d/(nz*2))))))continue;
      const edge=height(p);
      put(x,edge-.28,z,w/nx-.1,.72,d/nz-.1,i%4===0?0xc8a775:0x919458);
      if(i%4===0)continue;
      if(j===1&&i%2===0)palm(p,8+2*random());else tree(p,2+2*random());
    }
  }
  {
    const {at,put,L}=line(local([-82.35814,23.14544]),local([-82.35553,23.14563]));
    // Break up the large map void behind the promenade. The central
    // palm-lined axis and planted gardens deliberately stay unbuilt.
    for(let j=0;j<8;j++){
      const z=23+j*27;
      for(let x=18;x<L-3;x+=18){
        const p=at(x,z);
        if(!dry(p)||reserved(p,5))continue;
        const h=height(p),axis=x===36||x===54||x===144||x===162;
        if(z<39||z>135||axis||j===4){
          put(x,h-.24,z,17.86,.98,25.93,pick([0x879950,0x7d8d4a,0x8b9a59]));
          if(axis){
            put(x,h+.22,z,5,.28,27,0xd7c2a0);
            palm(at(x-6.4,z+5),11+3*random());
          }
          for(let q=0;q<3;q++)tree(at(x-6+random()*12,z-10+19*random()),3.15+random()*3.7);
        }
      }
    }
  }
  // Plant the visible inland gap at the church and the quay plazas.
  for(const [ll,w,d,count] of [
    [[-82.35174,23.14175],167,40,23],[[-82.35222,23.14249],242,65,36],
    [[-82.35012,23.14154],143,56,30],[[-82.35575,23.14383],115,77,29],
    [[-82.35429,23.14387],140,40,23],[[-82.3491,23.13979],91,79,22],
    [[-82.3581,23.1465],38,43,11],[[-82.35727,23.14655],65,18,10]
  ]){
    const {at}=street(local(ll),.57);
    for(let j=0;j<count;j++){
      const p=at((random()-.5)*w,(random()-.5)*d);
      if(!reserved(p,3))tree(p,3+4.61*random());
    }
  }
  random=state;
  // Continue Avenida del Puerto south past the three passenger piers.
  // Palm courts, pavement and awnings are illustrative.
  avenue([[-82.34781,23.13702],[-82.34772,23.13651],[-82.34738,23.13566],
    [-82.34731,23.13472],[-82.34769,23.13391],[-82.34792,23.13322]]);
  // Small tree courts and footpaths behind the passenger forecourt.
  for(const [ll,w,d] of [[[-82.34814,23.13638],54,59],[[-82.3479,23.13598],41,30],
                         [[-82.34823,23.13781],36,29]]){
    const {at,put}=street(local(ll),-.18);
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      const x=(i-2)*w/5,z=(j-2)*d/5,p=at(x,z),y=height(p);
      if(!dry(p)||reserved(p,3))continue;
      const walk=i===2||j===2;
      put(x,y-.23,z,w/5-.08,.83,d/5-.08,walk?0xcfbaa0:0x81945a);
      if(!walk){
        if(j===0)palm(p,9+random()*4);
        else tree(p,3.2+random()*2.6);
      }
    }
  }
  for(const [a,b] of [
    [[-82.34766,23.13755],[-82.34721,23.13628]],
    [[-82.34721,23.13628],[-82.34691,23.13512]],
    [[-82.34691,23.13512],[-82.34736,23.13404]]
  ]){
    const {at,put,L}=line(local(a),local(b));
    for(let j=0;j<Math.floor(L/10);j++){
      const x=j*10+5;
      for(let k=0;k<4;k++){
        const z=4+k*9,p=at(x,z);
        if(reserved(p,4)||![-5,5].every(s=>dry(at(x+s,z-4.6))&&dry(at(x+s,z+4.6))))continue;
        const y=height(p);
        put(x,y-.31,z,10.14,.87,9.04,k===1&&j%6!==0?0x849256:0xcbbaa2);
        if(k===1&&j%6!==0){
          if(j%2)palm(p,10+random()*5);else tree(p,3+random()*3);
        }
      }
    }
  }
  // The OSM pack contains rectangles and bearings rather than full roof
  // shapes. Replace only the envelopes in our own area, preserving the
  // cadastral gaps. Avoid overlapping the individual landmark silhouettes.
  for(const [lon,lat,w,d,h,heading] of buildings){
    if(lon< -82.384||lon> -82.3445||lat<23.127||lat>23.1472)continue;
    // The harbour module owns the passenger fingers and Emboque de Luz.
    if((lat<23.13825&&lat>23.1351&&lon> -82.3481)||
        (lat>=23.13345&&lat<=23.1341&&lon> -82.3474))continue;
    const p=local([lon,lat]);
    if(!occupied(p[0]+pivot.x,p[1]+pivot.z)||!dry(p)||reserved(p,Math.min(w,d)*.5))continue;
    if(w<3||d<3||h<2)continue;
    const angle=(heading-90)*pi/180,front=streetside(p,w,d,angle);
    const nearQuay=lon> -82.3523&&lat>23.134;
    if(front)building(p,front[0],front[1],h,front[2],true,null,nearQuay);
    else building(p,w,d,h,angle,false,null,nearQuay);
  }
  const homes=oldTown.length?scene.userData.harborKit.oldTown(oldTown,publish):null;
  if(terrain)addNeighbourhoods({local,height,street,dry,building,buildings,box,tree,palm,
    face:(points,colour)=>quad(leaves,points,colour,0,1,1,.92),
    edge:([x,z])=>terrain.range(x+pivot.x,z+pivot.z)});
  // Keep shell, roof and skyline extents synchronized. Drop the geometric
  // balcony rails in the distance, retain baked ones.
  surface(fronts,walls,7200);
  surface(blocks,walls,7200);
  surface(leaves,crownMaterial,7200);
  let contact,patch;
  if(roots.length){
    patch=new T.BufferGeometry();
    patch.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,-1,0,1,1,0,1,1,0,-1],3));
    patch.setIndex([0,1,2,0,2,3]);patch.computeVertexNormals();
    contact=new T.MeshLambertMaterial({transparent:true,depthWrite:false,color:0x0e2319,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    contact.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 rootUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nrootUV=position.xz;');
      s.fragmentShader='varying vec2 rootUV;\n'+s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.a*=.46*(1.-smoothstep(.0,.94,length(rootUV)));');
    };
    const shadow=new T.InstancedMesh(patch,contact,roots.length);
    roots.forEach((m,i)=>shadow.setMatrixAt(i,m));
    publish(shadow,3200);
    shadow.layers.disable(12);
  }
  draws.forEach((rows,i)=>{
    if(!rows.length)return;
    // Only submit fine meshes for blocks near the ship, not the entire
    // waterfront. The same atlas supplies the distant window details.
    const lots=new Map();
    for(const row of rows){
      const e=row[0].elements;
      const tile=i===2?Math.round(e[12]/450)*128+Math.round(e[14]/450):0;
      if(!lots.has(tile))lots.set(tile,[]);
      lots.get(tile).push(row);
    }
    for(const lot of lots.values()){
      const mesh=new T.InstancedMesh(geom[i],i===4?lit:i===3&&trees?trees:plain,lot.length);
      lot.forEach(([m,col],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,colour.set(col));});
      mesh.computeBoundingSphere();
      const {x,z}=mesh.boundingSphere.center;
      publish(mesh,[7200,7200,650,3200,2700][i],i===2?x:0,i===2?z:0);
    }
  });
  return {
    occupied,
    update(pos,low,plan){
      lit.emissiveIntensity=Math.max(0,Math.min(1,(.07-(env?.uniforms?.solarDir.value.y??1))*8))*1.4;
      for(const {mesh,range,x,z} of meshes){
        const threshold=range*(low ? .78 : 1);
        mesh.visible=(pos.x-x)**2+(pos.z-z)**2<threshold**2&&(!plan||range>5000);
      }
    },
    dispose(){
      homes?.();
      for(const {mesh} of meshes){
        mesh.removeFromParent();
        if(mesh.isInstancedMesh)mesh.dispose();else mesh.geometry.dispose();
      }
      for(const item of [map,walls,plain,lit,crownMaterial,cube,tube,foliage,trees,contact,patch])item?.dispose();
    }
  };
}
