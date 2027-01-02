import {createCutter,updateCutter} from './cutter-model.js';
import * as THREE from 'three';
import historicProxy from '../data/historic263-proxy.json' with {type:'json'};
import {escort197,escort248} from './escort248.js';
import {workFrames,workShape} from './work-models.js';
import {simpleCurtain} from './works-view.js';
import {escort161} from './escort161.js';
import {escort133} from './escort133.js';
import {periodCarriers} from './period-carriers.js';
import { escort } from './escort.js';
import {guardHulls} from './patrol-register.js';
import {patrolLarge,patrolSmall} from './coastguard.js';
import { escort190 } from './escort190.js';
import { containerShip,ultraContainer } from './container.js';
import {coastalMerchant} from './coastal-merchant.js';
import {coaster499,coasterLayouts} from './coaster499.js';
import {bulkCarrier} from './bulk190.js';
import {carExporter,sloop,cruise} from './ocean-vessels.js';
import {capeBulker} from './cape290.js';
import {civilFerry} from './civil-ferries.js';
import {islandFerry} from './ferry145.js';
import {cruise230} from './cruise230.js';
import {overnightFerry} from './ferry199.js';
import {izu118} from './izu118.js';
import {transportHull,transportParts} from './transport.js';
import {cargoFerry121} from './cargo-ferry121.js';
import {hydrofoilMotion} from './jetfoil-view.js';
import {hullEnamel,finishHull,topsidePaint} from './paint.js';
import {vehicleCarrier} from './vehicle-carrier.js';
import {lngCarrier} from './lng-carrier.js';
import { oceanLiner } from './ocean-liner.js';
import {vesselKinds} from './vessel-kind.js';
import {makeCarrier} from './us-carrier.js';
import {makeCruiser} from './us-cruiser.js';
import { makeHistoric132 } from './historic132.js';
import { kurofune,paddle,periodDestroyer,steamEnsign } from './historic-ships.js';

// Model coordinates are metres above the waterline, with the bow facing -Z.
// Bake each model's coloured parts into shared geometry.
const templates = new Map();
const paint = new THREE.MeshPhongMaterial({
  vertexColors: true, side: THREE.DoubleSide
});
// One atlas for every hull; the opening screen has no texture request.
let surface;
export function hullSurface(next){
  if(surface===next)return;
  surface=next;
  paint.needsUpdate=true;
}
// Anti-aliased plate joins in model space. Sub-pixel plating fades out
// with distance and never needs a per-vessel bitmap.
paint.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 plate;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nplate=position;');
  s.fragmentShader='varying vec3 plate;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vec2(plate.z*.13,plate.y*.56);
    p.x+=.5*floor(p.y);
    vec2 w=fwidth(vec2(plate.z*.13,p.y));
    vec2 line=1.-smoothstep(vec2(.0),w+vec2(.004,.015),abs(fract(p+.5)-.5));
    #ifdef VESSEL_FINISH
    if(surfaceId<.5)
    #endif
    diffuseColor.rgb*=1.-dot(line*(1.-smoothstep(vec2(.035),vec2(.22),w)),vec2(.07,.09));
  `);
  if(surface){
    Object.assign(s.uniforms,surface);
    s.fragmentShader='uniform sampler2D marineAtlas; uniform float marineReady;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 plateDX=dFdx(plate),plateDY=dFdy(plate);
      vec3 axis=abs(normalize(cross(plateDX,plateDY)));
      bool deck=axis.y>.68;
      vec2 uv=deck?plate.xz/14.:vec2(axis.x>axis.z?plate.z:plate.x,-plate.y)/16.;
      float texels=max(length(plateDX),length(plateDY));
      #ifdef VESSEL_FINISH
      if(surfaceId<1.5)
      #endif
      if(texels<.46 && marineReady>.5){
        vec3 patchColor=texture2D(marineAtlas,(deck?vec2(.52,.02):vec2(.02))+.46*abs(fract(uv)*2.-1.)).rgb;
        vec3 base=deck?vec3(.60):vec3(.865,.855,.84);
        vec3 wear=clamp((patchColor-base)*(deck?.88:1.32),vec3(-.22),vec3(.1));
        diffuseColor.rgb*=1.+wear*(1.-smoothstep(.085,.46,texels));
      }
    `);
  }
};
hullEnamel(paint);
const enamelKey=paint.customProgramCacheKey();
paint.customProgramCacheKey=()=>enamelKey+(surface?'|marine':'');
const white = 0xf5f5ed, pearl = 0xd1dce1, steel = 0x92a8b3, dark = 0x152738;
const blue = 0x164373, glass = 0x245068, trim = 0x485d6b, red = 0xb34432;
const sides = [-1, 1];

function builder() {
  const positions = [], colors = [];
  const curved = [];
  // Keep the smooth tank shells in the same draw call as the hard-edged fittings.
  function sphereSkin(x,y,z,draw){
    const start=positions.length;
    draw();
    curved.push({start,end:positions.length,x,y,z});
  }
  const color = new THREE.Color();
  function tri(tint, a, b, c) {
    positions.push(...a, ...b, ...c);
    color.setHex(tint);
    for (let i = 0; i < 3; ++i) colors.push(color.r, color.g, color.b);
  }
  function quad(tint, a, b, c, d) {
    tri(tint, a, b, c);
    tri(tint, a, c, d);
  }
  function join(tint, a, b) {
    for (let i = 0; i < a.length; ++i) {
      const j = (i + 1) % a.length;
      quad(tint, a[i], a[j], b[j], b[i]);
    }
  }
  function cap(tint, points) {
    for (let i = 2; i < points.length; ++i) tri(tint, points[0], points[i - 1], points[i]);
  }
  function box(tint, x, y, z, w, h, l) {
    const plane = d => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => [x+i*w/2, y+d*h/2, z+j*l/2]);
    const a = plane(-1), b = plane(1);
    const base=colors.length;
    join(tint, a, b);
    // Bake soft contact shading into existing vertices on vertical faces.
    if(h>.45&&w>.15&&l>.15){
      for(let i=base;i<colors.length;i+=3){
        if(positions[i+1]>=y)continue;
        for(let j=0;j<3;j++)colors[i+j]*=.81;
      }
    }
    cap(tint, a);
    cap(tint, b);
  }
  // Each profile gives y, z, width, length, corner bevel and paint below it.
  function loft(x, profiles) {
    let prev;
    for (const [y, z, w, l, c, tint] of profiles) {
      const r = w / 2, d = l / 2;
      const ring = [[-r+c,-d],[r-c,-d],[r,-d+c],[r,d-c],[r-c,d],[-r+c,d],[-r,d-c],[-r,-d+c]]
        .map(([i,j]) => [x+i, y, z+j]);
      if (prev) join(tint, prev, ring);
      else cap(tint, ring);
      prev = ring;
    }
    cap(profiles.at(-1)[5], prev);
  }
  function tube(tint, a, b, r, n = 6) {
    const axis = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).normalize();
    const u = new THREE.Vector3(Math.abs(axis.y) > 0.8 ? 1 : 0, Math.abs(axis.y) > 0.8 ? 0 : 1, 0);
    const v = new THREE.Vector3().crossVectors(axis, u).normalize();
    u.crossVectors(v, axis);
    const ring = center => Array.from({length: n}, (_, i) => {
      const t = i * Math.PI * 2 / n;
      return new THREE.Vector3(...center)
        .addScaledVector(u, r*Math.cos(t)).addScaledVector(v, r*Math.sin(t)).toArray();
    });
    const lo = ring(a), hi = ring(b);
    join(tint, lo, hi);
    cap(tint, lo);
    cap(tint, hi);
  }
  // Stations run fore to aft. Rake pulls the submerged part of the stem back.
  function hull(stations, bands, deck, keel=-Infinity) {
    const at = ([z, b, h, rake = 0], [y, w], s) => [s*b*w, Math.max(keel,h*y), z+rake*(1-y)];
    for (let i = 1; i < bands.length; ++i) {
      const a=bands[i-1],b=bands[i];
      const tint=b[0]>.2&&b[0]-Math.max(0,a[0])>.19?topsidePaint(b[2]):b[2];
      for (const s of sides) {
        for (let j = 1; j < stations.length; ++j) {
          const p = stations[j-1], q = stations[j];
          quad(tint, at(p,a,s), at(q,a,s), at(q,b,s), at(p,b,s));
        }
      }
      for (const p of [stations[0], stations.at(-1)]) {
        quad(tint, at(p,a,-1), at(p,a,1), at(p,b,1), at(p,b,-1));
      }
    }
    const top = bands.at(-1);
    for (let j = 1; j < stations.length; ++j) {
      const p = stations[j-1], q = stations[j];
      if (deck != null) quad(deck, at(p,top,-1), at(q,top,-1), at(q,top,1), at(p,top,1));
      quad(dark, at(p,bands[0],-1), at(q,bands[0],-1), at(q,bands[0],1), at(p,bands[0],1));
    }
  }
  function build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    for(const {start,end,x,y,z} of curved){
      const n=geometry.attributes.normal.array;
      for(let i=start;i<end;i+=3){
        const a=positions[i]-x,b=positions[i+1]-y,c=positions[i+2]-z;
        const r=Math.hypot(a,b,c);
        n[i]=a/r;n[i+1]=b/r;n[i+2]=c/r;
      }
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return finishHull(geometry);
  }
  return { tri, quad, box, loft, tube, hull, sphereSkin, build };
}

