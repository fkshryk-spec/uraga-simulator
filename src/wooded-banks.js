// Winter canopies and leafless saplings. Regional estimates on the source
// triangles, not a tree survey. All six meshes share one material program.
// Clearances compiled from the same dry roof outlines as the shore tiles.
const lots=[[-9619,-6594,12,12],[-9135,-6080,12,12],[-9656,-6710,12,12],[-9132,-6003,12,12],[-9025,-6225,12,12],[-9039,-6236,12,12],[-9642,-6832,12,12],[-9650,-6833,12,12],[-9660,-6835,12,12],[-9655,-6782,12,12],[-9611,-6738,12,12],[-9608,-6746,12,12],[-9633,-6763,12,12],[-9693,-6620,16,12],[-9645,-6477,12,12],[-9670,-6761,17,15],[-9617,-6821,18,12],[-9635,-6500,22,15],[-9659,-6803,19,15],[-9618,-6797,30,20],[-9542,-5451,12,12],[-9469,-5712,12,12],[-9551,-5595,12,12],[-9490,-5703,12,12],[-9065,-5429,12,12],[-9598,-5550,12,12],[-9524,-5591,14,18],[-9057,-5539,12,12],[-9099,-5423,17,24],[-9038,-5560,12,14],[-9576,-5514,12,12],[-9575,-5491,12,12],[-9624,-5581,12,12],[-9093,-5730,12,19],[-9064,-5591,15,14],[-9083,-5729,12,12],[-9019,-5496,12,12],[-9086,-5421,12,17],[-9528,-5645,12,12],[-9026,-5509,14,17],[-9645,-5256,12,12],[-9403,-5775,17,13],[-9015,-5484,15,16],[-9426,-5674,12,12],[-9478,-5711,16,20],[-9436,-5677,12,12],[-9439,-5616,12,12],[-9488,-5689,12,12],[-9383,-5875,16,20],[-9462,-5749,18,20],[-9121,-5846,23,13],[-9546,-5429,12,12],[-9443,-5600,19,17],[-9674,-5208,18,18],[-9541,-5628,21,17],[-9543,-5536,29,26],[-9508,-5664,25,29],[-8800,-6161,13,12],[-8882,-6080,15,14],[-8800,-6030,13,14],[-8914,-6336,13,13],[-8914,-6109,16,16],[-8989,-6145,12,12],[-8788,-6151,12,12],[-8820,-6042,12,12],[-8756,-6001,29,27],[-8005,-5614,12,12],[-8685,-5568,12,12],[-8679,-5591,12,12],[-8902,-5443,12,12],[-8686,-5586,12,12],[-8739,-5613,12,12],[-8588,-5667,12,12],[-8902,-5319,12,13],[-8015,-5583,19,12],[-8818,-5597,12,12],[-8016,-5563,19,12],[-8822,-5603,12,12],[-8014,-5595,19,12],[-8894,-5297,12,12],[-8595,-5691,26,26],[-8637,-5745,12,12],[-8995,-5465,14,14],[-8660,-5604,12,12],[-8632,-5622,23,24],[-8534,-5743,28,31],[-7955,-5493,36,29],[-7994,-5529,24,20],[-7978,-5508,28,23],[-9316,-5128,12,12],[-9254,-5083,12,12],[-9053,-5116,12,12],[-9066,-5101,18,19],[-9326,-5145,12,12],[-9308,-5154,12,12],[-9172,-5033,16,12],[-9303,-5148,12,12],[-9271,-5047,26,29],[-9075,-5111,13,13],[-9303,-5102,31,29],[-9581,-5068,34,23]];
export function bankPlants(terrain,mask=lots){
 const {positions:p,indices:f}=terrain,batches=new Map();
 let seed=151277;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const box=(x,z)=>x> -9650&&x< -8000&&z> -6760&&z< -5070;
 for(let i=0;i<f.length;i+=3){
   const a=3*f[i],b=3*f[i+1],c=3*f[i+2];
   if(!(box(p[a],p[a+2])||box(p[b],p[b+2])||box(p[c],p[c+2])))continue;
   const ux=p[b]-p[a],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vz=p[c+2]-p[a+2];
   const area=Math.abs(ux*vz-uz*vx)*.5;
   const samples=Math.floor(area/79+rand());
   for(let j=0;j<samples;j++){
     let u=rand(),v=rand();
     if(u+v>1){u=1-u;v=1-v}
     const x=p[a]+u*ux+v*vx,z=p[a+2]+u*uz+v*vz;
     const y=2.1+1.48*(p[a+1]*(1-u-v)+p[b+1]*u+p[c+1]*v);
     if(!box(x,z)||y<4.8||mask.some(([X,Z,w,h])=>Math.abs(x-X)<w&&Math.abs(z-Z)<h))continue;
     const near=z> -5540&&x< -8500;
     if((!near&&rand()<.60)||(y<6.7&&rand()<.46))continue;
     // Shorter scrub along the water, mixtures of russet and evergreen foliage
     // with fine branches rising above it. Leave broken clearings on the slopes.
     const patch=Math.sin(.043*x-.024*z)+Math.cos(.017*x+.044*z);
     const low=y<7.7||patch< -1.55||rand()<.13;
     const flavor=rand();
     const type=low?'WoodBrush':!near?'WoodGrove':
       flavor<.103?'WoodElm':flavor<.191?'WoodRusset':flavor<.565?'WoodLaurel':'WoodOak';
     const h=low?.27+.25*rand():type==='WoodElm'?1.11+rand()*.34:.68+rand()*.54;
     const w=low?.71+.6*rand():near?1.03+.58*rand():1.4+1*rand();
     const tint=.84+rand()*.35+.061*patch;
     if(!batches.has(type))batches.set(type,[]);
     batches.get(type).push([x,y-.28,z,w,h,w*(.73+.46*rand()),rand()*6.283,tint,.93+.23*rand()]);
   }
 }
 return batches;
}
export async function woodedBanks(T,root,scene){
 const data=scene.userData.bankTerrain;
 if(!data)return;
 const asset=await scene.userData.decodeLandmark(WINTER_WOOD_GLB);
 const material=woodMaterial(T,scene);
 const group=new T.Group();group.name='Winter hills';
 const matrix=new T.Matrix4(),tint=new T.Color();
 const placements=bankPlants(data.terrain);
 for(const [name,rows] of placements){
   const source=asset.getObjectByName(name);
   if(!source)throw Error('Missing woodland mesh '+name);
   const mesh=new T.InstancedMesh(source.geometry,material,rows.length);
   mesh.name=name;
   // Interleave all spatial cells. Drawing the low prefix must not clear one hillside.
   const stride=name==='WoodElm'?6:name==='WoodGrove'?4:3;
   const lowCount=Math.ceil(rows.length/stride);
   mesh.onBeforeRender=function(renderer){
     const low=renderer.domElement?.dataset?.quality==='light';
     this.count=low?lowCount:rows.length;
   };
   let i=0;
   for(let k=0;k<stride;k++)for(let j=k;j<rows.length;j+=stride){
     const [x,y,z,w,h,d,angle,m,warm]=rows[j];
     matrix.makeRotationY(angle);matrix.scale(new T.Vector3(w,h,d));matrix.setPosition(x,y,z);
     mesh.setMatrixAt(i,matrix);
     mesh.setColorAt(i++,tint.setRGB(m*warm,m,m*(2.-warm)));
   }
   mesh.computeBoundingSphere();group.add(mesh);
 }
 root.add(group);
 scene.userData.woodRoot=root;
 return group;
}

