import {Color, Frustum, Matrix3, Matrix4, Vector3} from 'three';

// WebGL 1 backend. Reuse the simulator's metre-space meshes and camera,
// but use GLSL ES 1.00 and a single RGBA texture for the sea and sky.
const backgroundVS=`
attribute vec2 position;
varying mediump vec2 uv;
void main(){
  uv=position*vec2(.5,-.5)+.5;
  gl_Position=vec4(position,0.,1.);
}`;
const backgroundFS=`
precision mediump float;
varying mediump vec2 uv;
uniform sampler2D image;
void main(){gl_FragColor=texture2D(image,uv);}`;

// Three affine rows + colour fit within WebGL 1's minimum of eight attributes.
// Translating in camera-relative coordinates preserves detail on distant routes.
const meshVS=`
attribute vec3 position,normal,color;
attribute vec2 texcoord;
attribute vec4 row0,row1,row2;
attribute vec3 instanceColor;
uniform mat4 clip,model;
uniform mat3 normalMatrix;
uniform float eyeHeight,haze;
uniform bool signal;
varying mediump vec3 tint,N,E;
varying mediump vec2 uv;
varying mediump float height,fog;
void main(){
  vec4 p=vec4(position,1.);
  vec3 xyz=vec3(dot(p,row0),dot(p,row1),dot(p,row2));
  vec3 localN=vec3(dot(normal,cross(row1.xyz,row2.xyz)),
                   dot(normal,cross(row2.xyz,row0.xyz)),
                   dot(normal,cross(row0.xyz,row1.xyz)));
  vec3 v=(model*vec4(xyz,1.)).xyz;
  float d=max(.001,length(v));
  E=-v/d;
  N=normalMatrix*localN;
  N=N/max(.000001,length(N));
  uv=texcoord;
  tint=color*instanceColor;
  height=v.y+eyeHeight;
  float z=d*haze;
  fog=1.-exp(-z*z);
  if(signal)v-=v*(normal.x/d);
  gl_Position=clip*vec4(v,1.);
  gl_PointSize=clamp(11.+9000./d,10.,68.);
}`;
const meshFS=`
precision mediump float;
varying mediump vec3 tint,N,E;
varying mediump vec2 uv;
varying mediump float height,fog;
uniform vec3 sun,fogColor,emission;
uniform vec4 paint;
uniform float day,minHeight,opacity;
uniform bool unlit,terrain,signal,facade,hull;
uniform int mapped;
uniform sampler2D image;
void main(){
  if(height<minHeight)discard;
  if(signal){
    float r=2.*length(gl_PointCoord-.5);
    if(r>1.||dot(tint,tint)==0.)discard;
    float core=1.-smoothstep(.14,.29,r);
    gl_FragColor=vec4(mix(sqrt(tint),vec3(1.),.3*core),opacity*max(core,.58*exp(-5.*r*r)));
    return;
  }
  vec4 tex=vec4(1.);
  if(mapped!=0)tex=texture2D(image,uv);
  if(mapped==2)tex=vec4(1.,1.,1.,tex.g);
  if(tex.a<.02)discard;
  vec3 n=normalize(N);
  if(dot(n,E)<0.)n=-n;
  vec3 albedo=tint*paint.rgb*tex.rgb*tex.rgb;
  vec3 glow=emission;
  if(terrain){
    albedo=mix(vec3(.23,.22,.17),vec3(.09,.165,.066),smoothstep(1.,19.,height));
    albedo=mix(albedo,vec3(.15,.14,.13),1.-smoothstep(.15,.78,n.y));
  }
  if(facade){
    albedo=mix(vec3(.55,.51,.45),vec3(.29,.28,.26),step(.6,n.y));
    vec2 pane=fract(uv/vec2(2.4,3.2));
    float glass=step(.18,pane.x)*step(.38,pane.y)*(1.-step(.6,n.y))*(1.-smoothstep(.0,.22,fog));
    albedo=mix(albedo,vec3(.07,.13,.17),glass);
    glow+=vec3(.51,.35,.17)*glass*(1.-day)*step(.72,fract(dot(floor(uv/vec2(2.4,3.2)),vec2(.687,.317))));
  }
  float direct=max(dot(n,sun),0.);
  vec3 ambient=mix(vec3(.26,.29,.32),vec3(.66,.73,.83),.5+.5*n.y);
  vec3 light=mix(vec3(.034,.045,.073),ambient+vec3(.69,.62,.52)*direct,day);
  if(hull){
    // This path outputs sRGB without ACES. Preserve both sides of a
    // white hull even when it faces the sun.
    float whitePaint=smoothstep(.60,.82,min(albedo.r,min(albedo.g,albedo.b)));
    light=mix(vec3(.081,.091,.119),vec3(.75,.76,.78)+.11*whitePaint+.064*n.y+
      vec3(.14,.13,.11)*direct,day);
  }
  vec3 rgb=albedo*(unlit?vec3(1.):light)+glow;
  if(!unlit&&!terrain)rgb+=day*paint.a*direct*pow(max(dot(reflect(-sun,n),normalize(E)),0.),26.);
  rgb=max(vec3(0.),1.055*pow(max(rgb,vec3(0.)),vec3(.416667))-.055);
  gl_FragColor=vec4(mix(rgb,fogColor,fog),opacity*tex.a);
}`;

