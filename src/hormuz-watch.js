// The simulated separator is shared with the local strait view. Red overlays
// are visual aids only. No security boundary, current closure or depth implied.
import lanes from './hormuz-lanes.json' with {type:'json'};
import aden from './aden-lanes.json' with {type:'json'};
import lombok from './lombok-lanes.json' with {type:'json'};
const mid=lanes.separation[0],flank=lanes.south[0],far=lanes.north[0];
const inGulf=s=>s.region==='me'&&s.lat>24&&s.lon>47&&s.lon<59;
const rad=Math.PI/180;
function enclosed(p,region=mid){
  let inside=false;
  for(let i=1;i<region.length;i++){
    const [x,y]=region[i-1],[u,v]=region[i];
    if((y>p.lat)!==(v>p.lat)&&p.lon<x+(p.lat-y)*(u-x)/(v-y))inside=!inside;
  }
  return inside;
}
export function straitNotice(s){
  if(s.id==='me-yanbu'){
    if(s.lat>23.73&&s.lat<23.86&&s.lon>38.3&&s.lon<38.47)return '港内注意　原油桟橋・係留設備（模擬）';
    if(s.lon>36&&s.lon<44.1&&s.lat>12.36&&s.lat<24.2){
      if(aden.some(z=>z.id!=='irtc'&&enclosed(s,z.separation)))return '注意　分離帯内（模擬）';
      if(s.lat<13.31)return 'バブ・エル・マンデブ海峡　分離帯に注意（模擬）';
      if(s.lat<14.18)return 'ハニシュ諸島　南航帯・分離帯に注意（模擬）';
      return '紅海　サンゴ礁・浅瀬に注意（模擬）';
    }
    if(s.lon>=43.5&&s.lon<54&&s.lat>=11.3&&s.lat<15.1){
      const irtc=aden.find(z=>z.id==='irtc');
      if(enclosed(s,irtc.separation))return 'アデン湾　推奨航路の緩衝帯内（模擬）';
      if(enclosed(s,irtc.outbound)||enclosed(s,irtc.inbound))return 'アデン湾　推奨航路の緩衝帯に注意（模擬）';
      return 'アデン湾　現況・通航可否は未確認';
    }
    if(s.lon>=95.83&&s.lon<103.45&&s.lat>=1&&s.lat<6.6)return 'マラッカ海峡　浅瀬・横切り船に注意（模擬）';
    if(s.lon>=103.45&&s.lon<104.63&&s.lat>.95&&s.lat<1.6)return 'シンガポール海峡　横切り船・分離帯に注意（模擬）';
    return '';
  }
  if(s.id==='me-japan'){
    if(lombok.separation.some(strip=>enclosed(s,strip)))return '注意　分離帯内（模擬）';
    if(s.lon>115.2&&s.lon<116.55&&s.lat> -9.25&&s.lat< -7.92)return 'ロンボク海峡　横切り船・分離帯に注意（模擬）';
    if(s.lon>116&&s.lon<120.4&&s.lat> -4.1&&s.lat<2.3)return 'マカッサル海峡　島しょ・浅瀬に注意（模擬）';
    if(s.lon>=56.55&&s.lon<57.46&&s.lat>=25.95&&s.lat<26.33)return 'ホルムズ海峡東口　現況・通航可否は未確認';
  }
  if(!inGulf(s))return '';
  if(s.lon<50.31&&s.lat>26.49&&s.lat<26.82)return '港内注意　原油桟橋・係留設備（模擬）';
  if(s.lon>56.19&&s.lon<56.84&&s.lat>26.30&&s.lat<26.80){
    if(enclosed(s))return '注意　分離帯内（模擬）';
    return s.lat>26.57?'ホルムズ海峡　分離帯に注意（模擬）':'ホルムズ海峡　分離帯・島しょに注意（模擬）';
  }
  if(s.lon>56.49&&s.lat<26.33)return 'オマーン湾　現況・通航可否は未確認';
  if(s.lon>54.1&&s.lon<55.8&&s.lat<26.42)return '島しょ部　岩礁・浅瀬に注意（模擬）';
  return 'ペルシャ湾　現況・通航可否は未確認';
}
export function laneChart(g,project,track){
  if(track.route.region!=='me')return;
  g.save();
  g.fillStyle='rgba(238,49,48,.25)';g.strokeStyle='#ff6861';g.lineWidth=1.7;
  if(track.route.id==='me-yanbu'){
    for(const z of aden)for(const key of ['outbound','inbound','separation']){
      const strip=key==='separation';
      g.strokeStyle=strip?'#ff6861':key==='outbound'?'#96dbff':'#f9ca80';
      g.setLineDash(strip?[]:[5,4]);g.lineWidth=strip?1.7:1;
      g.beginPath();
      z[key].forEach(([lon,lat],i)=>g[i?'lineTo':'moveTo'](...project(lon,lat)));
      if(strip)g.fill();
      g.stroke();
    }
    g.restore();return;
  }
  for(const path of [mid,flank,far]){
    g.setLineDash(path===mid?[]:[4,4]);g.beginPath();
    path.forEach(([lon,lat],i)=>g[i?'lineTo':'moveTo'](...project(lon,lat)));
    if(path===mid)g.fill();
    g.stroke();
  }
  if(track.route.id==='me-japan'){
    for(const group of ['separation','precaution','north','south']){
      g.strokeStyle=group==='precaution'?'#ffd174':'#ff6861';
      g.setLineDash(group==='separation'?[]:[4,4]);
      for(const line of lombok[group]){
        g.beginPath();
        line.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](...project(x,y)));
        if(group==='separation')g.fill();
        g.stroke();
      }
    }
  }
  g.restore();
}
// Anchor curtains to the chart instead of the eye. Limit their apparent
// height when alongside so that traffic, sea marks and the horizon stay legible.
export function maritimeCurtains(T,scene,west=false){
  const root=new T.Group(),pieces=[];
  root.name='Simulated caution edges';root.userData.caution=true;scene.add(root);
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{},vertexShader:`
    varying vec2 panel;
    varying float distanceM;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      distanceM=length(p.xyz);panel=uv;
      p.y+=uv.y*min(134.,4.+distanceM*.018);
      gl_Position=projectionMatrix*p;
    }`,fragmentShader:`
    varying vec2 panel;
    varying float distanceM;
    void main(){
      float h=panel.y;
      float rule=smoothstep(.79,.92,h);
      float band=step(.32,fract(panel.x*.0035))*smoothstep(0.,.13,h);
      float opacity=(.12+.14*(1.-h)+.57*rule+.04*band)*(1.-smoothstep(7800.,13400.,distanceM));
      gl_FragColor=vec4(1.,.066+.085*rule,.043+.025*rule,opacity);
      #include <colorspace_fragment>
    }`});
  mat.forceSinglePass=true;
  function edge(points){
    const [lon,lat]=points[0],k=Math.cos(lat*rad)*111195;
    let u=0,extent=0;const pos=[],uv=[],ix=[];
    for(let i=0;i<points.length;i++){
      const [a,b]=points[i],x=(a-lon)*k,z=(lat-b)*111195;
      if(i){
        const n=i*2;
        u+=Math.hypot(x-pos[pos.length-3],z-pos[pos.length-1]);
        ix.push(n-2,n-1,n,n,n-1,n+1);
      }
      extent=Math.max(extent,Math.hypot(x,z));
      pos.push(x,.1,z,x,.1,z);uv.push(u,0,u,1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
    const mesh=new T.Mesh(geo,mat);
    mesh.frustumCulled=false;mesh.renderOrder=4;
    pieces.push({mesh,lon,lat,k,extent});root.add(mesh);
  }
  // Draw the actual separator. The opposite edge is already represented on
  // the plot and is never a second wall across the outbound lane.
  if(west){
    for(const zone of aden){
      // Split the long virtual buffer so a single far vertex cannot suppress
      // the whole warning, or extend transparency beyond the view's horizon.
      const points=zone.separation;
      for(let j=1;j<points.length;j++){
        const [x,y]=points[j-1],[a,b]=points[j],n=Math.ceil(Math.hypot(x-a,y-b)*10);
        const at=i=>[x+(a-x)*i/n,y+(b-y)*i/n];
        for(let i=0;i<n;i++)edge([at(i),at(i+1)]);
      }
    }
  }else{
    edge(mid.slice(1,5));edge([...mid.slice(5),mid[1]]);
    for(const line of lombok.separation)edge(line);
  }
  return {edge,draw(s){
    root.visible=west?s.lon<54:inGulf(s)||s.id==='me-japan'&&s.lon>115&&s.lon<116.8&&s.lat> -9.5&&s.lat< -7.7;if(!root.visible)return;
    const k=111195*Math.cos(s.lat*rad);
    for(const p of pieces){
      const x=k*(p.lon-s.lon),z=111195*(s.lat-p.lat);
      p.mesh.visible=Math.hypot(x,z)<p.extent+13400;
      if(!p.mesh.visible)continue;
      p.mesh.position.set(x,0,z);p.mesh.scale.x=k/p.k;
    }
  },dispose(){root.removeFromParent();for(const p of pieces)p.mesh.geometry.dispose();mat.dispose();}};
}
