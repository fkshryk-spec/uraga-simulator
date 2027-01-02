// Decorative work lamps only. Statutory lights and their sectors are drawn
// separately by the existing navigation-light renderer.
function glow(T,points,diameter){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const strength={value:0};
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{strength,diameter:{value:diameter},screen:{value:1080}},
    vertexShader:`
      uniform float diameter,screen;
      varying float halo;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float px=screen*projectionMatrix[1][1]*diameter/max(2.,-2.*p.z);
        gl_PointSize=clamp(px,1.4,74.);
        halo=smoothstep(.21,2.2,px);
      }`,
    fragmentShader:`
      varying float halo;
      uniform float strength;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float d=dot(v,v);
        gl_FragColor=vec4(mix(vec3(1.,.62,.23),vec3(1.,.97,.77),exp(-d*12.)),
          halo*strength*(.32*exp(-4.*d)+.91*exp(-46.*d)+.64*exp(-232.*d)));
      }`});
  const dots=new T.Points(g,m);
  dots.onBeforeRender=r=>{m.uniforms.screen.value=r.domElement.height};
  return {dots,set(night){dots.visible=night>.01;strength.value=night;},dispose(){m.dispose();g.dispose()}};
}

export function pierLights(T,group,steel){
  const points=[1,-1].flatMap(s=>[-60,37.45,s*34-.36,-62,37.4,s*34+.35,
    -40,9,s*81,-40,9,s*129,-45,9,s*177,-38,11,s*17,-41,18.4,s*31,-56,18.4,s*31]);
  const lights=glow(T,points,7.1),night={value:0};
  group.add(lights.dots);
  steel.customProgramCacheKey=()=>'gulf-quay-light';
  steel.onBeforeCompile=shader=>{
    shader.uniforms.transferNight=night;
    shader.vertexShader='varying vec3 loadingStation;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nloadingStation=position;');
    shader.fragmentShader='uniform float transferNight;varying vec3 loadingStation;\n'+
      shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec3 offset=vec3(loadingStation.x+49.,loadingStation.y-17.,abs(loadingStation.z)-19.);
        vec3 q=offset/vec3(18.,19.,18.);
        float fixture=step(36.95,loadingStation.y);
        float light=.16+.58/(1.+dot(q,q));
        totalEmissiveRadiance+=transferNight*vec3(1.,.655,.348)*(light*diffuseColor.rgb+fixture*.7);
      `);
  };
  return {set(q){lights.set(q);night.value=q},dispose:lights.dispose};
}

export function carrierFinish(T,coat){
  const metal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  coat(metal);
  const previous=metal.onBeforeCompile;
  const night={value:0},alongside={value:0};
  metal.customProgramCacheKey=()=>'crude330-enamel-1';
  metal.onBeforeCompile=function(shader,...rest){
    previous.call(this,shader,...rest);
    Object.assign(shader.uniforms,{workNight:night,workBerth:alongside});
    shader.vertexShader='varying vec3 localDeck;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localDeck=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
    `);
    shader.fragmentShader='uniform float workNight,workBerth; varying vec3 localDeck;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 p=localDeck;
      vec3 steel=diffuseColor.rgb;
      float house=step(100.,p.z)*step(18.,p.y)*(1.-step(38.,p.y));
      float room=step(steel.r,.047)*step(steel.r*1.35,steel.b)*house;
      float occupied=step(.49,fract(dot(floor(p.zy/vec2(2.95,3.21)),vec2(.73,.38))));
      float side=1.-smoothstep(11.9,13.1,p.y);
      float deck=1.-side;
      float ring=abs(mod(p.z+12.6,25.2)-12.6);
      float cones=1./(1.+.009*ring*ring+.006*p.x*p.x);
      float intake=1.-smoothstep(2.,37.,length(vec2(p.z,p.x+19.)));
      // Warm pools on the actual trunk and manifolds, falling away at
      // the rail. Under way only the aft accommodation has cabin lights.
      vec3 lit=(.66*cones+intake)*vec3(1.,.79,.53);
      totalEmissiveRadiance+=workNight*(room*occupied*vec3(.66,.365,.115)
         +workBerth*deck*lit*steel*(.66+.34*abs(objectNorm.y)));
      float salt=.055*cos(p.z*.23+.6*sin(.49*p.z))+.023*cos(p.z*.76+p.y*.41);
      diffuseColor.rgb*=1.+side*salt-.105*side*(1.-smoothstep(-3.,3.8,p.y));
      float ridge=abs(sin(.45*p.z+.037*sin(p.z*3.)));
      diffuseColor.rgb*=1.-side*.09*(1.-smoothstep(.01,.041,ridge));
    `)
    .replace('#include <opaque_fragment>',`
      // Broad sky reflection on the coated black hull, softer highlights
      // on the pale pipes. The nonspecular finish on the deck stays matte.
      float coatingRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      float edge=side*(.019+.23*coatingRim);
      outgoingLight+=vec3(.30,.51,.65)*edge*(1.-workNight*.86)*(.63+.37*normal.y);
      outgoingLight+=deck*coatingRim*.034*vec3(1.,.95,.88)*(1.-workNight*.84);
      #include <opaque_fragment>
    `);
  };
  const points=[];
  for(let k=-4;k<=3;k++)points.push(0,17.1,k*25.2);
  for(const sign of [1,-1])points.push(sign*15.3,19.86,15,sign*20,14.5,5,sign*25.6,14.65,-5,
    sign*10,38.45,105,sign*26.26,38.34,105.5);
  const work=glow(T,points,5.6);
  return {metal,apply(self,day,berth){
    night.value=1-day;alongside.value=berth?1:0;
    if(work.dots.parent!==self)self.add(work.dots);
    work.set(berth?night.value:0);
  },dispose(){work.dispose();metal.dispose()}};
}
