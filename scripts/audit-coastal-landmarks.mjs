// Offline inspection only. Node 24: node scripts/audit-coastal-landmarks.mjs <output-directory>
// No downloads, site UI or mutation of the published area and navigation data.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {strict as assert} from 'node:assert';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=k=>JSON.parse(readFileSync(join(root,'data',k+'.json'),'utf8'));
const M=111195,rad=Math.PI/180,cos=y=>Math.cos(y*rad);
const wrap=x=>x-Math.floor((x+180)/360)*360;
const fmt=(x,d=1)=>Number.isFinite(x)?+x.toFixed(d):'';
const gap=(a,b)=>M*Math.hypot(wrap(a.lon-b.lon)*cos((a.lat+b.lat)/2),a.lat-b.lat);
const grouped=(a,key)=>Object.entries(Object.groupBy(a,key));
const counts=(a,key)=>Object.fromEntries(grouped(a,key).map(([k,v])=>[k,v.length]));
const fields=x=>[fmt(x.lon,7),fmt(x.lat,7)];
const csvText=x=>{
  const s=String(x??'');
  return '"'+(typeof x==='string'&&/^[=+@\-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
};

// Search the nearest line segment, rather than the nearest vertex or polygon centroid.
// Japan only. 0.01 degree buckets exceed the 150 m query radius at these latitudes.
export function shoreIndex(){
  const bins=new Map(),key=(x,y)=>x*10000+y;
  function add(id,[x,y],[u,v]){
    if(x===u&&y===v)return;
    if(Math.abs(x-u)>0.1||Math.abs(y-v)>0.1){
      const h=[(x+u)/2,(y+v)/2];add(id,[x,y],h);add(id,h,[u,v]);return;
    }
    const edge={id,x,y,u,v};
    for(let i=Math.floor(Math.min(x,u)*100);i<=Math.floor(Math.max(x,u)*100);i++){
      for(let j=Math.floor(Math.min(y,v)*100);j<=Math.floor(Math.max(y,v)*100);j++){
        const k=key(i,j);if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(edge);
      }
    }
  }
  function nearest(lon,lat){
    const mx=M*cos(lat),i=Math.floor(lon*100),j=Math.floor(lat*100);
    let best=150,id=null;
    for(let x=i-1;x<=i+1;x++)for(let y=j-1;y<=j+1;y++){
      for(const a of bins.get(key(x,y))??[]){
        const s=(lon-a.x)*mx,t=(lat-a.y)*M,u=(a.u-a.x)*mx,v=(a.v-a.y)*M;
        const f=Math.min(1,Math.max(0,(u*s+v*t)/(u*u+v*v)));
        const d=Math.hypot(s-u*f,t-v*f);
        if(d<=best){best=d;id=a.id;}
      }
    }
    return id;
  }
  return {add,nearest};
}

// Sample every retained N03 edge, splitting even a long straight edge. Segment
// lengths rather than vertex counts drive the risk ranking of coastal cells.
export function walkRing(ring,visit){
  for(let i=1;i<ring.length;i++){
    const [x,y]=ring[i-1],[u,v]=ring[i];
    const len=M*Math.hypot((x-u)*cos((y+v)/2),y-v),n=Math.ceil(len/500);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      visit(x+t*(u-x),y+t*(v-y),len/n);
    }
  }
}

export function meshRisk(grid,mesh){
  if(!(mesh>0))return '13km内に地形正頂点なし';
  if(!(grid>0))return '正の標高標本なし';
  if(mesh<12)return '低平・現況確認';
  if(Math.abs(grid-mesh)>Math.max(25,grid*.18))return '最高点差大';
  return '格子差小・実景未照合';
}

// Compare the source elevation function and the actual northLand scene. A new
// scene for each distinct start avoids inheriting the nearby-camera cache.
async function offshore(entries){
  const T=await import('../vendor/three.module.min.js');
  const {northLand,loadLand,landElevation}=await import('../src/north-land.js');
  const out=[];
  for(const [region,items] of grouped(entries,p=>p.route.region)){
    const src='assets/north/'+region+'.gz';
    const pack=await loadLand(region,()=>readFileSync(join(root,src),'base64'),{[region]:region});
    const cached=new Map();
    for(const p of items){
      const {lon,lat}=p,key=lon+','+lat,scale=cos(lat)*M,r=13000;
      if(!cached.has(key)){
        let grid=0,mesh=0,gx,gy,mx,my,positive=0,detail=0,count=0;
        const scene=new T.Scene(),land=northLand(T,scene);
        land.update(lon,lat);
        for(const piece of scene.children){
          const pos=piece.geometry.getAttribute('position');
          for(let i=0;i<pos.count;i++){
            const h=pos.getY(i);if(h<=0)continue;
            const x=piece.position.x+pos.getX(i)*piece.scale.x,z=piece.position.z+pos.getZ(i);
            if(x*x+z*z>r*r)continue;
            positive++;
            if(h>mesh){mesh=h;mx=wrap(lon+x/scale);my=lat-z/M;}
          }
        }
        land.dispose();
        for(let i=Math.floor((lon-r/scale)*240);i<=Math.ceil((lon+r/scale)*240);i++){
          for(let j=Math.floor((lat-r/M)*240);j<=Math.ceil((lat+r/M)*240);j++){
            const x=wrap(i/240),y=j/240;
            if((wrap(x-lon)*scale)**2+((y-lat)*M)**2>r*r)continue;
            const col=(Math.floor(i/8)+16200)%10800-5400,row=Math.floor(j/8);
            const data=pack.detail.get(row*10800+col);
            if(data&&(data.getUint16(2*((j-row*8)*9+(i%8+8)%8),true)&127)===127)detail++;
            const h=landElevation(x,y);count++;
            if(h>grid){grid=h;gx=x;gy=y;}
          }
        }
        const d=mesh&&grid?gap({lon:gx,lat:gy},{lon:mx,lat:my}):null;
        cached.set(key,{grid,gx,gy,mesh,mx,my,d,positive,count,detail,status:meshRisk(grid,mesh)});
      }
      out.push({region,uid:p.uid,name:p.name,lon,lat,src,...cached.get(key)});
    }
    console.log('northLand',region,items.length,cached.size);
  }
  return out;
}

// Reference line only. Do not mix terrain, lamp and above-ground heights.
export function probeDEM(g,x,y){
  function axis(arr,q,sign){
    if(sign*q<sign*arr[0]||sign*q>sign*arr.at(-1))return null;
    let a=0,b=arr.length-1;
    while(b-a>1){const m=(a+b)>>1;if(sign*arr[m]<=sign*q)a=m;else b=m;}
    return [a,(q-arr[a])/(arr[b]-arr[a])];
  }
  const ix=axis(g.lon,x,1),iy=axis(g.lat,y,-1);
  if(!ix||!iy)return null;
  const [i,u]=ix,[j,v]=iy,w=g.lon.length,k=j*w+i;
  return (1-v)*((1-u)*g.h[k]+u*g.h[k+1])+v*((1-u)*g.h[k+w]+u*g.h[k+w+1]);
}

// Uraga's primary source is a triangle surface, unlike the smaller bay.json
// raster covering only the north. Index it before any land-height correction.
function bayTerrain(){
  const {positions:v,indices:idx}=read('terrain'),{origin:[x0,y0],metresPerDegree:[sx,sy]}=read('area');
  const bins=new Map(),cell=x=>Math.floor(x/500),key=(i,j)=>i*10000+j;
  let xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity;
  for(let k=0;k<v.length;k+=3){
    const x=x0+v[k]/sx,y=y0-v[k+2]/sy;
    xMin=Math.min(xMin,x);xMax=Math.max(xMax,x);yMin=Math.min(yMin,y);yMax=Math.max(yMax,y);
  }
  for(let k=0;k<idx.length;k+=3){
    const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];
    const x=[v[a],v[b],v[c]],z=[v[a+2],v[b+2],v[c+2]];
    for(let i=cell(Math.min(...x));i<=cell(Math.max(...x));i++)for(let j=cell(Math.min(...z));j<=cell(Math.max(...z));j++){
      const slot=key(i,j);if(!bins.has(slot))bins.set(slot,[]);
      bins.get(slot).push(k);
    }
  }
  function sample(lon,lat){
    if(lon<xMin||lon>xMax||lat<yMin||lat>yMax)return null;
    const x=(lon-x0)*sx,z=(y0-lat)*sy;
    for(const k of bins.get(key(cell(x),cell(z)))??[]){
      const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];
      const dx=x-v[a],dz=z-v[a+2],u=v[b]-v[a],w=v[b+2]-v[a+2],s=v[c]-v[a],t=v[c+2]-v[a+2];
      const d=u*t-w*s;if(Math.abs(d)<1e-9)continue;
      const B=(t*dx-s*dz)/d,C=(u*dz-w*dx)/d,A=1-B-C;
      if(A>=0&&B>=0&&C>=0)return A*v[a+1]+B*v[b+1]+C*v[c+1];
    }
    return 0; // sea within the source bounds, not an assertion of safe water
  }
  return {bounds:[xMin,yMin,xMax,yMax],sample};
}