function cruiser({ tri, quad, box, loft, tube, hull }) {
  const navy = 0x0a2e50, leather = 0xf1e7d5, teak = 0xb98050, seam = 0x69412a;
  const stations = [
    [-5,.025,1.39,.72],[-4.84,.33,1.37,.65],[-4.55,.66,1.33,.48],
    [-4.06,.99,1.28,.29],[-3.42,1.25,1.23,.16],[-2.6,1.43,1.18,.07],
    [-1.46,1.52,1.15],[-.4,1.55,1.12],[1.4,1.52,1.07],[2.85,1.47,1.04],
    [3.61,1.41,1.02],[3.97,1.32,1.01],[4.09,1.18,.98]
  ];
  hull(stations, [
    [-.58,.34],[.02,.76,dark],[.15,.87,white],[.27,.91,navy],
    [.31,.92,0x58b2c8],[.69,.97,navy],[.88,.994,white],
    [.919,1,trim],[.94,1,steel],[1,.99,white]
  ]);
  // Gunwales around the recessed cockpit, and the raised foredeck.
  for (let j = 1; j < stations.length; ++j) {
    const [z,b,y] = stations[j-1], [z1,b1,y1] = stations[j];
    if (z1 <= -1.46 || z >= 3.61) {
      quad(white, [-b*.99,y,z],[b*.99,y,z],[b1*.99,y1,z1],[-b1*.99,y1,z1]);
    } else {
      for (const s of sides) {
        quad(white,[s*b*.99,y,z],[s*1.205,y,z],[s*1.205,y1,z1],[s*b1*.99,y1,z1]);
        quad(pearl,[s*1.205,y,z],[s*1.205,.47,z],[s*1.205,.47,z1],[s*1.205,y1,z1]);
      }
    }
  }
  function planks(x, y, z, w, l, count) {
    const d = w/count;
    box(seam, x,y-.045,z,w,.062,l);
    for (let i = 0; i < count; ++i) {
      box([teak,0xcc9261,0xc68b57][i%3],x-w/2+d*(i+.5),y-.01,z,d-.009,.02,l-.02);
    }
  }
  planks(0,.57,1.07,2.43,5.16,23);
  box(pearl,0,.81,3.61,2.44,.44,.1);
  // Low sun pad, forward ventilation hatch and anchor roller.
  loft(0, [[1.12,-2.56,1.86,2.42,.36,pearl],[1.35,-2.49,1.72,2.12,.31,pearl],
    [1.39,-2.49,1.65,2.08,.29,white]]);
  loft(0, [[1.387,-2.59,1.04,.96,.13,steel],[1.415,-2.59,.98,.89,.12,trim],
    [1.427,-2.59,.91,.83,.12,glass]]);
  box(steel,0,1.44,-2.94,.22,.03,.033);
  planks(0,1.36,-3.85,.9,.66,9);
  tube(steel,[0,1.32,-4.27],[0,1.47,-4.27],.11,12);
  box(steel,0,1.395,-4.66,.16,.08,.52);
  tube(trim,[-.12,1.426,-4.83],[.12,1.426,-4.83],.055);
  for (let i = 0; i < 5; i++) box(trim,0,1.447,-4.42-.072*i,.073,.019,.04);
  for (const s of sides) {
    let last;
    for (let j = 0; j < 9; ++j) {
      const [z,b,y] = stations[j];
      const rail = [s*(b*.95-.024), y+(j===8 ? .12 : .51), z+.1];
      if (last) tube(pearl, last, rail, .023, 8);
      if ([1,3,5,6,7,8].includes(j)) {
        const foot = [s*(b*.93-.02),y,z+.1];
        tube(steel, foot, rail, .017);
        tube(trim, foot, [foot[0],y+.038,foot[2]], .042);
      }
      last = rail;
    }
    for (const [x,y,z] of [[.6,1.335,-4.36],[1.33,1.04,2.95]]) {
      box(steel,x*s,y+.036,z,.065,.072,.13);
      tube(pearl,[x*s,y+.082,z-.16],[x*s,y+.082,z+.16],.027);
    }
    box(s > 0 ? 0x14ab6b : 0xef493c,1.246*s,1.273,-3.18,.085,.064,.16);
    tube(steel,[s*.644,1.37,-3.4],[s*.644,1.458,-3.4],.024);
    tube(pearl,[s*.644,1.458,-3.4],[s*.644,1.458,-1.8],.024);
    tube(steel,[s*.644,1.458,-1.8],[s*.644,1.37,-1.8],.024);
    // Integrated side coamings, padded rub strips and aft swim platforms.
    box(leather,s*1.161,.974,1.61,.11,.16,3.36);
    box(trim,s*1.139,.818,1.61,.105,.08,3.36);
    loft(s*1.04, [[.23,4.15,.61,.89,.095,white],[.42,4.15,.65,.96,.114,white]]);
    planks(s*1.04,.442,4.17,.53,.78,5);
    tube(steel,[s*1.28,1.06,3.55],[s*1.28,1.24,3.55],.025);
    tube(pearl,[s*1.28,1.24,3.55],[s*1.28,1.24,3.08],.025);
    tube(steel,[s*1.28,1.24,3.08],[s*1.28,1.06,3.08],.025);
  }
  // Raked windscreen, white hardtop and dark inlaid skylight.
  loft(0, [[.52,-.94,2.44,1.15,.16,pearl],[1.32,-.94,2.49,1.22,.19,white],
    [1.41,-.95,2.46,1.17,.18,dark]]);
  box(trim,.45,1.416,-.58,1.22,.254,.22);
  for (const x of [.18,.71]) box(0x3283a0,x,1.416,-.46,.45,.19,.03);
  const hub = [.61,1.25,-.205];
  const rim = i => {
    const a = i*Math.PI/9;
    return [.61+.174*Math.cos(a),1.25+.15*Math.sin(a),-.205-.078*Math.sin(a)];
  };
  tube(trim,[.61,1.22,-.39],hub,.061);
  for (let i = 0; i < 18; ++i) {
    tube(dark,rim(i),rim(i+1),.018,4);
    if (i % 6 === 0) tube(steel,hub,rim(i),.013,4);
  }
  quad(glass,[-1.07,1.39,-1.46],[1.07,1.39,-1.46],[1.03,2.58,-.8],[-1.03,2.58,-.8]);
  tube(dark,[0,1.39,-1.46],[0,2.58,-.8],.03);
  for (const s of sides) {
    quad(0x1a384b,[s*1.07,1.39,-1.46],[s*1.24,1.18,-1.1],[s*1.21,2.58,-.63],[s*1.03,2.58,-.8]);
    quad(glass,[s*1.24,1.18,-1.1],[s*1.24,1.17,.47],[s*1.21,2.58,.15],[s*1.21,2.58,-.63]);
    tube(white,[s*1.23,1.11,-1.12],[s*1.21,2.58,-.63],.053);
    tube(dark,[s*1.24,1.17,.47],[s*1.21,2.58,.15],.041);
    tube(white,[s*1.24,1.17,.47],[s*1.24,1.17,-1.1],.065);
    loft(s*1.18, [[1.03,1.59,.15,.4,.035,pearl],[1.46,1.49,.16,.39,.03,white],
      [2.59,1.05,.14,.56,.03,white]]);
    tube(steel,[s*1.12,1.1,1.64],[s*1.14,2.58,1.46],.031);
  }
  loft(0, [[2.54,.32,2.59,2.46,.28,pearl],[2.655,.32,2.76,2.64,.33,white],
    [2.704,.32,2.73,2.61,.33,navy],[2.79,.32,2.49,2.39,.29,white]]);
  loft(0, [[2.786,.03,1.77,1.28,.16,trim],[2.81,.03,1.685,1.19,.13,glass]]);
  for (const s of sides) {
    tube(steel,[s*1.03,2.786,-.6],[s*1.03,2.85,-.6],.02);
    tube(pearl,[s*1.03,2.85,-.6],[s*1.03,2.85,1],.026);
    tube(steel,[s*1.03,2.85,1],[s*1.03,2.786,1],.02);
  }
  tube(steel,[0,2.79,1.07],[0,2.93,1.07],.11);
  tube(white,[0,2.91,1.07],[0,3.075,1.07],.32,20);
  tube(navy,[0,3.005,1.07],[0,3.031,1.07],.323,20);
  tube(trim,[.69,2.77,1.13],[.69,3.13,1.2],.036);
  tube(steel,[.69,3.13,1.2],[.69,3.64,1.295],.015);
  tube(white,[.69,3.59,1.28],[.69,3.65,1.295],.036);
  // Two helm chairs, aft bench and matching upholstery piping.
  function seats(x, z, w) {
    loft(x, [[.57,z,w*.86,.56,.1,pearl],[.836,z,w*.9,.61,.085,pearl],
      [.89,z,w,.68,.085,navy],[1.01,z,w,.68,.085,leather]]);
    loft(x, [[.89,z+.26,w,.155,.045,pearl],[1.28,z+.34,w,.19,.055,leather],
      [1.34,z+.35,w,.19,.055,navy],[1.415,z+.36,w-.065,.165,.05,leather]]);
  }
  for (const s of sides) seats(s*.602,.42,.665);
  seats(0,3.05,2.05);
  for (const s of sides) {
    box(leather,s*.995,1.11,3.04,.13,.24,.63);
    // Cowling, vents, decal stripes and lower unit of each outboard motor.
    const x = s*.358;
    box(trim,x,.48,4.045,.39,.27,.38);
    loft(x,[[-.53,4.46,.16,.34,.07,dark],[.28,4.45,.34,.49,.09,trim],
      [.545,4.49,.41,.6,.092,dark],[.611,4.49,.58,.782,.1,steel],
      [.838,4.49,.586,.83,.103,0x202d3a],[.882,4.51,.58,.82,.103,0x259cc4],
      [1.08,4.54,.548,.831,.125,0x142131],[1.186,4.51,.532,.81,.125,trim],
      [1.237,4.49,.411,.647,.12,0x374755]]);
    box(dark,x,1.012,4.951,.281,.08,.024);
    for (const i of [-1,0,1]) box(steel,x+i*.076,1.012,4.966,.028,.051,.012);
    box(steel,x,1.244,4.5,.038,.01,.47);
  }
  // A small ensign on the port quarter.
  tube(steel,[-1,1,3.78],[-1,2.03,3.91],.017);
  const flag=(u,v,d=0)=>[-1+.32*u,1.991-.228*v-.044*u,3.905+.123*u-.028*v+d];
  quad(white,flag(0,1),flag(0,0),flag(1,0),flag(1,1));
  for (const s of sides) {
    const z=.003*s;
    const p = j => {
      const t = Math.PI*j/8;
      return flag(.5+.2*Math.cos(t),.5+.3*Math.sin(t),z);
    };
    for (let i = 0; i < 16; ++i) tri(0xdb2338,flag(.5,.5,z),p(i),p(i+1));
  }
}

