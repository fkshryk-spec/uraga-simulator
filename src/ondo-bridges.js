import * as T from 'three';
import {installLandmark} from './landmark-model.js';
import {portForm} from './pier-parts.js';
import {pierLedges} from './equipment-points.js';

// Northbound, local -X is Ondo (Kurahashi), +X Kegoya, +Z the southern entrance.
// Hiroshima Prefecture: https://www.pref.hiroshima.lg.jp/uploaded/attachment/462370.pdf
// §§3, 4.2, 4.3, 4.6, 9. Second bridge elevation and section:
// https://www.cgr.mlit.go.jp/ctc/pdf-document-years/2011/hiroshima_3-1.pdf#page=2
// https://www.jasbc.or.jp/images/imageparts/title/release/ppt/2013/H25_04.pdf#page=1
// Member details, bracing, approach grades and the upper bridge's arch curve
// are artwork. Only the documented dimensions are suitable for the notes.
// None of the geometry is a navigational surface or a vessel-clearance test.
const sides=[-1,1];
const red=0xe13d23, lip=0xf05731, deep=0x912d23, shade=0x6c2f29, rail=0xc2c8bd;
const cement=0xb6b4a9, pier=0x96988f, stone=0x6b716d, asphalt=0x51565a;

// Static local meshes. Opaque solids and connected sections instead of lines,
// decals on coincident polygons or view-dependent switches in detail.
function kit(root,material){
  const boxes=[],segments=[],positions=[],colors=[],indices=[];
  const up=new T.Vector3(0,1,0),m=new T.Object3D(),color=new T.Color();
  function put(list,c){
    m.updateMatrix();
    list.push([m.matrix.clone(),c]);
  }
  function box(x,y,z,w,h,d,c){
    m.position.set(x,y,z);m.quaternion.identity();m.scale.set(w,h,d);
    put(boxes,c);
  }
  function beam(a,b,w,d,c,round=false){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    m.position.lerpVectors(p,q,.5);
    const axis=q.sub(p);
    m.scale.set(w,axis.length(),d);
    m.quaternion.setFromUnitVectors(up,axis.normalize());
    put(round?segments:boxes,c);
  }
  // Connect consecutive rectangular sections. Each edge has its own flat
  // normal across the section, shared normals along the curve.
  function sweep(rings,paints){
    for(let j=0;j<4;j++){
      color.set(paints[j]);
      for(let i=0;i<rings.length;i++){
        const k=positions.length/3;
        positions.push(...rings[i][j],...rings[i][(j+1)%4]);
        colors.push(color.r,color.g,color.b,color.r,color.g,color.b);
        if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
      }
    }
  }
  function finish(){
    function batch(rows,geometry,name){
      const mesh=new T.InstancedMesh(geometry,material,rows.length);
      mesh.name=root.name+'・'+name;
      rows.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(c));});
      mesh.computeBoundingSphere();root.add(mesh);
    }
    batch(boxes,new T.BoxGeometry(),'桁・横構・橋脚');
    if(segments.length)batch(segments,new T.CylinderGeometry(.5,.5,1,6,1,true),'斜吊材');
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:7,side:T.DoubleSide}));
    mesh.name=root.name+'・曲線部';root.add(mesh);
  }
  return {box,beam,sweep,finish};
}

// The old bridge carries this painted legend in Kure's photograph:
// https://www.city.kure.lg.jp/uploaded/attachment/19761.pdf#page=2
// Use the front of a solid segment of the web, not a second coplanar quad.
function legend(root,y,z,sign){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d43620';ctx.fillRect(0,0,1024,128);
  ctx.fillStyle='#fff6da';ctx.font='bold 94px "Yu Gothic",Meiryo,sans-serif';
  // Leave the centre light clear even in the steep upward view under the span.
  ctx.textAlign='right';ctx.textBaseline='middle';
  ctx.fillText('満潮時桁下',451,60,425);
  ctx.textAlign='left';ctx.fillText('23.50M',573,60,425);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const face=new T.Mesh(new T.PlaneGeometry(15.8,1.98),
    new T.MeshLambertMaterial({map,polygonOffset:true,polygonOffsetUnits:-1}));
  face.position.set(0,y,z);face.rotation.y=sign<0?Math.PI:0;
  if(typeof ONDO_GLB!=='undefined')installLandmark(root,ONDO_GLB,[{key:'Legend',mesh:face,prep:g=>{
    const p=g.attributes.position,uv=[];
    for(let i=0;i<p.count;i++)uv.push(.5+p.getX(i)/15.8,.5+p.getY(i)/1.98);
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }}]);
  face.name='音戸大橋・桁下表示';root.add(face);
}