function profiles(targets,charts,zones,local,localId,bay){
  // Prefer separate bearings. Some routes have only one point in range.
  const rows=[];
  for(const zone of zones){
    const c=charts[zone.id],points=new Map();
    const steps=zone.grids.toSorted((a,b)=>a.step-b.step);
    const layers=steps.map(g=>(c.elevation.grids??[c.elevation])[g.index]);
    function terrain(x,y){
      if(zone.id==='bay')return bay.sample(x,y);
      for(const g of layers){
        const h=probeDEM(g,x,y);
        if(h!=null)return h;
      }
      return null;
    }
    for(const line of [c.route??[],...local.filter(p=>localId(p)===zone.id).map(p=>p.line??[])]){
      for(const [lon,lat] of line){
        if(Number.isFinite(lon+lat))points.set(lon+','+lat,{lon,lat});
      }
    }
    for(const [idx,t] of targets.entries()){
      if(t.area!==zone.id||t.kind==='港口・沿岸地形')continue;
      const bins=[[],[],[]],selected=[];
      for(const p of points.values()){
        const d=gap(p,t);
        if(d<300||d>12000)continue;
        const bearing=(Math.atan2((t.lon-p.lon)*cos(t.lat),t.lat-p.lat)/rad+360)%360;
        bins[d<2000?0:d<5000?1:2].push({p,d,bearing});
      }
      for(const [i,bin] of bins.entries()){
        const score=({d})=>Math.abs(d-[1000,3000,7500][i]);
        bin.sort((a,b)=>score(a)-score(b));
        const point=bin.find(a=>selected.every(b=>Math.abs(wrap(a.bearing-b.bearing))>=20))??bin[0];
        if(point)selected.push(point);
      }
      for(const {p,d,bearing} of selected){
        // Required height at the target for the line of sight to clear all
        // sampled terrain. This ignores canopy, atmospheric refraction and
        // mesh corrections. Flag gaps separately and never infer visibility.
        const n=Math.ceil(d/50),eye=18;
        let threshold=-Infinity,at=null,unknown=0;
        for(let k=1;k<n;k++){
          const u=k/n,h=terrain(p.lon+(t.lon-p.lon)*u,p.lat+(t.lat-p.lat)*u);
          if(h==null){unknown++;continue;}
          const required=eye+(h-eye)/u;
          if(required>threshold){threshold=required;at=d*u;}
        }
        const incomplete=unknown||!Number.isFinite(threshold);
        const status=incomplete?'断面欠測':t.reference==null?'上端の海面基準高未確定':
          t.reference<=threshold?'地形遮蔽候補':'地形上は余裕・実視認未確認';
        rows.push([idx+1,t.area,t.name,...fields(p),...fields(t),fmt(d),fmt(bearing),eye,n-1,unknown,fmt(at),incomplete?'':fmt(threshold),fmt(t.reference),status]);
      }
    }
  }
  return rows;
}