function radar({ box }, y, z, h, tint = pearl) {
  box(tint,0,y+h*.5,z,h*.065,h,h*.072);
  box(tint,0,y+h*.49,z,h*.76,h*.048,h*.08);
  box(tint,0,y+h*.79,z,h*.42,h*.052,h*.064);
  box(white,0,y+h*.86,z,h*.11,h*.08,h*.11);
  for (const s of sides) box(trim,s*h*.33,y+h*.575,z,h*.02,h*.17,h*.025);
}

function merchant(g, tanker) {
  const { hull, box, tube } = g;
  const deck = tanker ? 8 : 10;
  hull([[-90,.29,deck+2,7],[-83,7.95,deck+1,4],[-72,12.41,deck,1.35],[-56,14.5,deck],
    [63,14.5,deck],[86,13.68,deck],[90,11,deck]],
    [[-.45,.79],[.26,.945,red],[.92,.998,tanker ? 0x625557 : 0x2b5a4e],[1,1,pearl]],
    tanker ? 0x994b39 : trim);
  if (tanker) {
    for (const s of sides) {
      for (let i = 0; i < 7; ++i) box(0x713a2c,8.71*s,deck+.38,-61+i*16,7.4,.76,10.86);
      for (let j = 0; j < 2; j++) box(j ? steel : pearl,(1.67+j*1.07)*s,deck+.68,-9,.76,.76,124);
      box(pearl,s*7.35,deck+1.85,-12,11.61,.8,1.05);
    }
    box(pearl,0,deck+2.27,-8,.81,.73,120);
    box(0xd98b2a,0,deck+4.34,-9,1.66,8.68,1.66);
    box(0xd98b2a,5.5,deck+8.11,-9,12.51,1.09,1.41);
  } else {
    // Geared dry cargo ship. Four coamings, steel hatch covers and a pair
    // of pedestal cranes give a distinct silhouette from a container stack.
    for(const z of [-56,-27,2,31]){
      box(0x463f3b,0,deck+.65,z,20,1.3,23);
      box(0x9d6e4e,0,deck+1.48,z,20.5,.53,23.5);
      for(let i=-2;i<=2;i++)box(0x694b3e,0,deck+1.79,z+i*4.6,20,.13,.22);
    }
    const ochre=0xe2ad52;
    for(const [z,d] of [[-41.5,-1],[16.5,1]]){
      tube(ochre,[0,deck,z],[0,deck+9,z],1.7,8);
      box(ochre,0,deck+9.5,z,5.4,3.4,4.6);
      box(glass,2.38,deck+10.4,z+d*1.9,1.7,2.28,1.95);
      tube(ochre,[0,deck+10,z],[0,deck+14,z-d*2],.74);
      tube(ochre,[0,deck+10,z+d*2],[0,deck+5.2,z+d*21],.76);
      for(const s of sides)tube(dark,[s*.43,deck+14,z-d*2],[s*.43,deck+5.2,z+d*21],.077,4);
      box(ochre,0,deck+3.6,z+d*21,1.2,3.2,.71);
    }
  }
  box(white,0,deck+7,62,19,14,21.4);
  for (const h of [4,7.35,10.7]) box(trim,0,deck+h,62,19.13,.91,21.54);
  box(white,0,deck+14.6,56,28.2,1.7,10.78);
  box(dark,0,deck+16.55,56,27.46,2.25,10.21);
  box(white,0,deck+18.16,56,28.14,1.07,10.83);
  box(red,0,deck+10.1,76.61,9,20.2,8.52);
  box(dark,0,deck+20.1,76.61,9.11,3.43,8.64);
  for (const s of sides) box(0xf68931,s*10.55,deck+6.5,66,3.52,3.51,7.54);
  radar(g,deck+18.69,56,9.4);
  radar(g,deck,-80,9.25);
}

function ferry(g) {
  const { hull, box, loft } = g;
  hull([[-45,.21,6.2,4.7],[-40,6.12,5.91,2.1],[-32,9,5.8],[39,9,5.8],[45,8.51,5.8]],
    [[-.61,.64],[.15,.92,red],[.49,.97,blue],[.82,1,white],[1,1,glass]],pearl);
  loft(0, [[5.8,3,17.9,74,2.61,white],[7.91,3,17.85,74,2.61,white],
    [9.32,3,17.8,73,2.6,glass],[10.95,3,17.8,72,2.5,white],
    [12.45,2,17.71,70,2.5,glass],[13.16,2,17.79,70,2.5,white]]);
  box(white,0,14,-18,15,2.15,24);
  box(dark,0,15.84,-24,16.72,1.65,11);
  box(white,0,16.92,-24,17.97,.65,12);
  box(blue,0,16.7,13,7.58,7.15,8.31);
  box(0xf7b937,0,18.12,13,7.68,1.26,8.41);
  box(dark,0,20.47,13,7.31,1.07,8.12);
  for (const s of sides) {
    for (let i = 0; i < 3; ++i) box(0xed732c,s*7.13,14.18,6.2+i*8.55,2.75,2.06,7.44);
  }
  radar(g,17.24,-22,7.45);
}

// Double-deck car ferry in the white/red or black/red Tokyo Bay livery.
function bayFerry(g, black) {
  const { hull, box, loft, tube, quad } = g;
  const enamel = black ? 0x20252c : white;
  const rail = black ? 0xa18157 : pearl;
  const stripe = black ? 0xe7bc76 : 0x205e8e;
  const ruby = 0xd93b31, deck = black ? 0x996444 : 0x789895;
  const windows = black ? 0x476376 : 0x20394a;
  const stations = [[black ? -39.60 : -39.50,.25,7.87,4.2],[-37.7,4.87,7.73,3.03],
    [-34.3,7.36,7.46,1.32],[-29,8.7,7.25,.61],[-22,9,7.2],
    [31,9,7.2],[36.45,8.76,7.18],[39.35,7.68,7.16]];
  hull(stations,[[-.48,.66],[.11,.93,red],[.16,.944,white],[.24,.962,ruby],
    [.32,.978,enamel],[.367,.987,stripe],[.87,1,enamel],[.94,1,ruby],[1,1,enamel]],deck);
  // A row of windows in the main saloon and a recessed upper observation deck.
  loft(0,[[7.14,-.86,17.84,65.16,2.92,enamel],[8.12,-.86,17.84,65.16,2.92,enamel],
    [9.88,-.86,17.84,65.16,2.92,windows],[10.69,-.86,17.97,65.22,2.91,enamel],
    [10.83,-.86,17.94,65.22,2.91,rail]]);
  loft(0,[[10.78,-7.65,15.98,46.53,2.81,enamel],[11.71,-7.65,15.92,46.49,2.77,enamel],
    [13.35,-7.65,15.87,46.43,2.75,windows],[13.84,-7.65,16.48,47.07,2.82,enamel],
    [13.97,-7.65,16.48,47.07,2.82,deck]]);
  for (const s of sides) {
    for (let i=0; i<24; ++i) box(enamel,s*8.926,9,-29.87+i*2.511,.12,1.85,i%5===0 ? .95 : .35);
    for (let i=0; i<15; ++i) box(enamel,s*7.936,12.51,-27.7+i*2.79,.185,1.69,i%4===0 ? .84 : .38);
    for (let i=0;i<8;++i) {
      // Openings in the enclosed vehicle deck.
      const z=-19.25+i*6.69;
      box(black ? stripe : steel,s*8.958,5.27,z,.062,1.33,2.74);
      box(dark,s*8.989,5.27,z,.021,1.08,2.45);
    }
    for (const z of [-16.12,23.73]) {
      box(enamel,s*8.79,4.5,z,.41,4.29,2.25);
      box(black ? 0x485563 : pearl,s*8.96,4.49,z,.077,3.57,1.67);
    }
    // Deck rails, cased life rafts, stowed rescue boat with davits.
    for (const h of [11.39,11.98]) tube(rail,[s*8.64,h,-29.4],[s*8.64,h,28.6],.071,4);
    for (let i=0;i<19;i++) box(rail,s*8.64,11.42,-29.4+i*3.22,.118,1.2,.118);
    for (let i=0;i<4;i++) {
      const z=17.42+3.16*i;
      tube(white,[s*7.6,11.74,z-1.28],[s*7.6,11.74,z+1.28],.68,8);
      tube(trim,[s*7.6,11.74,z-.09],[s*7.6,11.74,z+.09],.7,8);
    }
    const x=s*6.09;
    loft(x,[[14.27,.2,1.6,5.65,.58,red],[15.23,.2,2.65,6.46,.97,0xf47832],
      [15.44,.2,2.73,6.48,1.05,white],[15.84,.2,1.65,4.82,.74,0xec6424]]);
    for (const z of [-1.82,2.33]) {
      tube(pearl,[s*4.4,13.82,z],[s*4.43,16.88,z],.105,4);
      tube(pearl,[s*4.43,16.88,z],[x,16.88,z],.106,4);
      tube(trim,[x,15.51,z],[x,16.88,z],.045,4);
    }
    for (const z of [-32,30.39]) box(rail,s*6.04,8.93,z,.34,3.3,.52);
    // Large twin funnels with slanted crowns.
    loft(s*5.34,[[10.77,19.3,3.12,7.66,.74,enamel],[14.39,19.66,3.06,7.13,.73,enamel],
      [17.37,20.67,2.83,6.19,.65,ruby],[18.06,20.92,2.77,6.09,.63,black?stripe:white],
      [19.31,21.32,2.65,5.79,.6,ruby],[20.12,21.56,2.52,5.66,.58,0x28313b]]);
    for (const z of [20.01,21.58,23.11]) tube(dark,[s*5.34,20,z],[s*5.34,20.52,z+.08],.68,8);
    tube(rail,[s*7.87,8.32,32.21],[s*6.77,8.32,38.1],.092,4);
    for (let j=0;j<4;j++) box(rail,s*(7.87-.365*j),7.74,32.21+1.96*j,.12,1.18,.12);
    tube(rail,[s*7.42,8.47,-32.2],[0,8.92,-39.12],.092,4);
    for (let j=0;j<3;j++) box(rail,s*(7.42-2.5*j),7.93+.15*j,-32.2-2.33*j,.12,1.16,.12);
    box(s>0?0x18b17e:0xeb4b36,s*8.66,14.72,-24.39,.31,.38,.74);
  }
  // Forward bridge with overhanging wings, roof-mounted radar and mast.
  loft(0,[[13.9,-22.44,17.83,12.53,2.31,enamel],[14.52,-22.44,17.76,12.54,2.29,enamel],
    [16.19,-22.73,17.95,12.89,2.2,dark],[16.65,-22.75,18,13.15,2.29,black?ruby:white]]);
  for (let i=-4;i<=4;i++) tube(rail,[i*1.46,14.41,-28.73],[i*1.52,16.29,-29.2],.097,4);
  radar(g,16.63,-20.37,8.31,rail);
  tube(rail,[0,13.93,11.5],[0,19.06,11.5],.143);
  box(rail,0,17.83,11.5,5.23,.24,.22);
  // Closed stern ramp with longitudinal stiffeners.
  box(dark,0,4.59,39.37,10.19,5.23,.23);
  box(black ? 0x3a3d43 : pearl,0,4.64,39.472,9.61,4.81,.036);
  for (let i=-3;i<=3;i++) box(trim,i*1.3,4.64,39.49,.112,4.73,.019);
  for (const z of [32.64,35.48,38.13]) {
    quad(rail,[-5.41,7.235,z],[5.41,7.235,z],[5.41,7.235,z+.19],[-5.41,7.235,z+.19]);
  }
}