// Static white centre-light model only. No invented lateral colours,
// flash patterns or overlaid luminous sprites. JCG guide, bridge lights:
// https://www.kaiho.mlit.go.jp/ope/ope/apply/211101_guideline.pdf#page=12
function lantern(root,box,z,y,s){
  box(0,y,z,.92,.71,.42,0x323a3b);
  box(0,y+.4,z+s*.05,1.05,.1,.62,stone);
  if(!root)return;
  const lens=new T.Mesh(portForm(T,'Globe',.26,.26,.26),
    new T.MeshBasicMaterial({color:0xfffcee}));
  lens.name=root.name+'・中央灯';lens.position.set(0,y,z+s*.24);lens.scale.z=.48;root.add(lens);
}

function deck(root,k,base,big){
  const {box,beam}=k;
  const a=big?146:58,half=big?13.1:3.42,web=big?9.5:3.27;
  const top=base+(big?3.72:1.42),t=big ? .46 : .26;
  const count=big?32:20,step=2*a/count;
  box(0,top-t/2,0,2*a,t,big?half*2:6.25,asphalt);
  box(0,top+.032,0,2*a,.065,big ? .42 : .13,0xe4cf9a);
  if(big)box(0,top+.36,0,2*a,.58,.48,cement);
  for(const s of sides){
    const z=s*web;
    // Longitudinal built-up girders. The lower flange is at chart height.
    const h=big?3.15:1.98;
    box(0,base+.095,z,2*a,.19,big?1.55:.58,red);
    box(0,base+.23+h,z,2*a,.18,big?1.34:.54,lip);
    if(!big&&(root===null||typeof document!=='undefined')){
      for(const j of sides)box(j*(a+7.9)/2,base+1.18,z,a-7.9,1.98,.33,red);
      box(0,base+1.18,z-s*.12,15.8,1.98,.24,deep);
      if(root)legend(root,base+1.18,z+s*.165,s);
    }else box(0,base+.19+h/2,z,a*2,h,big ? .77 : .33,red);
    // Narrow secondary stringers remain visible between the cross beams.
    for(const offset of big?[1.48,4.8,7.54]:[1.21]){
      const d=big?1.08:.5;
      box(0,top-t-d/2,s*offset,2*a,d,.22,deep);
      box(0,top-t-d-.055,s*offset,2*a,.11,.42,0xb3412a);
    }
    if(big){
      box(0,top+.12,s*11.63,2*a,.24,2.94,cement);
      box(0,top-.77,s*12.8,2*a,.62,.47,red);
      for(const y of [.64,1.27])box(0,top+y,s*12.97,2*a,.122,.14,rail);
      for(let i=0;i<=count*3;i++)box(-a+i*step/3,top+.72,s*12.97,.118,1.04,.12,stone);
      for(let j=0;j<39;j++)box(-139+j*7.25,top+.04,s*4,.99,.08,.16,rail);
    }else{
      // Steel brackets for the two side lights. Their actual indications
      // are deliberately left out pending confirmation of the local order.
      for(const j of sides)box(j*30,base+.46,z+s*.45,.87,.67,.45,0x393e3c);
    }
    lantern(root,box,s*(half+.32),base+(big?2.87:.46),s);
    if(big)box(0,base+2.86,s*(half-.13),1.17,1.08,.56,deep);
  }
  const floor=big?base+.63:base+.47;
  for(let i=0;i<=count;i++){
    const x=-a+step*i;
    box(x,(floor+top-t)/2,0,big ? .35 : .21,top-t-floor,web*2,deep);
    box(x,floor-.08,0,big ? .72 : .39,.16,web*2,0xcd472e);
    for(const s of sides){
      if(big||Math.abs(x)>8)box(x,(top+base)/2,s*web,.18,top-base-.22,big?1.08:.48,lip);
      if(big)beam([x,base+.39,s*9.64],[x,top-.56,s*12.72],.35,.33,red);
      if(i>=count)continue;
      const w=big ? .23 : .115;
      const y=base+(s>0?.29:.13);
      beam([x,y,s*(web-.2)],[x+step,y,-s*(web-.2)],w,w,0xab402b);
    }
  }
  return top;
}

