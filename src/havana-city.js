// Western bank of Havana. Streets, shore vertices and building envelopes
// © OpenStreetMap contributors, ODbL (data/cuba.json). Architectural reference:
// https://whc.unesco.org/en/list/204/ and https://archimages.uprrp.edu/items/show/34
// https://www.geonames.org/6956651/el-capitolio.html
// Facade bays, interiors of blocks, heights without tags, trees, street
// furniture and quay profiles are illustrative. No images or live traffic.
const chalk=0xf6e7ce, shadow=0x665e54, ink=0x27393c, ochre=0xd8bb8c, copper=0x70948b;
const colours=[0xf7e4c0,0xf1a685,0xf0c374,0xe4ede1,0xee8968,0xafdffd,0x94e9e2,
  0xf3c2a8,0xffcf75,0xe8bc9b,0xcee6b1,0xece2d1,0xffedcf,0x96bfd8,0xf3b8ac];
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
    rect(0,0,512,256,'#fffdf9');
    // Pigment loss, limewash mottling and salt staining near ground.
    for(let i=0;i<650;i++)rect(512*r(),256*r(),1+15*r(),3+30*r(),'rgba(130,96,62,.048)');
    for(let f=0;f<5;f++){
      const b=254-50*f;
      rect(0,b-49,512,4,'#b6ab9b');
      rect(0,b-46,512,4,'#ddd3c6');
      rect(0,b-50,512,2,'#fffdf5');
      for(let i=0;i<12;i++){
        const x=4+i*42;
        if(style%2===0||i%2===0){
          rect(x,b-48,3,48,'#fffbee');rect(x+3,b-47,1.5,45,'#b4a894');
        }
        const a=x+8,w=style===4?27:24;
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

export function crownGeometry(T){
  const foliage=new T.BufferGeometry();
  // Two offset rings share ten vertices across the whole canopy.
  const vertices=[0,.51,0,0,-.51,0],indices=[];
  for(let j=0;j<4;j++){
    const a=j*pi/2,b=a+pi/4;
    vertices.push(.5*Math.cos(a),.18,.5*Math.sin(a),.5*Math.cos(b),-.18,.5*Math.sin(b));
    const u=2+2*j,v=2+2*((j+1)%4);
    indices.push(0,v,u,1,u+1,v+1,u,v,u+1,v,v+1,u+1);
  }
  foliage.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  foliage.setIndex(indices);foliage.computeVertexNormals();
  return foliage;
}
export function havanaCity({T,root,project,ground,inland,env,shore=[],buildings=[],canopy}){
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
  const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,12),foliage=crownGeometry(T);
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
  function quad(buf,points,tint,style=0,n=4,f=3,ambient=.7){
    const start=buf.v.length/3;
    const u=(style%2*512+4)/1024;
    const u2=u+Math.min(n,12)*42/1024;
    // Atlas rows run down in canvas coordinates, up in WebGL.
    const low=.75-Math.floor(style/2)/4+.002;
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
  function palm(p,h){
    if(!dry(p))return;
    const base=height(p),lean=random()*.9-.45;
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
    const h=height(p)+r*1.45;
    box(p,h-r,.56,r*2,.52,0x594832,0,0);
    box(p,h,r*2.1,r*1.64,r*2,pick([0x506839,0x637b49,0x354f34,0x58733d]),random()*pi,3,.22);
    box([p[0]+.7*r,p[1]],h+.1*r,r*1.5,r*1.25,r*1.5,0x688048,random()*pi,3,.37);
  }

  const avoid=[];
  const protect=(p,r)=>avoid.push([...p,r]);
  function reserved([x,z],r){
    return avoid.some(([a,b,d])=>(a-x)**2+(b-z)**2<(d+r)**2);
  }
  function building(p,w,d,h,theta,front=false){
    const {at,put}=street(p,theta),y=height(p),top=y+h;
    const corners=[at(w/2,-d/2),at(-w/2,-d/2),at(-w/2,d/2),at(w/2,d/2)];
    if(!corners.every(dry))return;
    const tint=pick(colours),style=Math.floor(random()*8);
    const bottom=Math.min(y-.6,...corners.map(height))-.12;
    const point=([x,z],elev)=>[x,elev,z];
    for(let j=0;j<4;j++){
      const a=corners[j],b=corners[(j+1)%4],width=j%2?d:w;
      const tiers=Math.ceil(h/21),rise=(top-bottom)/tiers;
      for(let k=0;k<tiers;k++){
        const y0=bottom+rise*k,y1=y0+rise;
        quad(front?fronts:blocks,[point(a,y0),point(b,y0),point(b,y1),point(a,y1)],
          tint,style,Math.max(1,Math.round(width/3.8)),Math.max(1,Math.round(h/tiers/3.6)),k ? .93 : .57);
      }
    }
    const roof=pick([0xb1a48e,0xbba592,0xc98862,0xe1cfab,0xb98d76,0x998b7b]);
    // Top face points up.
    quad(leaves,corners.map(p=>point(p,top)),roof,0,1,1,.94);
    if(front||random()<.13){
      put(0,top+.12,0,w+.58,.64,d+.65,chalk,2);
      put(0,top+.46,0,w-.65,.15,d-.75,roof,2);
      if(random()<.65)put(-w*.18,top+1.5,1,w*.37,2.3,d*.45,pick(colours),2);
    }
    if(!front)return;
    // Deep arcades, storm shutters, cornices, cantilevered balconies and awnings.
    protect(p,Math.min(w,d)*.67);
    const floors=Math.max(2,Math.round(h/3.65)),step=h/floors;
    const z=-d/2,trim=pick([0xe5d7b9,0xdfcaab,0xf9edd8,0xf3ddac]);
    const n=Math.max(2,Math.round(w/3.8)),bay=w/n;
    for(let x=-w/2+.2;x<w/2;x+=bay)put(x,y+step*.5,z-.64,.42,step,.61,trim,2);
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
    for(const i of [-1,1])bit(i*8,20,0,18,.8,49,0xb96d48);
    bit(0,19,-6,16,7,16,ochre,1);
    for(let j=0;j<7;j++)bit(0,23+j,-6,16*Math.sqrt(1-(j/7)**2),1.2,16*Math.sqrt(1-(j/7)**2),copper,1);
    for(const j of twin?[-1,1]:[1]){
      const h=twin?(j===1?32:28):39;
      bit(j*13,h/2,19,8,h,8,0xcba678);
      for(const m of [h-9,h-7,h-.8,h])bit(j*13,m,19,9,.68,9,lightStone);
      bit(j*13,h-4,19,8.25,4.5,3,ink);
      bit(j*13,h-4,19,3,4.5,8.25,ink);
      bit(j*13,h+1,19,6.3,2.1,6.3,ochre,1);
      bit(j*13,h+2.6,19,4.4,1.3,4.4,lightStone,1);
      bit(j*13,h+4.9,19,.39,4,.4,shadow);
      bit(j*13,h+5.6,19,2.3,.4,.4,shadow);
    }
  }
  church([-82.351804,23.14128],1,true);church([-82.348423,23.137043],1,false);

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
    const p=local([-82.35757,23.14599]),{put,at}=street(p,-.28),y=height(p)+6.35;
    protect(p,51);
    const ring=[[-37,-18],[-27,-30],[-13,-21],[20,-21],[31,-25],[39,-13],
      [31,-7],[32,15],[38,21],[24,29],[15,21],[-15,21],[-26,26],[-38,19],[-30,10],[-30,-10]];
    ring.forEach(([x,z],i)=>{
      const {put,L}=line(at(x,z),at(...ring[(i+1)%ring.length]));
      put(L/2,y/2-.7,.52,L+1.2,y+1.4,5.5,pick([0xcdb68c,0xbaa280,0xbd9d73]));
      put(L/2,y,.45,L+1.2,.44,6,lightStone);
      put(L/2,y+.42,-1.65,L+.55,.72,.92,ochre);
      put(L/2,y-1.32,-2.46,L+.55,.21,.63,shadow,2);
      put(L/2,y-3.95,-2.41,L+1.2,5.2,.92,0x997653);
      for(let k=2;k<L;k+=4.2)put(k,y-.77,-2.26,.34,.42,.36,shadow,2);
      if(i%4===1){
        put(0,y-.63,-1.3,4.4,2.3,4.4,lightStone,1);
        put(0,y+1.24,-1.3,3.1,2.78,3.1,ochre,1);
        put(0,y+1.77,-1.3,3.24,.72,.43,ink,2);
        put(0,y+1.77,-1.3,.43,.72,3.24,ink,2);
        put(0,y+2.67,-1.3,3.73,.4,3.73,lightStone,1);
        put(0,y+3.08,-1.3,2.67,.63,2.67,0xb89665,1);
        put(0,y+3.51,-1.3,1.45,.44,1.45,0xb89665,1);
      }
    });
    put(0,y-1,4,59,2,29,ochre);
    put(5,y+.95,12,27,3.1,9,lightStone);
    put(5,y+2.65,12,28,.4,10,0xac7052);
    for(let j=-7;j<18;j+=3.85)put(j,y+.8,7.5,1.45,1.92,.4,ink,2);
    put(5,y+2.31,7.37,28,.38,.65,chalk,2);
    put(0,y-.4,-6,19,.83,15,0x95795a);
    for(let i=0;i<52;i++){
      const a=at(113*random()-76,32+70*random());
      if(i%4)tree(a,2+3*random());else palm(a,7+6*random());
    }
  }

  // Individual stretches follow the OSM wet/dry edge. Seaward stone
  // courses extend beneath the water plane so no gap opens at the tide line.
  const westBank=([lon,lat])=>lon> -82.376&&lon< -82.3475&&lat>23.1383&&lat<23.1472&&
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
        for(let m=0;m<3;m++){
          const r=1.5+random()*2.9;
          box(at(u+(random()-.5)*w,-sign*(1+random()*3)),.12,r,r*.52,r*1.15,
            pick([0x665e53,0x756858,0x524d43]),pi*random(),3,random()*.76);
        }
      }
    }
  }

  // Locally sampled road grades with a raised paseo, lamp posts, lane
  // markings and occasional two-tone cars. Facades follow the block edge.
  function avenue(points,frontage=true,depth=20){
    for(let i=1;i<points.length;i++){
      const {put,at,L,angle}=line(local(points[i-1]),local(points[i]));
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
      if(!frontage)continue;
      const count=Math.max(1,Math.round(L/18)),width=L/count;
      for(let j=0;j<count;j++){
        const x=width*(j+.5),d=depth+random()*5;
        const p=at(x,16+d/2+random()*1.8);
        if(!dry(p)||reserved(p,width*.26))continue;
        const gap=j%6===3?4.1:.19;
        building(p,width-gap,d,(2+Math.floor(random()*3.6))*3.68+random(),-angle,true);
      }
    }
  }
  avenue([[-82.37304,23.14149],[-82.37054,23.14162],[-82.36898,23.14162],[-82.3667,23.14192],
    [-82.36479,23.1421],[-82.36314,23.14264],[-82.36145,23.14359],[-82.35991,23.14469],
    [-82.35889,23.14556],[-82.3586,23.14574]]);
  avenue([[-82.3586,23.14574],[-82.35814,23.14544],[-82.35711,23.14537],[-82.35553,23.14563]],false);
  avenue([[-82.35553,23.14563],[-82.35504,23.14524],[-82.35353,23.14434],[-82.3502,23.14226],
    [-82.34934,23.14178],[-82.34851,23.14109],[-82.34826,23.14056],[-82.34801,23.13952],
    [-82.34805,23.13879],[-82.34781,23.13702]],true,24);

  // Three historic piers. Use the quayside shed axes from the chart.
  for(const [a,b,d,h,tint] of [
    [[-82.34779,23.13774],[-82.34594,23.13791],39,13,0x989b98],
    [[-82.34725,23.13661],[-82.34568,23.13677],37,10,0xb47456],
    [[-82.34676,23.13546],[-82.34524,23.1356],33,11,0x94604b]]){
    const {put,L,at}=line(local(a),local(b));
    const y=Math.max(2,height(at(L/2)));
    put(L/2,y/2-.45,0,L+5,y+1,d+8,0x938777);
    put(L/2,y+h/2,0,L,h,d,0xc5b299);
    for(const side of [-1,1]){
      put(L/2,y+h-.7,side*d/2,L,1.5,1,ink);
      put(L/2,y+h+d*.049,side*d*.25,L+2,.8,d*.53,tint,0,0,side*.20);
      for(let k=4;k<L;k+=9){
        put(k,y+h*.46,side*d/2,.67,h,.63,chalk,2);
        put(k+3,y+h*.31,side*d/2,4,h*.62,.25,0x555c5e,2);
      }
    }
    for(let x=0;x<L;x+=20)protect(at(x),d*.61);
  }
  // Estimated planting, walks and small pavilions on the Prado and Plaza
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
      if(![-1,1].every(u=>[-1,1].every(v=>dry(at(x+u*w/(nx*2),z+v*d/(nz*2))))))continue;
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
        }else if(j<4){
          building(at(x,z),16+1.7*random(),19+2*random(),8.6+random()*8,-.07);
          if(j===1)palm(at(x,z-12),8+4*random());
        }
      }
    }
    for(const x of [61,189,245]){
      const y=height(at(x,17));
      put(x,y+1.6,17,8,3,5,lightStone);
      put(x,y+1.67,14.38,6,1.56,.37,ink,2);
      put(x,y+3.28,16.7,9.4,.53,6.68,0xbb6647);
      put(x,y+3.7,17,7.5,.48,5.21,0xcc7954);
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
  // The OSM pack contains rectangles and bearings rather than full roof
  // shapes. Replace only the envelopes in our own area, preserving the
  // cadastral gaps. Avoid overlapping the individual landmark silhouettes.
  for(const [lon,lat,w,d,h,heading] of buildings){
    if(lon< -82.384||lon> -82.3445||lat<23.127||lat>23.1472)continue;
    const p=local([lon,lat]);
    if(!occupied(p[0]+pivot.x,p[1]+pivot.z)||!dry(p)||reserved(p,Math.min(w,d)*.5))continue;
    if(w<3||d<3||h<2)continue;
    building(p,w,d,h,(heading-90)*pi/180);
  }
  // Keep shell, roof and skyline extents synchronized. Drop the geometric
  // balcony rails in the distance, retain baked ones.
  surface(fronts,walls,7200);
  surface(blocks,walls,7200);
  surface(leaves,crownMaterial,7200);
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
      for(const {mesh} of meshes){
        mesh.removeFromParent();
        if(mesh.isInstancedMesh)mesh.dispose();else mesh.geometry.dispose();
      }
      for(const item of [map,walls,plain,lit,crownMaterial,cube,tube,foliage,trees])item?.dispose();
    }
  };
}