// Hydrofoil with a fine entry, swept cabin and a pair of water-jet outlets.
function jetfoil(g) {
  const { hull, loft, box, tube, quad } = g;
  const indigo=0x184a83, navy=0x082952, sky=0x3199bf, glazing=0x122838;
  hull([[-13.7,.08,2.74,1.42],[-12.67,1.8,2.53,1.05],[-11.35,2.88,2.34,.6],
    [-9.19,3.77,2.17,.34],[-6.79,4.25,2.08],[8.21,4.25,2.08],
    [11.45,3.94,2.03],[12.7,3.37,1.96]],
    [[-.52,.38],[-.38,.7,steel],[-.14,.86,navy],[.14,.91,indigo],
      [.29,.94,sky],[.39,.96,white],[.9,1,indigo],[1,1,navy]],indigo);
  loft(0,[[2.02,.73,8.23,21.71,1.39,indigo],[2.53,.74,8.14,21.53,1.37,indigo],
    [3.74,1.19,7.88,20.14,1.17,glazing],[4.09,1.32,7.94,19.9,1.09,indigo],
    [4.23,1.34,7.86,19.68,1.07,white]]);
  loft(0,[[4.17,-1.23,7.41,14.66,1.19,navy],[4.62,-1.24,7.27,14.64,1.15,indigo],
    [5.64,-.96,7.04,13.89,1.11,glazing],[5.96,-.77,6.94,13.56,1.09,indigo],
    [6.09,-.68,6.97,13.43,1.1,pearl]]);
  for (let i=-2;i<=2;i++) tube(indigo,[i*.91,4.58,-8.586],[i*.86,5.69,-7.926],.074,4);
  for (const s of sides) {
    for (let j=0;j<13;j++) {
      const z=-7.85+1.39*j;
      tube(indigo,[s*4.09,2.5,z],[s*3.96,3.79,z+.24],j===2||j===10 ? .147 : .075,4);
    }
    for (let j=0;j<9;j++) {
      const z=-7.06+1.37*j;
      tube(indigo,[s*3.629,4.61,z],[s*3.54,5.67,z+.32],j===2 ? .194 : .068,4);
    }
    // Fine trim and contrasting side entrance.
    box(white,s*4.199,1.55,.73,.048,.083,13.63);
    box(pearl,s*4.014,3.111,7.13,.232,2.166,1.14);
    box(glazing,s*4.143,3.3,7.13,.044,.81,.77);
    tube(steel,[s*3.52,2.29,-9.3],[s*1.29,3.14,-12.79],.054,4);
    tube(steel,[s*1.29,3.14,-12.79],[0,3.3,-13.56],.054,4);
    box(pearl,s*1.35,2.83,-12.74,.084,.66,.084);
    // Gas turbine intakes, twin water-jet nozzles and aft foil struts.
    loft(s*2.41,[[4.09,8.17,2.37,5.68,.38,navy],[5.29,8.67,2.13,4.59,.31,indigo],
      [5.49,8.88,2.06,4.37,.34,steel]]);
    for (let i=0;i<5;i++) box(trim,s*2.41,5.498,7.69+i*.52,1.61,.03,.31);
    tube(trim,[s*1.92,.17,12.12],[s*1.92,.11,13.57],.548,10);
    tube(dark,[s*1.92,.113,13.53],[s*1.92,.108,13.68],.446,10);
    loft(s*2.17,[[-5.49,10.38,.24,1.31,.069,trim],
      [-1.42,9.79,.42,1.48,.121,trim],[.36,9.51,.52,1.83,.13,steel]]);
    quad(white,[s*3.956,3.75,-5.74],[s*3.956,3.75,-5.3],[s*4.099,2.52,-4.52],[s*4.099,2.52,-4.96]);
  }
  // Fore and aft foils stay submerged throughout the lift transition.
  loft(0,[[-5.44,-11.56,.23,1.19,.08,trim],[-1.36,-11.82,.36,1.52,.08,trim],
    [2.32,-12.28,.46,1.55,.18,steel]]);
  for (const [z,b] of [[-11.56,6.68],[10.38,8.31]]) {
    loft(0,[[-5.64,z,b-.36,1.03,.28,trim],[-5.53,z,b,1.56,.46,steel],
      [-5.34,z,b-.28,1.14,.35,trim]]);
  }
  box(indigo,0,6.29,-2.43,1.66,.42,2.51);
  radar(g,6.47,-2.76,2.94,pearl);
  tube(white,[0,6.05,2.45],[0,6.51,2.45],.49,12);
}

function workboat(g, fishing) {
  const { box, hull, loft } = g;
  const cabin = fishing ? white : 0x9eabb3;
  hull([[-12,.12,2.74,1.86],[-9,2.31,2.53,.7],[-5,3,2.1],[7,3,1.69],[12,2.45,1.69]],
    [[-.62,.64],[.15,.81,red],[.8,.97,fishing ? 0x1b6b7f : 0x667884],[1,1,cabin]],trim);
  loft(0, [[1.63,-1.79,4.7,8.43,.59,cabin],[3.46,-1.76,4.42,7.63,.64,cabin],
    [4.47,-1.85,4.75,7.71,.65,dark],[4.82,-1.85,4.96,7.89,.65,cabin]]);
  box(cabin,0,3.31,3.13,1.82,3.31,1.87);
  box(dark,0,4.86,3.13,1.89,.6,1.96);
  for (const s of sides) {
    box(cabin,s*2.35,3.99,-2.2,.1,1.09,.16);
    box(cabin,s*2.35,3.99,-.38,.1,1.09,.16);
    box(cabin,s*.72,3.99,-5.55,.15,1.09,.12);
    box(0xe97335,s*2.36,2.75,.63,.24,.83,1.32);
    box(pearl,s*2.37,2.75,.63,.29,.86,.32);
  }
  if (fishing) {
    for (const s of sides) box(0xe2a448,s*2.21,3.96,8,.28,4.68,.35);
    box(0xe2a448,0,6.26,8,5.37,.35,.35);
    // Work deck, net roller, floats and a braced stern gantry.
    const {tube}=g;
    box(0x316a66,0,2.08,6.7,3.2,.81,3.3);
    tube(0x447e70,[-1.64,2.91,7.58],[1.64,2.91,7.58],.64,10);
    tube(steel,[-2.08,2.29,11.51],[2.08,2.29,11.51],.24,8);
    for (const s of sides) {
      tube(0xe0a345,[s*2.21,2,5],[s*2.21,5.35,8],.105,6);
      tube(trim,[s*1.63,2.9,7.58],[s*1.81,2.9,7.58],.8,10);
      tube(steel,[s*1.82,2.38,11.34],[s*1.06,6.18,8],.046,5);
      tube(trim,[s*2.87,1.46,-3.8],[s*2.87,1.1,7.4],.13,6);
      for(const z of [5.2,6.25,7.3,8.35,9.4])
        tube(0xe98c36,[s*2.61,1.94,z],[s*2.61,2.39,z],.27,7);
    }
  } else {
    box(steel,0,2.065,7.74,4,.79,5.05);
    box(cabin,0,2.68,-8.21,2,.77,2.02);
  }
  radar(g,4.82,-1.21,4.96,cabin);
}

