// The vector grid has overlap buffers. Index the actual roof rings including
// portions crossing the tile edge, never the rectangle of the source tile.
const bin=x=>Math.floor(x/48);
function contains(p,x,z){
  let yes=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    if((p[i+1]>z)!==(p[j+1]>z)&&x<p[i]+(z-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]))yes=!yes;
  }
  return yes;
}
export function roofCoverage(){
  const buckets=new Map(),owners=new Map();
  function add(owner,rows,gx,gz){
    const touched=new Set();
    for(const row of rows){
      let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
      const points=[];
      for(let j=3;j<row.length;j+=2){
        const x=gx+row[1]+.5*row[j],z=gz+row[2]+.5*row[j+1];
        minX=Math.min(x,minX);maxX=Math.max(x,maxX);
        minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ);
        points.push(x,z);
      }
      if(!(minX<maxX&&minZ<maxZ))continue;
      const roof={owner,points,minX,maxX,minZ,maxZ};
      for(let a=bin(minX);a<=bin(maxX);a++)for(let b=bin(minZ);b<=bin(maxZ);b++){
        const key=a+','+b;
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key).push(roof);touched.add(key);
      }
    }
    owners.set(owner,touched);
  }
  function drop(owner){
    for(const key of owners.get(owner)??[]){
      const rest=buckets.get(key).filter(r=>r.owner!==owner);
      if(rest.length)buckets.set(key,rest);else buckets.delete(key);
    }
    owners.delete(owner);
  }
  function covers(x,z){
    if(!buckets.size)return false;
    const list=buckets.get(bin(x)+','+bin(z));
    return !!list?.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ&&contains(r.points,x,z));
  }
  return {add,drop,covers};
}

// Keep the dominant landmarks first. Share the remaining vertex budget
// between occupied blocks instead of filling it with the largest sheds.
export function selectRoofs(rows,budget){
  rows.sort((a,b)=>b.score-a.score);
  const blocks=new Map(),chosen=[];
  let used=0;
  const take=r=>{
    const cost=(r.row.length-3)/2;
    if(used+cost>budget)return;
    used+=cost;chosen.push(r);
  };
  for(const r of rows){
    if(used<budget*.35){take(r);continue;}
    const id=Math.floor(r.row[1]/100)+','+Math.floor(r.row[2]/100);
    if(!blocks.has(id))blocks.set(id,[]);
    blocks.get(id).push(r);
  }
  let pool=[...blocks.values()];
  for(let i=0;pool.length&&used+3<=budget;i++){
    for(const block of pool)take(block[i]);
    pool=pool.filter(block=>block.length>i+1);
  }
  return chosen;
}
