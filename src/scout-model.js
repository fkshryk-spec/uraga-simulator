import * as T from 'three';

// Original, unmarked visual models for the simulator. LOA, span, single radial
// and three-blade propeller from https://www.combinedfleet.com/ijna/c6n.htm
// and https://www.combinedfleet.com/ijna/e13a.htm. Low wing and twin float
// arrangement: https://www.awm.gov.au/collection/C237756 . Airfoils, colours,
// openings and offsets are illustrative. Coordinates: metres, -Z ahead, Y up.
const green=0x36554e,edge=0x223e3b,light=0x557167,belly=0xc0c6bc,steel=0x7f9090,
  black=0x202b31,tyre=0x242629,glass=0x284659,glint=0x618594,ochre=0xe4ae42;
const sides=[-1,1],tau=2*Math.PI;
const ring=(n,vertex)=>Array.from({length:n},(_,i)=>vertex(Math.cos(tau*i/n),Math.sin(tau*i/n),i));

// Each rigid assembly is a single draw call. Colours are baked per face,
// so no external texture or shared mutable global model is required.
function batch(){
  const positions=[],colors=[],tint=new T.Color();
  function tri(color,a,b,c){
    positions.push(...a,...b,...c);
    const {r,g,b:blue}=tint.setHex(color);
    colors.push(r,g,blue,r,g,blue,r,g,blue);
  }
  function loft(rows,paint){
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j];
      for(let i=0;i<a.length;i++){
        const k=(i+1)%a.length,col=typeof paint==='function'?paint(i,j):paint;
        tri(col,a[i],a[k],b[k]);tri(col,a[i],b[k],b[i]);
      }
    }
    for(const end of [0,rows.length-1]){
      const row=rows[end],col=typeof paint==='function'?paint(0,end):paint;
      for(let i=2;i<row.length;i++)tri(col,row[0],row[end?i-1:i],row[end?i:i-1]);
    }
  }
  function rod(color,a,b,r,n=6){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=axis.clone().cross(Math.abs(axis.z)<.9?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
    const v=axis.clone().cross(u);
    loft([a,b].map(p=>ring(n,(x,y)=>new T.Vector3().fromArray(p).addScaledVector(u,x*r).addScaledVector(v,y*r).toArray())),color);
  }
  function add(group,mat,name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);return mesh;
  }
  return {loft,rod,add};
}

function engine(prop,count=3,front=false){
  const rows=[[-.61,.025],[-.56,.113],[-.465,.194],[-.32,.251],[-.174,.26],[-.14,.228],[.075,.22]];
  if(!front)prop.loft(rows.map(([z,r])=>ring(16,(c,s)=>[r*c,r*s,z])),(_,j)=>j===5?edge:steel);
  for(let i=0;i<count;i++){
    const a=i*tau/count+(front?Math.PI/2:0),ca=Math.cos(a),sa=Math.sin(a);
    const section=[[.135,.05,0],[.38,.079,-.02],[.72,.123,-.005],[1.14,.11,.045],
      [1.39,.083,.077],[1.48,.06,.093],[1.53,.022,.1]];
    prop.loft(section.map(([y,r,sweep])=>ring(8,(c,s)=>{
      const x=(front?-1:1)*(sweep+r*c);
      return [ca*x-sa*y,sa*x+ca*y,r*c*(.83-.45*y)+.018*s];
    })),(_,j)=>j>=5?ochre:0x413831);
  }
}