export async function audit(out,cameraPath){
  const {atlasCatalogue}=await import('../src/atlas-index.js');
  const {world,westCoast,westMarks}=await import('../src/area-data.js');
  const {regions}=await import('../src/world.js');
  const {decodeIslands,islandSources}=await import('../src/islands-jp.js');
  const {unproject}=await import('../src/coordinates.js');
  const {bayBridges,bayStacks,bayIcons,bayQuays}=await import('../src/bay-landmarks-data.js');
  const {osakaSites}=await import('../src/osaka-landmarks.js');
  const {britishSites}=await import('../src/british-landmarks.js');
  const {supplySites}=await import('../src/supply-landmarks.js');
  const {airHubs,airCities}=await import('../src/airways.js');
  const charts={...world,seto:westCoast},atlas=atlasCatalogue(),ports=read('port-atlas');
  const domestic=id=>id==='seto'||regions[id]?.domestic;
  const nameOf=id=>id==='seto'?'瀬戸内海ほか':regions[id]?.label?.[0]??id;
  const islands=decodeIslands({...read('islands-jp'),islandNames:read('island-names-osm')});
  const entries=atlas.filter(p=>p.route),local=atlas.filter(p=>!p.route&&p.uid!=='world');
  const localId=p=>regions[p.id]?.pack??(regions[p.id]?p.id:['cargo','yoshikura','taura'].includes(p.id)?'bay':'seto');
  const targets=[],zones=[],outlines=[],grids=[],coasts=shoreIndex(),historic=[];
  mkdirSync(out,{recursive:true});
  const write=(name,s)=>writeFileSync(join(out,name),s,'utf8');
  const csv=(file,header,rows)=>{
    assert(rows.every(r=>r.length===header.length),file+' columns');
    write(file+'.csv','\ufeff'+[header,...rows].map(r=>r.map(csvText).join(',')).join('\r\n')+'\r\n');
  };
  const add=(area,kind,name,lon,lat,basis,source,issue,priority='B',reference=null)=>{
    assert(Number.isFinite(lon+lat)&&Math.abs(lat)<=90&&Math.abs(lon)<=180,area+' '+name+' invalid location');
    targets.push({area,kind,name,lon,lat,basis,source,issue,priority,reference});
  };
  const bay=bayTerrain();
  const chartsAt=(lon,lat)=>zones.filter(z=>contains(z.bounds,lon,lat));
  const inRelief=(z,x,y)=>z?.id==='bay'?contains(bay.bounds,x,y):z?.grids.some(g=>contains(g.bounds,x,y));
  const contains=([w,s,e,n],x,y)=>x>=w&&x<=e&&y>=s&&y<=n;
  for(const [id,c] of Object.entries(charts)){
    const src='data/'+(id==='seto'?'west-coast':id)+'.json',zone={id,name:nameOf(id),bounds:c.bounds,source:src,grids:[],n:c.polygons.length};
    zones.push(zone);
    for(const [index,g] of (c.elevation?.grids??(c.elevation?[c.elevation]:[])).entries()){
      const l=g.lon,b=g.lat,w=l.length;
      assert.equal(g.h.length,w*b.length,id+' DEM size');
      const bounds=[Math.min(...l),Math.min(...b),Math.max(...l),Math.max(...b)];
      let h=-Infinity,lon,lat;
      for(let j=0;j<g.h.length;j++){
        const x=l[j%w],y=b[Math.floor(j/w)];
        if(g.h[j]>h&&Number.isFinite(g.h[j])&&contains(c.bounds,x,y)){h=g.h[j];lon=x;lat=y;}
      }
      const a={id,index,island:g.island,bounds,lon,lat,h,src,step:Math.max((bounds[2]-bounds[0])*M*cos((bounds[3]+bounds[1])/2)/(w-1),(bounds[3]-bounds[1])*M/(b.length-1))};
      zone.grids.push(a);grids.push(a);
    }
    const cover=(x,y)=>inRelief(zone,x,y);
    for(const [index,r] of c.polygons.entries()){
      const outside=r.filter(([x,y])=>!cover(x,y));
      if(outside.length)outlines.push([id,index,r.length,outside.length,...outside[0],outside.length===r.length?'全頂点が格子外':'一部格子外',src]);
      if(!domestic(id))continue;
      for(let i=0;i<r.length;i++){
        const a=r[i],b=r[(i+1)%r.length];
        if(c.bounds.some((v,j)=>Math.abs(a[j%2]-v)<1e-6&&Math.abs(b[j%2]-v)<1e-6))continue;
        coasts.add(id,a,b);
      }
    }
    for(const [i,b] of (c.bridges??[]).entries())if(b.kind!=='pontoon'){
      add(id,'大型橋梁',b.name??'橋 '+i,b.lon,b.lat,'橋種 '+(b.kind??'未分類')+'、span '+b.span+'m、height '+b.height+'m',src+' bridges['+i+']','桁高と主塔頂を分離し、視線上での橋脚間隔を確認');
    }
    for(const k of ['cranes','tanks']){
      for(const [i,a] of (c.equipment?.[k]??[]).entries()){
        const source=a.osmWay?'way/'+a.osmWay:a.osmNode?'node/'+a.osmNode:'';
        add(id,k==='cranes'?'工業港の大型クレーン':'石油化学・タンク候補',(a.terminal??nameOf(id))+' '+k+' '+i,a.lon,a.lat,
          (a.estimated?'推定配置または寸法':'位置登録')+(a.diameter?'、径 '+a.diameter+'m、高 '+a.height+'m':''),
          src+' equipment.'+k+'['+i+'] '+source,k==='cranes'?'機種・基数・旋回方向・ブーム先端高':'用途・内容物は不明。径・屋根形式・煙突との重なり',a.estimated?'A':'B');
      }
    }
    const lights=id==='seto'?[['data/west-marks.json + light-survey.west',westMarks]]:
      [[src+' marks',c.marks],['data/light-survey.json '+id,c.survey]];
    if(id==='bay')for(const f of ['marks','bay-aids'])lights.push(['data/'+f+'.json',read(f)]);
    for(const [source,table] of lights)for(const [i,a] of (table??[]).entries())if(a.type==='lighthouse'){
      const h=a.listedHeight??a.focusHeight,t=a.towerHeight;
      add(id,'灯台',a.name??a.en??'名称未確認',a.lon,a.lat,'灯高 '+(h??'未収録')+' / 塔高 '+(t??'未収録')+' m'+(a.estimated?'（推定含む）':''),
        source+'['+i+'] '+(a.source??''),'地盤高・灯器中心・塔頂を別々に確認。灯高を塔高に流用しない',!h||!t?'A':'B',h??null);
    }
    // Building centroids are candidates only. Neither use nor prominence is inferred.
    const candidates=(c.buildings??[]).map((a,i)=>({a,i})).filter(({a})=>a[4]>=60).sort((a,b)=>b.a[4]-a.a[4]);
    for(const {a,i} of candidates.slice(0,5))add(id,'高層建築物',nameOf(id)+' 高層候補 '+i,a[0],a[1],'登録高 '+a[4]+'m',src+' buildings['+i+']','名称・屋上形状・高さの実測根拠・背面の重なり');
    const highest=zone.grids.toSorted((a,b)=>b.h-a.h)[0];
    if(highest?.h>0)add(id,'独立峰・稜線候補',nameOf(id)+' 地図格子最高点',highest.lon,highest.lat,'格子値 '+highest.h+'m、地図内最大値のみ',src+' elevation '+highest.index,'孤立峰とは限らない。稜線と海からの遮蔽を比較','B',highest.h);
    for(const [i,p] of (c.ports??[]).entries()){
      if(!Number.isFinite(p.lon+p.lat))continue;
      add(id,'港口・沿岸地形',p.name||nameOf(id)+' '+i,p.lon,p.lat,'港・地名の代表点 '+(p.landmark??'専用種別なし'),src+' ports['+i+']',cover(p.lon,p.lat)?'港口に寄せた進入時の岸線と施設の視差':'同海域の標高格子外。港口位置とDEMの範囲照合',cover(p.lon,p.lat)?'B':'A');
    }
  }

  // Named or profile-specific structures. A model entry never certifies a bearing,
  // height datum, attribution, visibility or a physically commissioned facility.
  const bayData='src/bay-landmarks-data.js';
  for(const [name,type,x,y,,span,,height] of bayBridges)add('bay','大型橋梁',name,x,y,type+' 全長 '+span+'m、高さ欄 '+height+'m',bayData+' bayBridges','塔頂・桁下・主径間、安全余裕を分けて比較');
  for(const [name,type,x,y,,height] of bayIcons)add('bay',({hammer:'工業港の大型クレーン',island:'島嶼・岬・断崖',road:'大型橋梁',tower:'高層建築物',office:'高層建築物',hotel:'高層建築物',spire:'高層建築物',diamond:'高層建築物'})[type]??'塔・沿岸施設',
    name,x,y,type+' 高さ欄 '+(height??'未登録'),bayData+' bayIcons','近景モデル・遠景代替物と市街建物の二重配置、材質・隠れ');
  for(const [name,x,y,height,type] of bayStacks){
    const steel=['君津','千葉臨海'].includes(name),uncertain=steel||name==='川崎';
    add('bay',steel?'製鉄所':name==='川崎'?'工業地帯・用途照合':name==='晴海'?'塔・沿岸施設':'発電所',
      name+' 煙突',x,y,(type??'円筒')+' '+height+'m'+(uncertain?'（推定）':''),bayData+' bayStacks / TOKYO-BAY-LANDMARKS.md','煙突の高さ基準・本数・色帯・撤去や建替時期',uncertain?'A':'B');
  }
  for(const [name,type,x,y,l] of bayQuays)if(['box','bulk','tank'].includes(type))add('bay',type==='tank'?'石油化学・タンク候補':'工業港の大型クレーン',
    name,x,y,'岸線 '+l+'mの中点、機器配置は推定',bayData+' bayQuays','港湾計画から機器の用途・基数・高さ・離岸距離を照合','A');
  const dock=unproject({x:-2960,z:358});
  add('bay','造船所','浦賀・旧ドック',dock.lon,dock.lat,'開口側の基準、長さ表現 180.3m','src/uraga-dock.js','閘門と煉瓦積みを水面高別に確認、掘り込み表現が省略','A');
  for(const [x,z] of [[-654983,112892],[-654928,112821],[-654893,112770],[-654781,112717],[-654886,113090]]){
    const a=unproject({x,z});
    add('seto','造船所','呉 造船クレーン',a.lon,a.lat,'景観用のCrane形状を回転・拡縮','src/kure.js','実機形状・腕振り・高低差・背後の構造物との重なり','A');
  }
  add('bay','独立峰・稜線候補','富士山',138+43/60+39/3600,35+21/60+39/3600,'山頂参照 3776m。遠景地形は別メッシュ','src/horizon.js / data/west-dem.json','山頂仰角と前景の稜線、視程と地球曲率');
  add('bay','島嶼・岬・断崖','第二海堡',139.74138889,35.31166667,'灯台位置を基準、現況地盤は推定','src/second-fort.js','2004年断面と改修後の天端を区分、現況の護岸高と灯台周辺の遮蔽','A');
  const modelFiles=['src/yoshinobu.js','assets/ryukyu/yoshinobu.glb','assets/ryukyu/yoshinobu-dem.gz'];
  add('ryukyu','宇宙関連施設','種子島宇宙センター',130.975,30.4,'比較の原点（建物座標ではない）',
    modelFiles.map(f=>f+(existsSync(join(root,f))?'（ファイルあり）':'（未検出）')).join(' / '),
    '組立棟・発射塔・タンク列と造成面・崖・森林の奥行き、同一年の外観。個別比較を参照','A');
  for(const [model,x,y] of osakaSites)if(['Minato','Namihaya','Sakishima','WheelBase'].includes(model)){
    add('sea.jp',model==='WheelBase'?'塔・沿岸施設':model==='Sakishima'?'高層建築物':'大型橋梁','大阪湾 '+model,x,y,'個別景観の原点','src/osaka-landmarks.js','橋の桁高、建物と観覧車の見かけの高さ・相対位置');
  }
  for(const p of britishSites){
    const kind=p.wind?'風力発電施設':p.end?'島嶼・岬・断崖':p.model?.endsWith('Light')?'灯台':p.model==='Keep'?'塔・沿岸施設':'大型橋梁';
    add('sea.uk',kind,p.name,p.lon,p.lat,p.wind?'規則格子から海面点を採用':p.end?'海岸線に沿う崖パネル':p.model,
      'src/british-landmarks.js',p.wind?'列方向、基数、実ローター径と角速度':p.end?'崖の天端・凹凸、白亜層と灯台の前後関係':'塔高と基礎、色、実景のシルエット',p.wind||p.end?'A':'B');
  }
  for(const p of supplySites){
    const kind=({FlareTower:'石油化学・タンク候補',TableMassif:'独立峰・稜線候補',CapeOld:'灯台',CapeNew:'灯台',DianaPeak:'独立峰・稜線候補',Ravine:'島嶼・岬・断崖'})[p.model];
    if(kind)add('sea.'+p.region,kind,p.model,p.lon,p.lat,p.coastal?'配置用の概略点。実行時に岸を探索':'個別模型位置','src/supply-landmarks.js','海岸からの後退距離、地形との埋没・浮き、現況の稼働状態','A');
  }
  for(const [code,[x,y]] of Object.entries(airHubs)){
    const inArea=chartsAt(x,y).filter(z=>inRelief(z,x,y)&&charts[z.id].polygons.some(r=>r.some(([lon,lat])=>gap({lon,lat},{lon:x,lat:y})<=6000))).map(z=>z.id);
    if(!inArea.length)continue;
    add(code==='HND'?'bay':inArea.join(' '),'空港',(airCities[code]??code)+' '+code,x,y,
      code==='HND'?'航空表示時に滑走路・ターミナルを描画':'海域範囲と空港の代表点を照合。模型有無未確認',
      code==='HND'?'src/haneda.js / src/air-scene.js':'data/air-hubs.json / src/airways.js','海上視認性、進入灯橋・管制塔高・滑走路の線形と海岸線','A');
  }
  const historicNotes={...read('embassy-abroad'),...read('embassy-japan')};
  for(const [id,[name,lat,lon]] of Object.entries(read('embassy-stops'))){
    const p=historicNotes[id];
    historic.push([id,name,lon,lat,p?.year,p?.source,p?.url,'現代設備と混在させず、史料年代・海岸線・地形遮蔽を確認']);
  }
  console.log('local',zones.length,'grids',grids.length,'targets',targets.length);
  const rays=profiles(targets,charts,zones,local,localId,bay);
  csv('profiles',['sites行（見出しを除く）','海域','対象','視点経度','視点緯度','対象経度','対象緯度','概算距離m','概算方位度','眼高m','断面標本数','欠測数','必要高を決める標本までm','必要海面高m','比較高m','参考判定'],rays);
  const pixels=cameraPath?await silhouettes(cameraPath):[];
  if(cameraPath){
    csv('pixels',['視点・倍率','模型名','幅px','高px','視点東m','眼高m','視点南m','垂直画角度','単独px','地形が隠すpx','追加で樹冠・崖が隠すpx','残りのうち他棟が隠すpx','残るpx'],pixels);
  }
  const sea=await offshore(entries);
  csv('sea',['地域','選択ID','航程・港名','経度','緯度','データ','標高標本数','詳細格子100%標本数','標高関数最大m','山頂経度','山頂緯度','描画正頂点数','描画地形最大m','描画最高経度','描画最高緯度','最高差m（描画－標高）','最高点間m','再照合区分'],
    sea.map(s=>[s.region,s.uid,s.name,...fields(s),s.src,s.count,s.detail,fmt(s.grid),fmt(s.gx,6),fmt(s.gy,6),s.positive,fmt(s.mesh),fmt(s.mx,6),fmt(s.my,6),s.grid&&s.mesh?fmt(s.mesh-s.grid):'',fmt(s.d),s.status]));
  const {loadLand,nearestShore}=await import('../src/north-land.js');
  await loadLand('jp',()=>readFileSync(join(root,'assets/north/jp.gz'),'base64'),{jp:'jp'});
  const cellMap=new Map(),jpAreas=[];
  for(const p of islands){
    let length=0,near=0,far=0,missing=0,n=0;
    const seen=new Set();
    walkRing(p.ring,(x,y,l)=>{
      const id=coasts.nearest(x,y),type=id?'near':nearestShore(x,y,150)?'far':'missing';
      const i=Math.floor(x*4),j=Math.floor(y*4),k=i+'.'+j;
      if(!cellMap.has(k))cellMap.set(k,{i,j,parts:new Set(),near:0,far:0,missing:0,length:0,points:0});
      const cell=cellMap.get(k);
      cell.parts.add(p.id);cell.length+=l;cell[type]+=l;cell.points++;
      length+=l;n++;
      if(id){near+=l;seen.add(id);}else if(type==='far')far+=l;else missing+=l;
    });
    jpAreas.push({p,n,length,near,far,missing,seen:[...seen]});
  }
  const cells=[...cellMap.values()].sort((a,b)=>b.missing-a.missing||b.far-a.far);
  const riskCoast=a=>a.missing>a.length*.5?'近接線の不足':a.far>a.length*.5?'遠洋線に依存':'沿岸線の位置・高低差を確認';
  const lengthFields=a=>[a.length,a.near,a.far,a.missing].map(x=>fmt(x));
  const labels=['輪郭概算m','近海の輪郭近傍m','遠洋JPのみ近傍m','近接線なしm'];
  csv('coastal-cells',['西端経度','南端緯度','東端経度','北端緯度','陸片数','標本数',...labels,'優先確認'],
    cells.map(a=>[a.i/4,a.j/4,(a.i+1)/4,(a.j+1)/4,a.parts.size,a.points,...lengthFields(a),riskCoast(a)]));
  csv('land-fragments',['陸片ID','照合名','N03地域','代表経度','代表緯度','有人','港','灯台','標本数',...labels,'近接パック','優先確認','出典'],
    jpAreas.map(({p,n,seen,...a})=>[p.id,p.name??'名称未確認',p.pref,...fields(p),p.inhabited==null?'未確認':p.inhabited?'有':'無',p.port?'有':'未確認',p.light?'有':'未確認',n,...lengthFields(a),seen.join(' '),riskCoast(a),p.source]));
  const candidates=targets.filter(t=>t.kind!=='港口・沿岸地形'&&(!t.area.startsWith('sea.')||t.area==='sea.jp'));
  // Candidate offshore anchor and bearing are hints only. Identity and arrival
  // are not inferred from distance, labels, activity or lighthouse presence.
  const portRows=ports.ports.map(([code,name,pref,,idx,seed,basis])=>{
    const [lon,lat]=ports.nodes[idx],a=ports.audit.index[code];
    const near=candidates.map(t=>({t,d:gap({lon,lat},t)})).filter(a=>a.d<=10000).sort((a,b)=>a.d-b.d);
    const best=near[0],point=best?.t;
    const areas=chartsAt(lon,lat).filter(z=>domestic(z.id)&&inRelief(z,lon,lat));
    return {code,name,pref,lon,lat,basis,seed,offset:a.offset,charts:a.charts?.join(' '),areas:areas.map(z=>z.id).join(' '),
      count:near.length,best:point?point.name:'',dist:best?.d,source:point?.source,kind:point?.kind};
  });
  csv('ports',['JP符号','港・港区','地域','港外候補経度','緯度','推定種別','元参照','候補変位m','既存台帳の地図','標高格子の範囲','10km内の登録候補数','最寄り候補名','候補種別','距離m','根拠','要確認'],
    portRows.map(a=>[a.code,a.name,a.pref,...fields(a),a.basis,a.seed,a.offset,a.charts,a.areas,a.count,a.best,a.kind,fmt(a.dist),a.source,
      a.basis==='est'?'地域概算の代表位置から再照合':!a.areas?'近海データ範囲・港口位置を確認':a.count?'同一港か、標高と視線と遮蔽を照合':'海上からの目標物を資料抽出']));
  csv('sites',['地域','分類','対象','経度','緯度','実装・推定範囲','データまたはコード','再確認項目','順序','写真照合'],
    targets.map(t=>[t.area,t.kind,t.name,...fields(t),t.basis,t.source,t.issue,t.priority,'本監査では未実施']));
  csv('historical',['場面ID','名称','地点経度','地点緯度','対象年','資料','URL','要確認'],historic);
  csv('grids',['データ地域','格子番号','島等','格子最大経度','格子最大緯度','格子最大m','粗い側の平均間隔m','データ元'],
    grids.map(g=>[g.id,g.index,g.island,...fields(g),fmt(g.h),fmt(g.step),g.src]));
  csv('outside',['データ地域','輪郭番号','輪郭頂点数','うち格子外','最初の格子外経度','緯度','区分','データ元'],outlines);
  csv('local',['出航ID','データ地域','出航項目','経度','緯度','参照地域の地形格子'],
    local.map(p=>[p.uid,localId(p),p.name,...fields(p),inRelief(zones.find(z=>z.id===localId(p)),p.lon,p.lat)?'範囲内':'対象格子外・要確認']));

  assert.equal(new Set(portRows.map(p=>p.code)).size,ports.ports.length);
  assert.equal(ports.ports.length,509);
  assert.equal(new Set(islands.map(p=>p.id)).size,islands.length);
  assert.equal(local.length+sea.length+atlas.filter(p=>p.uid==='world').length,atlas.length);
  assert.equal(new Set(sea.map(p=>p.uid)).size,sea.length);
  assert(sea.every(a=>a.count>0&&a.positive>=0));
  assert(cells.every(a=>Math.abs(a.near+a.far+a.missing-a.length)<.0001));
  const sum=(rows,k)=>rows.reduce((s,a)=>s+a[k],0);
  for(const key of ['near','far','missing','length'])assert(Math.abs(sum(cells,key)-sum(jpAreas,key))<.01);
  const regionRows=zones.map(z=>{
    const subset=targets.filter(t=>t.area.split(' ').includes(z.id)),cuts=outlines.filter(a=>a[0]===z.id);
    const issues=subset.filter(t=>t.priority==='A'),sectors=counts(subset,t=>t.kind);
    const groups=rays.filter(r=>r[1]===z.id&&r.at(-1)==='地形遮蔽候補');
    return [z.id,z.name,z.n,cuts.length,z.grids.length,subset.length,issues.length,groups.length,
      [...new Set(issues.map(t=>t.name))].slice(0,3).join(' / ')||subset.at(-1)?.name||'顕著物の有無から調査',
      Object.entries(sectors).map(([k,v])=>k+' '+v).join(' / '),z.source];
  });
  const regionHeader=['パック','地域名','陸輪郭','うち格子外点あり','元の地図格子','候補行','A行','遮蔽候補視線','優先再確認例','内訳','検査元'];
  csv('regions',regionHeader,regionRows);
  const jp=grouped(portRows,p=>p.pref).map(([key,v])=>[key,v.length,v.filter(a=>a.basis==='est').length,v.filter(a=>!a.areas).length,v.filter(a=>!a.count).length,
    v.filter(a=>a.basis==='est'||!a.count||!a.areas).map(a=>a.name).slice(0,4).join(' / ')||'港口と灯台の重なり']);
  csv('port-regions',['台帳都道府県','港区','地域概算分','格子圏外','10km圏で抽出なし','再照合例'],jp);
  const seaGroups=grouped(sea,p=>p.region).map(([k,v])=>[k,v.length,new Set(v.map(p=>p.lon+','+p.lat)).size,
    v.filter(p=>p.status==='最高点差大').length,v.filter(p=>p.status==='低平・現況確認').length,v.filter(p=>!p.positive).length,
    v.filter(p=>p.status!=='格子差小・実景未照合').map(p=>p.name).slice(0,2).join(' / ')||'手前の遮蔽と稜線']);
  const head=['地域','項目','重複を除く視点','差大','低平','正頂点なし','優先例'];
  csv('ocean-regions',head,seaGroups);
  const coverage={ports:portRows.length,regionalEstimates:portRows.filter(a=>a.basis==='est').length,
    outside:portRows.filter(a=>!a.areas).length,notNear:portRows.filter(a=>!a.count).length,
    islands:islands.length,unnamed:islands.filter(p=>!p.name).length,coastalCells:cells.length,
    samples:sum(cells,'points'),nearM:fmt(sum(cells,'near')),farM:fmt(sum(cells,'far')),noneM:fmt(sum(cells,'missing')),
    nearAreas:zones.length,chartGrids:grids.length,localEntries:local.length,historical:historic.length,
    offshoreEntries:sea.length,offshoreRegions:seaGroups.length,offshoreStatus:counts(sea,a=>a.status),
    modelRows:targets.length,categories:counts(targets,t=>t.kind),profiles:rays.length,
    lines:counts(rays,r=>r.at(-1)),projectedRows:pixels.length};
  write('summary.json',JSON.stringify(coverage,null,2)+'\n');
  const table=(header,data)=>[header,header.map(()=>'---'),...data].map(a=>'|'+a.map(v=>String(v).replaceAll('|','／')).join('|')+'|').join('\n');
  const jpTotals=cells.reduce((s,a)=>s+a.length,0);
  const portMatrix=[true,false].map(inside=>{
    const rows=portRows.filter(p=>Boolean(p.areas)===inside),blank=rows.filter(p=>!p.count);
    const examples=grouped(blank,p=>p.pref).sort((a,b)=>b[1].length-a[1].length)
      .slice(0,4).map(([name,ports])=>name+' '+ports.length);
    return [inside?'範囲内':'範囲外',rows.length-blank.length,blank.length,examples.join(' / ')];
  });
  const unpaired=jpAreas.filter(a=>a.n&&!a.near&&!a.far);
  const islandsToCheck=unpaired.filter(a=>a.p.name&&a.p.pref==='沖縄県').slice(0,4);
  const generic=regionRows.filter(r=>r[5]>0&&r[9].split(' / ').every(kind=>
    kind.startsWith('独立峰・稜線候補 ')||kind.startsWith('港口・沿岸地形 ')));
  const priority=regionRows.filter(r=>r[6]>0).sort((a,b)=>b[6]-a[6]);
  const priorityOffshore=targets.filter(t=>t.priority==='A'&&t.area.startsWith('sea.'));
  const rayTargets=new Set(rays.map(r=>r[0]));
  const blockedRays=rays.filter(r=>r.at(-1)==='地形遮蔽候補');
  const uncheckedA=targets.filter((s,i)=>s.priority==='A'&&!rayTargets.has(i+1));
  const tanega=jpAreas.find(({p})=>p.name==='種子島');
  const per=x=>fmt(x/jpTotals*100,2)+'%';
  const pixelsHeader=['視点','群','単独px','地形遮蔽','樹木・岩','他棟遮蔽','残りpx'];
  const highlights=pixels.filter(r=>['farx1','farx7','eastx7','bridgex7','northeastx20'].includes(r[0]));
  const names=grouped(targets,t=>t.kind).map(([k,v])=>[k,v.length,v.filter(t=>t.priority==='A').length,
    [...new Set(v.map(t=>t.name))].slice(0,3).join(' / '),v[0].issue]);
  write('coverage.svg',fieldMap(cells));
  write('inventory.md',[
    '# 沿岸景観の再照合台帳',
    '出航候補、海岸線、地形、個別モデルを別々に検査した。A は先に照合したい項目、B は続けて確認する項目。全行を実景照合前の候補として扱う。航行、入港、接岸や実物の識別には使えない。',
    '## まず照合する場所',
    '種子島では N03 の代表点と宇宙センターは異なる。陸片 '+tanega.p.id+' の輪郭を '+tanega.n+' 区間で照合。近海パックの線まで150m超だったのは計約 '+fmt((tanega.missing+tanega.far)/1000)+' km。そのうち遠洋JPの線も150m以内にない区間は計約 '+fmt(tanega.missing/1000)+' km。輪郭差を示す概算で、陸の欠落とは断定できない。西之表港の港外点を施設の視点に使わない。',
    cameraPath?'### 種子島の建物の重なり':'',
    cameraPath?'[画角別集計](pixels.csv) は撮影時の投影行列、ワールド逆行列、描画バッファ寸法とビューポート（上下補正は投影行列に含む）、同じ描画処理から取得した陸地メッシュ・GLB・配置後の樹冠・崖の頂点を再投影した。各画素の中心を通る視線を三角形ごとに検査し、手前の地形、次に樹木・岩、次に他の棟が隠す面積を重複なく引いた。0 は枠外やサブピクセルの場合もある。'+
      'GPUのアンチエイリアス、霧、構造物の色調、地形パッチ外の物体は含めない。模型内の幾何学的な遮蔽だけを表す。実景写真との一致率や人間の認識率は測っていない。組立棟が VehicleHall、発射場群が Pad1・Pad2、タンク・周辺棟が CoastalSheds。':'',
    cameraPath?table(pixelsHeader,highlights.map(r=>[...r.slice(0,2),...r.slice(8)])):'',
    '## 全国の沿岸・離島',
    '![国内沿岸の線分比較](coverage.svg)',
    '[陸片別](land-fragments.csv) は N03 由来 '+islands.length+' 陸片。うち名称未確認 '+coverage.unnamed+'。自然島の総数と数え方が異なる。本州・北海道・四国・九州も含む。各辺を等分して500m以下にし中点 '+coverage.samples+' 点から海岸線分までの近似平面距離で区分。複数地域にまたがる陸片は単一の県に割り当てず [経緯度0.25度別](coastal-cells.csv) '+cells.length+' 区画に集計した。国内の全海岸を測量済みという意味ではない。',
    '簡略輪郭の概算延長に対し、国内の近海線150m以内 '+per(coverage.nearM)+'、近海になく遠洋JPの線が150m以内 '+per(coverage.farM)+'、両方とも150m以内に線なし '+per(coverage.noneM)+'。150mは調査順を決める便宜上の閾値。隣の島や湾奥の対岸との誤一致、縮尺、海岸の年代差、矩形に由来する切断線、整備中の工区を含み得る。近海は地図の外枠に一致する辺を除き、遠洋はパック内の継ぎ目を除外。線が近いだけでは形・地盤の再現や選択可否を示さない。',
    '[509港・港区](ports.csv) の候補位置は全件推定、うち地域概算 '+coverage.regionalEstimates+'。近海の標高範囲外 '+coverage.outside+'、本台帳に抽出した10km以内の候補なし '+coverage.notNear+'（重複あり）。[都道府県別](port-regions.csv) から追跡できる。港名と距離だけで同じ港としない。地図上の点や表示の有無は入港・係留を裏付けない。',
    '### 沿岸と港で照合を欠く箇所',
    '近海と遠洋JPのどちらの線にも150m以内の標本がなかった陸片は '+unpaired.length+' 件。沖縄県の例は '+islandsToCheck.map(a=>a.p.name).join('・')+'。未収録、縮尺差、データ範囲外を個別に区別する必要がある。',
    table(['近海の標高格子','10km内に候補あり','10km内に候補なし','候補なしの地域例（港・港区数）'],portMatrix),
    '格子内で候補なしの港・港区は '+portRows.filter(p=>p.areas&&!p.count).map(p=>p.name).join('、')+'。港口自体は候補に数えない。別配信の専用モデルや小型施設を機械抽出できていない場合を含む。',
    '## 地域固有の顕著物',
    '[改善対象の明細](sites.csv) は延べ '+targets.length+' 行。灯台は地域間重複を許す。石油化学用途はタンクだけで推断しない。空港は地形範囲内かつ輪郭頂点まで6km以内の既存ハブから選択。高層候補は各パックの建物高60m以上の上位5件に専用モデルを加えた。高い建物・山・タンクは機械抽出の候補で現地同定が必要。施設高・灯高・地盤標高と海面の基準は別。登録高の単純加算は避け、実測と区別する。',
    table(['分類','候補行','A行','対象例','確認例'],names),
    '## 近海・各国港湾と海峡',
    '[地域別](regions.csv) '+zones.length+' パック、[出航一覧](local.csv) '+local.length+' 項目、[地図の標高格子](grids.csv) '+grids.length+'、[格子範囲外の点を含む輪郭](outside.csv) '+outlines.length+'。範囲判定は矩形との照合。東京湾は北部用 bay.json の格子だけでは不足するため terrain.json の本編範囲を採用。独立配信の建物や個別の標高補正を全て数えた値ではない。',
    '[視線断面の明細](profiles.csv) は代表点から施設まで、'+rays.length+' 本を50m以下で標本化。うち地形に隠れる可能性がある視線 '+(coverage.lines['地形遮蔽候補']??0)+'。地図と出航候補の航程上の節点のうち、0.3〜2km・2〜5km・5〜12kmから各1点まで、方位差20度以上を優先した。各点が航行可能な水面かは未確認。該当節点のない対象は別視点での追加検査が必要。',
    '眼高18mの仮想観察者と平面投影、未補正の格子値を使った。東京湾は基礎三角形の補間、その他は平均格子間隔の細かい順に双線形補間。途中点までの距離比 u と地盤 h から 18+(h−18)/u の最大値を求めた。比較は収録灯高と格子頂点高のみ。高低差の基準、視程、樹高、建物、地球曲率、地形描画補正が未反映。実景・画面の可視判定は保留。重複を除く視点数は遠洋のみ算出した。',
    '### 地域ごとの優先順位と空白',
    '格子最高点と港口以外の照合対象を抽出できなかったのは '+generic.length+' 地域。'+generic.map(r=>r[1]).join('、')+'。先に海から識別できる施設の種類と位置を特定する。',
    '先行照合Aは '+targets.filter(t=>t.priority==='A').length+' 行。近海 '+priority.length+' 地域、遠洋 '+new Set(priorityOffshore.map(t=>t.area)).size+' 地域に分布する。タンクやクレーンを個別に数えるため工業港は行数が増えやすく、件数順は景観の良し悪しを表さない。',
    table(['先行照合行の多い地域','候補行','A行','遮蔽候補視線','候補の内訳'],priority.slice(0,8).map(r=>[r[1],r[5],r[6],r[7],r[9]])),
    '航程節点から断面の検査対象となったのは '+rayTargets.size+' 候補行。対象外の '+(targets.length-rayTargets.size)+' 行のうち '+uncheckedA.length+' 行が先行照合A（'+Object.entries(counts(uncheckedA,t=>t.kind)).map(([k,n])=>k+' '+n).join('、')+'）。'+
      (cameraPath?'種子島宇宙センターは航程節点と別に海上視点を設定した。':'')+
      '地形遮蔽の候補は '+new Set(blockedRays.map(r=>r[1])).size+' 地域、同じ対象への複数の視線をまとめると '+new Set(blockedRays.map(r=>r[0])).size+' 対象行。実際に遮蔽されることが自然な地点も含む。',
    '## 遠洋',
    '[遠洋の出航点ごと](sea.csv) に実装の northLand を新規に構築し、半径13kmの正の地形頂点と同圏の15秒間隔の標高関数を比較。正頂点なし、正標高標本なし、地形最大12m未満、大差（25mまたは標高関数最大の18%の大きい方を超過）の順に抽出した。低い島や外洋だけの地点が含まれ、いずれも要確認の印。海浜装飾と地形側面も正頂点に含む。同じ最高点を比較したとは限らず、最高点間の距離を併記。出航点以外の連続全航程は未確認。',
    table(head,seaGroups),
    table(['地域','対象','標高格子m','描画m','最高点間m'],sea.filter(t=>t.status==='最高点差大').map(t=>[t.region,t.name,fmt(t.grid),fmt(t.mesh),fmt(t.d)])),
    '## 資料と再実行',
    '[歴史編](historical.csv) は '+historic.length+' 地点を別管理。年代の異なる資料を現代の根拠に使わない。港口・灯台・岸線・施設の視認を、地域ごとに同じ海上視点、眼高、倍率、時刻・天候で確認し、位置・寸法・標高・材質と改修年を別記する。現況を確かめるまで完了にしない。',
    '既存データを機械照合した内部資料。新しい外部素材の転載なし。各表にはファイル・行の識別子または元資料を表示。地図の原典・権利条件はリポジトリの CREDITS.md、NORTH-LAND.md、TOKYO-BAY-LANDMARKS.md、VISUAL-SOURCES.md を参照。© OpenStreetMap contributors（ODbL 1.0）、国土交通省 N03（CC BY 4.0、統合・簡略化）、国土地理院、GeoNames、OurAirports 等。二次配布時は原典ごとに条件を確認する。',
    islandSources.map(r=>'- ['+r.label+']('+r.url+') '+r.license).join('\n'),
    'Node.js 24、リポジトリ直下から node scripts/audit-coastal-landmarks.mjs 出力先 [比較記録measure.json] を実行。第2引数の種子島カメラ記録を省略した場合は画角別投影を行わない。生成物の残らない新規ディレクトリに出力する。[集計JSON](summary.json)'
  ].filter(Boolean).join('\n\n')+'\n');
  console.log(JSON.stringify(coverage));
  return coverage;
}
// Optional CPU silhouette inspection using the recorded development cameras.
// No photo, GPU readback, private data or feature reaches the game bundle.
export function rasterize(pos,indices,mat,w,h){
  const q=new Float64Array(pos.length),zbuf=new Float64Array(w*h);
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2],u=mat[0]*x+mat[4]*y+mat[8]*z+mat[12],
      v=mat[1]*x+mat[5]*y+mat[9]*z+mat[13],d=mat[3]*x+mat[7]*y+mat[11]*z+mat[15];
    q[i]=w*(1+u/d)*.5;q[i+1]=h*(1-v/d)*.5;q[i+2]=1/d;
  }
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    if(q[a+2]<=0||q[b+2]<=0||q[c+2]<=0)continue;
    const ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[c],cy=q[c+1];
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5)),
      y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(x0>x1||y0>y1)continue;
    const u=bx-ax,v=by-ay,s=cx-ax,t=cy-ay,det=u*t-v*s;
    if(Math.abs(det)<1e-9)continue;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-ax,dy=y+.5-ay,B=(t*dx-s*dy)/det,C=(u*dy-v*dx)/det,A=1-B-C;
      if(A<0||B<0||C<0)continue;
      const j=y*w+x;
      zbuf[j]=Math.max(zbuf[j],A*q[a+2]+B*q[b+2]+C*q[c+2]);
    }
  }
  return zbuf;
}