function arch(k,base,big){
  const {sweep,box,beam}=k;
  const end=big?140:57.44,offset=big?9.5:3.27;
  const foot=big?base-31.5:base+1.82;
  // On the newer bridge the drawn profile is visual only, not a published rise.
  const rise=big?65:17;
  const y=x=>foot+rise*(1-(x/end)**2);
  const width=big?1.8:.46,thick=big?2.65:.45;
  const outer=big?93:46,panels=big?12:16,pitch=2*outer/panels;
  for(const s of sides){
    const z=s*offset,sections=[];
    for(let i=0;i<=80;i++){
      const x=end*(i/40-1),h=y(x),w=width/2,r=thick/2;
      sections.push([[x,h-r,z-w],[x,h+r,z-w],[x,h+r,z+w],[x,h-r,z+w]]);
    }
    sweep(sections,[red,lip,red,deep]);
    if(big){
      // Two separated planes of diagonal tension members per rib.
      for(let i=0;i<=panels;i++){
        const x=i*pitch-outer;
        for(const j of sides){
          const u=x+j*pitch*.86;
          if(Math.abs(u)>outer)continue;
          const a=z+j*.28;
          beam([x,base+3.24,a],[u,y(u)-.42,a],.32,.32,0xbe5d42,true);
          box(x,base+3.76,a,.87,1.3,.4,red);
          box(u,y(u)-1.32,a,.81,1.19,.48,deep);
        }
      }
      for(const j of sides){
        for(const x of [111,126,140]){
          const h=y(x);
          box(j*x,(base+h)/2,z,1.46,base-h,1.48,red);
          box(j*x,base-.64,z,1.96,1.28,1.9,deep);
        }
      }
    }else{
      for(let i=0;i<=panels;i++){
        const x=i*pitch-outer,top=y(x),bottom=base+2.22;
        box(x,(bottom+top)/2,z,.255,top-bottom,.35,red);
        box(x,top-.34,z,.36,.66,.45,red);
        box(x,bottom+.24,z,.48,.72,.44,deep);
      }
    }
  }
  // Sway frames and overhead lateral bracing stop clear of the roadway.
  const w=big ? .78 : .26,pan=big?72:40.25,div=big?8:10;
  for(let i=0;i<=div;i++){
    const x=pan*(2*i/div-1);
    box(x,y(x),0,w,w,offset*2,red);
    if(i===div)continue;
    const u=x+2*pan/div;
    for(const s of sides){
      const lift=w*s*.24;
      beam([x,y(x)+lift,s*offset],[u,y(u)+lift,-s*offset],.42*w,.42*w,red);
    }
  }
}

function piers(k,base,big){
  const {box,beam}=k;
  for(const s of sides){
    const x=s*(big?140:57.44),b=big?base-32:base;
    const h=big?6.3:3.45,d=big?25:9.3;
    box(x,b/2-2.7,0,h,b+2.6,d,pier);
    box(x,b-1.09,0,h+.9,.62,d+.61,cement);
    box(x,b-.47,0,h+.3,.61,d-.16,stone);
    if(big){
      for(const n of sides){
        box(x,b+.42,n*9.5,4.92,1.75,4.88,deep);
        beam([x,b+1,n*9.5],[x-s*4,b+4.15,n*9.5],3.7,3.12,red);
      }
    }else{
      for(const n of sides)box(x,b-.09,n*3.27,1.13,.33,1.04,shade);
      box(x,.4,0,h+.91,3.6,d+.92,stone);
      box(x,2.33,0,h+1.03,.32,d+1.07,cement);
      for(const n of sides)box(x,b*.5,n*(d/2+.04),.91,b-4.64,.12,0x858981);
    }
  }
}

function approaches(k,y,big){
  const {box}=k;
  for(const s of sides){
    const length=big?(s<0?74:126):(s<0?36:20);
    const count=big?(s<0?2:3):1;
    const start=big?146:58,half=big?13.1:3.42,center=s*(start+length*.5);
    const depth=big?2.6:(s<0?1.8:1.3);
    box(center,y-.26,0,length,.52,2*half,asphalt);
    for(const n of sides){
      box(center,y-.52-depth/2,n*half*.79,length,depth,big?3.2:.58,big?pier:deep);
      box(center,y-.45,n*(half-.13),length,.46,.58,big?cement:red);
      box(center,y+.46,n*(half-.15),length,.93,.29,big?cement:red);
    }
    for(let i=big?0:1;i<=count;i++){
      if(!big&&s<0)continue;
      const x=s*(start+i*length/count),h=y-depth-.52;
      box(x,h-.93,0,big?4:3,1.87,half*1.89,cement);
      box(x,(h-5)/2,0,big?3.4:2.62,h+1.3,half*(big?1.17:1.6),pier);
    }
  }
}

