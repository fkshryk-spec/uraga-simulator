// A single vertex-coloured Blender pack, only requested at the first raft.
// Draw only decoded geometry. The caller polls get() while the file loads.
export function createRaftKit(T,decode){
  const parts=new Map();
  let started=false,closed=false;
  async function load(){
    try{
      const root=await decode(RAFT_GLB);
      root.traverse(o=>{
        if(!o.isMesh)return;
        const g=o.geometry;
        o.material.dispose();
        if(closed||!['pad','gangway','bitt','rope'].includes(o.name)||!g.attributes.color){
          g.dispose();return;
        }
        g.applyMatrix4(o.matrixWorld);
        g.computeBoundingBox();
        const size=g.boundingBox.getSize(new T.Vector3());
        g.center().scale(1/size.x,1/size.y,1/size.z);
        g.computeBoundingSphere();
        parts.set(o.name,g);
      });
    }catch(error){
      if(!closed)console.warn('Alongside models',error);
    }
  }
  return {
    get(part){
      if(!started&&!closed&&decode&&typeof RAFT_GLB!=='undefined'){
        started=true;
        load();
      }
      return parts.get(part);
    },
    dispose(){
      closed=true;
      for(const geometry of parts.values())geometry.dispose();
      parts.clear();
    }
  };
}