// The position buffers are local to origin. The camera matrices are those
// used by Three.js for the actual draw, in the original world coordinates.
// Read a recorded WebGL viewport including asymmetric camera frusta.
export function captureProjection(T,frame,origin={x:0,z:0}){
  for(const [name,n] of Object.entries({projectionMatrix:16,matrixWorldInverse:16,viewport:4,drawingBuffer:2,res:2,css:2,cam:8})){
    const a=frame[name];
    assert(Array.isArray(a)&&a.length===n&&a.every(Number.isFinite),'Invalid capture field: '+name);
  }
  assert(Object.hasOwn(frame,'view'),'Missing camera view offset');
  const [w,h]=frame.drawingBuffer,[x,y,width,height]=frame.viewport;
  assert.deepEqual(frame.res,[w,h],'Canvas and drawing buffer disagree');
  assert([...frame.drawingBuffer,...frame.css,width,height].every(n=>Number.isInteger(n)&&n>0)&&x>=0&&y>=0&&x+width<=w&&y+height<=h);
  const p=new T.Matrix4().fromArray(frame.projectionMatrix);
  const v=new T.Matrix4().fromArray(frame.matrixWorldInverse);
  assert(p.determinant()!==0&&v.determinant()!==0,'Singular camera matrix');
  const eye=new T.Vector3().setFromMatrixPosition(v.clone().invert());
  assert(eye.distanceTo(new T.Vector3(...frame.cam.slice(0,3)))<.001,'Recorded camera and world matrix disagree');
  const viewport=new T.Matrix4().makeScale(width/w,height/h,1);
  viewport.setPosition((2*x+width)/w-1,(2*y+height)/h-1,0);
  return viewport.multiply(p).multiply(v).multiply(new T.Matrix4().makeTranslation(origin.x,0,origin.z)).elements;
}