// Road ribbons with continuous cross sections, not overlapping tangent
// rectangles. Z16 GSI optimal_bvmap-v1, tile 56895/26136, RdCL.
function loops(k,deck){
  const {box,sweep}=k;
  function surface(sample,count,r){
    const path=Array.from({length:count+1},(_,i)=>sample(i/count));
    const strips=[
      [-r,r,-.81,0,[cement,asphalt,cement,pier]],
      [-r,-r+.28,0,.87,[red,lip,red,deep]],
      [r-.28,r,0,.87,[red,lip,red,deep]]
    ];
    for(const [l,u,a,b,paint] of strips){
      sweep(path.map(([x,y,z],i)=>{
        const p=path[Math.max(0,i-1)],q=path[Math.min(count,i+1)];
        const dx=q[0]-p[0],dz=q[2]-p[2],len=Math.hypot(dx,dz);
        const point=(off,h)=>[x+off*dz/len,y+h,z-off*dx/len];
        return [point(l,a),point(l,b),point(u,b),point(u,a)];
      }),paint);
    }
  }
  // 24 m centreline radius, two tiers of twelve portal frames.
  const ramp=t=>[-94-24*Math.sin(t),deck-24*.057*t,-24+24*Math.cos(t)];
  surface(t=>ramp(t*5*Math.PI),180,4.75);
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6,[x,y,z]=ramp(t),dx=-Math.sin(t),dz=Math.cos(t);
    for(const s of sides)box(x+s*4*dx,(y-3)/2,z+s*4*dz,1.04,y+1.48,1.02,pier);
    for(const angle of [t,t+Math.PI*2]){
      const h=ramp(angle)[1]-1.21;
      k.beam([x-4.8*dx,h,z-4.8*dz],[x+4.8*dx,h,z+4.8*dz],1.12,.96,cement);
    }
  }
  // The Kegoya approach curves back on itself against the hillside.
  const points=[[78,0],[97,0],[111,-4],[122,-13],[128,-24],[128,-38],[123,-51],
    [113,-60],[100,-65],[84,-64],[69,-59],[60,-51],[57,-40],[60,-30],
    [68,-23],[80,-19],[97,-17],[108,-20],[111,-29],[106,-39],[96,-42],
    [81,-40],[69,-43],[63,-51],[65,-62],[77,-76],[105,-96],[128,-115]];
  const curve=new T.CatmullRomCurve3(points.map(([x,z],i)=>new T.Vector3(x,deck-i*.69,z)));
  surface(t=>curve.getPoint(t).toArray(),116,3.5);
  for(let i=1;i<points.length;i++){
    const {x,y,z}=curve.points[i];
    box(x,(y-3)/2,z,1.7,y+1.37,3.7,pier);
  }
}

export function drawOndoPlan(root,k,clearance,big){
  const top=deck(root,k,clearance,big);
  arch(k,clearance,big);
  piers(k,clearance,big);
  approaches(k,top,big);
  if(!big)loops(k,top);
}
export function ondoBridges(fixed,bridges){
  const steel=new T.MeshPhongMaterial({shininess:9,specular:0x101010});
  bridges.forEach(({x,z,theta,clearance,name},index)=>{
    const root=new T.Group(),big=index===1,k=kit(root,steel);
    root.name=name;root.position.set(x,0,z);root.rotation.y=theta;
    drawOndoPlan(root,k,clearance,big);
    for(const s of sides){
      if(big)pierLedges(root,s*140,clearance-33,25.61,.65);
      else pierLedges(root,s*57.44,2.49,10.37,.48);
    }
    k.finish();fixed.add(root);
    if(typeof ONDO_GLB!=='undefined'){
      const drop=root.children.filter(o=>o.isInstancedMesh);
      // Signs and the white centre lanterns retain live emissive materials.
      installLandmark(fixed,ONDO_GLB,[{key:'Arch'+index,mesh:root.children.at(-1),drop}]);
    }
  });
}
