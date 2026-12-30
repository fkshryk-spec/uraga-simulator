import {portForm,portRound} from './pier-parts.js';
import * as T from 'three';
import {pierLedges} from './equipment-points.js';

// Kanmon, schematic structural detail based on the bridge elevation and section.
// https://www.jasp.or.jp/wp-content/uploads/2022/06/sp46.pdf#page=3
// https://www.jasbc.or.jp/wp/wp-content/themes/jasbc/images/release/slide/2023/23_kyusyu_slide-04.pdf#page=4
// https://thesis.pwri.go.jp/files/doken_shiryou_0931_00.pdf#page=10
// https://thesis.pwri.go.jp/files/doken_shiryou_0754_00.pdf#page=20
// GSI optimal vector tiles 16/56607–56609/26187–26188, RdCL 2703, width
// 29.07 m. The axis near 130.9593 E / 33.9614 N runs SE at 122.49° in the
// renderer's projection. A frame's local +X points from Shimonoseki to Moji.
export function kanmonBridge(info){
  const root=new T.Group();
  root.name='関門橋';
  root.position.set(info.x,0,info.z);
  root.rotation.y=(90-122.49)*Math.PI/180;
  const length=1068, span=712, end=length/2, tower=span/2, half=14.5;
  const soffit=61,deck=soffit+9,top=140.8,base=top-133.8;
  // The sag, individual plate sizes, anchorage castings, hanger thickness
  // and spacing are illustrative. A thicker hanger keeps its distant profile.
  const mid=deck+3;
  function cable(x){
    const u=Math.abs(x);
    if(u<=tower)return mid+(top-mid)*(u/tower)**2;
    const t=(u-tower)/(end-tower);
    return (1-t)*top+t*(deck+2)-12*t*(1-t);
  }

  // The original single greenish-grey paint, varied across the shaded
  // webs, flange edges, zinc-coloured seams and darker maintenance paths.
  // https://www.jasbc.or.jp/technique/nijihashiback/files/nijihashi39.pdf#page=64
  const plate=0xa6beb5,edge=0xc0d1c9,shade=0x77938f,web=0x839f97;
  const concrete=0x9f9e96,rock=0x75776e,wire=0xabc1ba,rail=0xc6d4cf;
  const neutral=0x607070,sign=0x9c6650;
  const cubes=[],tubes=[];
  const mat=new T.MeshPhongMaterial({shininess:16});
  const up=new T.Vector3(0,1,0),dummy=new T.Object3D();
  function member(rows,a,b,w,d,paint){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    dummy.position.lerpVectors(p,q,.5);
    dummy.scale.set(w,p.distanceTo(q),d);
    dummy.quaternion.setFromUnitVectors(up,q.sub(p).normalize());
    dummy.updateMatrix();
    rows.push([dummy.matrix.clone(),paint]);
  }
  function beam(a,b,w,d,c){member(cubes,a,b,w,d,c);}
  function cableSection(a,b,diameter,c){member(tubes,a,b,diameter,diameter,c);}
  function box(x,y,z,w,h,d,c){beam([x,y-h/2,z],[x,y+h/2,z],w,d,c);}

  // Road deck, inspection walkways, longitudinal girders, six lanes.
  box(0,deck+.38,0,length,.76,26,0x4e5659);
  box(0,deck+1.27,0,length,1.03,.78,concrete);
  for(const side of [-1,1]){
    const z=side*half;
    for(const offset of [1.1,11.65])box(0,deck+.78,offset*side,length,.04,.16,0xe1e2d4);
    box(0,deck+1.23,12.85*side,length,.99,.4,rail);
    box(0,deck-.15,13.59*side,length,.37,1.85,shade);
    for(const y of [deck+1.19,deck+.69])box(0,y,z,length,.115,.115,rail);
    for(const y of [deck-.44,soffit+.43]){
      box(0,y,z,length,.84,.8,web);
      box(0,y+.36,z,length,.16,1.13,edge);
      box(0,y-.33,z,length,.13,1.06,shade);
    }
    for(const offset of [3.6,10])box(0,deck-.92,offset*side,length,1.65,.6,neutral);
  }

  // Warren trusses, transverse diaphragms and bracing visible from below.
  // The panel divisions place transverse frames precisely at both towers.
  const panels=96,pitch=length/panels;
  for(let i=0;i<=panels;i++){
    const x=-end+i*pitch,b=x+pitch;
    box(x,deck-.93,0,.52,1.77,29,shade);
    if(i%2===0)box(x,soffit+.36,0,.38,.55,29,web);
    for(const side of [-1,1]){
      const z=side*half;
      box(x,deck+.54,z,.18,1.49,.18,plate);
      box(x,deck-4.5,z,.42,8.65,.53,web);
      box(x,soffit+.75,z,.95,1.22,.96,plate);
      if(i===panels)continue;
      const l=i%2?deck-.51:soffit+.51,h=i%2?soffit+.51:deck-.51;
      beam([x,l,z],[b,h,z],.55,.64,plate);
      if(i%2===0){
        beam([x,soffit+.53,z],[x+pitch*2,soffit+.53,-z],.3,.36,shade);
        beam([x,soffit+.6,z],[x,deck-1,side*2],.36,.43,web);
      }
      const a=cable(x),c=cable(b);
      cableSection([x,a,z],[b,c,z],.667,wire);
      if(Math.abs(Math.abs(x)-tower)>1){
        cableSection([x,deck-.15,z],[x,a,z],.24,plate);
        box(x,a,z,1.21,.83,.84,shade);
        box(x,deck-.08,z,.79,1.7,.98,plate);
      }
    }
  }

  // Stone-faced tidal piers, tapered welded towers and their X-bracing.
  for(const s of [-1,1]){
    const x=s*tower;
    pierLedges(root,x,7,49.8);
    box(x,-2.4,0,24,10.2,51,rock);
    box(x,4.4,0,22,3.6,49,concrete);
    box(x,6.6,0,22.7,.8,49.8,0xbbbbb3);
    const legZ=y=>19.1-(y-base)*4.6/(top-base);
    const levels=[base,35,59.4,83.4,110.9,138.7];
    for(const side of [-1,1]){
      const foot=side*legZ(base),cap=side*half;
      box(x,base+.84,foot,8.5,1.68,6.85,shade);
      beam([x,base,foot],[x,top,cap],5.6,4.2,plate);
      for(const face of [-1,1]){
        for(const rib of [-1.76,1.76])beam([x+face*2.8,base,foot+rib],[x+face*2.8,top,cap+rib],.18,.22,edge);
        beam([x+face*2.81,base,foot],[x+face*2.81,top,cap],.1,1.96,web);
      }
      for(const y of levels)box(x,y+.23,side*legZ(y),6.1,.41,4.63,shade);
      box(x,top-.92,cap,7.6,1.84,5.25,edge);
      box(x,top-.32,cap,8.4,.55,3,neutral);
      for(const face of [-1,1])box(x+face*3.05,top+.31,cap,.45,.68,.45,sign);
    }
    for(let j=1;j<levels.length;j++){
      const y=levels[j],low=levels[j-1];
      box(x,y,0,4.3,2.4,legZ(y)*2-1.75,plate);
      box(x,y-1.25,0,4.68,.27,legZ(y)*2-1.75,shade);
      if(j===3)continue; // Open portal for the road and truss.
      for(const side of [-1,1]){
        const a=[x,low+1,side*legZ(low)],b=[x,y-1,-side*legZ(y)];
        beam(a,b,2.19,1.5,plate);
        beam([x+s*1.13,a[1],a[2]],[x+s*1.13,b[1],b[2]],.15,.79,web);
      }
      box(x,(low+y)/2,0,2.8,2.7,2.7,plate);
    }

    // Side-span anchorages with splayed cable ends and retaining cheeks.
    const ab=s*end;
    box(ab+s*9,22,0,42,58,42,rock);
    box(ab+s*6,49,0,36,32,39,concrete);
    box(ab+s*6,65,0,37,1.5,40,0xb2b1a7);
    for(const side of [-1,1]){
      const z=side*half;
      box(ab,67,z,13,7,7,0xb4b9af);
      beam([ab,71,z],[ab+s*15,52,z],5.6,6.7,shade);
      cableSection([ab,deck+2,z],[ab+s*13,59,z],.85,wire);
    }
  }
  function batch(geometry,rows,name){
    const result=new T.InstancedMesh(geometry,mat,rows.length);
    result.name=name;
    const color=new T.Color();
    rows.forEach(([m,c],i)=>{result.setMatrixAt(i,m);result.setColorAt(i,color.set(c));});
    result.computeBoundingSphere();root.add(result);
  }
  batch(portForm(T,'Steel'),cubes,'関門橋・補剛トラスと主塔');
  batch(portRound(T,'Cable',.5,.5,1),tubes,'関門橋・主ケーブルと吊材');
  return root;
}