export async function silhouettes(cameraPath){
  const T=await import('../vendor/three.module.min.js');
  const {registerHooks}=await import('node:module');
  const hooks=registerHooks({resolve(key,ctx,next){
    if(key==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
    return next(key,ctx);
  }});
  const {westLand}=await import('../src/west-land.js');
  const {yoshinobu}=await import('../src/yoshinobu.js');
  const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
  const {voyageProjection}=await import('../src/offshore.js');
  const {world}=await import('../src/area-data.js');
  hooks.deregister();
  const frames=JSON.parse(readFileSync(cameraPath,'utf8')),rows=[];
  const toLocal=voyageProjection('ryukyu').local,c=world.ryukyu;
  const point=([lon,lat])=>{const {x,z}=toLocal(lon,lat);return [x,z];};
  const [w0,s0,e0,n0]=c.bounds,origin=toLocal(130.975,30.4);
  const scene=new T.Scene(),camera={position:{...origin,y:12}};
  const land=westLand(scene,{mode:'ryukyu',elevation:c.elevation,toLocal,bounds:[...point([w0,n0]),...point([e0,s0])],polygons:c.polygons.map(p=>p.map(point))});
  land(camera,camera.position,true,false);
  const raw=k=>readFileSync(join(root,'assets/ryukyu',k));
  const kit=yoshinobu(T,{scene,material:new T.MeshLambertMaterial(),packs:{yoshinobu:'yoshinobu.glb',yoshinobuDem:'yoshinobu-dem.gz'},
    readPack:k=>raw(k).toString('base64'),
    async decode(k){return (await new GLTFLoader().parseAsync(Uint8Array.from(raw(k)).buffer,'')).scene;}});
  for(let i=0;kit.update(true,camera.position);i++){
    if(i>=1000)throw Error('Yoshinobu did not load');
    await new Promise(r=>setTimeout(r,10));
  }
  scene.updateMatrixWorld(true);
  const site=scene.getObjectByName('Yoshinobu');assert(site);
  function shape(mesh,instance){
    const a=mesh.geometry.attributes.position,indices=mesh.geometry.index?.array??Uint32Array.from({length:a.count},(_,i)=>i);
    const mat=mesh.matrixWorld.clone(),v=new T.Vector3(),pos=new Float32Array(a.count*3);
    if(instance!==undefined){const m=new T.Matrix4();mesh.getMatrixAt(instance,m);mat.multiply(m);}
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(mat);
      pos.set([v.x-origin.x,v.y,v.z-origin.z],3*i);
    }
    return {name:mesh.name,pos,indices};
  }
  function merge(items){
    const pos=[],indices=[];
    for(const a of items){
      const offset=pos.length/3;
      for(const i of a.indices)indices.push(i+offset);
      for(const n of a.pos)pos.push(n);
    }
    return {pos:new Float32Array(pos),indices:new Uint32Array(indices)};
  }
  let meshes=[],stamp;
  const terrain=merge(land.tiles.filter(t=>t.mesh?.visible&&t.refine).map(t=>shape(t.mesh)));
  const plant=merge(site.children.filter(m=>m.isInstancedMesh).flatMap(m=>Array.from({length:m.count},(_,i)=>shape(m,i))));
  assert(terrain.indices.length&&plant.indices.length);
  for(const [name,frame] of Object.entries(frames)){
    if(!/^(?:[a-z]+x(?:1|7|20)|offset|past|works|planEnd|[as]\d+)$/.test(name))continue;
    const m=captureProjection(T,frame,origin);
    const [w,h]=frame.drawingBuffer,[x,y,z,,,,,fov]=frame.cam;
    assert(Number.isFinite(frame.epoch),'Missing game time');
    if(stamp!==frame.epoch){
      stamp=frame.epoch;
      kit.update(true,camera.position,stamp);
      scene.updateMatrixWorld(true);
      meshes=site.children.filter(a=>a.visible&&a.isMesh&&!a.isInstancedMesh).map(a=>shape(a));
      assert(meshes.length>=4);
    }
    const project=a=>rasterize(a.pos,a.indices,m,w,h);
    const soil=project(terrain),rocks=project(plant),list=meshes.map(project),top=new Float64Array(w*h);
    for(const b of list)for(let i=0;i<b.length;i++)if(b[i]>top[i])top[i]=b[i];
    for(const [index,mesh] of meshes.entries()){
      let n=0,blocked=0,cover=0,overlap=0;
      const b=list[index];
      for(let i=0;i<b.length;i++)if(b[i]>0){
        n++;if(b[i]<=soil[i])blocked++;else if(b[i]<=rocks[i])cover++;else if(b[i]<top[i])overlap++;
      }
      rows.push([name,mesh.name,w,h,fmt(x-origin.x),fmt(y),fmt(z-origin.z),fmt(fov,5),n,blocked,cover,overlap,n-blocked-cover-overlap]);
    }
  }
  kit.dispose();land.dispose();
  assert(rows.length,'Missing recorded perspectives');
  return rows;
}
// Schematic view, plotted only from aggregate cells. No imagery, boundaries or map server.
function fieldMap(cells){
  const lon=x=>44+30*(x-122),lat=y=>142+36*(46-y),font='Yu Gothic UI, Meiryo, sans-serif';
  const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1390 1138" width="1390" height="1138" role="img" aria-labelledby="title desc">',
    '<title id="title">沿岸輪郭の近接状況</title><desc id="desc">日本の近海パック・遠洋JPの収録輪郭とN03の簡略輪郭を対照した調査用の模式図。各セルの色は概算延長が最も多い区分。</desc>',
    '<rect width="1390" height="1138" fill="#f8f7f3"/>','<g font-family="'+font+'">'];
  const txt=(x,y,s,n=17,c='#153856',w=500)=>svg.push('<text x="'+x+'" y="'+y+'" font-size="'+n+'" fill="'+c+'" font-weight="'+w+'">'+s+'</text>');
  const line=(x,y,u,v,c='#cfdae2')=>svg.push('<path fill="none" stroke="'+c+'" d="M'+x+' '+y+'L'+u+' '+v+'"/>');
  const colors={near:'#16716b',far:'#758cb7',missing:'#c64822'};
  txt(44,54,'日本沿岸の輪郭はどこでずれるか',34,'#102b47',700);
  txt(44,96,'0.25°区画ごとに、概算延長が最も長い区分を表示。距離の目安は150m。',19);
  svg.push('<rect x="44" y="142" width="990" height="936" fill="#eaf1f4"/>');
  for(let x=123;x<=154;x+=3){line(lon(x),142,lon(x),1078);txt(lon(x)-12,133,x+'°E',14,'#5b7288');}
  for(let y=21;y<=45;y+=3){line(44,lat(y),1034,lat(y));txt(6,lat(y)+4,y+'°N',14,'#5b7288');}
  for(const c of cells){
    const key=['missing','far','near'].toSorted((a,b)=>c[b]-c[a])[0];
    svg.push('<rect x="'+lon(c.i/4)+'" y="'+lat((c.j+1)/4)+'" width="7.5" height="9" fill="'+colors[key]+'" stroke="#fff" stroke-width=".45"><title>'+
      '西端 '+c.i/4+'°E ・ 南端 '+c.j/4+'°N　近海 '+fmt(c.near/1000)+' km　遠洋JPのみ '+fmt(c.far/1000)+' km　近接なし '+fmt(c.missing/1000)+' km</title></rect>');
  }
  const x=lon(130.975),y=lat(30.4);
  svg.push('<circle cx="'+x+'" cy="'+y+'" r="14" fill="none" stroke="#152d47" stroke-width="2"/>');
  line(x+12,y+9,x+40,y+28,'#152d47');txt(x+44,y+35,'種子島',18,'#152d47',700);
  const total=cells.reduce((s,c)=>s+c.length,0);
  for(const [i,[key,name]] of [['near','近海の線が近い'],['far','遠洋JPの線だけ近い'],['missing','どちらの線も遠い']].entries()){
    const y=199+i*104,value=cells.reduce((s,c)=>s+c[key],0);
    svg.push('<rect x="1066" y="'+(y-15)+'" width="19" height="19" fill="'+colors[key]+'"/>');
    txt(1097,y,name,19,'#102b47',700);txt(1097,y+38,fmt(100*value/total,2)+'%',25,colors[key],700);
    txt(1218,y+37,'約 '+Math.round(value/1000)+' km',16);
  }
  txt(1066,148,'簡略輪郭の延長に対する割合',18,'#102b47',700);
  line(1066,485,1355,485);txt(1066,522,'近接線なしの延長上位区画',19,'#102b47',700);
  txt(1066,554,'西端・南端',16);txt(1290,554,'km',16);
  for(const [i,c] of cells.slice(0,7).entries()){
    txt(1066,588+i*34,(c.i/4).toFixed(2)+'°E　'+(c.j/4).toFixed(2)+'°N',16);
    txt(1290,588+i*34,fmt(c.missing/1000),16,colors.missing,700);
  }
  line(1066,837,1355,837);
  ['区画面積や国内総海岸線に対する','割合を示す図ではありません。','異なる年代・縮尺、直線化した','海岸や離島の誤一致を含みます。','再照合の優先順位にのみ使用。','船舶の航行には使えません。'].forEach((s,i)=>txt(1066,877+30*i,s,16));
  txt(44,1115,'国土数値情報 N03（2025年1月、CC BY 4.0）の簡略輪郭と既存近海・遠洋JPデータの集計。地域の境界・領有権を示さない。',15);
  svg.push('</g></svg>');return svg.join('\n');
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw Error('Specify a local evidence directory');
  await audit(resolve(process.argv[2]),process.argv[3]);
}