function harbourTug(g){
  const {hull,box,loft,tube}=g;
  const navy=0x17394e,rubber=0x18262d,orange=0xea7c32;
  hull([[-15,1.8,3.7,1.5],[-14,3.56,3.66,1],[-11,5,3.57,.5],[-8,5.5,3.2],
    [5,5.5,2.8],[12,4.9,2.58],[15,3.7,2.58]],
    [[-.45,.68],[.17,.88,red],[.75,.96,navy],[1,1,rubber]],0x557363);
  // Bow fender, aft towing drum and dark rubbing strakes.
  tube(rubber,[-3.28,3.75,-14.12],[3.28,3.75,-14.12],.82,10);
  tube(steel,[-1.46,3.85,7.6],[1.46,3.85,7.6],.84,10);
  for(const s of sides){
    box(rubber,1.44*s,3.78,7.6,.37,2.35,2.4);
    tube(orange,[s*2.18,2.72,10.83],[s*2.18,4.27,10.83],.27,6);
    tube(orange,[s*2.2,4.2,10.83],[0,4.2,10.83],.25,6);
    for(let i=0;i<5;i++)tube(rubber,[s*5.07,2.85,-8+i*3.3],[s*5.07,1.02,-7.5+i*3.3],.42,6);
    const x=s*3.25;
    loft(x,[[3,2.04,1.39,2.12,.31,orange],[7,2.63,1.37,2.28,.3,orange],
      [8.25,2.95,1.3,2.27,.29,rubber]]);
    tube(dark,[x,8.22,2.95],[x,8.77,3.03],.47,7);
  }
  loft(0,[[2.94,-2.1,7.74,10,.8,pearl],[5.85,-2.1,7.74,10,.8,pearl],
    [6.3,-2.25,6.66,7.5,1.13,orange],[7.49,-2.4,6.66,7.5,1.13,orange],
    [9.65,-2.65,7.58,8.48,1.34,glass],[10,-2.65,7.8,8.72,1.4,white]]);
  for(const s of sides){
    for(let j=-1;j<=1;j++){
      tube(white,[s*3.32,7.46,-2.4+j*2.19],[s*3.81,9.7,-2.65+j*2.35],.07,4);
      box(glass,s*3.88,5,-2.22+j*2.2,.08,.86,1.5);
    }
    tube(white,[s*1.18,7.46,-6.14],[s*1.29,9.68,-6.9],.086,4);
  }
  radar(g,9.98,-2.92,4.68);
}

// Low-detail silhouettes use the same 100 × 16 m coordinate frame. Length
// and beam are scaled per contact by makeBoat, independently of the LOD.
function trafficSilhouette({hull,box},kind){
  const [paint,deck]={
    fishing:[0x1b6b7f,7],tanker:[0x625557,4.6],container:[0x245e86,5],
    ferry:[0xe9f0ef,6],cargo:[0x2b5a4e,5.5],tug:[0x18394e,7],generic:[0x667884,6]
  }[kind];
  hull([[-50,kind==='tug'?3:.18,deck*1.25],[-33,8,deck],[38,8,deck],[50,6.5,deck]],
    [[-.18,.91],[1,1,paint]],kind==='tanker'?0x994b39:trim);
  if(kind==='container'||kind==='cargo'||kind==='tanker'){
    box(white,0,deck+4.9,32,13.5,9.8,13);
    box(red,0,deck+5.6,41,5,11.2,4);
    if(kind==='container'){
      for(const [z,h,c] of [[-31,5,0xab543c],[-15,8,0x39898c],[1,7,0xca7d40],[17,5,0x995953]]){
        box(c,0,deck+h/2,z,14,h,15.6);
      }
    }else if(kind==='cargo'){
      box(0x9d6e4e,0,deck+.67,-7,11,1.34,62);
      for(const z of [-24,9])box(0xe2ad52,0,deck+3.75,z,2.75,7.5,2.8);
    }else{
      box(pearl,0,deck+.68,-8,2,1.36,67);
      box(pearl,0,deck+1.36,-5,14,.86,2.35);
    }
  }else if(kind==='ferry'){
    box(white,0,deck+4.42,3,15.6,8.84,78);
    box(glass,0,deck+5.3,3,15.8,2.3,79);
    box(blue,0,deck+11.16,17,7.2,4.64,10);
  }else if(kind==='tug'){
    box(pearl,0,deck+3,-7,11,6,36);
    box(0xea7c32,0,deck+9,-9,10,6,27);
    box(glass,0,deck+14,-9,10.7,4,28);
    box(dark,0,deck+3,-44,9,6,8);
  }else{
    box(kind==='fishing'?white:steel,0,deck+4,-8,12,8,33);
    box(pearl,0,deck+13,-8,1.4,10,1.5);
    if(kind==='fishing'){
      for(const s of sides)box(0xe2a448,s*5.9,deck+6,32,.95,12,1.6);
      box(0xe2a448,0,deck+12,32,14,1.5,2);
    }
  }
}

// Coarse visual base during streaming. Blender uses these same stations as
// the loft for its detailed version. No operator markings or painted names.
function freightHull({box,hull,tube,loft},cable){
  const deck=cable?4.6:7.6,fore=cable?39:55,eye=cable?20:24;
  const half=cable?9.8:13.5,mast=cable?-28:-45;
  const stations=cable?
    [[-66.75,.09,11.5,6],[-64,3.8,11.1,4],[-59,6.42,10.7,1.6],[-52,8.53,10.3],[-43,9.61,10.3],
      [-34,9.8,10.3],[-18,9.8,10.3],[-17.98,9.8,4.6],[39,9.8,4.6],[57,9.63,4.6],[66.75,8.1,4.6]]:
    [[-90.15,.11,12.6,7.4],[-87,5.22,11.96,4.1],[-81,9.04,11.6,2.2],[-73,11.52,11.5,1.2],
      [-65,12.91,11.5],[-59,13.34,11.5],[-58.98,13.34,7.6],[-44,13.5,7.6],[68,13.5,7.6],[87,13.36,7.6],[90.15,12.68,7.6]];
  hull(stations,[[-1.6,.68],[-.18,.91,red],[.083,.967,red],[.13,.975,dark],
    [.85,1,cable?0x164960:0x165d68],[.91,1,cable?0xe0ad4c:0x45a4ad],[1,1,white]],0x596e71,cable?-7:-7.2);
  if(cable){
    box(white,0,12.39,-30,18,4.18,38);
    box(white,0,16.32,-31,15.5,3.7,24);
    for(const x of [-6.4,6.4])tube(0xd89d43,[x,deck,54],[x,15,60],.61,8);
    box(0xe3b050,0,15,60,14,1.48,1.46);
    for(const z of [6,26])tube(0x6f8282,[0,deck,z],[0,6,z],6.5,24);
    box(0x417582,-6.8,15.7,-16.8,3.05,9.3,5);
    box(dark,-6.8,20.4,-16.8,3.13,1.5,5.08);
    tube(0xd59b42,[6.6,deck,39],[6.6,12,39],1.62,10);
    box(0xd59b42,6.6,12,31,1.88,1.6,18);
  }else{
    loft(0,[[7.54,13,26.45,142,1.1,white],[15.15,13,26.4,142,1.1,white],
      [15.68,13,26.4,142,1.1,0x508c93],[17.4,13,26.4,142,1.1,white]]);
    box(white,0,19.53,-41,21,4.42,30);
    box(0xb6553d,6.5,21.1,55,6.1,7.5,9.65);
    box(dark,6.5,25.6,55,6.23,1.56,9.78);
    box(steel,5,13.1,88.8,7,12.75,1.63);
    box(steel,12.5,12.2,-66,1.18,7.6,6.7);
  }
  const width=2*half-.6;
  loft(0,[[eye-2.2,-fore+6.5,width-1,10.2,1.5,white],
    [eye-.7,-fore+6.5,width-.9,10.2,1.5,white],
    [eye+1,-fore+6.5,width-.3,11.45,1.7,glass],
    [eye+1.43,-fore+6.5,width-.3,11.45,1.7,white]]);
  tube(white,[0,eye+1.35,mast],[0,cable?31:35.5,mast],.29,8);
  const bow=cable?-56:-76;
  tube(white,[0,cable?10:11,bow],[0,cable?16:19.5,bow],.143,8);
  const aft=cable?49:56;
  tube(white,[0,cable?4.4:17,aft],[0,cable?25:30,aft],.168,8);
}

