const pointVertex=`
 attribute vec4 glow;
 varying vec4 light;
 void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mv;
  float far=1.-smoothstep(1150.,3500.,-mv.z);
  light=vec4(glow.rgb,far);
  gl_PointSize=clamp(glow.w*(.68+135./max(16.,-mv.z)),1.45,14.);
 }`;
const pointFragment=`
 varying vec4 light;
 void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  float energy=exp(-r*12.)+.21*exp(-r*3.);
  gl_FragColor=vec4(light.rgb,energy*light.a);
 }`;

// Sprite buffers only. Ship geometry, searchlight apertures and cones are
// loaded from the Blender kit. Reflections use the game's water mirror.
export function dressPoints(T,group,name,n){
 const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 const geom=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
 const glow=new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
 geom.setAttribute('position',pos);geom.setAttribute('glow',glow);
 const field=new T.Points(geom,new T.ShaderMaterial({...additive,vertexShader:pointVertex,fragmentShader:pointFragment}));
 field.name=name;field.frustumCulled=false;field.renderOrder=6;group.add(field);
 let count=0;
 return {
  add(x,y,z,c,size,level){
   if(count>=n)return;
   pos.setXYZ(count,x,y,z);
   glow.setXYZW(count++,c[0]*level,c[1]*level,c[2]*level,size);
  },
  flush(){
   field.visible=count>0;geom.setDrawRange(0,count);
   if(count)pos.needsUpdate=glow.needsUpdate=true;
   count=0;
  }
 };
}
