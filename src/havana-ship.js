// Optional close-range finish for the simulated 200 m boxship in Havana.
// All colours, deck fittings and stowage are illustrative. The regular hull
// template is shared with traffic; never write to its buffers or paint.
const panels={
  top:[8,8,1008,192],side:[8,216,1008,192],
  doors:[8,424,228,240],front:[252,424,228,240],reefer:[496,424,228,240],
  windows:[740,424,272,240],plating:[8,680,1008,312],white:[10,1009,988,0]
};

// One mipmapped texture. Fluting is shaded in the atlas rather than drawn
// as thousands of coplanar strips, especially important at grazing angles.
function surface(T){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  function paint(l,x,y,w,h){
    ctx.fillStyle='rgb('+l+','+l+','+l+')';ctx.fillRect(x,y,w,h);
  }
  function panel(key,fn){
    const [x,y,w,h]=panels[key];
    ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    paint(234,0,0,w,h);
    fn(w,h);
    ctx.restore();
  }
  function edge(w,h){
    paint(75,0,0,w,3);paint(62,0,h-6,w,6);
    paint(95,0,0,4,h);paint(86,w-5,0,5,h);
    paint(250,4,3,w-8,3);paint(168,4,h-10,w-8,4);
    for(const x of [3,w-15])for(const y of [3,h-12]){
      paint(144,x,y,12,9);paint(48,x+3,y+2,6,5);
    }
  }
  function flute(x,y,w,h){
    const a=ctx.createLinearGradient(x,0,x+w,0);
    for(const [p,c] of [[0,178],[.12,125],[.23,153],[.54,182],[.72,248],[1,238]])
      a.addColorStop(p,'rgb('+c+','+c+','+c+')');
    ctx.fillStyle=a;ctx.fillRect(x,y,w,h);
  }
  paint(255,0,0,1024,1024);
  panel('top',(w,h)=>{
    paint(161,15,10,w-30,h-20);
    paint(241,17,12,w-34,h-24);
    for(let i=0;i<31;i++){
      const x=27+i*31;
      flute(x,21,20,h-42);
      paint(202,x,19,18,3);paint(247,x,170,19,2);
    }
    edge(w,h);
  });
  panel('side',(w,h)=>{
    for(let i=0;i<36;i++)flute(18+i*27,10,26,h-22);
    for(const x of [21,936]){
      paint(89,x,16,49,8);paint(148,x,18,48,2);paint(148,x,21,48,1);
    }
    edge(w,h);
  });
  panel('doors',(w,h)=>{
    for(const offset of [0,114]){
      paint(114,offset+6,9,102,214);
      paint(229,offset+10,13,94,207);
      for(let j=0;j<5;j++){
        const y=22+j*39;
        paint(151,offset+14,y,86,30);paint(113,offset+14,y,86,5);
        paint(246,offset+14,y+30,86,5);
      }
      for(const x of [offset+19,offset+89]){
        paint(61,x,10,10,218);paint(186,x,8,6,220);paint(248,x,8,2,220);
        for(const y of [24,105,177,202]){
          paint(68,x-4,y,14,6);paint(218,x-3,y,11,3);
        }
        paint(79,x===offset+19?x:x-31,165,34,6);
        paint(230,x===offset+19?x:x-31,164,34,3);
      }
      for(const y of [27,80,139,192])paint(134,offset?211:4,y,14,12);
    }
    paint(43,111,6,6,228);edge(w,h);
  });
  panel('front',(w,h)=>{
    for(let i=0;i<9;i++)flute(15+i*22,14,22,h-30);
    edge(w,h);
  });
  panel('reefer',(w,h)=>{
    paint(101,25,22,175,191);paint(189,32,29,162,177);
    for(const x of [43,128]){
      for(const [r,c] of [[33,65],[28,126],[24,60],[9,192]]){
        ctx.beginPath();ctx.arc(x+27,70,r,0,Math.PI*2);
        ctx.fillStyle='rgb('+c+','+c+','+c+')';ctx.fill();
      }
      for(let y=115;y<190;y+=8)paint(87,x-6,y,70,5);
    }
    edge(w,h);
  });
  panel('windows',(w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#515151');grad.addColorStop(.55,'#a9a9a9');
    grad.addColorStop(.65,'#727272');grad.addColorStop(1,'#363636');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    paint(24,0,0,w,14);paint(26,0,0,11,h);paint(25,w-11,0,11,h);
  });
  panel('plating',(w,h)=>{
    for(let y=2;y<h;y+=62){
      paint(202,0,y,w,3);paint(241,0,y+3,w,2);
      for(let x=y%4?8:125;x<w;x+=250)paint(212,x,y,3,62);
    }
    let seed=1228;
    for(let i=0;i<160;i++){
      seed=seed*16807%2147483647;
      paint(158+seed%65,seed%w,0,1+seed%4,8+seed%124);
    }
  });
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}