function supportHull({hull,box},l,b){
  const d=l===141?8.6:l===60?2.4:5.2;
  hull([[-.5*l,.13,1.25*d],[-.23*l,b/2,d],[.36*l,b/2,d],[.5*l,.42*b,d]],
    [[-.25,.94],[1,1,0x8998a3]],0x606e78);
  box(0x9aa9b4,0,d+b*.23,-.10*l,b*.72,b*.46,.31*l);
  box(glass,0,d+b*.43,-.23*l,b*.79,1.05,.06*l);
  const mast=(l===141?37.67:l===60?19.32:34.27)-d;
  box(0x8393a0,0,d+mast/2,-.08*l,b*.11,mast,b*.09);
  box(0x8998a3,0,d,0,b+.1,.11,.36*l);
}
// Low-detail silhouette while the vertex-painted Blender hull is streaming.
// Keep the same waterline, deck width and highest point through the swap.
function escort150Base({hull,box,tube}){
  const plate=0x85919c,deck=0x515f69,edge=0xb2bac2;
  hull([[-75,.1,8.5,6],[-66,4.5,7,3],[-48,7,5.8,1],[-26,8.2,5],
    [24,8.2,5],[60,7.8,5],[75,7.2,5]],[[0,.91],[.11,.96,0x34404b],[1,1,plate]],deck);
  box(plate,0,8,-14,12.6,6,28);
  box(plate,0,12.6,-22.4,14.5,3.2,11);
  box(0x243b49,0,12.9,-27.95,13,1,.15);
  box(plate,0,7,16,10,4,32);
  for(const z of [1,22]){
    box(plate,0,12,z,5,9,6);
    box(deck,0,16.6,z,5,.8,6);
  }
  for(const z of [-13,16]){
    const y=z<0?37:28;
    tube(plate,[0,9,z],[0,y,z],.32,6);
    for(const h of [y-9,y-5])box(edge,0,h,z,7,.36,1);
  }
}
const models = new Map([
  ['worksCurtain',[140,132,simpleCurtain]],
  ...Object.entries(workFrames).map(([key,[l,b]])=>[key,[l,b,g=>workShape(g,key)]]),
  ...[['msc',60,10.1],['ase',151,17.3],['mst',141,22]].map(([key,l,b])=>[key,[l,b,g=>supportHull(g,l,b)]]),
  ['kurofune', [78.3,20.4,kurofune]],
  // Low-detail triangles exported by the same Blender script as the GLB.
  ['historic263',[263,38.9,g=>{
    const points=historicProxy.v.map(p=>p.map(v=>v/100));
    for(const [color,indices] of historicProxy.t){
      for(let i=0;i<indices.length;i+=3)g.tri(color,points[indices[i]],points[indices[i+1]],points[indices[i+2]]);
    }
  }]],
  // The historic destroyers share a station grid. Overall dimensions come
  // from the individual records, with different deck plans per class.
  ...['destroyer129','destroyer118a','destroyer118b'].map(key=>[key,[129.5,11.2,g=>periodDestroyer(g,key)]]),
  ['escort197', [197, 33, escort197]],
  ['escort248', [248, 38, escort248]],
  ['escort150', [150, 16.4, escort150Base]],
  ['escort161', [161, 21, escort161]],
  ['escort133', [133, 16.3, escort133]],
  ...periodCarriers,
  // Preserve length, beam and air draft until the single Blender mesh arrives.
  ['transport80',[80,17,g=>transportHull(g,false)]],
  ['transport120',[120,23,g=>transportHull(g,true)]],
  ['opv90',[90.5,13.5,({hull,tube})=>{
    hull([[-45.25,.05,7.4,3],[-39,3.9,6.8],[-22,6.75,6.2],[8,6.75,5.3],[41,6.5,5.2],[45.25,5.8,5.2]],
      [[-.24,.78],[.03,.95,0x484f54],[1,1,0x838f99]],0x626e76);
    tube(0x77828b,[0,5,-10],[0,38.1,-10],.23,6);
  }]],
  ['escort', [151, 17.4, escort]],
  ['patrol',[105,14.6,patrolLarge]],
  ['patrolSmall',[30,6.5,patrolSmall]],
  ['escort190', [190, 25, escort190]],
]);
const civilModels=new Map([
  // Waterline silhouettes only during asynchronous GLB delivery.
  ...[['cadetGinga',116.4,18,28.98],['cadetSeiun',116,17.9,29.38],['cadetNippon',110.09,13.8,50],['cadetKaiwo',110.09,13.8,50]]
    .map(([id,l,b,h])=>[id,[l,b,({hull,tube})=>{
      const r=b/2,k=l/2;
      hull([[-k,.05,5,2],[-k*.83,r*.52,4],[-k*.4,r,4],[k*.54,r,4],[k*.9,r*.7,4],[k,r*.24,4]],
        [[-.2,.79],[.1,1,0x254477],[1,1,white]],0xc4ad90);
      for(const z of h===50?[-.48,-.14,.2,.57]:[-.3])tube(white,[0,3,k*z],[0,h,k*z],.17,6);
    }]]),
  // Lean waterline silhouette used during streaming and by distant traffic.
  // Minimal hull during download. The detailed Blender mesh replaces this via fleetKey.
  ...guardHulls.map(({appearance:id,length:l,beam:b,mastHeight:h})=>[id,[l,b,({hull,tube})=>{
    const r=b/2,k=l/2;
    hull([[-k,.05,r*.78],[-k*.8,r*.65,r*.68],[-k*.38,r,r*.58],[k*.55,r,r*.44],[k,r*.88,r*.37]],
      [[-.25,.8],[.1,.98,0x174c71],[1,1,white]],0x778894);
    tube(white,[0,r*.5,-k*.12],[0,h,-k*.12],.006*b,6);
  }]]),
  ['patrol428',[42.8,7,({hull,tube})=>{
    hull([[-21.4,.06,4.6,2.5],[-19,1.65,4.1,1],[-14,3,3.8],[-8,3.5,3.6],
      [3,3.5,3.3],[4,3.5,1.7],[15,3.45,1.7],[21.4,3.1,1.7]],
      [[-.4,.8],[.04,.98,0x263744],[1,1,0x175363]],0x526774);
    tube(white,[0,3,-3.8],[0,16.2,-3.8],.07,6);
  }]],
  ['bunker95',[95.6,15.8,({hull,box,tube})=>{
    hull([[-47.8,.07,6.45,4.8],[-43,4.26,5.78,2],[-35,6.94,5.5],[-32,7.38,5.5],
      [-31.7,7.4,3.4],[-23,7.9,3.4],[30,7.9,3.4],[43,7.39,3.4],[47.8,5.97,3.4]],
      [[-.25,.94],[.08,.99,0x993d32],[.14,.995,0x23323c],[1,1,0x127ec1]],0x337864);
    tube(white,[0,3,-28],[0,3,-6],4.55,10);
    box(white,0,7.45,31.55,12,8.1,16.5);
    box(white,0,12.87,27.3,11.1,2.98,5.9);
    box(glass,0,13.22,24.26,10.4,1.28,.2);
    box(white,0,11.63,27,15.52,.31,5.2);
    box(0x71c490,0,13.85,38.6,4.72,4.59,4.85);
    tube(white,[0,14,28.4],[0,25.8,28.4],.23,5);
    tube(white,[.74,5.5,-33.4],[.74,15.22,-33.4],.16,5);
    box(white,4.16,6.1,3.15,1.2,5.4,1.2);
    tube(0x71c490,[4.16,8.35,3.3],[4.16,10,-10],.41,5);
    box(0x318c67,0,4.7,0,15.44,.3,1.43);
  }]],
  ['survey',[88,17,({box,hull})=>{
    hull([[-44,.2,8],[-22,8.5,5.8],[4,8.5,5.8],[4.2,8.5,3.5],[44,7.76,3.5]],
      [[-.17,.9],[1,1,0x246885]],0x697e8b);
    box(white,0,9.35,-10,15,7.1,23);
    box(glass,0,12.86,-18,15,1.1,3);
    box(steel,0,21,-7,.6,18,.72);
    for(const s of [-1,1])box(0xf0b23f,s*5.55,8.8,40,.61,10.6,.62);
    box(0xf0b23f,0,14,40,11.4,.72,.62);
    box(0x859dac,0,5.3,-7,17.1,.19,16);
  }]],
  ['pctc',[199.9,38,carExporter]],['oceanYacht',[15,4,sloop]],['polarCruise',[108,18,cruise]],
  ['roro',[180.3,27,g=>freightHull(g,false)]],
  ['cable',[133.5,19.6,g=>freightHull(g,true)]],
  ...Object.entries(coasterLayouts).flatMap(([type,{length,beam}])=>[true,false].map(near=>
    [type+(near?'':'Mid'),[length,beam,g=>coaster499(g,type,near)]])),
  ['pleasure', [10, 3.1, cruiser]],
  ['cargo', [200, 32, g => containerShip(g)]],
  ['cargoFar', [200, 32, g => containerShip(g,true)]],
  ['jpFeeder',[200,32,g=>containerShip(g,false,false,true)]],
  ['jpFeederFar',[200,32,g=>containerShip(g,true,false,true)]],
  ...['jpTanker','jpCoaster','jpGrab'].flatMap(type=>[true,false].map(near=>
    [type+(near?'':'Mid'),[180,29,g=>coastalMerchant(g,type,near)]])),
  ...vesselKinds.map(kind=>['traffic-'+kind,[100,16,g=>trafficSilhouette(g,kind)]]),
  ['bulk190',[189.99,32.26,bulkCarrier]],
  ['cape290',[292,45,capeBulker]],
  ['traffic-bulk',[189.99,32.26,g=>bulkCarrier(g,true)]],
  ['vehicleCarrier',[180,30,vehicleCarrier]],
  ['traffic-vehicle',[180,30,g=>vehicleCarrier(g,true)]],
  ['generalCargo',[180,29,g=>merchant(g,false)]],
  ['tug',[30,11,harbourTug]],
  ['container364', [364, 51, g => containerShip(g,false,true)]],
  ['container364Far', [364, 51, g => containerShip(g,true,true)]],
  ['container400', [400, 61.3, g => ultraContainer(g)]],
  ['container400Far', [400, 61.3, g => ultraContainer(g,true)]],
  ['tanker', [180, 29, g => merchant(g, true)]],
  ['lng', [289.5,49,lngCarrier]],
  ['passenger', [90, 18, ferry]],
  ['liner1912', [269.1,28.2,oceanLiner]],
  ['ferry', [79, 18, g => bayFerry(g, false)]],
  ['izu118',[118,17,izu118]],
  ['cargoFerry121',[121,16.5,cargoFerry121]],
  // Small silhouette while the full Blender mesh streams in, also used offline
  // if a content pack is missing. Same envelope and air draft as the GLB.
  ['icebreaker',[138,28,({hull,box,loft,tube})=>{
    hull([[-69,.4,10,10],[-59,9,9,6],[-40,13,8],[-23,14,8],[53,14,8],[69,11,8]],
      [[-1,.62],[0,.94,0x942f25],[.095,1,0x30353b],[1,1,0xe6572d]],0x67787e,-9.2);
    const gold=0xe7a43f;
    for(const [y,w,z,d,h] of [[8,23,.3,51,4.2],[12.2,21,2,46,3.8],[16,19,-2.7,33,3],[19,18,-10.5,16.4,2]]){
      loft(0,[[y,z,w,d,1,white],[y+h,z,w,d,1,white]]);
      box(steel,0,y+h,z,w+1,.19,d+.8);
      for(const s of sides)for(let j=2;j<d-1;j+=2.1)box(glass,s*(w/2+.03),y+h*.57,z+j-d/2,.08,.76,.9);
    }
    box(pearl,0,21.2,-13.9,27.4,.4,9.6);
    loft(0,[[21.4,-13.9,22,7,1,white],[22,-13.9,22,7,1,white],[24,-13.9,23,8,1,glass],[24.7,-13.9,23,8,1,white]]);
    box(pearl,0,24.8,-13.9,24,.3,9);
    for(let x=-10;x<=10;x+=1.25)tube(white,[x,22,-17.45],[x,24,-17.95],.07,4);
    for(const s of sides){
      box(gold,s*6.4,21.7,6,4,6.5,6);
      box(dark,s*6.4,25.3,6,4.1,1.6,6.1);
      for(const z of [14,-3])tube(0xe96522,[s*12,13.3,z-3],[s*12,13.3,z+3],1.1,8);
      for(const z of [-25,-44]){
        tube(gold,[s*9.5,9,z],[s*9.5,16,z],1,6);
        tube(gold,[s*9.5,15,z],[s*7.5,21,z-10],.45,5);
      }
      for(const z of [-29,-37,-45])box(0xb64d2a,s*4,10.5,z,7.4,1.3,6.8);
      tube(steel,[s*1.6,19,-6],[s*.44,33,-6],.23,5);
      box(white,s*11.8,8.23,46,.25,.05,38);
      box(gold,s*2,8.24,50,.6,.07,6);
    }
    box(trim,0,8.1,46,25.6,.19,40);
    box(gold,0,8.24,50,4,.07,.6);
    for(const y of [27,29.5,32,34])box(white,0,y,-6,28-y*.7,.38,.9);
    tube(steel,[0,21,-6],[0,39,-6],.3,6);
  }]],
  ['ferry144',[144,23,g=>civilFerry(g,false)]],
  // Shared waterline loft for Blender and the low-detail streaming fallback.
  ['ferry73',[73.32,13.8,({hull,box,tube,loft})=>{
    const teal=0x158979,deck=0x45695f,smoke=0x273539;
    hull([[-36.66,1.95,6.35,3.2],[-34,4.27,6.35,2.1],[-30,5.67,6.35,1.25],
      [-24,6.51,6.35,.38],[-19,6.9,6.35],[20,6.9,6.35],[28,6.77,6.35],[34,6.44,6.35],
      [36.66,5.86,6.35,-.4]],
      [[-.6,.71],[-.14,.941,0x932f28],[.035,.976,0xc8563f],[.095,.99,smoke],[.19,.997,teal],
       [.22,.987,0x6ad0ae],[.84,.987,white],[.876,1,teal],[1,1,white]],deck,-3.811);
    loft(0,[[6.35,0,13.35,54,1.6],[9,0,13.35,54,1.6,white],[9.17,0,13.52,54.22,1.62,teal]]);
    loft(0,[[9.17,-7.3,11.9,37.5,1.15],[11.86,-7.55,11.9,38,1.15,white],
      [12.03,-7.55,12.38,38.3,1.15,teal]]);
    for(const side of [-1,1]){
      box(glass,side*6.68,7.86,0,.064,1.21,47.8);
      box(glass,side*5.955,10.62,-7.4,.063,1.22,32.98);
      box(white,side*6.03,5.15,32.55,.46,2.35,6.4);
      loft(side*4.14,[[9.17,16.4,2.1,5.8,.46],[12.6,16.7,2.1,5.7,.46,white],
        [13.75,16.81,2.1,5.66,.46,teal],[14.13,16.87,2.1,5.65,.46,white],
        [14.9,16.94,2.1,5.63,.46,smoke]]);
    }
    box(white,0,12.12,-22.8,13.72,.19,6.14);
    loft(0,[[12.21,-22.9,10.3,4.97,.72],[13.22,-22.9,10.3,4.97,.72,white],
      [14.49,-23.12,10.63,5.41,.87,glass],[14.86,-23.12,10.89,5.67,.92,white]]);
    box(smoke,0,3.79,36.51,8.3,4.52,.19);
    tube(white,[0,14.86,-23.45],[0,17.45,-23.45],.13,6);
    tube(white,[0,9.17,17.5],[0,21.7,17.5],.13,6);
  }]],
  ['ferry145',[145,24,islandFerry]],
  ['cruise230',[230,29.8,cruise230]],
  ['ferry199',[199,27,overnightFerry]],
  ['ferry224',[224.5,26,g=>civilFerry(g,true)]],
  ['shirahama', [79.1, 18, g => bayFerry(g, true)]],
  ['jetfoil', [27.4, 8.5, jetfoil]],
  // The shared 27.4 m hull is the offline silhouette only. Its length
  // with the foils raised is 30.3 m. The detailed model streams separately.
  ['jetfoil30', [30.3, 8.5, g=>{
    jetfoil(g);
    g.box(white,0,9.37,-2.76,.12,.26,.12);
  }]],
  ['utility', [24, 6, g => workboat(g, false)]],
  ['fishing', [24, 6, g => workboat(g, true)]]
]);