function flyingSurfaces(body,base,L,halfSpan,water,biplane){
  // Section loops follow the rounded leading edge and thin trailing edge.
  const section=[[0,0],[.027,.048],[.12,.078],[.31,.087],[.56,.067],[.81,.035],[1,.004],
    [.81,-.013],[.56,-.027],[.31,-.039],[.12,-.041],[.027,-.026]];
  for(const s of sides){
    const main=[[.23,0,-2.24,3.08],[.95,0,-2.15,2.88],[.979,.004,-2.15,2.873],
      [2.32,.093,-1.96,2.45],[halfSpan*.81,.34,-1.56,1.69],
      [halfSpan-.42,.421,-1.37,1.34],[halfSpan-.145,.45,-1.21,1.01],
      [halfSpan-.027,.462,-1.058,.662],[halfSpan,.465,-.883,.312]];
    body.loft(main.map(([x,y,z,w])=>section.map(([t,h])=>[s*x,base-.365+y+w*h,z+w*t*(biplane ? .73 : 1)])),
      (i,j)=>j>2&&j<=5&&(i===0||i===11)?ochre:i>5?belly:j===2?edge:i===5?light:green);
    if(biplane){
      const upper=[[0,-2.57,1.95],[2.25,-2.52,1.86],[4.24,-2.36,1.64],
        [5.04,-2.19,1.39],[5.4,-1.93,.83],[5.49,-1.62,.31]];
      body.loft(upper.map(([x,z,w])=>section.map(([t,h])=>[s*x,base+1.62+w*h,z+t*w])),
        i=>i>5?belly:i===0?ochre:green);
      for(const d of [-2.15,-.97]){
        body.rod(steel,[s*.391,base+.38,d+.19],[s*.86,base+1.62,d],.044);
        body.rod(green,[s*3.417,base-.14,-1.25],[s*3.73,base+1.62,d+.036],.071);
      }
      body.rod(edge,[s*.79,base+1.62,-1.14],[s*3.417,base-.14,-1.25],.009,4);
    }
    const tip=L*.5;
    const tail=[[.03,-1.92,1.68],[1.42,-1.45,1.18],[2.08,-1.125,.824],[2.32,-.9,.535],[2.38,-.77,.24]];
    body.loft(tail.map(([x,z,w])=>section.map(([u,h])=>[s*x,base+.35+.057*x+w*h,tip+z+u*w])),
      i=>i>5?belly:i===5?light:green);
    const seam=(x,y,z)=>[s*x,base+y,z];
    if(!biplane)body.rod(edge,seam(2.32,-.174,.024),seam(halfSpan-.4,.104,-.28),.012,4);
    body.rod(s<0?0xab4240:0x619783,seam(halfSpan-.04,.1,-.83),seam(halfSpan-.04,.1,-.61),.036);
  }
  const fin=[[.19,-2.13,2.06],[.48,-1.664,1.664],[1.18,-1.125,1.095],
    [1.72,-.847,.727],[1.931,-.677,.433],[1.96,-.544,.212]];
  body.loft(fin.map(([y,z,w])=>section.map(([u,h])=>[(h-.02)*w,base+y*(biplane ? .92 : water?1.045:1),L/2+z+w*u])),
    i=>i===5||i===6?light:green);
}

function undercarriage(part,base,water,index){
  if(water){
    // A raised bow, planing step and tapered stern on each individual float.
    function float(x,y,d,sx,sy,sz){
      const stations=[[-4.66,.015,.54,.625],[-4.47,.18,.38,.674],[-4.15,.325,.18,.708],
        [-3.2,.46,.038,.772],[-1.28,.462,0,.763],[.064,.42,0,.688],[.085,.42,.174,.684],
        [1.92,.288,.284,.613],[3.41,.153,.421,.582],[3.78,.038,.497,.554]];
      part.loft(stations.map(([z,w,low,top])=>[
        [0,0],[.92,.22],[1,.69],[.86,.883],[.48,.989],[0,1],[-.48,.989],[-.86,.883],[-1,.69],[-.92,.22]
      ].map(([u,v])=>[x+u*w*sx,y+(low+v*(top-low))*sy,d+z*sz])),i=>i===0||i===9?edge:i===1||i===8?belly:green);
    }
    if(index===3||index===4){
      // Central float and two smaller, raised stabilisers. Outriggers are fixed.
      const twinWing=index===3;
      float(0,0,0,1.25,1.23,twinWing ? .845 : 1.025);
      for(const z of [-1.915,.128]){
        part.rod(green,[0,.764,z],[0,base-.53,z+.21],twinWing ? .125 : .258,9);
        for(const s of sides)part.rod(steel,[s*.217,.79,z],[s*.894,base-.31,z+.225],.044);
      }
      for(const s of sides){
        const x=s*(twinWing?4.286:5.297);
        float(x,.405,-1.109,.512,.626,.326);
        for(const z of [-1.485,-.943])part.rod(green,[x,.747,z],[x,base-.016,z+.16],twinWing ? .052 : .095);
      }
      return;
    }
    for(const s of sides){
      const x=s*(index===5?1.772:1.57);
      float(x,0,0,1,1,index===5 ? .955 : 1);
      for(const z of [-1.98,.11]){
        part.rod(steel,[x,.62,z],[s*.365,base-.38,z+.25],.084,8);
        part.rod(steel,[x,.62,z],[s*2.245,base-.33,z+.23],.074,8);
        part.rod(edge,[x,.632,z],[s*.48,base-.366,-1.61-z],.018,5);
      }
      part.rod(steel,[x,.62,-1.98],[x,.63,.11],.042,5);
    }
    return;
  }
  for(const s of [-1,0,1]){
    const x=1.54*s,z=s?-1.61:4.32,r=s ? .322 : .148,w=r*.55;
    part.rod(steel,[x,r,z],[x*.94,s?base-.35:base+.11,z+.153],s ? .069 : .045);
    part.rod(edge,[x,r+.17,z],[x*.63,s?base-.445:base+.12,z+.49],.037);
    if(s)part.rod(belly,[x*.982,.69,z+.06],[x*.942,base-.35,z+.143],.111);
    part.loft([[-.55,.76],[-.43,.958],[-.26,1],[.26,1],[.43,.958],[.55,.76]]
      .map(([dx,k])=>ring(16,(c,t)=>[x+dx*w,r+k*r*c,z+k*r*t])),tyre);
    part.rod(steel,[x-w*.59,r,z],[x+w*.59,r,z],r*.48,12);
  }
}

