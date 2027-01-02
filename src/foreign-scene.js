import {canalProfile} from './canal-profile.js';
import {addPracticeBeach} from './landing-shore.js';
import {hasPortPart,portForm} from './pier-parts.js';
import {inletFrames} from './alternate-inlets.js';
import {addBlackTerminals} from './black-terminals.js';
import {izuLandmarks} from './izu-landmarks.js';
import {shoreNeighborhood} from './shore-neighborhood.js';
import {harbourGeometry,harbourMaterial,rooflineGeometry} from './harbour-buildings.js';
import * as T from 'three';
import {portPaint} from './paint.js';
import {lockView} from './lock-view.js';
import {westLand} from './west-land.js';
import {project} from './coordinates.js';
import {foreignFeatures} from './overseas.js';
import {addMarks} from './marks.js';
import {isAid} from './light-chart.js';
import {commercialQuays} from './commercial-quays.js';
import {australiaTideAt} from './australia-tides.js';
import {fittingAt,pierLedges} from './equipment-points.js';

function frame(at,heading,paint){
  const beams=[],up=new T.Vector3(0,1,0),part=new T.Object3D();
  const beam=(a,b,w,d,color)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    part.position.lerpVectors(p,q,.5);
    part.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
    part.scale.set(w,p.distanceTo(q),d);part.updateMatrix();
    beams.push([part.matrix.clone(),new T.Color(color)]);
  };
  paint(beam);
  const mesh=new T.InstancedMesh(portForm(T,'Steel'),new T.MeshLambertMaterial(),beams.length);
  beams.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,portPaint(c));});
  mesh.position.set(at.x,0,at.z);
  mesh.rotation.y=(90-heading)*Math.PI/180;
  mesh.layers.enable(12);
  mesh.name=at.name;
  return mesh;
}
// The two gates stay in their shore recesses. No span over the navigable water.
function openBarrier(at){
  return frame(at,90,beam=>{
    const white=0xe8e6dc,steel=0x87989e;
    const rel=([lon,lat],y)=>{const p=project(lon,lat);return [p.x-at.x,y,p.z-at.z];};
    for(const {pivot,arc} of at.openGates){
      const pin=rel(pivot,10);
      beam(rel(pivot,0),rel(pivot,18),14,14,steel);
      for(let i=1;i<arc.length;i++)beam(rel(arc[i-1],at.height/2),rel(arc[i],at.height/2),at.height,at.height,white);
      const rail=(end,t,y)=>[pin[0]+(end[0]-pin[0])*t,y,pin[2]+(end[2]-pin[2])*t];
      for(const end of [rel(arc[0],10),rel(arc.at(-1),10)]){
        for(const y of [5,16])beam(rail(end,0,y),rail(end,1,y),2.2,2.2,white);
        for(let j=0;j<16;j++)beam(rail(end,j/16,j%2?16:5),rail(end,(j+1)/16,j%2?5:16),1.5,1.5,white);
      }
    }
  });
}
function crossing(b){
  const mesh=frame(b,b.heading,beam=>{
    const ivory=0xe2d8c4,gray=0x767e7b,steel=0x73888a;
    if(b.structure==='arch'){
      const x=b.span/2,y=b.height+2;
      beam([-x*2.3,y,0],[x*2.3,y,0],4,21,gray);
      for(const side of [-1,1]){
        beam([side*x,-3,0],[side*x,y,0],8,25,ivory);
        const p=i=>[x*(i/16-1),11+131*(1-(i/16-1)**2),side*12];
        for(let i=0;i<32;i++){
          const a=p(i),u=p(i+1),v=[a[0],a[1]+9,a[2]],w=[u[0],u[1]+9,u[2]];
          beam(a,u,3,3,steel);beam(v,w,3,3,steel);
          beam(i%2?a:v,i%2?w:u,1.4,1.4,steel);
          if(a[1]>y)beam(a,[a[0],y,a[2]],.72,.72,gray);
        }
      }
      return;
    }
    for(const sign of [-1,1]){
      const x=sign*b.span/2;
      if(b.kind==='beam'||b.kind==='cable'){
        const girder=b.kind==='beam',y=b.height+1.6,h=y+Math.min(180,b.span*.23);
        beam([0,y,0],[x*1.9,y,0],3.2,16,gray);
        for(const z of [-7.8,7.8]){
          beam([0,y+2,z],[x*1.9,y+2,z],.86,.63,ivory);
          beam([0,y-1.9,z],[x*1.9,y-1.9,z],1.12,.98,steel);
        }
        beam([x,-3,0],[x,y,0],6,15,ivory);
        if(girder)continue;
        for(const z of [-8,8]){
          beam([x,y,z],[x,h,z*.45],6,4,ivory);
          for(let n=1;n<=15;n++)for(const f of [-1,1])
            beam([x,h-(15-n)*(h-y)*.035,z*.5],[x+f*x*n*.059,y+1,z],.62,.62,0xf8f4e6);
        }
        beam([x,h-7,-5],[x,h-7,5],4,4,ivory);
      }else{
        const rail=b.kind==='swing',y=b.height,r=rail?158:59;
        // Open leaves point along their banks, never across the passage.
        beam([x,y,-r],[x,y,r],rail?3:1.6,rail?16:11,steel);
        if(rail){
          beam([x,-4,0],[x,y,0],28,28,gray);
          for(const off of [-7,7]){
            beam([x+off,y+11,-r],[x+off,y+11,r],1.3,1.3,steel);
            for(let n=0;n<22;n++)beam([x+off,y+(n%2)*11,-r+n*r/11],[x+off,y+11-(n%2)*11,-r+(n+1)*r/11],1.4,1.4,steel);
          }
        }
      }
    }
  });
  const arch=b.structure==='arch';
  if(arch||b.kind==='beam'||b.kind==='cable'){
    for(const side of [-1,1])pierLedges(mesh,side*b.span/2,Math.min(b.height*.45,6),arch?25:15,arch?.84:.66);
  }
  return mesh;
}
// Abstract cargo equipment marks civilian terminals only. Their representative
// coordinates are sourced; individual crane positions and dimensions are not.
function terminal(port,coast){
  let at;
  for(let r=15;r<2600&&!at;r+=55)for(let i=0;i<32;i++){
    const a=i*Math.PI/16,x=port.x+r*Math.sin(a),z=port.z-r*Math.cos(a);
    if(!coast.inland(x,z))continue;
    if([0,1,2,3].every(j=>coast.inland(x+48*Math.sin(j*Math.PI/2),z+48*Math.cos(j*Math.PI/2)))){
      at={x,z,heading:i*11.25};break;
    }
  }
  if(!at)return;
  const mesh=frame({...port,...at},at.heading,beam=>{
    for(const x of [-28,22]){
      for(const z of [-9,9])beam([x-6,0,z],[x,62,z],4,4,0xa55032);
      beam([x-32,43,0],[x+44,43,0],4,7,0xebe7da);
      beam([x-32,43,0],[x,62,0],1,2,0xe4c792);
      beam([x+44,43,0],[x,62,0],1,2,0xe4c792);
      beam([x-12,47,0],[x-24,47,0],5,8,0x526a72);
      for(const side of [-9,9]){
        beam([x-6,20,side],[x,40,-side],1.25,1.25,0xe8d6b6);
        beam([x-11,2,side],[x-2,2,side],2.68,2.71,0x2d3e4b);
        beam([x+24,42,side*.31],[x+24,26,side*.31],.31,.31,0x36434b);
      }
      beam([x+24,26,-5],[x+24,26,5],1.6,2,0xd7a853);
    }
  });
  for(const x of [-28,22])fittingAt(mesh,'CraneCab',x+21.5,39.85,0,Math.PI/2,.77,.8,.77);
  return mesh;
}
// Approximate skyline silhouette; all geometry is generated locally.
function liberty(p){
  return frame(p,52,beam=>{
    const stone=0xbcae94,bronze=0x6baf9c;
    const block=(y,h,w,d,c)=>beam([0,y,0],[0,h,0],w,d,c);
    block(-2,14,44,42,0x897c69);block(14,21,32,30,stone);
    block(21,41,22,21,stone);block(41,47,26,26,0xcabfa6);
    block(47,53,14,11,bronze);block(53,66,11,10,bronze);block(66,73,13,8,bronze);
    block(73,80,5,5,bronze);block(78,79,7,7,0x599482);
    for(let i=-3;i<=3;i++)beam([0,78,0],[i*2.5,85-Math.abs(i)*1.9,0],.48,.48,bronze);
    beam([5,71,0],[9,87,-2],3.4,3.4,bronze);beam([9,85,-2],[9,91,-2],1.4,1.4,bronze);
    beam([9,89,-2],[9,91,-2],4,4,bronze);beam([9,91,-2],[9,93,-2],2,2,0xf3bf56);
    beam([-5,71,0],[-8,65,-3],3,3,bronze);beam([-6,64,-4],[-8,71,-4],4,1.3,bronze);
  });
}
// Keep the pitched roofs, walls and outward panes of the same Blender house
// at middle distance. Skip subpixel details (mullions, gutters, window backs)
// once per shared template, not per instance. Positions are in a unit plot.
function villageProfile(g){
  const {position,normal}=g.attributes,idx=g.index?.array;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),keep=[];
  for(let i=0;i<(idx?.length??position.count);i+=3){
    const u=idx?idx[i]:i,v=idx?idx[i+1]:i+1,w=idx?idx[i+2]:i+2;
    a.fromBufferAttribute(position,u);
    b.fromBufferAttribute(position,v).sub(a);
    c.fromBufferAttribute(position,w).sub(a);
    if(b.cross(c).lengthSq()<.018**2)continue;
    if(normal){
      if(Math.abs(normal.getY(u))>.999)continue; // horizontal caps hidden below the roof
      if(Math.abs(normal.getY(u))<.1&&normal.getX(u)*a.x+normal.getZ(u)*a.z<.38)continue;
    }
    keep.push(u,v,w);
  }
  if(keep.length)g.setIndex(keep);
}
// A mix of light plaster, concrete and weathered timber. The individual
// finishes are illustrative, not attributes from the survey.
const villagePaint=[0xaaa5a1,0xd8d6ce,0xb7bcb9,0xeee8df,0x968577,0xbbc5cb,0x938786,0xceba9f];

