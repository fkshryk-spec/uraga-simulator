// Visual references for the long-sleeved blue working dress, not a uniform specification.
// https://www.mod.go.jp/msdf/kbn/column_part44.html
// https://www.mod.go.jp/msdf/s-tc/contents/diary/r5aki/5.12.4-11tantei.pdf
// Pattern, scale and colours are original estimates. No image or mark is copied.
const current=new Set(['escort','escort133','escort150','escort161','escort197','escort248','escort190']);
export const navalWorkwear=spec=>spec?.model==='escort'&&current.has(spec.appearance??spec.model);

const deckParts=new Set(['DeckVest','DeckSleeve','DeckCuff','TrouserSeat','Thigh','Shin','Handler','Sleeves','deckTechnician']);

// Map the existing Blender cloth only. White in the other half of the atlas
// leaves the baked life vest, gloves, helmet, boots and skin colours intact.
function print(T){
  const pixels=new Uint8Array(256*128*4).fill(255);
  const palette=[[25,43,76],[44,74,119],[68,100,149],[112,139,171]];
  let seed=8391;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const cells=new Uint8Array(128*128).fill(1);
  for(let i=0;i<2800;i++){
    const shade=[0,1,2,2,3][Math.floor(random()*5)];
    let x=Math.floor(random()*128),y=Math.floor(random()*128);
    for(let j=0;j<5;j++){
      for(let a=0;a<2;a++)for(let b=0;b<2;b++)cells[((y+b)&127)*128+((x+a)&127)]=shade;
      x+=Math.floor(random()*5)-2;y+=Math.floor(random()*3)-1;
    }
  }
  for(let i=0;i<cells.length;i++)pixels.set(palette[cells[i]],4*(256*(i>>7)+(i&127)));
  const map=new T.DataTexture(pixels,256,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.NearestFilter;map.needsUpdate=true;
  return map;
}

export function navalOutfit(T){
  const variants=new Map();
  let mat;
  function fit(mesh,id=mesh.name){
    if(!deckParts.has(id))return false;
    const src=mesh.geometry;
    if(!variants.has(src)){
      // Per-face planar UVs keep the pattern fixed on each animated limb.
      // Never edit the shared deck / shore or foreign aircraft library.
      const g=src.index?src.toNonIndexed():src.clone(),{position:p,color:c}=g.attributes;
      const uv=new T.Float32BufferAttribute(new Float32Array(2*p.count),2);
      const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
      const full=id==='Handler'||id==='deckTechnician';
      const cloth=k=>{
        const r=c.getX(k),green=c.getY(k),blue=c.getZ(k);
        return id==='deckTechnician'?p.getY(k)>.14&&p.getY(k)<1.47&&blue>green&&green>r&&r>.038:
          blue>green*1.14&&green>r*1.35&&blue>.026;
      };
      for(let i=0;i<p.count;i+=3){
        a.fromBufferAttribute(p,i);
        n.fromBufferAttribute(p,i+1).sub(a).cross(b.fromBufferAttribute(p,i+2).sub(a));
        const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);
        const fabric=Number(cloth(i))+Number(cloth(i+1))+Number(cloth(i+2))>=2;
        for(let k=i;k<i+3;k++){
          if(!fabric){uv.setXY(k,.75,.5);continue;}
          const u=x>z?p.getZ(k):p.getX(k);
          const v=y>Math.max(x,z)?(x>z?p.getX(k):p.getZ(k)):p.getY(k)-(full?.86:.16);
          uv.setXY(k,.25+u*.215,.5+v*.43);
          const shade=.75+.24*Math.min(1,Math.sqrt(c.getZ(k))*2.4);
          c.setXYZ(k,shade,shade,shade);
        }
      }
      g.setAttribute('uv',uv);variants.set(src,g);
    }
    mat??=new T.MeshLambertMaterial({vertexColors:true,map:print(T),side:T.DoubleSide});
    mesh.geometry=variants.get(src);mesh.material=mat;
    return true;
  }
  return {fit,light(light){mat?.emissive.copy(light);},dispose(){
    for(const g of variants.values())g.dispose();
    mat?.map.dispose();mat?.dispose();
  }};
}