// Drawing-only design table shared with scripts/special_fleet.py. Dimension
// matching applies to the existing hull code, never the radio/physics class.
// Asset, original silhouette, LOA, beam, draft, deck, top, eye, eye Z,
// profile and paint. Working heights and views are illustrative metres.
const variantHulls=[
  ["vlcc330","tanker",330,60,20,13,70.318,47.7,91.5,"crude","722e32"],
  ["suez274","tanker",274,48,16,12,58,38.4,79,"crude","316060"],
  ["afra245","tanker",245,44,14.7,10,54,36.5,68,"crude","193a52"],
  ["product180","tanker",180,32,10.5,7.9,39,25.6,48,"clean","256f75"],
  ["fuel118","tanker",118,19,6,4.3,27.8,17.5,32,"clean","a73b2f"],
  ["lpg225","lng",225,36,11.5,9.3,47,31.2,59,"gas","ce6147"],
  ["coast56","jpCoaster",56,10,3.5,2.6,16.4,9.4,13.5,"hold","206389"],
  ["reefer105","jpCoaster",105,17,5.1,4.9,27.9,16.3,27,"reefer","e2e9df"],
  ["squid47","fishing",47,9,3.5,2.28,15.8,8.2,3.2,"squid","187b89"],
  ["trawl39","fishing",39,9,3.8,2.15,14.4,7.5,-7.4,"trawl","23486f"],
  ["tuna25","fishing",25,5.4,2.1,1.47,10.5,5.2,-2.56,"tuna","327e9e"],
  ["research72","utility",72,14,4,4.12,26,13.8,-15.65,"lab","2079a5"],
  ["research83","cable",83,17,4.8,4.8,28,15.2,-18.68,"lab","c85a37"],
  ["supply67","utility",67,15,4.2,3.55,21,12.9,-15.45,"supply","c54c36"],
  ["whale26","utility",26,7,2.3,1.67,9.8,6.1,-6.76,"tour","124c85"],
  ["cruise279","polarCruise",279,34,8.6,8.8,63,34.8,-93,"liner","eaefec"],
  ["general98","generalCargo",98,16,5,4.4,23.6,14.62,26,"hold","375267"],
  ["roropax170","roro",170,26,7.1,6.2,34,22,-49.55,"ro","285b75"],
  ["icecargo109","generalCargo",109,18,6.2,5.3,26.7,15.4,29,"hold","c56b31"],
  ["icefuel175","tanker",175,29,9.2,7.2,37.2,26,44,"clean","b23432"],
  ["icebox165","cargo",165,23,7.3,8.4,40.8,28.6,39,"boxes","245d89"],
  ["icegas299","lng",299,50,11.8,13.6,61.5,42.6,81,"membrane","254b77"],
  ["icebulk190","bulk190",190,32,12.9,9.5,39,30,55,"hold","482f3b"],
  ["icecruise129","polarCruise",129,22,5.8,5.76,34.4,19.63,-39.6,"liner","1f4a63"]
];
const variantFor=new Map();
function silhouette({hull,box,tube},row,local){
  const [,,L,B,,D,H,E,Z,layout,paint]=row;
  const half=B/2,ink=Number('0x'+paint),aft=Z>0;
  const aftDeck=layout==='supply'||layout==='lab'||layout==='trawl';
  hull([[-.5*L,.045,D*1.52,L*.057],[-.45*L,.29*B,D*1.31,L*.023],
    [-.365*L,.466*B,D*1.19],[-.29*L,half,D],[.32*L,half,D],[.5*L,B*.426,D]],
    [[-.33,.85],[.095,.964,red],[.96,1,ink],[1,1,white]],local?0x913d34:0x54696c);
  const head=Z+Math.max(.9,L*.008),depth=L*(aft?.117:.22),top=E+Math.min(1.45,B*.13);
  box(white,0,(D+top)/2,head+depth*.5,.7*B,top-D,depth);
  box(glass,0,E,head,.86*B,1.08,.23);
  box(white,0,E-.84,head+.5,.967*B,.28,1.38);
  tube(white,[0,top,head+depth*.52],[0,H,head+depth*.52],.11,4);
  if(aftDeck){
    box(steel,0,D*1.82,.39*L,B*.77,.32,.45);
    for(const s of sides)box(steel,s*B*.37,1.4*D,.39*L,.31,.85*D,.5);
  }else if(layout==='squid'||layout==='tuna'){
    for(const s of sides)box(pearl,s*B*.42,D+1.9,-.06*L,.14,.25,.66*L);
  }else if(layout==='liner'||layout==='ro'||layout==='tour'){
    box(pearl,0,D+(E-D)*.37,.061*L,B*.874,(E-D)*.75,L*.68);
    box(glass,0,D+(E-D)*.58,.071*L,B*.88,.86,L*.67);
    box(trim,0,E*.89,.273*L,B*.29,E*.56,L*.056);
  }else if(layout==='crude'||layout==='clean'){
    for(const s of sides)box(pearl,s*B*.064,D+.7,-.04*L,.66,1.34,.54*L);
    tube(steel,[B*.143,D,0],[B*.143,D+H*.19,0],.29);
  }else{
    const h=layout==='membrane'||layout==='boxes'?D:Math.min(2.9,D*.64);
    for(let i=0;i<4;i++)box(i%2?steel:pearl,0,D+h/2,(i*.137-.259)*L,.76*B,h,L*.128);
  }
}
for(const row of variantHulls){
  const [name,original,length,beam]=row;
  variantFor.set([original,length,beam].join('/'),name);
  civilModels.set(name,[length,beam,g=>silhouette(g,row,false),row]);
  if(name==='vlcc330'){
    // A separate domestic fallback retains its own colour scheme, while
    // both routes can reuse the same fully detailed 330 m GLB.
    variantFor.set(['jpTanker',length,beam].join('/'),'jpVlcc');
    civilModels.set('jpVlcc',[length,beam,g=>silhouette(g,row,true),row]);
  }
}

