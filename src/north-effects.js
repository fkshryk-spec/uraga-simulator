import {rad,kt,clamp} from './north-voyage.js';
const rand=(a,b)=>{const n=Math.sin(a*12.98+b*78.23)*43758.545;return n-Math.floor(n);};
// Independent ridges, blue fracture faces and sloping tops. The lattice stays
// in travelled metres so the ship can actually pass a patch of ice.
export function floes(T,scene,water,iceForms){
  const dummy=new T.Object3D(),c=new T.Color(),fields=[];
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const off={value:new T.Vector2()},cover={value:0},mantle={value:0};
  // Long pack, melt pools and hairline cracks all use drift-relative metres.
  // Beyond the near field, blend into the sea shader to avoid coplanar ice.
  const noise=`
    uniform vec2 packOffset;
    uniform float iceCover,mantle;
    float polarRandom(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1337,.3171,.1137));v+=dot(v,v.yzx+19.19);
      return fract((v.x+v.y)*v.z);
    }
    float driftNoise(vec2 p){
      vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(polarRandom(q),polarRandom(q+vec2(1,0)),f.x),
                 mix(polarRandom(q+vec2(0,1)),polarRandom(q+1.),f.x),f.y);
    }\n`;
  const shared={packOffset:off,iceCover:cover,mantle};
  Object.assign(water.material.uniforms,shared);
  water.material.fragmentShader=noise+water.material.fragmentShader.replace('float air=d/(1.+cameraPosition.y*.00135);',`
    if(iceCover>.001){
      vec2 p=wp.xz+packOffset;
      float patches=driftNoise(p*.0021)*.51+driftNoise(p*.0064)*.31+driftNoise(p*.021)*.18;
      float iceMix=smoothstep(640.,1700.,length(wp.xz))*smoothstep(.84-iceCover*.69,.93-iceCover*.69,patches);
      vec3 floe=mix(vec3(.55,.73,.81),vec3(.87,.92,.96),patches)*(.18+.82*daylight);
      col=mix(col,floe,iceMix*(1.-.18*overcast));
    }
    float air=d/(1.+cameraPosition.y*.00135);`);
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared);
    shader.vertexShader='varying vec3 packPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npackPosition=(instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=noise+'varying vec3 packPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=packPosition.xz+packOffset;
      float mottling=driftNoise(p*.13)*.56+driftNoise(p*.34)*.31+driftNoise(p*1.6)*.13;
      float seam=abs(driftNoise(p*.043)+mottling*.11-.55);
      float cracks=1.-smoothstep(0.,.022,seam);
      float pool=smoothstep(.59,.80,mottling);
      float wet=clamp(.09+.56*cracks+pool*.75,0.,1.)*(1.-mantle*.8);
      diffuseColor.rgb*=mix(vec3(.89+.15*mottling),vec3(.23,.53,.7),wet);
    `);
  };
  const variants=7;
  for(let j=0;j<variants;j++){
    const model=iceForms?.meshes['Floe'+j];
    const g=model??fallback(j);
    const mesh=new T.InstancedMesh(g,material,950);
    mesh.frustumCulled=false;mesh.count=0;mesh.receiveShadow=true;
    scene.add(mesh);fields.push(mesh);
  }
  function fallback(j){
    const pos=[],col=[],indices=[],n=14+j*2;
    for(let k=0;k<3;k++)for(let i=0;i<n;i++){
      const a=(i+rand(j,i)*.54)*Math.PI*2/n,r=(.56+rand(i,j+1)*.36+.16*Math.abs(Math.cos(a*3+j)))*[1.03,1,.93][k];
      pos.push(r*Math.cos(a),k===0?-1:k===1?.17+rand(i,j)*.19:.42+rand(j,i)*.18,r*Math.sin(a));
      col.push(...[[.11,.38,.48],[.48,.75,.86],[.88,.94,.98]][k]);
      if(k<2){
        const f=k*n+i,b=k*n+(i+1)%n;
        indices.push(f,f+n,b,b,f+n,b+n);
      }
    }
    pos.push(.2,j===6?2.1:.55,0);col.push(.99,1,1);
    for(let i=0;i<n;i++)indices.push(3*n,2*n+(i+1)%n,2*n+i);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setIndex(indices);g.computeVertexNormals();
    return g;
  }
  let last=0,dx=0,dz=0;
  function draw(s,ice,time,detail=0){
    for(const mesh of fields)mesh.count=0;
    cover.value=ice?.conc*.1||0;mantle.value=clamp((ice?.snow||0)*2,0,1);
    if(!ice||ice.conc<.06)return;
    const elapsed=s.elapsed-last;last=s.elapsed;
    dx+=ice.driftKt*kt*Math.sin(ice.driftDir*rad)*elapsed;
    dz-=ice.driftKt*kt*Math.cos(ice.driftDir*rad)*elapsed;
    const ax=s.driftX-dx,az=s.driftZ-dz;
    off.value.set(ax,az);
    const cos=Math.cos(s.heading*rad),sin=Math.sin(s.heading*rad);
    const lead=Math.max(0,...ice.ships.map(v=>v.offset)),bow=s.ship.length*.5;
    const open=ice.channelWidth??31;
    function put(j,x,z,r,h,aspect,angle,lift,tint){
      const mesh=fields[j];if(mesh.count>=mesh.instanceMatrix.count)return;
      dummy.position.set(x,lift,z);dummy.rotation.set(0,angle,0);dummy.scale.set(r,h,aspect*r);dummy.updateMatrix();
      const k=mesh.count++;mesh.setMatrixAt(k,dummy.matrix);
      mesh.setColorAt(k,c.setRGB(tint,tint+.04,1));
    }
    for(const [pitch,lvl,outer,inner] of [[46,0,25,0],[145,1,11,1070]]){
      const x0=Math.round(ax/pitch),z0=Math.round(az/pitch);
      for(let a=x0-outer;a<=x0+outer;a++)for(let b=z0-outer;b<=z0+outer;b++){
        const n=rand(a+8,b+7),l=rand(a+9,b+11);
        let x=(a+.80*(l-.5))*pitch-ax,z=(b+.85*(rand(b+4,a-3)-.5))*pitch-az;
        if(Math.max(Math.abs(x),Math.abs(z))<inner)continue;
        const leadMask=Math.abs(Math.sin(a*.153+b*.084+Math.sin(b*.29)*.37));
        const pool=Math.sin(a*.24)*Math.cos(b*.28);
        if((leadMask<.085||pool>.925)&&!ice.fast)continue;
        if(n>.30+.092*ice.conc+.25*pool)continue;
        const scale=(.23+.54*Math.sqrt(ice.conc*.1))*(ice.size??1);
        let r=pitch*scale*(.43+.73*l+.14*ice.pressure+.26*pool);
        let side=x*cos+z*sin,ahead=x*sin-z*cos,lift=.014;
        const reach=lead+bow+2*r;
        if(ahead<reach){
          const f=clamp((reach-ahead)/(2*r+bow*.35),0,1);
          const trail=clamp(1+Math.min(0,ahead+bow)/(450+open*34),0,1);
          const edge=(Math.max(open,s.ship.beam)*.58+r*.9)*f*trail;
          const bump=Math.max(0,edge-Math.abs(side));
          if(bump>0){
            const sign=side<0?-1:1;
            x+=sign*bump*cos;z+=sign*bump*sin;
            lift-=Math.min(.36,bump*.036);r*=1-.46*f;
          }
        }
        const ridge=ice.ridge&&pool>.52;
        const j=ridge?6:Math.floor(rand(a+22,b+1)*6);
        const tint=.80+.14*n+Math.min(.14,ice.snow*.55)-(ice.old>.25&&l>.85?.15:0);
        put(j,x,z,r,(.33+ice.thickness*.64)*(ridge?1.9:1),.49+.78*n,l*6,lift+.042*Math.sin(time+a)+.05*l,tint);
        if(!lvl&&Math.abs(side)>bow*.20&&Math.hypot(x,z)<[760,640,470,280][detail]){
          const dir=(a+b)*3.47;
          for(let k=0;k<(detail>1?4-detail:3);k++){
            const u=dir+k*.38;
            put((j+k)%6,x+r*1.1*Math.cos(u),z+r*Math.sin(u),Math.min(8,(.07+n*.19)*r),
              .23+.12*l,.54+l*.48,l*2+k,.025,.92);
          }
        }
      }
    }
    for(const mesh of fields){
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  return draw;
}
export function weatherGlass(canvas){
  const g=canvas.getContext('2d');
  let wipe=true,had=false;
  function draw(s,w,bridge,t,detail=0){
    const rain=['雨','凍雨','みぞれ'].includes(w.kind),ground=w.kind==='地吹雪',storm=w.kind==='吹雪';
    const snow=ground||storm||w.kind==='降雪';
    const glass=bridge&&(rain||snow||s.icing>.1);
    const spray=w.wave>1.2&&s.speed>3&&bridge;
    if(!rain&&!snow&&!glass&&!spray){if(had)g.clearRect(0,0,canvas.width,canvas.height);had=false;return;}
    had=true;
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;}
    g.clearRect(0,0,W,H);
    const flow=(w.windDir-s.heading)*rad;
    const vx=-Math.sin(flow)*w.windMS*15,vy=ground?12:rain?420:80;
    const density=[1,.93,.68,.4][detail];
    const n=(storm?830:ground?560:340)*(s.lightSnow?.35:1)*density*Math.min(1.7,W/1150);
    if(rain||snow){
      g.strokeStyle=rain?'#e2f2ff7a':'#f8ffffbf';
      for(let k=0;k<3;k++){
        const speed=.5+k*.4;g.lineWidth=(rain?.55:1.2)*speed;g.beginPath();
        for(let j=k;j<n;j+=3){
          const x=((rand(j,31)*W+t*vx*speed+20*Math.cos(t+j))%W+W)%W;
          const height=ground?H*.28:H;
          const y=(ground?.46*H:0)+(rand(8,j)*height+t*vy*speed)%height;
          g.moveTo(x,y);g.lineTo(x+vx*.009*speed,y+(rain?11:2)*speed);
        }
        g.stroke();
      }
    }
    if(spray){
      const surge=Math.max(0,Math.sin(t*6.28/w.period))**6;
      g.fillStyle='#ffffff96';
      for(let i=0;i<130*surge*density;i++)g.fillRect(W*(.5+(rand(i,33)-.5)*.78),H*(.77-rand(9,i)*.36*surge),2,3);
    }
    if(!glass)return;
    const frost=clamp(s.icing+(w.temp<1?.28:.10),.08,.8);
    const x=W*.5,y=H*.99,r=H*.88;
    g.save();
    const fog=g.createRadialGradient(x,H/2,H*.22,x,H/2,W*.61);
    fog.addColorStop(0,'#cee3e800');fog.addColorStop(1,'rgba(220,240,250,'+frost+')');
    g.fillStyle=fog;g.fillRect(0,0,W,H);
    if(wipe){
      g.globalCompositeOperation='destination-out';g.fillStyle='#000000b0';
      g.beginPath();g.moveTo(x,y);g.arc(x,y,r,-2.63,-.51);g.fill();g.globalCompositeOperation='source-over';
    }
    const a=-1.57+(wipe?1.04*Math.sin(t*2.8):1.04);
    g.translate(x,y);g.rotate(a);g.strokeStyle='#203340';g.lineWidth=4;g.beginPath();
    g.moveTo(0,0);g.lineTo(r*.7,0);g.stroke();g.lineWidth=7;g.beginPath();g.moveTo(r*.34,4);g.lineTo(r,4);g.stroke();
    g.restore();
  }
  return {draw,wiper:()=>wipe=!wipe};
}
