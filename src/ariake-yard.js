// Display-only land cover in metres in the local axes of the conference hall.
// The quays and road junctions follow the bundled OSM geometry. The finish,
// parking spaces, planting and individual vehicles are scenic estimates.
export const eastEdge=[[744,90],[550,193],[392,737],[-126,974]];
const lots=[
  [[206,208],[323,208],[298,304],[292,354],[221,354],[221,266],[206,254]],
  [[344,212],[493,212],[461,342],[317,301]],
  [[317,323],[458,364],[435,444],[299,408]],
  [[208,411],[310,440],[282,543],[197,541],[196,468]],
  [[332,446],[413,469],[395,535],[312,513]],
  [[-108,613],[5,613],[5,774],[-108,774]],
  [[25,613],[112,613],[112,659],[25,659]],
  [[25,676],[112,676],[112,774],[25,774]]
];

// Shared layout for painted bays and the cars parked within them.
export function parkingRows(each){
  for(const poly of lots){
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
    for(let z=Math.min(...zs)+7;z<Math.max(...zs)-5;z+=17){
      // Clip both ends of the strip, including the corners on skewed lanes.
      let lo=Math.min(...xs),hi=Math.max(...xs);
      for(const h of [z-5,z+5]){
        const hits=[];
        for(let i=0;i<poly.length;i++){
          const [x0,z0]=poly[i],[x1,z1]=poly[(i+1)%poly.length];
          if((z0>h)!==(z1>h))hits.push(x0+(h-z0)*(x1-x0)/(z1-z0));
        }
        lo=Math.max(lo,Math.min(...hits));hi=Math.min(hi,Math.max(...hits));
      }
      if(hi-lo>12)each(lo+2,z,Math.floor((hi-lo-4)/3.2));
    }
  }
}

export function drawYard(ctx){
  ctx.save();
  ctx.translate(4011,-42156);
  ctx.rotate(-Math.atan2(553,833));
  const path=points=>{
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  };
  const fill=(points,col)=>{
    path(points);ctx.closePath();ctx.fillStyle=col;ctx.fill();
  };
  const stroke=(points,w,col)=>{
    path(points);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();
  };
  const lawn='#73944b',stone='#c3b6a3',concrete='#92989d';
  // Quay cap, promenade and green setback. The terrain mesh clips the seaward edge.
  fill([[-145,-151],[752,-151],...eastEdge,[-149,930]],'#969992');
  stroke(eastEdge,71,lawn);
  stroke(eastEdge,39,'#85909a');
  stroke(eastEdge,23,'#c1baa9');
  stroke(eastEdge,6,'#606e77');
  fill([[188,-147],[731,-147],[603,65],[533,161],[181,157]],concrete);
  fill([[-107,-129],[129,-129],[127,57],[-105,57]],stone);
  fill([[-106,54],[118,54],[118,227],[-106,227]],'#b4afa6');
  fill([[-105,237],[126,237],[126,463],[73,517],[-106,517]],'#90989e');
  // Loading areas and a landscaped pedestrian court along the gallery.
  fill([[177,-48],[231,-48],[231,126],[179,126]],'#c5b7a3');
  for(const x of [51,114,184,216]){
    const z=x<170?22:60;
    ctx.fillStyle=lawn;ctx.fillRect(x,z,9,38);
  }
  for(let i=0;i<3;i++){
    const x=258+90*i;
    for(const [u,z] of [[x,131],[x+45,-129]]){
      ctx.fillStyle='#646e77';ctx.fillRect(u-19,z-3,82,6);
      for(let j=0;j<=10;j++){
        ctx.fillStyle='#d4cfbc';ctx.fillRect(u-19+8*j,z-3,.58,6);
      }
    }
  }
  // OSM 45173868. Leave the mapped carriageways and all access turns on top.
  const spine=[[150,660],[150,100],[154,52],[210,-46],[226,-100],[226,-147]];
  stroke(spine,46,'#b6b7ad');stroke(spine,37,'#555f69');stroke(spine,10,lawn);
  stroke([[8,257],[8,441],[30,483],[90,536]],13,lawn);
  stroke([[175,211],[175,535]],10,lawn);
  stroke([[201,158],[495,160]],10,lawn);
  stroke([[201,366],[292,367],[307,314]],10,lawn);
  stroke([[186,575],[359,581]],14,lawn);
  stroke([[194,591],[350,596]],6,'#c6bda9');
  stroke([[38,484],[87,521],[118,522]],10,lawn);
  stroke([[-122,508],[-8,508]],8,lawn);
  stroke([[-116,574],[119,574]],8,lawn);
  stroke([[-130,452],[-130,825]],22,lawn);
  fill([[8,266],[124,266],[124,506],[80,506],[34,467],[8,432]],'#717b86');
  for(let i=0;i<20;i++){
    const z=277+8*i;
    stroke([[44,z],[70,z]],.8,'#dfe0d4');stroke([[93,z],[115,z]],.8,'#dfe0d4');
  }
  for(const lot of lots){
    fill(lot,'#626e78');stroke([...lot,lot[0]],1.5,'#b7b9b2');
  }
  parkingRows((x,z,n)=>{
    stroke([[x,z],[x+3.2*n,z]],.6,'#e0decf');
    ctx.fillStyle='#c5c9c5';
    for(let j=0;j<=n;j++)ctx.fillRect(x+j*3.2,z-4.8,.46,9.6);
  });
  // Baked contact shade extends a little beyond each tyre line.
  ctx.fillStyle='rgba(18,30,47,.34)';
  parkedCars((x,z)=>ctx.fillRect(x-1.3,z-2.7,3,5.4));
  ctx.restore();
}

export function parkedCars(place){
  let seed=5267;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  parkingRows((x,z,n)=>{
    for(let j=0;j<n;j++){
      if(next()>.26)continue;
      place(x+j*3.2+1.81,z+(next()>.5?2.65:-2.65),next());
    }
  });
}
