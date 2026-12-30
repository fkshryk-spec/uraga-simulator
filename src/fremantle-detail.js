import {portForm} from './pier-parts.js';
// Fremantle Inner Harbour. Surveyed quay endpoints and building envelopes,
// illustrative operating equipment and facade detail. See docs/SYOWA.md.
// Local X runs along each berth, positive Z points inland. Instancing uses
// berth-relative metres so the distant chart origin cannot quantise fittings.
export function makeFremantle(T,geo){
  const root=new T.Group(),unit=portForm(T,'Plate'),up=new T.Vector3(0,1,0);
  const paint=new T.MeshLambertMaterial(),part=new T.Object3D(),delta=new T.Vector3();
  const quay=([lon,lat],[lon2,lat2],name,draw)=>{
    const a=geo.toLocal(lon,lat),b=geo.toLocal(lon2,lat2),rows=[];
    function put(c,x,y,z,w,h,d,elevation=0){
      part.position.set(x,y,z);part.rotation.set(0,0,elevation);part.scale.set(w,h,d);
      part.updateMatrix();rows.push([part.matrix.clone(),c]);
    }
    function spar(c,x,y,z,u,v,w,d){
      delta.set(u-x,v-y,w-z);
      part.position.set((x+u)/2,(y+v)/2,(z+w)/2);part.scale.set(d,delta.length(),d);
      part.quaternion.setFromUnitVectors(up,delta.normalize());
      part.updateMatrix();rows.push([part.matrix.clone(),c]);
    }
    draw(put,spar,Math.hypot(b.x-a.x,b.z-a.z));
    const mesh=new T.InstancedMesh(unit,paint,rows.length),color=new T.Color();
    rows.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c));});
    mesh.position.set(a.x,0,a.z);
    mesh.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);
    mesh.name=name;
    root.add(mesh);
  };
  const concrete=0xb3afa2,ivory=0xe3dcca,iron=0x444f55,glass=0x336472,ochre=0xe7b73d;
  function apron(box,len){
    box(0x8d8980,len/2,1.2,22,len,4.3,44);
    box(concrete,len/2,3.44,1.4,len,.24,2.8);
    for(let x=8;x<len-3;x+=17){
      box(0x323736,x,1.6,-.3,1.98,2.55,.76);
      box(ochre,x,3.86,1,.5,.6,.5);
      box(iron,x,4.19,1,.89,.18,.48);
      box(ivory,x,3.38,8,6,.035,.16);
    }
    for(let x=22;x<len-10;x+=80){
      box(iron,x,10,4,.24,13.6,.24);
      box(0xc2b6a0,x,16.72,4,2.6,.4,.5);
    }
  }
  quay([115.742507,-32.052302],[115.750789,-32.044006],'Victoria Quay',(box,spar,len)=>{
    apron(box,len);
    // Passenger terminal, berths F/G: glazed upper gallery on recessed
    // supports, continuous balcony and a rhythm of shallow folded roof bays.
    const x=713,z=26.3;
    box(0x7b857f,x,6,z,272,6,25);
    box(ivory,x,9.25,z-2,273,1.6,31);
    box(glass,x,13.1,z,272,6.2,27);
    box(0x1d4c5c,x,10,z-17,272,1.12,.18);
    box(ivory,x,10.6,z-17,273,.16,.27);
    for(let i=-136;i<=136;i+=8){
      box(ivory,x+i,6,z-16,.76,5,.76);
      box(ivory,x+i,13.3,z-13.6,.46,7.5,1.1);
      box(concrete,x+i,13.1,z-17,.21,6.8,.2);
      if(i===136)break;
      box(0x566364,x+i+4,6,z-12.6,6,4.3,.2);
      box(ivory,x+i+4,13.1,z-13.6,.19,6.1,.23);
      box(0xc2c8c5,x+i+2,16.86,z-1,4.1,.67,32,.21);
      box(ivory,x+i+6,16.86,z-1,4.1,.67,32,-.21);
    }
    for(const u of [x-123,x-32,x+58,x+104]){
      box(ivory,u,16,z+6,9,6,9);
      box(0x889591,u,19.2,z+6,10,.46,10);
      box(0x97a6ab,u+6,6.43,8,13.34,.56,3,.46);
      for(const v of [6.55,9.45])spar(ivory,u,10.43,v,u+12,4.45,v,.13);
    }
    for(const [u,w] of [[53,90],[209,133]]){
      box(0xb7ab8c,u,8.70,28,w,11,30);
      for(const k of [-1,1]){
        for(let n=0;n<8;n++)box(0x879496,u,17.2-n*.34,28+k*(n+.5)*1.96,w+1,.55,2);
      }
      for(let i=-w/2+6;i<w/2-4;i+=12){
        box(0x675e53,u+i,7.4,12.91,8,7.8,.3);
        box(ivory,u+i,12.28,12,10,.32,3);
      }
    }
  });
  quay([115.748613,-32.04023],[115.739806,-32.049152],'North Quay',(box,spar,len)=>{
    apron(box,len);
    box(0x898d8a,len/2,2.07,102,len-60,2.4,116);
    const tins=[0xa95b3a,0x326085,0x43857d,0xe3cc91,0xab3f32,0x31505c,0x937d64,0xb0b5b2];
    for(let i=0;i<84;i++)for(let j=0;j<8;j++){
      if(i%12===11||(i+4*j)%17===0)continue;
      const u=65+13.7*i,v=56+10.5*j;
      for(let k=0;k<1+(j*7+i*3+Math.floor(i/4))%4;k++){
        box(tins[(7*i+5*j+k)%8],u,4.62+k*2.65,v,12.1,2.59,7.25);
      }
    }
    for(const u of [95,264,339,561,683,897,1120]){
      const steel=0xcc6045;
      for(const side of [-1,1]){
        const p=u+side*8.5;
        for(const v of [5,34]){
          box(iron,p,5.1,v,11,3.5,3);
          spar(steel,p,5.5,v,p,37,15+(v-15)*.72,2.6);
        }
        spar(steel,p,36,7,p,62,12,1.3);
        spar(steel,p,62,12,p,36,29,1.2);
        spar(iron,p,62,12,p,37,-49,.3);
        spar(iron,p,62,12,p,37,-20,.27);
        spar(iron,p,62,12,p,37,51,.3);
        box(steel,p,36,1,1.5,2.8,109);
        box(steel,p,39,1,.66,.67,109);
        for(let k=-51;k<54;k+=6)spar(steel,p,37,k,p,39,k+5,.42);
      }
      box(steel,u,62,12,19,1.4,1.8);
      box(steel,u,35,26,19,2.5,3.6);
      box(ivory,u,40,40,19,7,16);
      box(glass,u,40,31.9,15,1.7,.6);
      box(ochre,u,33,-18,15,2.1,7);
      for(const side of [-1,1])box(iron,u+side*5,27,-18,.18,12,.18);
      box(ochre,u,21,-18,13,.76,3);
    }
  });
  // Light towers themselves are drawn once by the navigation-aids layer.
  for(const [name,start,end] of [
    ['North Mole',[115.7245,-32.0539],[115.727566,-32.05364]],
    ['North Mole · inner',[115.728685,-32.053532],[115.733773,-32.05315]],
    ['South Mole',[115.7325,-32.0559],[115.73384,-32.055782]],
    ['South Mole · inner',[115.73384,-32.055782],[115.7359,-32.055947]],
    ['South Mole · base',[115.7359,-32.055947],[115.73736,-32.05621]]
  ])quay(start,end,name,(box,spar,len)=>{
    box(0x77756c,len/2,1,0,len,3,6);
    for(let x=4;x<len-3;x+=4){
      for(const side of [-1,1]){
        const r=Math.sin(x*17+side);
        box(r>.4?0xa49b89:0x867f6c,x,1,side*4,4.6,2.45+r*.65,3+r,r*.45);
      }
    }
  });
  return root;
}