// This livery has a narrower aft house, lower mast and different bridge
// station than the stock VLCC. Do not overwrite the common 330 x 60 alias.
// Match the waterline, mast, wing supports and funnel while its GLB loads.
const blackCarrier=['crude330','tanker',330,60,20,13,58.52,41.6,96,'crude','202733'];
civilModels.set('crude330',[330,60,({hull,box,tube})=>{
  hull([[-165,.24,18,17],[-154,17,15.8,6],[-128,28,13.5],[-103,30,13],
    [101,30,13],[132,29.6,13],[156,26,13],[165,19,13]],
    [[-1.54,.84],[.045,.985,red],[.988,1,0x202733],[1,1,pearl]],0x908f86,-20);
  box(white,0,15.7,114,23,5.4,25);
  box(white,0,28.3,113,17.5,20,17.6);
  box(white,0,39.2,108.83,21.24,2.9,9.64);
  box(glass,0,41.53,108.83,21.86,1.77,10.22);
  box(white,0,42.65,108.83,22.38,.5,10.85);
  box(white,0,39.45,108,59.6,2,4.7);
  for(const side of sides){
    box(white,side*27,25.82,108,1.18,25.64,2.4);
    tube(white,[side*8.52,23.42,108],[side*23.68,38.82,108],.86);
    box(pearl,side*3.84,13.7,-13.2,.66,1.34,178);
  }
  tube(white,[0,42.9,109],[0,blackCarrier[6],109],.27);
  box(white,0,20.8,130,12,15.6,11);
  box(0xd29a49,0,33.6,131,9.4,10,9.2);
  box(white,0,39.15,131.9,8.8,1.1,8.5);
  box(0x1d232d,0,41.2,132.4,8.6,3,8.3);
  for(const side of sides)tube(0x1d232d,[side*1.98,42.7,132.65],[side*1.98,44.75,132.65],1.27);
},blackCarrier]);

// Preserve each template's native dimensions while sharing the compact
// distance silhouettes. Never borrow a fully detailed hull at this range.
const silhouetteMap=new Map();
for(const [target,list] of Object.entries({
  'traffic-fishing':'fishing squid47 tuna25 trawl39',
  'traffic-tug':'tug',
  'traffic-tanker':'tanker fuel118 product180 icefuel175 suez274 afra245 vlcc330 jpVlcc bunker95',
  'traffic-vehicle':'vehicleCarrier pctc roro roropax170',
  'traffic-bulk':'bulk190 icebulk190 cape290',
  'traffic-ferry':'ferry ferry73 ferry144 ferry145 ferry199 ferry224 izu118 cargoFerry121 shirahama passenger cruise230 polarCruise cruise279 icecruise129 whale26 liner1912 jetfoil jetfoil30',
  'traffic-cargo':'generalCargo general98 reefer105 coast56 icecargo109',
  'traffic-generic':'utility pleasure cable survey supply67 research72 research83',
  'traffic-gas':'lng lpg225 icegas299',
  'traffic-ice':'icebreaker',
  'traffic-sail':'oceanYacht',
  cargoFar:'cargo icebox165',jpFeederFar:'jpFeeder',container364Far:'container364',container400Far:'container400'
})){
  const [L,B]=civilModels.get(target)??[100,16];
  for(const kind of list.split(' ')){
    const [l,b]=civilModels.get(kind);
    silhouetteMap.set(kind,{key:target,x:b/B,y:Math.sqrt((l*b)/(L*B)),z:l/L});
  }
}
for(const name of civilModels.keys()){
  if(/^traffic-|Mid$|Far$/.test(name))silhouetteMap.set(name,{key:name,x:1,y:1,z:1,direct:true});
  else if(civilModels.has(name+'Mid'))silhouetteMap.set(name,{key:name+'Mid',x:1,y:1,z:1});
}

export function boatIdentity(kind,length,beam,variant=0){
  kind=variantFor.get([kind,length,beam].join('/'))??kind;
  if(kind==='container')return 'cargo';
  if(kind==='ferry'&&(variant===1||variant==='shirahama'))return 'shirahama';
  return kind;
}

export function makeBoat(kind, length, beam, variant = 0, standby=false) {
  kind=boatIdentity(kind,length,beam,variant);
  if(kind==='cutter9'||kind==='cutterWhite'||kind==='pinnace'){
    const boat=createCutter(THREE,kind!=='cutter9',kind==='pinnace');
    boat.userData.stroke=state=>updateCutter(boat,state);
    return boat;
  }
  if(kind==='usCruiser')return makeCruiser(builder());
  if(kind==='usCarrier')return makeCarrier();
  if (kind === 'historic132') return makeHistoric132(false);
  if (!models.has(kind)&&!civilModels.has(kind)) kind = 'utility';
  const civil=civilModels.has(kind);
  const [l, b, generate, design] = (civil?civilModels:models).get(kind);
  // For a cold non-near contact, build only an existing same-frame proxy.
  // Keep the original key, dimensions, attachment points and mesh scale.
  const proxy=standby&&!templates.has(kind)&&civilModels.get(silhouetteMap.get(kind)?.key);
  const useProxy=proxy&&proxy[0]===l&&proxy[1]===b&&/(Mid|Far)$/.test(silhouetteMap.get(kind).key);
  const template=useProxy?silhouetteMap.get(kind).key:kind;
  if (!templates.has(template)) {
    const g = builder();
    (useProxy?proxy[2]:generate)(g);
    templates.set(template,g.build());
  }
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(templates.get(template),paint);
  group.userData.fleetKey=design?.[0]??kind;
  group.userData.silhouette=silhouetteMap.get(kind);
  // The static fishing boats at ocean ports never pass through view.place.
  // Without their length the close-detail distance threshold becomes NaN.
  group.userData.length=length>0?length:l;
  group.userData.beam=beam>0?beam:b;
  if(design)group.userData.bridgeView=[-design[8],design[7]];
  const sx = beam > 0 ? beam / b : 1, sz = length > 0 ? length / l : 1;
  mesh.scale.set(sx, Math.sqrt(sx * sz), sz);
  group.add(mesh);
  if(kind==='transport80'||kind==='transport120')transportParts(THREE,group,builder,paint,kind==='transport120');
  if(kind==='kurofune'){
    const flags=[false,true].map(anchored=>{
      const key=anchored?'sternEnsign':'gaffEnsign';
      if(!templates.has(key)){
        const g=builder();
        steamEnsign(g,anchored);
        templates.set(key,g.build());
      }
      const flag=new THREE.Mesh(templates.get(key),paint);
      flag.visible=!anchored;
      mesh.add(flag);
      return flag;
    });
    group.userData.setAnchored=anchored=>{
      flags[0].visible=!anchored;
      flags[1].visible=anchored;
    };
    if(!templates.has('sidewheel')){
      const g=builder();
      paddle(g);
      templates.set('sidewheel',g.build());
    }
    const wheels=sides.map(s=>{
      const wheel=new THREE.Mesh(templates.get('sidewheel'),paint);
      wheel.position.set(s*8.48,3.03,0);
      mesh.add(wheel);
      return wheel;
    });
    let last;
    group.userData.turnPaddles=(speed,time)=>{
      // Use the visual clock, as for the ship motion and wake. A stopped
      // ship keeps its current wheel angle. Astern reverses direction.
      const dt=last==null?0:Math.max(0,time-last);
      for(const wheel of wheels)wheel.rotation.x-=dt*speed/4.35;
      last=time;
    };
  }
  if (kind === 'jetfoil30') group.userData.setLift=hydrofoilMotion(mesh);
  if (kind === 'jetfoil') {
    // Approximate foil take-off. Keep the waterline transform independent of
    // the renderer's world position and apply the lift to this mesh only.
    group.userData.setLift = knots => {
      const t = THREE.MathUtils.smoothstep(knots, 15, 32);
      mesh.position.y = 3.05 * t * mesh.scale.y;
    };
  }
  return group;
}