const slots=['position','normal','color','texcoord','row0','row1','row2','instanceColor'];
function program(gl,vs,fs,uniforms){
  const p=gl.createProgram();
  try{
    for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      try{
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p,shader);
      }finally{gl.deleteShader(shader);}
    }
    slots.forEach((name,i)=>gl.bindAttribLocation(p,i,name));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const out={p};
    for(const name of uniforms.split(' '))out[name]=gl.getUniformLocation(p,name);
    return out;
  }catch(error){gl.deleteProgram(p);throw error;}
}

export function makeGL1(canvas){
  let gl;
  // Request native multisampling on the default framebuffer. Some drivers
  // reject the request instead of returning a single-sample drawing buffer.
  for(const antialias of [true,false]){
    try{gl=canvas.getContext('webgl',{alpha:false,antialias,depth:true,powerPreference:'default'});}
    catch{continue;}
    if(gl)break;
  }
  if(!gl||gl.isContextLost())return null;
  const instancing=gl.getExtension('ANGLE_instanced_arrays');
  const uint=gl.getExtension('OES_element_index_uint');
  const af=gl.getExtension('EXT_texture_filter_anisotropic')||
    gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')||gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
  const anisotropy=af?Math.min(8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
  const maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const buffers=new Map(),textures=new Map(),expanded=new Map();
  const model=new Matrix4(),view=new Matrix4(),clip=new Matrix4(),norm=new Matrix3();
  const instance=new Matrix4(),color=new Color(),eye=new Vector3(),frustum=new Frustum();
  let sky,mesh,screen,texture,frame=0,width=0,height=0,disposed=false;

  function makeTexture(){
    const t=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return t;
  }
  function clear(){
    if(disposed)return;
    disposed=true;
    for(const entry of buffers.values())gl.deleteBuffer(entry.id);
    for(const entry of textures.values())gl.deleteTexture(entry.id);
    buffers.clear();textures.clear();expanded.clear();
    if(screen)gl.deleteBuffer(screen);
    if(texture)gl.deleteTexture(texture);
    gl.useProgram(null);
    if(sky)gl.deleteProgram(sky.p);
    if(mesh)gl.deleteProgram(mesh.p);
  }
  try{
    sky=program(gl,backgroundVS,backgroundFS,'image');
    mesh=program(gl,meshVS,meshFS,'clip model normalMatrix eyeHeight haze sun fogColor day paint emission minHeight opacity unlit mapped terrain facade hull signal image');
    screen=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,screen);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    texture=makeTexture();
  }catch(error){
    clear();
    if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
    console.warn('WebGL 1 initialization failed',error);
    return null;
  }
  function pointer(i,n,stride=0,offset=0){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,offset);
  }
  function bind(attr,target=gl.ARRAY_BUFFER,pack=null){
    const data=attr.isInterleavedBufferAttribute?attr.data:attr;
    let b=buffers.get(data);
    if(!b){b={id:gl.createBuffer()};buffers.set(data,b);}
    gl.bindBuffer(target,b.id);
    b.last=frame;
    if(b.version!==data.version||b.packed!==pack){
      let a=data.array;
      if(pack)a=pack(data);
      else if(target===gl.ARRAY_BUFFER&&!(a instanceof Float32Array)){
        a=new Float32Array(a.length);
        for(let i=0;i<data.count;++i)for(let k=0;k<data.itemSize;++k)a[i*data.itemSize+k]=data.getComponent(i,k);
      }
      gl.bufferData(target,a,data.usage===gl.DYNAMIC_DRAW?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
      b.version=data.version;b.packed=pack;
    }
  }
  function attribute(i,a,r,g,b){
    if(!a){gl.disableVertexAttribArray(i);gl.vertexAttrib3f(i,r,g,b);return;}
    bind(a);
    pointer(i,a.itemSize,a.isInterleavedBufferAttribute?a.data.stride*4:0,(a.offset||0)*4);
  }
  function packRows(data){
    const src=data.array,rows=new Float32Array(data.count*12);
    for(let i=0;i<data.count;i++)for(let r=0;r<3;r++)for(let c=0;c<4;c++)
      rows[i*12+r*4+c]=src[i*16+c*4+r];
    return rows;
  }
  function identityRows(){
    for(let i=4;i<8;i++){
      gl.disableVertexAttribArray(i);
      instancing?.vertexAttribDivisorANGLE(i,0);
    }
    gl.vertexAttrib4f(4,1,0,0,0);gl.vertexAttrib4f(5,0,1,0,0);gl.vertexAttrib4f(6,0,0,1,0);
    gl.vertexAttrib3f(7,1,1,1);
  }
  function begin(pixels,w,h,camera,style){
    ++frame;
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    gl.viewport(0,0,w,h);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(sky.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    const bytes=new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength);
    if(w!==width||h!==height){
      width=w;height=h;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    gl.uniform1i(sky.image,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,screen);pointer(0,2);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(mesh.p);
    gl.uniform1i(mesh.image,0);
    eye.setFromMatrixPosition(camera.matrixWorld);
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    view.copy(camera.matrixWorldInverse).setPosition(0,0,0);
    clip.multiplyMatrices(camera.projectionMatrix,view);
    gl.uniformMatrix4fv(mesh.clip,false,clip.elements);
    gl.uniform1f(mesh.eyeHeight,eye.y-(style.seaY??0));
    gl.uniform1f(mesh.haze,style.plan?0:1.73/Math.max(90,style.visibility||12000));
    gl.uniform1f(mesh.day,style.day);
    gl.uniform3fv(mesh.sun,style.sun);
    gl.uniform3f(mesh.fogColor,style.fog[0]/255,style.fog[1]/255,style.fog[2]/255);
    identityRows();
  }
  // WebGL 1 requires power-of-two dimensions for mipmapping. Resample static
  // canvas decals once per upload.
  // Their UVs still span the whole image. Leave the per-frame sea texture alone.
  const powerOfTwo=n=>n>0&&(n&(n-1))===0;
  function decalImage(map){
    const source=map.image;
    if(!map.isCanvasTexture||!map.generateMipmaps||
      (powerOfTwo(source.width)&&powerOfTwo(source.height)))return source;
    const w=Math.min(maxTexture,2**Math.ceil(Math.log2(source.width)));
    const h=Math.min(maxTexture,2**Math.ceil(Math.log2(source.height)));
    if(!w||!h)return source;
    const scaled=source.ownerDocument?.createElement('canvas')??
      (typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):null);
    if(!scaled)return source;
    scaled.width=w;scaled.height=h;
    const ctx=scaled.getContext('2d');
    if(!ctx)return source;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,0,0,w,h);
    return scaled;
  }
  function mapTexture(map){
    let t=textures.get(map);
    if(!t){t={id:makeTexture()};textures.set(map,t);}
    t.last=frame;
    gl.bindTexture(gl.TEXTURE_2D,t.id);
    if(t.version!==map.version){
      const image=decalImage(map);
      const mip=map.generateMipmaps!==false&&powerOfTwo(image.naturalWidth||image.width)&&
        powerOfTwo(image.naturalHeight||image.height);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,map.flipY);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      if(mip)gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      if(anisotropy>1)gl.texParameterf(gl.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,anisotropy);
      t.version=map.version;
    }
  }
  function transform(matrix){
    model.copy(matrix);
    const m=model.elements;
    m[12]-=eye.x;m[13]-=eye.y;m[14]-=eye.z;
    gl.uniformMatrix4fv(mesh.model,false,m);
    gl.uniformMatrix3fv(mesh.normalMatrix,false,norm.getNormalMatrix(model).elements);
  }
  function draw(object,{land=false}={}){
    function renderPart(part){
      let geo=part.geometry;
      const signal=part.isPoints&&geo.attributes.tint&&geo.attributes.radius;
      if((!part.isMesh&&!signal&&!part.isLine)||!geo?.attributes.position||geo.isInstancedBufferGeometry)return;
      if(part.frustumCulled&&!part.isInstancedMesh&&!frustum.intersectsObject(part))return;
      const hardware=part.isInstancedMesh&&instancing;
      if(part.isInstancedMesh&&!part.count)return;
      if(!uint&&geo.index?.array instanceof Uint32Array){
        let entry=expanded.get(geo);
        if(!entry){entry={geo:geo.toNonIndexed()};expanded.set(geo,entry);}
        entry.last=frame;geo=entry.geo;
      }
      const a=geo.attributes,index=geo.index;
      if(!a.normal&&part.isMesh)geo.computeVertexNormals();
      attribute(0,a.position);
      attribute(1,signal?a.radius:a.normal,0,1,0);
      attribute(2,signal?a.tint:a.color,1,1,1);
      attribute(3,a.uv,0,0,0);
      if(index)bind(index,gl.ELEMENT_ARRAY_BUFFER);
      const byteSize=index?.array.BYTES_PER_ELEMENT;
      const type=byteSize===4?gl.UNSIGNED_INT:byteSize===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE;
      const mode=signal?gl.POINTS:part.isLineSegments?gl.LINES:part.isLine?gl.LINE_STRIP:gl.TRIANGLES;
      gl.uniform1i(mesh.signal,signal?1:0);
      gl.uniform1f(mesh.minHeight,land?-2:-.025);
      if(hardware){
        bind(part.instanceMatrix,gl.ARRAY_BUFFER,packRows);
        for(let i=4;i<7;i++){pointer(i,4,48,(i-4)*16);instancing.vertexAttribDivisorANGLE(i,1);}
        if(part.instanceColor){attribute(7,part.instanceColor);instancing.vertexAttribDivisorANGLE(7,1);}
      }
      transform(part.matrixWorld);
      function batch(mat,start=0,count=Infinity){
        if(!mat||mat.visible===false)return;
        const from=Math.max(geo.drawRange.start,start);
        const n=Math.min(geo.drawRange.start+geo.drawRange.count,start+count,index?.count??a.position.count)-from;
        if(n<=0)return;
        const opacity=signal?mat.uniforms.intensity.value:mat.opacity??1;
        if(opacity<=0)return;
        const c=mat.color,e=mat.emissive,k=mat.emissiveIntensity??1;
        const map=mat.map?.image&&!mat.map.image.data?mat.map:mat.alphaMap;
        if(map)mapTexture(map);
        gl.uniform1i(mesh.mapped,map?(map===mat.alphaMap?2:1):0);
        gl.uniform1f(mesh.opacity,opacity);
        const gloss=mat.userData?.matteEnamel ? .002 : mat.isMeshLambertMaterial ? 0 : .065;
        gl.uniform4f(mesh.paint,c?.r??1,c?.g??1,c?.b??1,gloss);
        gl.uniform3f(mesh.emission,(e?.r??0)*k,(e?.g??0)*k,(e?.b??0)*k);
        gl.uniform1i(mesh.terrain,land&&!a.profile&&!a.color&&!part.instanceColor&&(!c||c.r+c.g+c.b===3)?1:0);
        gl.uniform1i(mesh.facade,a.profile?1:0);
        gl.uniform1i(mesh.hull,mat.userData?.hullEnamel?1:0);
        gl.uniform1i(mesh.unlit,mat.isMeshBasicMaterial||part.isLine?1:0);
        if(mat.transparent||opacity<1)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
        gl.depthMask(mat.depthWrite!==false);
        if(hardware){
          if(index)instancing.drawElementsInstancedANGLE(mode,n,type,from*byteSize,part.count);
          else instancing.drawArraysInstancedANGLE(mode,from,n,part.count);
        }else{
          for(let i=0;i<(part.isInstancedMesh?part.count:1);i++){
            if(part.isInstancedMesh){
              part.getMatrixAt(i,instance);instance.premultiply(part.matrixWorld);transform(instance);
              if(part.instanceColor){part.getColorAt(i,color);gl.vertexAttrib3f(7,color.r,color.g,color.b);}
            }
            if(index)gl.drawElements(mode,n,type,from*byteSize);else gl.drawArrays(mode,from,n);
          }
        }
      }
      if(Array.isArray(part.material))for(const g of geo.groups)batch(part.material[g.materialIndex],g.start,g.count);
      else batch(part.material);
      if(part.isInstancedMesh)identityRows();
    }
    if(object.isMesh){
      if(object.visible)renderPart(object);
    }else{
      object.updateMatrixWorld(true);
      object.traverseVisible(renderPart);
    }
  }
  function end(){
    // Prune unused regions and templates after a change of vessel or sea area.
    if(frame%90)return;
    for(const [key,b] of buffers)if(frame-b.last>90){gl.deleteBuffer(b.id);buffers.delete(key);}
    for(const [key,t] of textures)if(frame-t.last>90){gl.deleteTexture(t.id);textures.delete(key);}
    for(const [key,e] of expanded)if(frame-e.last>90)expanded.delete(key);
  }
  return {begin,draw,end,clear,isLost:()=>disposed||gl.isContextLost()};
}