export function woodMaterial(T,scene){
 const data=scene.userData.bankTerrain;
 return new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,fog:true,
   uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),daylight:scene.userData.daylight,noiseMap:data.tex,solar:data.sun},
   vertexShader:`
    uniform vec3 solar;
    uniform float fogDensity;
    varying vec3 tint;
    varying vec2 ground;
    varying float veil,edge,crown;
    void main(){
      vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
      vec3 n=normalize(mat3(instanceMatrix)*normal);
      vec3 diff=world.xyz-cameraPosition;
      float haze=length(diff)*fogDensity;
      veil=1.-exp(-haze*(.47+.27*haze));
      float side=.87+.31*dot(normalize(solar),n);
      edge=1.-abs(dot(n,normalize(diff)));
      vec3 base=mix(12.92*color.rgb,1.055*pow(max(color.rgb,vec3(0.)),vec3(.41666667))-.055,step(vec3(.0031308),color.rgb));
      // Bark colours from visit_wood.py. Keep small branches uninterrupted.
      crown=step(.022,min(distance(base,vec3(.262,.201,.169)),distance(base,vec3(.392,.333,.262))));
      tint=base*instanceColor*side;
      ground=world.xz+world.y*vec2(.41,-.64);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*diff,1.);
    }`,
   fragmentShader:`
    uniform sampler2D noiseMap;
    uniform float daylight;
    uniform vec3 fogColor;
    varying vec3 tint;
    varying vec2 ground;
    varying float veil,edge,crown;
    void main(){
      vec4 branch=texture2D(noiseMap,ground*.018);
      vec4 leaf=texture2D(noiseMap,ground*.045);
      float l=leaf.a+.41*(branch.a-.5);
      if(crown>.5&&l<.26+.135*edge)discard;
      vec3 col=tint*(1.+1.47*(l-.5)+.36*(leaf.g-.5)+.38*(branch.b-.5));
      col*=mix(vec3(.108,.156,.244),vec3(1.),daylight);
      col=mix(col,sRGBTransferOETF(vec4(fogColor,1.)).rgb,veil);
      if(cameraPosition.y<0.)col*=col;
      gl_FragColor=vec4(col,1.);
    }`
 });
}
