// Local coordinates are metres, bow towards -Z. The translucent overlay
// reveals submerged gear through the water shader when requested.
const BLACK=0x18252b, WHITE=0xfff3df, RED=0xf13a36, GREEN=0x0cbd60;
export function fishingMeshes(T,root,p,makeBoat,mode,night){
  const {g}=p,kind=g.method,deep=mode==='depth',shown=mode!=='off',owned=[];
  const keep=v=>{owned.push(v);return v;};
  function group(parent,name){
    const node=new T.Group();node.name=name;parent.add(node);return node;
  }
  const zone=group(root,kind),detail=group(zone,'submerged');
  const underwater=group(detail,'gear');
  const orange=0xe99827,nav=0x65e3e9;
  const basic=(color,opacity=1)=>keep(new T.MeshBasicMaterial({color,side:T.DoubleSide,
    transparent:opacity<1,opacity,depthWrite:opacity===1}));
  function place(parent,geometry,mat,x,y,z){
    const o=new T.Mesh(keep(geometry),mat);
    parent.add(o);o.position.set(x,y,z);return o;
  }
  function panels(parent,coords,color,opacity=1){
    if(!coords.length)return;
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    const obj=place(parent,geo,basic(color,opacity),0,0,0);obj.renderOrder=12;return obj;
  }
  const sticks=[],cords=[],net=[];
  const dark=basic(BLACK);
  function segments(parent,coords,color,opacity){
    if(!coords.length)return;
    const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    const obj=new T.LineSegments(geo,keep(new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false})));
    parent.add(obj);obj.renderOrder=14;
  }
  function batch(parent,geo,points,color){
    if(!points.length){geo.dispose();return;}
    const obj=keep(new T.InstancedMesh(keep(geo),basic(color),points.length));
    points.forEach((q,i)=>obj.setMatrixAt(i,new T.Matrix4().makeTranslation(...q)));
    parent.add(obj);return obj;
  }
  function mark(parent,x,y,z,color,diver=false){
    const o=group(parent,'flag');o.position.set(x,y,z);o.rotation.y=.46;
    const rect=(l,t,w,h,c)=>panels(o,[l,t,0,l+w,t,0,l+w,t-h,0,l,t,0,l+w,t-h,0,l,t-h,0],c);
    if(diver){
      rect(0,0,.54,1,WHITE);
      panels(o,[.54,0,0,1.21,0,0,.85,-.5,0,.54,0,0,.85,-.5,0,.54,-1,0,.54,-1,0,.85,-.5,0,1.21,-1,0],0x185997);
    }else{
      rect(0,0,1.78,1,color);rect(0,-.36,1.78,.27,WHITE).position.z=.01;
    }
  }
  const d=g.depth;
  if(shown){
    const markers=[],floats=[],lamps=[];
    g.buoys.forEach(([x,z],i)=>{
      const pole=i===0||i===g.buoys.length-1||kind==='raft'||i%5===0;
      if(pole){
        markers.push([x,.2,z]);sticks.push(x,.16,z,x,2.2,z);
        if(night)lamps.push([x,2.2,z]);
        else mark(zone,x,2.2,z,kind==='raft'?orange:RED);
      }else floats.push([x,.09,z]);
    });
    for(const [[x,z],[a,b]] of g.anchors){
      sticks.push(x,.15,z,x+(a-x)*.04,.01,z+(b-z)*.04);
      cords.push(x,.1,z,a,-d,b);
    }
    for(const path of g.ropes){
      for(let i=1;i<path.length;i++){
        const [x,z]=path[i-1],[a,b]=path[i],fixed=kind==='pots'||kind==='longline';
        const y=fixed?-4:1;
        cords.push(x,y,z,a,-d*.62,b);
        if(!fixed)sticks.push(x,y,z,x+(a-x)*.08,.04,z+(b-z)*.08);
        if(fixed){
          cords.push(x,.1,z,x,y,z,a,.1,b,a,-d*.62,b);
          for(let t=.04;t<1;t+=.05){
            const k=z+t*(b-z),v=y+(-d*.62-y)*t;
            cords.push(x,v,k,x+1.6,-d,k+.3);
            if(kind==='pots')cords.push(x+1.6,-d,k+.3,x+2.4,-d+.31,k+.3,x+2.4,-d+.31,k+.3,x+2.7,-d,k+.3);
          }
        }
      }
    }
    for(const path of g.nets){
      const bag=['komase','pair','trawl'].includes(kind);
      const top=bag?-d*.62:kind==='drift'?-1:0;
      for(let j=1;j<path.length;j++){
        const [x,z]=path[j-1],[a,b]=path[j];
        const u=bag&&j>1?-d*.87:top,v=bag&&j<path.length-1?-d*.87:top;
        net.push(x,u,z,x,-d,z,a,-d,b,x,u,z,a,-d,b,a,v,b);
        cords.push(x,u,z,a,v,b,x,-d,z,a,-d,b);
        const n=Math.ceil(Math.hypot(x-a,z-b)/6);
        for(let j=0;j<n;j++){
          const t=j/n,r=x+(a-x)*t,s=z+(b-z)*t;
          cords.push(r,u+(v-u)*t,s,r,-d,s);
          if(!bag&&kind!=='drift')floats.push([r,.05,s]);
        }
        if(kind==='raft'){
          sticks.push(x,.19,z,a,.19,b,x+.3,.27,z+.3,a+.3,.27,b+.3);
          for(let t=.1;t<1;t+=.16)floats.push([x+(a-x)*t,.12,z+(b-z)*t]);
        }
      }
      if(bag){
        const [[x,z],[a,b],[r,s],[u,v]]=path;
        net.push(x,top,z,a,-d*.87,b,r,-d*.87,s,x,top,z,r,-d*.87,s,u,top,v,
          x,-d,z,u,-d,v,r,-d,s,x,-d,z,r,-d,s,a,-d,b);
      }
    }
    batch(zone,new T.SphereGeometry(.48,9,6),markers,orange);
    batch(zone,new T.SphereGeometry(kind==='raft'?.39:.21,6,4),floats,kind==='raft'?0x32546d:WHITE);
    batch(zone,new T.SphereGeometry(.23,6,4),lamps,0xffda74);
    segments(zone,sticks,0xcba577,.96);
    panels(underwater,net,nav,.27);segments(underwater,cords,0xffd781,.79);
  }
  const trawl=kind==='pair'||kind==='trawl';
  const boats=g.boats.slice();
  if(p.mine&&!boats.length)boats.push({x:0,z:0,kind:'fish',length:20});
  const vessels=boats.map((b,i)=>{
    const holder=group(zone,'fishing-vessel'),moving=group(holder,'under way');
    if(!(p.mine&&!i))holder.add(makeBoat('fishing',b.length,b.length*.255));
    const pole=b.length*.45+1;
    place(holder,new T.CylinderGeometry(.04,.06,pole,5),dark,0,pole/2,0);
    const lamp=(parent,x,y,z,color)=>place(parent,new T.SphereGeometry(.27,7,5),basic(color),x,y,z);
    if(b.kind==='left'||b.kind==='right')mark(holder,0,pole-2.8,0,b.kind==='left'?RED:GREEN);
    const active=!['lamp','carrier','diver'].includes(b.kind);
    if(b.kind==='diver')mark(holder,0,pole,0,WHITE,true);
    const extended=kind==='gill'||kind==='longline'||kind==='drift'||kind==='pots';
    let setting,hauling;
    if(night){
      if(active){
        lamp(holder,0,pole,0,trawl?GREEN:RED);lamp(holder,0,pole-1.35,0,WHITE);
        if(extended)lamp(holder,0,pole-2.4,b.length*.35,WHITE);
        if(kind==='pair'&&b.length>=20){
          setting=group(holder,'setting');hauling=group(holder,'hauling');
          for(const op of [setting,hauling]){
            lamp(op,0,pole-3.2,-2,WHITE);lamp(op,0,pole-4.3,-2,op===setting?WHITE:RED);
          }
        }
      }else lamp(holder,0,pole,0,WHITE);
      lamp(moving,-b.length*.12,2,0,RED);lamp(moving,b.length*.12,2,0,GREEN);lamp(moving,0,2,b.length*.45,WHITE);
    }else if(active){
      place(holder,new T.ConeGeometry(.52,1,9),dark,0,pole-.5,0).rotation.z=Math.PI;
      place(holder,new T.ConeGeometry(.52,1,9),dark,0,pole-1.5,0);
      if(extended)place(holder,new T.ConeGeometry(.52,1,9),dark,0,pole-3,b.length*.35);
    }
    return t=>{
      holder.position.set(b.x,.06*Math.sin(t*1.6+i),b.z);holder.rotation.y=-(b.heading||0);
      moving.visible=!!p.moving&&b.kind!=='lamp';
      if(setting){const phase=(t-p.start)%420;setting.visible=phase<24;hauling.visible=phase>386;}
    };
  });
  let shadow,fish;
  if(shown&&p.school){
    const sh=p.school;
    shadow=place(detail,new T.SphereGeometry(sh.radius,14,6),basic(0x105875,.28),0,0,0);
    shadow.scale.set(1,.11,.65);shadow.renderOrder=11;
    const coords=[];
    for(let j=0;j<44;j++){
      const a=j*2.399,r=sh.radius*Math.sqrt((j+1)/44),x=r*Math.cos(a),z=.64*r*Math.sin(a),y=Math.sin(j*7.4)*1.4;
      coords.push(x,y,z-.55,x-.16,y+.07,z+.17,x+.16,y-.07,z+.17,x,y,z+.12,x-.2,y,z+.39,x+.2,y,z+.39);
    }
    fish=panels(detail,coords,0x91e4ea,.86);
  }
  // Water writes to the depth buffer on some quality presets. This is
  // a schematic see-through overlay, so only the underwater group bypasses
  // that buffer; surface boats and marker poles keep normal occlusion.
  detail.traverse(o=>{if(o.material){o.material.depthTest=false;o.material.depthWrite=false;o.renderOrder+=70;}});
  return {
    update(t,dist){
      zone.position.set(p.x,0,p.z);zone.rotation.y=-p.h;
      detail.visible=shown&&(deep||dist<110);
      underwater.scale.y=g.depth/d;
      vessels.forEach(run=>run(t));
      if(shadow){
        const sh=p.school;
        shadow.position.set(sh.x,-sh.depth,sh.z);shadow.material.opacity=sh.density*.4;
        fish.visible=dist<145;fish.position.copy(shadow.position);fish.rotation.y=-sh.heading-.12*Math.sin(t*2);
        fish.geometry.setDrawRange(0,6*Math.floor(44*sh.density));
      }
    },
    release(){zone.removeFromParent();owned.forEach(resource=>resource.dispose());}
  };
}