// Preserve the existing hull, accommodation, equipment and their normals.
// Replace only the thin container faces between the hatch coamings. More
// detail fits in the same draw call while removing the former strip overdraw.
function shipGeometry(T,source){
  const pos=[],rgb=[],nor=[],uv=[];
  const vectors=source.attributes.position.array,colours=source.attributes.color.array;
  const normal=source.attributes.normal.array;
  const bays=Array.from({length:12},(_,j)=>j<10?-73+j*12.85:77.45+12.88*(j-10));
  function cargo(x,y,z){
    if(y<10.615||y>24||Math.abs(x)>15)return false;
    const j=z<55?Math.round((z+73)/12.85):10+Math.round((z-77.45)/12.88);
    return Math.abs(z-bays[j])<6.13;
  }
  const whiteUV=[.5,.013];
  for(let i=0;i<vectors.length;i+=9){
    if(cargo(vectors[i],vectors[i+1],vectors[i+2])&&
       cargo(vectors[i+3],vectors[i+4],vectors[i+5])&&
       cargo(vectors[i+6],vectors[i+7],vectors[i+8]))continue;
    const shell=vectors[i+1]<9.3&&Math.abs(vectors[i])>=12;
    for(let j=i;j<i+9;j+=3){
      const x=vectors[j],y=vectors[j+1],z=vectors[j+2];
      pos.push(x,y,z);
      nor.push(normal[j],normal[j+1],normal[j+2]);
      const k=shell?.88+Math.max(0,y)*.017:1;
      rgb.push(colours[j]*k,colours[j+1]*k,colours[j+2]*k);
      if(shell)uv.push((12+(z+101)*4.95)/1024,1-(680+Math.max(1,Math.min(311,311-y*32)))/1024);
      else uv.push(...whiteUV);
    }
  }
  const c=new T.Color();
  const sub=(a,b)=>a.map((n,i)=>n-b[i]);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
  function face(color,a,b,d,e,panel='white',lo=1,hi=1){
    c.set(color);
    const n=unit(cross(sub(b,a),sub(e,a)));
    const [x,y,w,h]=panels[panel];
    const corner=(pt,k,u,v)=>{
      pos.push(...pt);nor.push(...n);
      rgb.push(c.r*k,c.g*k,c.b*k);
      if(panel==='white')uv.push(...whiteUV);
      else uv.push((x+w*u)/1024,1-(y+h*(1-v))/1024);
    };
    corner(a,lo,0,0);corner(b,lo,1,0);corner(d,hi,1,1);
    corner(a,lo,0,0);corner(d,hi,1,1);corner(e,hi,0,1);
  }
  // Closed rectangular metal sections, with a slightly darker underside.
  function beam(color,a,b,w,d=w){
    const ray=unit(sub(b,a)),s=unit(cross(ray,Math.abs(ray[1])>.96?[0,0,1]:[0,1,0]));
    const t=cross(s,ray);
    const ring=p=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>
      p.map((n,i)=>n+.5*(s[i]*u*w+t[i]*v*d)));
    const p=ring(a),q=ring(b);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      face(color,p[j],p[k],q[k],q[j],'white',.81);
    }
    face(color,...p);face(color,...q);
  }
  const sides=[-1,1];
  // Already rolled off to the matte hull palette (linear neutral < .32).
  const cream=0xe8e8de,boot=0x182f39,steel=0x82959c,rail=0xb6c5c2,glass=0x50829b;
  const tiers=[3,4,4,4,5,5,5,5,4,4,4,3];
  // Corrugations and door recesses in the mipmapped atlas darken the
  // underlying paint. Match the perceived brightness of the normal LOD.
  const cargoColours=[0xd96247,0xd77148,0x567b99,0x259ea2,0x3398be,0xdbc98a,
    0xe87445,0xd45242,0x3b80b3,0x3dad9b,0xb97a5c,0xe9b453,0x348bb2,0xd04239];
  let seed=103;
  const rnd=()=>((seed=seed*48271%2147483647)/2147483647);
  for(const [j,z] of bays.entries()){
    const count=j===0?10:12;
    const heights=Array.from({length:count},(_,i)=>{
      const shoulders=(i===0||i===count-1)&&j%3!==0;
      const step=(i===2||i===3)&&(j===8||j===9)||(i===8||i===9)&&j===5;
      return tiers[j]-Number(shoulders||step||rnd()<.083);
    });
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*2.49,lo=x-1.219,hi=x+1.219;
      for(let k=0;k<heights[i];k++){
        const y=10.62+2.641*k,h=y+2.591,top=k===heights[i]-1;
        // A few short pairs share one long cell. Isolated refrigerated
        // boxes are recognisable by their fan grilles, not a brand.
        const pair=(j===3||j===7||j===10)&&i%4<2;
        const load=rnd(),reefer=load<.112;
        const tint=()=>cargoColours[Math.floor(rnd()*cargoColours.length)];
        const primary=reefer?0xe8ece4:tint();
        const shade=.87+.21*rnd(),ends=pair?[-6.096,0,6.096]:[-6.096,6.096];
        for(let m=1;m<ends.length;m++){
          const f=z+ends[m-1]+.022,b=z+ends[m]-.022;
          const color=m===1?primary:tint();
          if(top){
            const dim=heights[i-1]>heights[i]?.76:1,bright=heights[i+1]>heights[i]?.8:1;
            face(color,[lo,h,f],[lo,h,b],[hi,h,b],[hi,h,f],'top',dim*shade,bright*shade);
          }
          for(const s of sides){
            if((heights[i+s]||0)<=k){
              const a=x+s*1.219,u=s<0?f:b,v=s<0?b:f;
              face(color,[a,y,u],[a,y,v],[a,h,v],[a,h,u],'side',shade*.85,shade);
            }
            if((s===1&&m<ends.length-1)||(s===-1&&m>1))continue;
            const u=s>0?lo:hi,v=s>0?hi:lo,at=s>0?b:f;
            face(color,[u,y,at],[v,y,at],[v,h,at],[u,h,at],
              s>0?'doors':reefer?'reefer':'front',.76*shade,shade);
            // Exposed door rods, catches and small safety plates. Leave
            // the other locking hardware to the mipmapped door texture.
            if(s<0||(!top&&j!==9&&j!==11&&i!==0&&i!==count-1))continue;
            for(const off of [-.99,-.27,.27,.99]){
              const a=x+off;
              face(rail,[a-.022,y+.08,b+.042],[a+.022,y+.08,b+.042],
                [a+.022,h-.08,b+.042],[a-.022,h-.08,b+.042]);
            }
            const card=(u,v,w,d,col)=>face(col,[u,v,b+.048],[u+w,v,b+.048],
              [u+w,v+d,b+.048],[u,v+d,b+.048]);
            card(x+.44,y+1.83,.37,.35,cream);card(x+.44,y+1.65,.18,.11,0xcc9445);
            card(x-.78,y+.95,.22,.22,rnd()<.38?0xbc9741:steel);
          }
        }
      }
    }
  }
  function aftPanel(x,y,z,w,h,color,tile='white'){
    face(color,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],
      [x+w/2,y+h/2,z],[x-w/2,y+h/2,z],tile,.74);
  }
  // Aft accommodation galleries, wing braces and open catwalks. The
  // forward edge stays abaft the bridge eye even when panning athwartships.
  for(const s of sides){
    for(let floor=0;floor<6;floor++){
      const y=10.05+3.04*floor;
      beam(steel,[s*.3,y,69.34],[9.95*s,y,69.34],.87,.17);
      for(const lift of [.55,1.04])
        beam(rail,[s*.32,y+lift,69.72],[s*10,y+lift,69.72],.053);
      for(let x=.36;x<10;x+=2.4)
        beam(cream,[s*x,y,69.72],[s*x,y+1.08,69.72],.071);
      for(let x=1.35;x<5.7;x+=1.52)
        aftPanel(s*x,y+1.27,68.811,.93,1.04,glass,'windows');
      aftPanel(8.72*s,y+1.19,68.819,.91,2.12,steel);
      aftPanel(8.72*s,y+1.51,68.834,.52,.43,boot);
      for(const dz of [55.73,68.53])beam(rail,[10.24*s,y,dz],[10.24*s,y+2.9,dz],.19);
    }
    for(const z of [56.85,64.14]){
      beam(cream,[9.8*s,22.6,z],[15.35*s,27.5,z],.25);
      beam(steel,[11.9*s,24.5,z],[12.1*s,27.5,z],.19);
    }
    for(let x=4.3;x<14.8;x+=1.61)
      aftPanel(s*x,29.85,65.56,1.45,1.77,glass,'windows');
    beam(steel,[4.4*s,31.8,64.82],[14.58*s,31.8,64.82],.42,.24);
    beam(cream,[4.4*s,32.72,64.82],[14.58*s,32.72,64.82],.079);
    for(let x=4.4;x<14.8;x+=2.51)beam(cream,[s*x,31.7,64.82],[s*x,32.77,64.82],.083);
    beam(cream,[14.41*s,31.74,57.4],[14.41*s,31.74,64.9],.29,.22);
    beam(rail,[14.41*s,32.7,57.4],[14.41*s,32.7,64.9],.079);
    for(let z=57.4;z<65;z+=2.45)beam(cream,[14.41*s,31.7,z],[14.41*s,32.7,z],.081);
    // Exhaust guards, twin dark stack lips and ventilation grilles.
    beam(boot,[1.51*s,37.37,68],[1.51*s,37.68,68],2.05,2.03);
    beam(steel,[s*2.71,28,70.3],[s*2.39,36.35,70.43],.19);
    for(let i=0;i<6;i++)aftPanel(1.4*s,28.18+i*.38,70.33,2.11,.218,boot);
    for(let i=0;i<4;i++){
      const y=31.95+i*.76;
      beam(cream,[s*(3.84-.093*i),y,66.48],[s*(3.84-.093*i),y,69.47],.075);
    }
    // Antennas and the two spreaders supporting the radar tree.
    beam(cream,[s*10.53,31.71,61.12],[s*10.53,38.53,61.12],.113);
    beam(steel,[s*10.53,38.53,61.12],[s*10.53,40.04,61.12],.062);
    beam(steel,[s*10.53,36.6,61.12],[s*7.1,31.73,61.12],.051);
    beam(cream,[s*4.36,31.73,60.1],[0,37.51,60.1],.18);
    beam(cream,[s*2.08,37.5,60.1],[0,40.7,60.1],.129);
    beam(cream,[s*1.48,40.79,60.1],[s*1.48,42.35,60.1],.091);
    // Foremast crosstrees and guys, mooring drums, weather deck piping.
    beam(cream,[0,23.94,-91],[s*2.68,23.94,-91],.12);
    beam(rail,[s*2.59,23.94,-91],[0,25.51,-91],.073);
    beam(rail,[0,24.7,-91],[s*6.8,11.7,-88.3],.064);
    for(const z of [-87,-84,94,98]){
      const y=z<0?11.62:9.42;
      for(const x of [7.71,8.54])beam(boot,[x*s,y,z],[x*s,y+.79,z],.58);
      beam(steel,[7.2*s,y,z],[9.02*s,y,z],1.08,.21);
    }
    beam(rail,[s*15.46,9.57,-57],[s*15.46,9.57,79],.18);
    beam(rail,[s*15.58,9.97,-57],[s*15.58,9.97,79],.11);
    for(let j=0;j<11;j++){
      const z=-61+j*12.85;
      // Fairleads inset in the dark strip below the gunwale.
      const x=16.026*s;
      face(boot,[x,7.64,z-.82],[x,7.64,z+.82],[x,8.13,z+.82],[x,8.13,z-.82]);
    }
    for(const z of [57.35,65.96]){
      beam(0xc6a461,[s*12.61,9.45,z],[s*12.61,13.42,z],.4);
      beam(0xc6a461,[s*12.6,13.42,z],[s*14.47,13.42,z],.43);
    }
    for(const z of [61.4,66.7]){
      beam(boot,[s*11.7,16.3,z],[s*13.66,18.28,z],.145);
      beam(cream,[s*10.27,20.08,z],[s*13.12,20.08,z],.17);
    }
    // Aft bollard pockets and transom band, no names or identifiers.
    for(let i=0;i<3;i++)aftPanel(s*(4.4+3*i),7.52,99.27,1.52,.71,boot);
    beam(steel,[0,10.33,99.69],[13.1*s,10.33,99.69],.082);
  }
  beam(cream,[0,23.82,-91],[0,27.09,-91],.22);
  beam(steel,[0,26.91,-91],[0,27.47,-91],.39);
  beam(rail,[-12.29,9.4,97.66],[12.29,9.4,97.66],.42,.31);
  const g=new T.BufferGeometry();
  for(const [key,buffer,n] of [['position',pos,3],['color',rgb,3],['normal',nor,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(buffer,n));
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

// This layer owns only its close geometry, one atlas and one cloned paint.
// Keep the standard low-cost template available for charts and distant views.
export function havanaShip({T,hull,scene,sim}){
  let mesh,base,original,detailed,material;
  function restore(){
    if(!mesh)return;
    if(mesh.geometry===detailed)mesh.geometry=base;
    if(mesh.material===material)mesh.material=original;
    delete mesh.userData.havanaBase;
  }
  function dispose(){
    restore();
    detailed?.dispose();material?.map?.dispose();material?.dispose();
    mesh=base=original=detailed=material=null;
  }
  return {
    update(pos,low,plan){
      const spec=sim.own.spec;
      if(plan||low||sim.mode!=='havana'||spec.model!=='container'||spec.length!==200||spec.beam!==32){
        restore();return;
      }
      let boat=typeof hull==='function'?hull():hull;
      if(!boat?.visible||(!boat.parent&&scene))boat=scene?.children.find(o=>o.visible&&o.userData.appearance==='container'&&
        Math.hypot(o.position.x-sim.own.x,o.position.z-sim.own.z)<2);
      const body=boat?.children[0];
      // The main fleet stream has already loaded the Blender cargo hull.
      // It is indexed; the older non-indexed UV overlay cannot be applied.
      // Release just our procedural fallback and leave the fleet mesh intact.
      if(boat?.userData.fleetReady){if(mesh)dispose();return;}
      if(!body||Math.hypot(pos.x-boat.position.x,pos.z-boat.position.z,pos.y||0)>1250){
        restore();return;
      }
      if(body!==mesh){
        dispose();
        mesh=body;base=mesh.geometry;original=mesh.material;
        detailed=shipGeometry(T,base);
        material=original.clone();
        material.map=surface(T);
        material.onBeforeCompile=original.onBeforeCompile;
        material.customProgramCacheKey=original.customProgramCacheKey;
      }
      mesh.userData.havanaBase=base;
      mesh.geometry=detailed;
      mesh.material=material;
    },
    dispose
  };
}

