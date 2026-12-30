// Only animated in the fictional works. Real AIS, the globe and the
// gallery share the untouched Blender mesh. Angles and cycle times are
// illustrative. No boom motion changes a hull's position or physics.
const tau=Math.PI*2;
function ease(x){
  x=Math.max(0,Math.min(1,x));
  return x*x*(3-2*x);
}
function transform(group,seconds){
  // Local displacement and rotation, packed as a rigid affine transform.
  const pose=(angle,axis,x,y,z,X=x,Y=y,Z=z)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    const r=axis==='x'?[1,0,0,0,c,-s,0,s,c]:
      axis==='y'?[c,0,s,0,1,0,-s,0,c]:[c,-s,0,s,c,0,0,0,1];
    r.push(X-r[0]*x-r[1]*y-r[2]*z,Y-r[3]*x-r[4]*y-r[5]*z,Z-r[6]*x-r[7]*y-r[8]*z);
    return r;
  };
  if(group===1)return pose(seconds*1.62,'z',0,-.17,-40);
  if(group===2)return pose(.205*Math.sin(tau*seconds/22),'x',0,4.27,-14);
  if(group>=100){
    // 44 buckets, two straight runs and two half-turns about the drums.
    const top=group>=122,i=(group-100)%22;
    const y=13.275-14.95*i/22+(top?1.13:-1.13),z=-3.195-35*i/22;
    const r=1.13,l=Math.hypot(14.95,35),run=l+r*Math.PI;
    const arc=(2*run*(top?22-i:22+i)/44+seconds*.82)%(run*2);
    const side=arc>=run?-1:1,d=arc%run;
    const bend=Math.max(0,d-l)/r;
    const a=Math.atan2(-14.95,35)+bend+(side<0?Math.PI:0);
    const along=side>0?1-Math.min(d/l,1):Math.min(d/l,1);
    return pose(a,'x',0,y,z,0,13.23-14.95*along+r*Math.cos(a),-3-35*along+r*Math.sin(a));
  }
  // The grab starts over the barge, slews over open water, dips with open
  // jaws and closes before lifting. Hold its upper cable ends at the sheave.
  const t=seconds%54;
  const swing=ease((t-4)/11)-ease((t-40)/12);
  const drop=-10.4*(ease((t-15)/10)-ease((t-29)/11));
  const open=ease(t/3)-ease((t-25)/4);
  const side=group===13?-1:group===14?1:0;
  return pose(-1.02*swing,'y',0,0,-7,side*open*1.03,group===10?0:drop,-7);
}
export function workRig(base){
  const rig=base.attributes._rig;
  if(!rig)return;
  const geometry=base.clone(),parts=new Map();
  for(let i=0;i<rig.count;i++){
    const id=rig.getX(i);
    if(!id)continue;
    if(!parts.has(id))parts.set(id,[]);
    parts.get(id).push(i);
  }
  const {position:p,normal:n}=geometry.attributes;
  const {position:bind,normal:normal}=base.attributes;
  return {geometry,animate(seconds){
    for(const [id,vertices] of parts){
      const m=transform(id,seconds);
      for(const i of vertices){
        const x=bind.getX(i),y=bind.getY(i),z=bind.getZ(i);
        const a=normal.getX(i),b=normal.getY(i),c=normal.getZ(i);
        p.setXYZ(i,m[0]*x+m[1]*y+m[2]*z+m[9],m[3]*x+m[4]*y+m[5]*z+(id===12&&y>24?0:m[10]),m[6]*x+m[7]*y+m[8]*z+m[11]);
        n.setXYZ(i,m[0]*a+m[1]*b+m[2]*c,m[3]*a+m[4]*b+m[5]*c,m[6]*a+m[7]*b+m[8]*c);
      }
    }
    p.needsUpdate=n.needsUpdate=true;
  }};
}
