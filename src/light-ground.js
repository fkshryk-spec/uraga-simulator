import {bayMarks} from './bay-aids.js';

// The scenery exaggerates the 100 m DEM vertically. Preserve the published
// elevations of the two leading lights and Kannon, instead of moving lamps
// above the slope. Introduce support points only inside existing land faces.
export function fitLightGround(xyz,idx){
  const n=idx.length;
  const anchors=bayMarks.filter(m=>m.number===2026||m.number===2027||m.number===2030);
  // 11.585/14.81 and 16.235 m are the lamp offsets in the renderer's heads.
  for(const m of anchors){
    const h=m.number===2030?m.listedHeight-16.235:m.focusHeight-m.towerHeight*11.585/14.81;
    const r=m.number===2030?5:2;
    for(const [east,south] of [[-r,-r],[r,-r],[r,r],[-r,r]]){
      const x=m.x+east,z=m.z+south;
      const end=idx.length;
      for(let i=0;i<end;i+=3){
        const a=idx[i]*3;
        if(i<n&&(Math.abs(xyz[a]-x)>200||Math.abs(xyz[a+2]-z)>200))continue;
        const b=idx[i+1]*3,c=idx[i+2]*3;
        const dx=xyz[b]-xyz[a],dz=xyz[b+2]-xyz[a+2],ux=xyz[c]-xyz[a],uz=xyz[c+2]-xyz[a+2];
        const d=dx*uz-dz*ux;
        if(!d)continue;
        const px=x-xyz[a],pz=z-xyz[a+2],u=(px*uz-pz*ux)/d,v=(dx*pz-dz*px)/d;
        if(u<=0||v<=0||u+v>=1)continue;
        const j=xyz.length/3;
        xyz.push(x,h,z);
        idx[i+2]=j;
        idx.push(b/3,c/3,j,c/3,a/3,j);
        break;
      }
    }
  }
}
