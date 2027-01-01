// Elevation refinement for the visible mesh only. A shared edge always
// has the same subdivision criterion on both faces. No coast is moved.
export const center=[-429.72202,-678.33321];
export const distanceCape=(x,z)=>Math.hypot(x-center[0],z-center[1]);
export const withinHeadland=(x,z)=>Math.hypot(Math.max(x-center[0],0,-945-x),z-center[1]);
export function capePatch(p,f){
  const start=p.length/3,n=f.length;
  const count=new Map(),split=new Map(),areas=[],vertices=new Set();
  const edge=(a,b)=>a<b?a*1048576+b:b*1048576+a;
  for(let i=0;i<n;i+=3){
    const v=3*f[i];
    if(Math.abs(p[v]+430)>2240||Math.abs(p[v+2]+678)>1650)continue;
    areas.push(i);
    for(let j=0;j<3;j++){
      const a=f[i+j],b=f[i+(j+1)%3],k=edge(a,b);
      count.set(k,(count.get(k)??0)+1);
      if(withinHeadland(p[3*a],p[3*a+2])<1260)vertices.add(a);
    }
  }
  const coast=new Set();
  for(const [k,c] of count)if(c===1){coast.add(Math.floor(k/1048576));coast.add(k%1048576);}
  // Recursively bisect overlong edges. Interior points within 240 m
  // use the finer data. The last 300 m blend back to the bay mesh.
  function refine(i,a,b,c){
    let max=1,pair;
    for(let j=0;j<3;j++){
      const x=p[3*a],z=p[3*a+2],u=p[3*b],v=p[3*b+2];
      const d=distanceCape((x+u)/2,(z+v)/2);
      const target=d<245?9:d<515?19:d<950?30:withinHeadland((x+u)/2,(z+v)/2)<1220?49:Infinity;
      const score=((x-u)**2+(z-v)**2)/(target*target);
      if(score>max){max=score;pair=[a,b,c];}
      const q=a;a=b;b=c;c=q;
    }
    if(!pair){f[i]=a;f[i+1]=b;f[i+2]=c;return;}
    [a,b,c]=pair;
    const k=edge(a,b);
    let m=split.get(k);
    if(m===undefined){
      m=p.length/3;split.set(k,m);
      p.push((p[3*a]+p[3*b])/2,(p[3*a+1]+p[3*b+1])/2,(p[3*a+2]+p[3*b+2])/2);
      if(count.get(k)===1){
        coast.add(m);count.set(edge(a,m),1);count.set(edge(m,b),1);
      }
      vertices.add(m);
    }
    const j=f.length;f.push(a,b,c);
    refine(i,a,m,c);refine(j,m,b,c);
  }
  for(const i of areas)refine(i,f[i],f[i+1],f[i+2]);
  return {vertices:[...vertices],coast,start};
}
