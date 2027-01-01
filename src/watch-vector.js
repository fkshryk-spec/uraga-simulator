// A narrow, read-only decoder for the geometry and attributes used below.
// https://mapbox.github.io/vector-tile-spec/ · https://openmaptiles.org/schema/
const decoder=new TextDecoder();
function varint(buf,state){
  let value=0,factor=1;
  for(let n=0;n<10&&state.i<buf.length;n++){
    const c=buf[state.i++];value+=(c&127)*factor;
    if(c<128)return value;
    factor*=128;
  }
  throw Error('Invalid map tile integer');
}
function fields(buf,visit){
  const s={i:0};
  while(s.i<buf.length){
    const key=varint(buf,s),wire=key&7;
    let value;
    if(!wire)value=varint(buf,s);
    else{
      const bytes=wire===2?varint(buf,s):wire===1?8:wire===5?4:-1;
      if(bytes<0||bytes>buf.length-s.i)throw Error('Invalid map tile field');
      value=buf.subarray(s.i,s.i+=bytes);
    }
    visit(key>>>3,value);
  }
}
function attribute(buf){
  let result;
  fields(buf,(key,v)=>{
    if(key===1)result=decoder.decode(v);
    else if(key===2)result=new DataView(v.buffer,v.byteOffset,v.length).getFloat32(0,true);
    else if(key===3)result=new DataView(v.buffer,v.byteOffset,v.length).getFloat64(0,true);
    else result=key===6?unzig(v):v;
  });
  return result;
}
const unzig=n=>(n>>>1)^-(n&1);
function geometry(buf,k,path,first){
  const s={i:0};let x=0,y=0;
  while(s.i<buf.length){
    const key=varint(buf,s),op=key&7,n=key>>>3;
    if(op===7){path?.closePath();continue;}
    if(op!==1&&op!==2||n>buf.length)throw Error('Invalid map feature');
    for(let i=0;i<n;i++){
      x+=unzig(varint(buf,s));y+=unzig(varint(buf,s));
      if(first)return [x*k,y*k];
      if(op===1)path.moveTo(x*k,y*k);
      else path.lineTo(x*k,y*k);
    }
  }
}
function readLayer(raw,visit,plateau=false,vessels=false){
  const features=[],keys=[],values=[];
  let name,extent=4096;
  fields(raw,(id,v)=>{
    if(id===1)name=decoder.decode(v);
    else if(id===2)features.push(v);
    else if(id===3)keys.push(decoder.decode(v));
    else if(id===4)values.push(v);
    else if(id===5)extent=v;
  });
  if(!extent||(vessels?name!=='vessels':plateau?name!=='PLATEAU_2023_LOD0':
    !['water','waterway','place','transportation','landcover','landuse','building'].includes(name)))return;
  const cache=new Map();
  for(const f of features){
    let shape,type;
    const props=Object.create(null);
    fields(f,(id,v)=>{
      if(id===4)shape=v;
      if(id===3)type=v;
      if(id!==2)return;
      const s={i:0};
      while(s.i<v.length){
        const k=keys[varint(v,s)],j=varint(v,s);
        if(j>=values.length||(vessels?!['kind','mmsi','name','source','length','beam','position_age_s','age_s','cog','sog','heading','type','nav_status'].includes(k):plateau?k!=='measured_height'&&k!=='cal_height_m':
          !['class','rank','name','name:en','name:ja','name:latin','brunnel','render_height'].includes(k)))continue;
        if(!cache.has(j))cache.set(j,attribute(values[j]));
        props[k]=cache.get(j);
      }
    });
    if(shape)visit(name,props,type,(path,first)=>geometry(shape,512/extent,path,first));
  }
}
// Decode just the footprint and optional numeric heights. No addresses,
// building identifiers or other attributes are unpacked or retained.
export function plateauFeatures(buf,visit){
  fields(new Uint8Array(buf),(key,v)=>{if(key===3)readLayer(v,visit,true);});
}
export const ocean='#123c54';
// Read only the geometry the perspective renderer needs. Polygon coordinates
// stay local to a tile to retain precision anywhere on the globe.
export function sceneryFeatures(buf,blocks,industry,edges,roads){
  const shore=new Path2D(),outlines=[];
  let current;
  const recorder={moveTo(x,y){current=[x,y];outlines.push(current);},
    lineTo(x,y){current.push(x,y);},closePath(){}};
  fields(new Uint8Array(buf),(key,v)=>{
    if(key!==3)return;
    readLayer(v,(layer,props,type,put)=>{
      if(roads&&layer==='transportation'&&type===2){
        if(!props.brunnel){
          const c=props.class;
          if(['motorway','trunk','primary','secondary','tertiary'].includes(c))put(roads.main);
          else if(['minor','service','unclassified','residential'].includes(c))put(roads.street);
        }
        return;
      }
      if(type!==3)return;
      if(!blocks){if(layer==='water')put(shore);return;}
      if(edges&&layer==='water'){
        put(shore);
        let u,v,a,b;
        put({moveTo(x,y){a=u=x;b=v=y;},lineTo(x,y){edges.push([u,v,x,y]);u=x;v=y;},
          closePath(){edges.push([u,v,a,b]);}});
      }
      if(industry&&layer==='landuse'&&['industrial','port','harbour'].includes(props.class))put(industry);
      if(roads?.wood&&layer==='landcover'&&props.class==='wood')put(roads.wood);
      if(roads?.town&&layer==='landuse'&&['residential','commercial','retail'].includes(props.class))put(roads.town);
      if(layer!=='building')return;
      const start=outlines.length;
      put(recorder);
      for(let j=start;j<outlines.length;j++)
        outlines[j].height=Math.max(3,Math.min(850,+props.render_height||8));
    });
  });
  return {shore,outlines};
}
export function vectorTile(buf,z,terrainOnly=false){
  const paths={},places=[],buildings=[];
  const path=name=>paths[name]??=new Path2D();
  function feature(layer,p,type,put){
    if(terrainOnly&&!['water','waterway','landcover'].includes(layer))return;
    const c=p.class;
    if(layer==='place'){
      if(!['city','town','village','suburb','neighbourhood','island','country','state'].includes(c)||!p.name)return;
      const point=put(null,true);
      if(point&&point.every(v=>v>=0&&v<512))places.push({point,name:p.name,en:p['name:en']||p['name:latin'],ja:p['name:ja'],rank:p.rank||10});
    }else if(layer==='transportation'){
      if(p.brunnel==='tunnel'||type!==2||['path','track','ferry','service','aerialway'].includes(c))return;
      put(path(p.brunnel==='bridge'?'bridge':['motorway','trunk','primary','secondary'].includes(c)?'main':'road'));
    }else if(layer==='water'&&type===3)put(path('water'));
    else if(layer==='waterway'&&type===2&&p.brunnel!=='tunnel')put(path('stream'));
    else if(layer==='landcover'&&type===3)put(path(c==='wood'?'wood':c==='sand'?'sand':'grass'));
    else if(layer==='landuse'&&type===3)put(path(['industrial','commercial','residential','harbour','port'].includes(c)?'town':'land'));
    else if(layer==='building'&&type===3&&z>=13){
      const height=Math.min(70,Math.max(4,Number(p.render_height)||8));
      const bucket=Math.min(3,Math.floor(height/14));
      put(buildings[bucket]??=new Path2D());
    }
  }
  fields(new Uint8Array(buf),(key,v)=>{if(key===3)readLayer(v,feature);});
  const tile=document.createElement('canvas');
  tile.width=tile.height=768;
  const ctx=tile.getContext('2d',{alpha:false});
  ctx.scale(1.5,1.5);
  ctx.fillStyle='#526e70';ctx.fillRect(0,0,512,512);
  const fill=(p,color)=>{if(p){ctx.fillStyle=color;ctx.fill(p);}};
  const line=(p,color,w)=>{if(p){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke(p);}};
  const {land,town,wood,grass,sand,water,stream,main,road,bridge}=paths;
  fill(land,'#547576');fill(wood,'#315e5b');fill(grass,'#477769');fill(sand,'#a0a28b');fill(town,'#718487');
  line(road,'#9aacae94',.62);line(main,'#3e5a61',2.2);line(main,'#d3c9a9',1.15);
  line(stream,'#205267',1.2);
  line(water,'#b6cfbd',2.2);fill(water,ocean);
  // A narrow inshore tint, fading to the open sea.
  if(water){
    ctx.save();ctx.clip(water);line(water,'#29899e26',12);line(water,'#459daa55',4);ctx.restore();
  }
  line(bridge,'#273e46',2.3);line(bridge,'#ced0bc',1.35);
  buildings.forEach((p,i)=>{
    ctx.save();ctx.translate(1,1);fill(p,'#233f4a');ctx.translate(-1,-1);
    for(let k=0;k<=i;k++){fill(p,'#527077');ctx.translate(-.35,-.8);}
    fill(p,['#aabab9','#b8c5be','#d2d6c8','#e5e4d7'][i]);ctx.restore();
  });
  return {tile,places,wet:(u,v)=>water?ctx.isPointInPath(water,u*768,v*768):false};
}

// Public vessel layer only. Ignore station IDs and receiver metadata.
export function vesselTile(buffer,visit){
  fields(new Uint8Array(buffer),(key,data)=>{
    if(key===3)readLayer(data,(_,props,type,read)=>{
      if(type!==1||props.kind!=='vessel')return;
      const p=read(null,true);if(p)visit(props,p[0]/512,p[1]/512);
    },false,true);
  });
}