// Plan dimensions, canopy and propeller types from the F1M, E15K, E16A
// entries at https://www.combinedfleet.com/ijna/ . E15K dimensions also
// compared to https://pacificwrecks.com/aircraft/e15/tech.html .
// Biplane layout: https://www.historyofwar.org/articles/weapons_mitsubishi_F1M.html
const floatModels={2:[11.30,14.50,2.566],3:[9.50,11,2.19],4:[11.59,14,2.902],5:[10.83,12.81,2.742]};
export function makeScout(floatplane=false,index=0){
  const water=Boolean(floatplane);
  const [L,span,base]=water?(floatModels[index]??floatModels[2]):[11,12.5,2];
  const biplane=water&&index===3,dual=water&&index===4;
  const group=new T.Group(),mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:18,specular:0x292c2a});
  group.name=water?'floatplane':'scout';
  const nose=-L/2;
  const body=batch(),prop=batch(),gear=batch();
  const stations=[[.775,.39,.39,0],[.836,.57,.59,0],[.976,.67,.684,0],[1.35,.69,.7,0],
    [1.865,.674,.692,0],[1.94,.646,.655,0],[2.02,.611,.624,.009],[2.39,.611,.675,.018],
    [3.617,.599,.675,.059],[4.45,.57,.633,.072],[6.244,.484,.571,.093],[7.14,.414,.478,.108],
    [8.734,.306,.32,.169],[L-1,.19,.256,.209],[L-.16,.071,.128,.285],[L,.019,.063,.334]];
  body.loft(stations.map(([z,w,h,y],i)=>ring(24,(x,v)=>[x*w,base+y+v*h,nose+(i>=8&&i<=12&&biplane?z*.853:z)])),
    (i,j)=>j<2?black:j<6?(water?edge:0x263439):j===6?black:i>=14&&i<=21?belly:green);
  // Radial engine face, ring and cooling flaps.
  body.rod(black,[0,base,nose+.697],[0,base,nose+.864],.46,24);
  for(let i=0;i<14;i++){
    const k=tau*i/14,radial=(r,z)=>[Math.sin(k)*r,base+Math.cos(k)*r,nose+z];
    body.rod(steel,radial(.227,.698),radial(.417,.698),.047);
    body.rod(edge,radial(.682,1.722),radial(.686,1.945),.036);
  }
  // Framed tandem greenhouse. Individual hoops follow the canopy sections.
  const canopy=[[-2.514,.341,.511,.156],[-2.114,.431,.518,.693],[-1.612,.457,.49,.765],
    [-1.031,.448,.471,.75],[-.476,.445,.456,.736],[.126,.422,.422,.714],
    [.652,.397,.401,.699],[1.255,.367,.359,.654],[1.758,.316,.326,.518],[2.145,.251,.279,.219]];
  const hoops=canopy.map(([z,w,y,h])=>Array.from({length:9},(_,i)=>{
    const a=i*Math.PI/8;
    const scale=dual ? .806 : water&&index===5 ? .72 : 1;
    return [w*Math.cos(a),base+y+h*Math.sin(a),z*scale];
  }));
  if(biplane){
    for(const z of [-.52,.67]){
      body.loft([.391,.74].map(y=>ring(12,(u,v)=>[u*.345,base+y,z+.449*v])),black);
      body.rod(glint,[-.286,base+.84,z-.28],[.286,base+.84,z-.28],.104);
    }
  }else{
    body.loft(hoops,(i,j)=>i===8?green:j===1||i===3?glint:glass);
    for(const hoop of hoops)for(let i=1;i<9;i++)body.rod(edge,hoop[i-1],hoop[i],.022,5);
    for(const i of [1,4,7])for(let j=1;j<hoops.length;j++)body.rod(green,hoops[j-1][i],hoops[j][i],.026,5);
    body.rod(edge,[0,base+.337,2.29],[0,base+1.406,2.41],.032);
    body.rod(edge,[0,base+1.406,2.41],[0,base+1.76,L/2-.61],.009,4);
  }
  flyingSurfaces(body,base,L,span/2,water,biplane);
  undercarriage(gear,base,water,index);
  engine(prop,dual?2:3);
  body.add(group,mat,'airframe');
  const support=gear.add(group,mat,water?'floats':'gear');
  const spinner=prop.add(group,mat,'propeller');
  spinner.position.set(0,base,nose+.61);
  if(dual){
    const front=batch();
    engine(front,2,true);
    const counter=front.add(group,mat,'counter-propeller');
    counter.position.set(0,base,nose+.394);
    Object.defineProperty(group.userData,'counter',{value:counter});
  }
  // Exclude circular references from Three's userData serialization.
  Object.defineProperties(group.userData,{propeller:{value:spinner},gear:{value:water?null:support}});
  return group;
}