// Surveyed detail takes precedence, even when a tile arrives mid-frame.
// The chart gives an oriented envelope, not the actual roof or use. Replace
// only nearby unresolved envelopes. Keep a single draw per Blender part.
function harborDetail(group,land,districts,temperate,terraces){
  const cottages=new Set(),profiles=new Set();
  let lastParts=false;
  const batches=[],selected=new Map();
  let lastKit,lastRevision,lastRelief,lastFerry,cx,cz;
  function clear(){
    // Geometry and material belong to the kit, shared by all ports.
    for(const mesh of batches){mesh.removeFromParent();mesh.dispose();}
    batches.length=0;
    for(const m of cottages){m.removeFromParent();m.geometry.dispose();m.material.dispose();m.dispose();}
    cottages.clear();
    profiles.clear();
    for(const district of selected.values())district.dirty=true;
    selected.clear();
  }
  function update(kit,{x,z},low){
    const parts=temperate&&!low&&['HarbourHip','HarbourGable','HarbourBungalow','HarbourShed'].every(hasPortPart);
    const changed=lastParts!==parts||lastKit!==kit||lastRelief!==land.reliefRevision||lastFerry!==land.sakuraOccupied;
    lastParts=parts;lastFerry=land.sakuraOccupied;
    lastRelief=land.reliefRevision;
    if(!changed&&(!kit&&!parts||lastRevision===land.revision&&Math.hypot(x-cx,z-cz)<36))return;
    const sameCoverage=lastRevision===land.revision;
    cx=x;cz=z;lastKit=kit;lastRevision=land.revision;
    if(!kit&&!parts){clear();return;}
    const candidates=[],nearby=[];
    for(const district of districts){
      const rows=district.rows;
      // A district spans at most the diagonal of a 1,200 m square.
      if(Math.hypot(rows[0].x-x,rows[0].z-z)>(terraces?3750:3250))continue;
      for(const [index,row] of rows.entries()){
        const {w,d,h}=row;
        const dist=Math.hypot(row.x-x,row.z-z)-(selected.has(row)?85:0);
        if(dist>(parts?(terraces?1900:1520):1150)||row.cliff||land.detailedAt?.(row.x,row.z)||land.iragoOccupied?.(row.x,row.z)||land.sakuraOccupied?.(row.x,row.z))continue;
        const width=Math.max(w,d),depth=Math.min(w,d);
        const seed=Math.abs(Math.sin(row.x*.19+row.z*.44)*9743.7)%1;
        if(parts&&h>=4&&h<=13&&depth>=4.2&&width/depth<3.9&&width<=86){
          const shed=width>=30&&depth>=12;
          const block=terraces&&width>18&&depth>11&&seed>.56;
          if(shed||!block&&width<(terraces?29:24)&&depth<=16&&h<10.8){
            const name=shed?'HarbourShed':h<5.4?'HarbourBungalow':seed>(terraces ? .28 : .45)?'HarbourGable':'HarbourHip';
            nearby.push({row,index,district,name,dist,width,depth,seed});
          }
        }
        if(!kit||row.stepped||dist>1150)continue;
        const name=kit.fit(width,depth,h,seed);
        if(name)candidates.push({row,district,name,dist,width,depth,seed});
      }
    }
    candidates.sort((a,b)=>a.dist-b.dist);
    const nearest=candidates.slice(0,18);
    const large=new Set(nearest.map(p=>p.row));
    // Motomachi has several hundred footprints visible from the pier.
    // Trade some near detailing for a much wider band of distinct rooflines.
    const houses=nearby.filter(p=>!large.has(p.row)).sort((a,b)=>a.dist-b.dist).slice(0,terraces?536:156);
    if(terraces)houses.forEach((p,i)=>{p.profile=i>=80;});
    if(!changed&&sameCoverage&&nearest.length+houses.length===selected.size&&
       nearest.every(p=>selected.has(p.row))&&houses.every(p=>selected.has(p.row)&&profiles.has(p.row)===!!p.profile))return;
    clear();
    const village=new Map();
    for(const item of houses){
      const key=item.name+(item.profile?' · mid':'');
      if(!village.has(key))village.set(key,[]);
      village.get(key).push(item);
      if(item.profile)profiles.add(item.row);
    }
    for(const [name,plots] of village){
      const g=portForm(T,plots[0].name);
      if(plots[0].profile)villageProfile(g);
      const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),plots.length);
      m.name='Coast · '+name;m.layers.enable(12);m.receiveShadow=true;
      const part=new T.Object3D();
      plots.forEach(({row,index,district,width,depth,seed},i)=>{
        const {x,z,bearing,w,d}=row;
        const matrix=district.matrix,j=index*16;
        part.position.set(x,matrix[j+13],z);
        part.scale.set(width,matrix[j+5],depth);
        part.rotation.y=(90-bearing+(w<d?90:0))*Math.PI/180;
        part.updateMatrix();m.setMatrixAt(i,part.matrix);
        const c=new T.Color(row.palette[Math.floor(seed*row.palette.length)]);
        if(terraces)c.setHex(villagePaint[Math.floor((seed*73%1)*villagePaint.length)]);
        else c.lerp(new T.Color(0xffffff),.44).multiplyScalar(1.16);
        m.setColorAt(i,c);
        selected.set(row,district);district.dirty=true;
      });
      m.computeBoundingSphere();group.add(m);cottages.add(m);
    }
    const models=new Map();
    for(const {row,name,width,depth,seed} of nearest){
      if(!models.has(name))models.set(name,[]);
      const {x,z,w,d,h,bearing}=row;
      const angle=(90-bearing+(w<d?90:0))*Math.PI/180;
      models.get(name).push({x,z,width,depth,angle,seed,base:land.ground(x,z)-.8,height:h+.8});
    }
    for(const [name,plots] of models){
      const mesh=kit.batch(name,plots);
      if(!mesh)continue;
      mesh.layers.enable(12);
      group.add(mesh);batches.push(mesh);
      for(const item of nearest)if(item.name===name){
        selected.set(item.row,item.district);
        item.district.dirty=true;
      }
    }
  }
  return {update,clear,has:r=>selected.has(r)};
}
import {districtLayer} from './harbour-blocks.js';
export function waterfront(chart,group,land,coast,daylight,mode=chart.key){
  const inlets=mode==='ryukyu'?inletFrames(chart):[];
  const izu=mode==='izuRun'||mode==='sadoRun'?izuLandmarks(T,chart,group,land,coast,chart.toLocal??project):null;
  const streamed=!!chart.elevation||mode==='ryukyu';
  const cells=new Map(),part=new T.Object3D();
  const stone=[0xddd4c4,0xb7b9b9,0xe1dacb,0xc8bdb1,0xaaa9a6];
  // Approximate sun-faded plaster near Havana, distinct from industrial quays.
  const plaster=[0xe4cab2,0xc5d1c9,0xe1dacb,0xdcb99e,0xc9b9ac,0xb5c9d3,0xe3d0a9];
  for(const [lon,lat,w,d,h,bearing] of chart.buildings??[]){
    const {x,z}=(chart.toLocal??project)(lon,lat);
    if(izu?.replaces(x,z))continue;
    if(inlets.some(p=>p.inside(x,z)))continue;
    if(!coast.inland(x,z))continue;
    const key=Math.floor(x/1200)+','+Math.floor(z/1200);
    if(!cells.has(key))cells.set(key,[]);
    const palette=(chart.key==='cuba'||chart.key==='cubaLoop')&&lat<23.3&&lon>-82.5&&w*d<1500?plaster:stone;
    cells.get(key).push({x,z,w,d,h,bearing,palette});
  }
  const districts=[];
  for(const rows of cells.values()){
    // Preserve the source order within equal-height groups for stable colours.
    rows.sort((a,b)=>b.h-a.h);
    const mesh=new T.InstancedMesh(harbourGeometry(),harbourMaterial(daylight),rows.length);
    rows.forEach(({x,z,w,d,h,bearing,palette},i)=>{
      // On the island passage most terrain tiles do not exist at departure.
      part.position.set(x,(streamed?0:land.ground(x,z))+h/2-.4,z);
      part.scale.set(w,h+.8,d);
      part.rotation.y=(90-bearing)*Math.PI/180;
      part.updateMatrix();mesh.setMatrixAt(i,part.matrix);
      mesh.setColorAt(i,portPaint(new T.Color(palette[i%palette.length])));
    });
    mesh.layers.enable(12);
    mesh.computeBoundingSphere();
    const mx=(Math.floor(rows[0].x/1200)+.5)*1200,mz=(Math.floor(rows[0].z/1200)+.5)*1200;
    group.add(mesh);districts.push({mesh,rows,mx,mz,near:mesh.geometry,paint:mesh.material,
      matrix:mesh.instanceMatrix.array.slice(),rgb:mesh.instanceColor.array.slice()});
  }
  let profile,profilePaint;
  // Restrict the temperate palette to the Japanese island charts.
  const detail=harborDetail(group,land,districts,!!izu||['ikiTsushima','ryukyu'].includes(mode),mode==='izuRun');
  const blocks=chart.districts?districtLayer(T,group,chart,chart.toLocal??project,land,coast):null;
  const scenery=shoreNeighborhood(T,group,chart,mode,chart.toLocal??project,land,coast,cells);
  // Hillside homes sit on a horizontal plinth. Keep the window storeys
  // at their original height instead of stretching them down a cliff.
  const terraces=mode==='izuRun';
  function update({x,z},low,kit,camera,quayFinish,tideOffset){
    blocks?.(camera??{x,z},low);
    scenery?.(camera??{x,z},low);
    izu?.update(camera??{x,z},low,quayFinish,{x,z},tideOffset);
    // Ground before selecting detailed GLBs, including on the first frame.
    // A rigid kit cannot replace a stepped foundation on a hillside.
    for(const district of districts){
      const {mesh,rows,matrix}=district;
      // Sample each port after westLand has built its triangles, once. A
      // building at a distant destination must not inherit the 2.1 m fallback.
      if(streamed&&(!district.grounded||district.reliefRevision!==land.reliefRevision)){
        const eye=camera??{x,z};
        if(Math.hypot(district.mx-eye.x,district.mz-eye.z)>13700){
          mesh.visible=false;
          continue;
        }
        for(let i=0;i<rows.length;i++){
          const row=rows[i];
          const base=land.ground(row.x,row.z);
          let lowPoint=base,highPoint=base;
          row.cliff=false;
          row.stepped=false;
          row.pad=null;
          matrix[i*16+5]=row.h+.8;
          if(izu&&base>3){
            const j=i*16;
            for(const a of [-.5,.5])for(const b of [-.5,.5]){
              const y=land.ground(row.x+a*matrix[j]+b*matrix[j+8],row.z+a*matrix[j+2]+b*matrix[j+10]);
              lowPoint=Math.min(lowPoint,y);highPoint=Math.max(highPoint,y);
            }
            // Extend the foundation down to the lowest corner. The roof
            // stays level even where the terrain cuts across the footprint.
            // A coarse building envelope on a cliff can represent several
            // stepped units. Suppress a footprint that cannot sit upright.
            row.cliff=highPoint-lowPoint>Math.min(7,Math.max(4,row.h*.9));
            row.stepped=highPoint-lowPoint>1.35;
            if(terraces&&row.stepped&&!row.cliff){
              const drop=highPoint-lowPoint;
              // Recess the uphill side into the slope to limit tall exposed
              // bases under the downhill windows.
              const setback=Math.min(drop*.35,row.h*.18,1.35);
              row.pad=[lowPoint+(drop-setback)*.5-.67,drop-setback+1.45];
              matrix[j+5]=row.h+.53;
              matrix[j+13]=highPoint-setback+row.h*.5-.19;
              continue;
            }
            highPoint=Math.min(highPoint,base+row.h*.35);
            matrix[j+5]=row.h+.8+highPoint-lowPoint;
          }
          matrix[i*16+13]=(lowPoint+highPoint+row.h)/2-.4;
        }
        district.dirty=true;
        district.grounded=true;
        district.reliefRevision=land.reliefRevision;
        mesh.boundingSphere=null;
      }
    }
    detail.update(low?null:kit,camera??{x,z},low);
    for(const district of districts){
      const {mesh,rows,matrix,rgb}=district;
      const eye=camera??{x,z};
      const range=Math.hypot(district.mx-eye.x,district.mz-eye.z);
      if(streamed&&(!district.grounded||district.reliefRevision!==land.reliefRevision))continue;
      // Streamed footprints replace just the corresponding low-detail
      // district instances. Restore them on eviction or loss of coverage.
      if(district.dirty||district.revision!==land.revision||district.yards!==land.iragoOccupied||district.ferry!==land.sakuraOccupied){
        district.ferry=land.sakuraOccupied;
        district.yards=land.iragoOccupied;
        district.dirty=false;
        district.revision=land.revision;
        let n=0,pads=0;
        for(let i=0;i<rows.length;i++){
          const r=rows[i];
          if(r.cliff||land.detailedAt?.(r.x,r.z)||land.iragoOccupied?.(r.x,r.z)||land.sakuraOccupied?.(r.x,r.z))continue;
          if(r.pad){
            if(!district.pads){
              const m=district.pads=new T.InstancedMesh(portForm(T,'Plate'),
                new T.MeshLambertMaterial({color:0x8c877b}),rows.length);
              m.name='terraced-foundations';m.layers.enable(12);group.add(m);
            }
            part.matrix.fromArray(matrix,i*16);
            part.matrix.elements[13]=r.pad[0];
            part.matrix.elements[5]=r.pad[1];
            district.pads.setMatrixAt(pads++,part.matrix);
          }
          if(detail.has(r))continue;
          mesh.instanceMatrix.array.set(matrix.subarray(i*16,i*16+16),n*16);
          mesh.instanceColor.array.set(rgb.subarray(i*3,i*3+3),n*3);
          n++;
        }
        district.count=n;
        if(district.pads){
          district.pads.count=pads;
          district.pads.instanceMatrix.needsUpdate=true;
          district.pads.boundingSphere=null;
        }
        mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
        mesh.boundingSphere=null;
      }
      // Change topology, never the list of plots, at the detail boundary.
      // Reduce the tessellation of dense tiles earlier. The draw still
      // carries one transform for every real plot, also on low quality.
      const edge=(low?(chart.districts?920:2300):4500)*Math.min(1,Math.sqrt(180/rows.length));
      const far=range>edge-(district.far?160:0);
      if(far!==district.far){
        district.far=far;
        mesh.geometry=far?(profile??=rooflineGeometry()):district.near;
        mesh.material=far?(profilePaint??=harbourMaterial(daylight,true)):district.paint;
        mesh.boundingSphere=null;
      }
      mesh.count=range>(low?9000:13400)?0:district.count??rows.length;
      mesh.visible=mesh.count>0;
      if(district.pads)district.pads.visible=district.pads.count>0&&range<(low?2000:3900);
    }
  }
  update.dispose=()=>{
    blocks?.dispose();
    detail.clear();
    for(const d of districts){
      d.mesh.geometry=d.near;d.mesh.material=d.paint;
    }
    profile?.dispose();profilePaint?.dispose();
  };
  return update;
}
export function foreignScene(scene,line,suspension,sea){
  let active;
  return (sim,camera,clean,plan,low)=>{
    // Tokyo shares the main scene, including its height field, bridges and roof tiles.
    const v=sim.west,bay=v?.geography.mode==='bay',chart=bay?null:v?.route.chart;
    if(active&&(active.path!==chart?.route||active.fromCuba!==v?.fromCuba)){
      active.buildings?.dispose();
      active.group.removeFromParent();
      if(active.locks){
        delete scene.userData.canalPaint;
        active.locks.material.dispose();
      }
      active.group.traverse(o=>{
        o.geometry?.userData.silhouette?.dispose();
        o.geometry?.dispose();
        if(!o.userData.canalPool)o.material?.dispose();
        if(o.isInstancedMesh)o.dispose();
      });
      active.land(camera,sim.own,false,false);active.land.dispose();active=null;
    }
    if(!chart)return;
    if(!active){
      const canal=canalProfile(v.locks);
      const group=new T.Group(),routes=new T.Group(),land=westLand(scene,v.geography,undefined,canal);
      const shore=chart.waterLevels?new T.Group():group;
      if(shore!==group)group.add(shore);
      if(v.route.izu?.beach)addPracticeBeach(T,shore,v.geography.toLocal);
      const {bridges,ports,lines,marks}=foreignFeatures(chart);
      for(const b of bridges){
        const bridge=b.structure==='suspension'?
          suspension({...b,bearing:b.heading,length:b.length??b.span*2,clearance:b.height,tower:b.tower??210}):crossing(b);
        if(canal)bridge.position.y+=canal.reach(b.x,b.z);
        group.add(bridge);
      }
      const aids=marks.filter(isAid);
      if(aids.length)addMarks(group,null,aids,!!chart.waterLevels,scene,'navigationWorld');
      const placeholders=[];
      for(const port of ports){
          if(port.key==='inobe'||port.key==='chabana')continue;
        if(chart.key==='syowa')continue; // Port-specific geometry and fast ice, no generic pier.
        if(port.landmark==='liberty'){group.add(liberty(port));continue;}
        if(port.landmark==='barrier'){group.add(openBarrier(port));continue;}
        if(port.landmark)continue;
        const m=terminal(port,sim.coast);if(m){group.add(m);placeholders.push(m);}
      }
      for(const l of lines){
        const mark=line(l.points,l.color,l.dash,l.loop);
        if(canal&&l.points.length)mark.position.y+=canal.reach(l.points[0].x,l.points[0].z);
        routes.add(mark);
      }
      if(chart.key==='cuba'&&v.other)routes.add(line(v.other,0x7acedd,true));
      // The shared scene draws the player's course, including any pilot leg.
      group.add(routes);scene.add(group);
      const blackTerminals=sim.mode==='blackFree'?addBlackTerminals(T,group,chart,sim.coast,land):null;
      active={blackTerminals,path:chart.route,fromCuba:v.fromCuba,group,shore,routes,land,placeholders,locks:lockView(group,sim,frame,sea)};
      if(active.locks)scene.userData.canalPaint=active.locks.material;
    }
    // The water plane, buoys and vessel stay at y=0. A constant freeboard
    // allowance keeps the estimated land mesh above spring high water.
    let shift=0;
    if(chart.waterLevels){
      const tide=australiaTideAt(sim.epoch+sim.time*1000,chart.waterLevels);
      shift=(tide?.offset??0)-chart.waterLevels.shoreLift;
      active.shore.position.y=-shift;
      active.group.userData.tideOffset=shift;
    }
    const pending=active.land(camera,sim.own,!(chart.key==='syowa'&&sim.own.z< -800000&&sim.syowa?.leg&&sim.syowa.remaining<150000),plan,shift,low);
    for(const m of active.placeholders)m.visible=!active.land.equippedAt?.(m.position.x,m.position.z);
    if(chart.equipment){
      active.quays??=commercialQuays(chart.equipment,active.shore,frame,active.land,sim.coast);
      active.quays(camera.position);
    }
    active.buildings??=waterfront(chart,active.shore,active.land,sim.coast,scene.userData.daylight,sim.mode);
    active.buildings(sim.own,low,plan||camera.position.y>1200?null:scene.userData.harborKit,camera.position,scene.userData.quayFinish,scene.userData.tideOffset);
    active.blackTerminals?.(sim.own,low);
    active.locks?.(v,sim.own);
    active.group.userData.updateLights?.(sim.time,camera,sim.epoch+sim.time*1000,sim.feed?.weather);
    active.group.visible=true;active.routes.visible=!clean&&!sim.hideRoutes;
    return pending;
  };
}
