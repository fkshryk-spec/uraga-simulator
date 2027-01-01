import {portForm} from './pier-parts.js';
// Station axes from MLIT N02-24 (CC BY 4.0), terminal plans from GSI.
// See BAY-TRANSIT.md for source files, simplification, and model caveats.
// Bearings for buildings use local +X towards +Z. No collision surfaces here.
import * as T from '../vendor/three.module.min.js';
import {project} from './coordinates.js';
import {portPaint} from './paint.js';

// Stop, profile, lon/lat, station-section length, centreline offsets in metres.
// Existing Ariake guideways, underground lines and open-water spans omitted.
const stops=[
  ['竹芝','yuri',139.762015,35.654065,75,[-114,177,36,-57,45,-80,48,-120,46,-148,43,-164,39,-177,24,-207,15,-220,-2,-238,-34,-264,-120,-326,-144,-342,-171,-358,-192,-368]],
  ['日の出','yuri',139.75916,35.64926,83,[-112,310,-97,261,16,-44,108,-274]],
  ['芝浦ふ頭','yuri',139.75787,35.64222,60,[-8,-398,-11,-383,-10,-339,-5,-293,5,337,3,406,0,432,2,463,1,488]],
  ['お台場海浜公園','yuri',139.77853,35.629805,77,[-323,217,70,-47,104,-79,124,-109,137,-137,145,-169,142,-193,128,-229,18,-398]],
  ['台場','yuri',139.771375,35.62587,76,[-29,250,-85,167,-92,147,-94,125,-91,108,-87,91,-74,65,-54,40,-31,21,323,-217]],
  ['東京国際クルーズターミナル','yuri',139.773103,35.621357,72,[245,352,20,30,-53,-79,-113,-155,-149,-196,-183,-246]],
  ['新豊洲','yuri',139.790115,35.64871,63,[-201,166,24,-20,63,-48,91,-74,113,-102,142,-144,195,-223,232,-281]],
  ['市場前','yuri',139.78565,35.64569,79,[79,311,-53,114,-61,95,-66,79,-66,68,-62,57,-53,42,-32,23,32,-23,201,-166]],
  ['豊洲','yuri',139.795435,35.653705,97,[-249,268,-208,204,-166,152,-142,128,-103,96,36,-33]],
  ['モノレール浜松町','mono',139.75667,35.655745,135,[-77,597,-19,528,-4,503,4,486,37,366,55,287,56,264,-5,67,5,-67]],
  ['天王洲アイル','mono',139.750905,35.62287,102,[-52,-184,-54,-150,-53,-119,-47,-92,23,46,80,148]],
  ['流通センター','mono',139.749185,35.581445,102,[186,588,183,538,178,504,170,467,159,435,20,56,-23,-66,-172,-476,-199,-542,-220,-586,-225,-599]],
  ['昭和島','mono',139.749912,35.570621,136,[-15,393,-23,373,-40,316,-44,295,-47,266,-48,252,-46,233,-15,78,-14,67,3,-17,41,-190,46,-221,103,-481,119,-579,120,-607]],
  ['羽田空港第3ターミナル','mono',139.768616,35.543916,126,[425,436,373,407,320,379,181,304,132,266,105,238,83,209,66,170,53,139,27,56,12,19,-15,-23,-36,-51,-50,-63,-64,-72,-93,-86,-119,-93,-213,-109,-358,-125,-505,-151,-534,-155,-596,-168]],
  ['葛西臨海公園','keiyo',139.861485,35.64417,189,[865,380,424,189,-215,-95,-298,-130,-355,-151,-394,-162,-430,-170,-462,-174,-629,-191,-910,-214]],
  ['舞浜','keiyo',139.88372,35.63616,201,[906,141,874,152,771,174,683,188,595,192,552,190,486,180,385,153,331,135,92,41,-92,-41,-500,-219,-865,-381]],
  ['新浦安','keiyo',139.91253,35.64952,215,[539,-760,435,-515,406,-452,357,-369,343,-352,274,-279,-76,77,-379,388,-663,673]],
  ['市川塩浜','keiyo',139.923652,35.666479,226,[541,-758,230,-437,178,-381,143,-326,81,-197,-186,446,-262,623,-366,871]],
  ['浜川崎','tsuru',139.713535,35.50966,85,[-319,387,-319,364,-316,317,-312,291,-303,261,-289,231,-239,143,-171,80,-127,49,-97,30,-40,13,40,-13,156,-41,172,-42,192,-42,242,-37,304,-27,374,-19,435,-13,538,-9]],
  ['昭和','tsuru',139.723958,35.506858,81,[-367,-318,-218,-312,-196,-310,-181,-304,-166,-294,-127,-244,-86,-179,-25,-65,-8,-28,4,13,7,40,9,79,8,100,-19,197,-47,284]],
  ['扇町','tsuru',139.72242,35.50174,68,[91,-279,-11,32]],
  ['大川','tsuru',139.71138,35.495405,68,[17,29,-17,-29,-259,-480]],
  ['武蔵白石','tsuru',139.70653,35.50193,67,[-89,42,-31,13,31,-13,86,-43,121,-65,209,-148,224,-168,314,-413]],
  ['港町','red',139.71262,35.535065,95,[344,-13,47,4,-47,-4,-179,-33,-207,-42,-253,-69,-274,-79,-330,-80]],
  ['鈴木町','red',139.720655,35.53538,79,[241,-17,40,-2,-172,11,-344,20]],
  ['川崎大師','red',139.725995,35.53577,78,[331,-83,243,-81,226,-78,38,-9,-38,9,-155,20,-239,26]],
  ['鶴見小野','tsuru',139.681275,35.49702,88,[-211,-259,-163,-204,-71,-88,109,134,163,178,191,193,218,205,251,214,282,219,323,221,331,220]],
  ['弁天橋','tsuru',139.689485,35.495795,103,[-410,83,-384,80,-316,68,-50,14,50,-14,487,-168]],
  ['新芝浦','tsuru',139.700125,35.491915,105,[187,344,-32,-59,-174,-323]],
  ['海芝浦','tsuru',139.700675,35.48613,79,[-35,18,87,-44,115,-61,140,-83,150,-97,168,-127,173,-140,179,-162,179,-189,177,-206,172,-225,163,-250,140,-293]],
  ['安善','tsuru',139.701245,35.49984,73,[-462,228,-222,112,-124,60,-64,30,91,-42,247,-119,294,-140,392,-190]],
  ['桜木町','negishi',139.63088,35.4511,226,[192,403,164,344,152,307,133,230,118,182,99,128,90,108,76,84,-76,-84,-273,-386,-427,-615]],
  ['関内','negishi',139.636028,35.444163,201,[370,251,322,223,204,162,119,100,76,66,7,7,-28,-26,-70,-72,-163,-191,-193,-234,-252,-326,-273,-362]],
  ['石川町','negishi',139.642997,35.438736,187,[228,643,226,594,220,553,210,519,204,501,131,327,100,249,58,152,-22,-57,-43,-110,-59,-147,-77,-181,-122,-245,-146,-274,-166,-292,-209,-322,-259,-349]],
  ['根岸','negishi',139.636095,35.41586,220,[-570,292,-244,90,-192,63,-142,41,-105,32,105,-32,263,-73,299,-84,543,-151,657,-191,716,-219]],
  ['磯子','negishi',139.61847,35.400575,232,[359,-659,240,-447,56,-102,-156,282,-194,377,-231,510,-236,537,-239,571,-242,697]],
  ['新杉田','negishi',139.619435,35.3868,197,[-333,-660,-330,-606,-324,-567,-314,-532,-296,-478,-276,-431,-263,-407,-132,-203,54,82,62,101,81,153,92,191,107,248,115,301,119,356,120,406,114,458,102,511,84,572,56,648,19,704]],
  ['南部市場','sea',139.633205,35.380185,74,[418,111,-36,-9,-301,-95,-425,-140,-455,-153]],
  ['鳥浜','sea',139.6418,35.37718,73,[67,278,64,199,51,131,36,75,21,30,-21,-30,-60,-73,-96,-104,-132,-131,-165,-151,-212,-172,-359,-221]],
  ['並木北','sea',139.64273,35.372015,84,[7,362,6,186,4,42,-4,-42,-15,-223,-17,-290]],
  ['並木中央','sea',139.642985,35.36545,78,[8,391,5,362,1,203,0,39,0,-39,-16,-191,-16,-361]],
  ['幸浦','sea',139.64369,35.358395,77,[12,361,0,38,0,-38,-7,-156,-14,-206,-25,-255,-53,-365,-55,-386]],
  ['産業振興センター','sea',139.646325,35.353425,77,[-228,-185,-226,-130,-222,-86,-211,-58,-194,-35,-174,-17,-152,-7,-125,-1,86,1,125,5,147,15,168,32,182,46,193,66,199,98,199,132]],
  ['福浦','sea',139.648535,35.34961,76,[-2,-286,-1,-38,1,38,1,344]],
  ['市大医学部','sea',139.65013,35.343905,77,[-144,-284,-139,-251,-126,-229,-115,-214,-102,-201,-29,-152,-9,-125,-4,-110,1,-93,-1,-38,1,38,1,255,-5,302,-19,334,-37,352,-63,367,-111,382,-147,391]],
  ['八景島','sea',139.64083,35.340895,78,[52,72,46,68,21,33,-80,-123,-112,-175,-136,-204,-157,-225,-181,-238]],
  ['海の公園柴口','sea',139.63591,35.34212,78,[261,-104,217,-117,187,-118,156,-114,133,-107,112,-97,95,-87,74,-71,-28,27,-82,80,-151,153,-210,247]],
  ['海の公園南口','sea',139.63214,35.3372,76,[130,-294,63,-186,33,-134,21,-108,15,-89,3,-38,-3,38,-4,65,29,231,53,306,80,401]],
  ['横須賀','suka',139.6549,35.28421,205,[-302,-200,-288,-182,-258,-149,-217,-110,-186,-84,-123,-42,-98,-30,-25,-7,99,27,131,40,197,80,251,131,261,145,269,177,273,208]],
  ['久里浜','suka',139.700923,35.233186,242,[38,115,14,38,-42,-114,-96,-218,-116,-247,-179,-319]],
  ['汐入','red',139.662515,35.280315,123,[-215,10,-108,7,-61,3,86,-4,214,12]],
  ['横須賀中央','red',139.670058,35.278714,143,[-194,-92,-116,-56,-53,-31,-10,-6,60,38,111,74,174,125]],
  ['堀ノ内','red',139.687035,35.26315,148,[-177,-121,-147,-97,-62,-40,62,40,99,60,163,89,190,99]],
  ['馬堀海岸','red',139.707915,35.25956,168,[-215,-4,84,2,115,7,155,14,196,24,212,30]],
  ['浦賀','red',139.715069,35.251866,166,[-4,83,-1,34,0,-4,-6,-83,-11,-110,-17,-133,-25,-158,-46,-208]],
  ['京急久里浜','red',139.702215,35.23147,150,[-44,281,-25,180,25,-179,41,-282]],
  ['南船橋','keiyo',139.9957,35.681665,154,[612,660,559,504,544,466,526,425,490,357,456,309,411,261,371,226,273,166,130,82,96,56,75,45,-66,-39,-292,-168,-530,-309,-558,-325,-589,-337,-618,-345,-838,-414]],
  ['新習志野','keiyo',140.012975,35.6674,211,[647,501,522,396,262,191,92,65,-393,-279,-414,-291,-578,-407,-649,-461,-708,-514,-755,-558]],
  ['幕張豊砂','keiyo',140.027073,35.658161,213,[666,553,427,356,103,86,-186,-153,-375,-312,-631,-521]],
  ['海浜幕張','keiyo',140.041995,35.6484,206,[753,563,306,230,83,61,-92,-68,-155,-112,-395,-293,-687,-526]],
  ['検見川浜','keiyo',140.059085,35.63717,227,[612,534,85,75,-85,-75,-435,-380,-591,-519,-679,-591,-711,-614]],
  ['稲毛海岸','keiyo',140.07385,35.629519,208,[829,378,809,356,708,263,614,185,524,126,443,85,360,59,272,35,186,21,104,10,-136,-13,-246,-33,-334,-59,-392,-80,-468,-112,-513,-138,-573,-180,-647,-241,-727,-311]],
  ['千葉みなと','keiyo',140.102795,35.60671,188,[627,694,613,687,537,638,506,608,461,557,61,72,-280,-332,-493,-588]],
  ['蘇我','keiyo',140.130737,35.582156,245,[46,114,-56,-139]],
  ['浜野','uchi',140.132185,35.5521,224,[-270,822,-235,725,-175,543,-60,182,227,-697,242,-753,253,-811,253,-826]],
  ['八幡宿','uchi',140.120035,35.53616,214,[-613,609,-507,514,-426,438,-387,405,-283,303,-201,215,-179,194,72,-79,233,-246,589,-633]],
  ['五井','uchi',140.089745,35.513115,309,[-576,638,-491,512,-460,470,-396,372,-328,295,-114,104,640,-582]],
  ['姉ヶ崎','uchi',140.041895,35.478636,355,[-731,462,-715,448,-602,375,-304,191,10,-6,151,-93,656,-410,734,-458]],
  ['長浦','uchi',139.995425,35.450285,214,[776,-502,592,-366,499,-307,121,-76,-91,57,-273,169,-789,483]],
  ['袖ヶ浦','uchi',139.95721,35.431905,208,[825,-414,648,-305,555,-249,96,-42,-123,54,-841,384]],
  ['巌根','uchi',139.933805,35.414785,206,[-441,809,-430,760,-417,715,-395,669,-362,607,-170,282,77,-127,273,-456,345,-572,478,-792]],
  ['木更津','uchi',139.926132,35.381625,282,[-86,921,-49,520,-17,196,34,-394,58,-629,85,-921]],
  ['君津','uchi',139.895715,35.33359,245,[894,239,817,241,758,234,655,210,116,39,-116,-39,-789,-250,-888,-275]],
  ['青堀','uchi',139.85888,35.330565,180,[290,-213,216,-157,72,-54,-289,215]],
  ['大貫','uchi',139.855625,35.291625,197,[75,352,22,96,-80,-351]],
  ['佐貫町','uchi',139.87614,35.259985,217,[105,344,31,104,-103,-345]],
  ['上総湊','uchi',139.870995,35.22183,200,[-103,344,-89,317,-65,256,-46,194,-22,98,51,-215,65,-290,71,-314,77,-334,78,-351]],
  ['竹岡','uchi',139.83003,35.19759,196,[-251,252,-237,241,-209,214,-195,195,-181,172,-178,171,-151,128,-126,95,-113,82,-96,68,159,-113,225,-167,239,-176,284,-220]],
  ['浜金谷','uchi',139.82226,35.168195,225,[307,188,242,150,-96,-59,-126,-76,-157,-99,-176,-117,-221,-169,-234,-198,-245,-244]],
  ['富浦','uchi',139.837755,35.04623,212,[-84,-381,-61,-269,23,103,62,282,83,381]],
  ['那古船形','uchi',139.8514,35.02904,242,[-186,-343,57,107,76,140,129,242,184,344]],
  ['館山','uchi',139.86199,34.995915,203,[15,-390,-6,195,-11,277,-12,356,-7,389]]
];
// GSI BldA building axes. For grouped outlines use only the terminal part.
// Height is a scenic setting. The Marien observation floor alone is published.
const houses=[
  ['竹芝客船ターミナル','deck',139.76273,35.65408,125.5,124,33,9],
  ['川崎マリエン・タワー棟','tower',139.76322,35.49655,151.9,52,16,51],
  ['横浜新港ふ頭客船ターミナル','hotel',139.641816,35.45603,123.5,130,74,23],
  ['千葉みなと・ケーズハーバー','pier',140.099453,35.603587,140.4,64,21,10],
  ['鳥居崎海浜公園・水際棟','lodge',139.913694,35.382584,146.2,34,13,7],
  ['横須賀フェリーターミナル','ferry',139.678141,35.283333,108,48,16,10],
  ['久里浜港フェリーターミナル','ferry',139.715309,35.220087,83.5,35,26,9],
  ['金谷港フェリーターミナル','ferry',139.817483,35.169146,47.5,69,33,9],
  ['渚の駅たてやま・博物館棟','lodge',139.85448,34.98978,126.5,67,18,10]
];
const sites=[
  ...stops.map(([name,kind,lon,lat,length,path])=>({name:name+'駅',kind,...project(lon,lat),length,path})),
  ...houses.map(([name,kind,lon,lat,angle,length,depth,h])=>({name,kind,...project(lon,lat),angle:angle*Math.PI/180,length,depth,h}))
];

// Exclude the corresponding low-detail city footprint at all zoom levels,
// including unloaded cells. The per-cell index avoids an all-pairs scan.
const cells=new Map();
const key=(x,z)=>Math.floor(x/256)*65536+Math.floor(z/256);
for(const s of sites){
  const radius=s.path?Math.max(36,s.length*.52):.53*Math.hypot(s.length,s.depth);
  const hit=new Set();
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
    const k=key(s.x+radius*i,s.z+radius*j);
    if(hit.has(k))continue;
    hit.add(k);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(s);
  }
  if(s.path){
    let nearest=Infinity;
    for(let i=2;i<s.path.length;i+=2){
      const [x,z,u,v]=s.path.slice(i-2,i+2),dx=u-x,dz=v-z;
      const t=T.MathUtils.clamp(-(x*dx+z*dz)/(dx*dx+dz*dz),0,1);
      const distance=Math.hypot(x+t*dx,z+t*dz);
      if(distance<nearest){s.angle=Math.atan2(dz,dx);nearest=distance;}
    }
  }
  s.cs=Math.cos(s.angle);s.sn=Math.sin(s.angle);
}
export function bayTransitOccupied(x,z){
  const nearby=cells.get(key(x,z));
  if(!nearby)return false;
  for(const p of nearby){
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx*p.cs+dz*p.sn)<p.length/2+2&&
       Math.abs(dz*p.cs-dx*p.sn)<(p.depth??18)/2+2)return true;
  }
  return false;
}

const stone=0xaaa99e,steel=0x667587,frame=0xd1d8d8,glass=0x30596b,
  warm=0xb98a63,white=0xe4e6e1,coal=0x343c44;
const liveries={
  yuri:0x1a99b1,mono:0x295198,sea:0xc87558,keiyo:0xbe2856,uchi:0x276692,
  suka:0x324f8e,negishi:0x318fc2,red:0x9e2a28,tsuru:0xd9a91a
};
function platform(site,box,low,floor){
  const {length,kind,path,angle,cs,sn}=site;
  const automated=['yuri','mono','sea'].includes(kind),accent=liveries[kind];
  const high=automated||kind==='keiyo'||kind==='negishi',H=high?(automated?13:9):1.1;
  const y=H+floor(0,0),L=Math.min(length,automated?100:220),sides=[-1,1];
  const at=(u,h,v,l,t,w,c)=>box(u*cs-v*sn,y+h,u*sn+v*cs,l,t,w,c,angle);
  // End each short section square to its own tangent. Keep a small gap
  // at every join so that no two top skins can lie on top of each other.
  for(let i=2;i<path.length;i+=2){
    const dx=path[i]-path[i-2],dz=path[i+1]-path[i-1];
    const len=Math.hypot(dx,dz);
    if(len<1)continue;
    const x=(path[i]+path[i-2])/2,z=(path[i+1]+path[i-1])/2,a=Math.atan2(dz,dx);
    const c=dx/len,s=dz/len;
    const trim=Math.min(.15,.025*len);
    const strip=(v,h,w,t,tint)=>box(x-s*v,y+h,z+c*v,len-trim*2,t,w,tint,a);
    strip(0,high?-.91:-1.1,8.6,high?1.8:2.15,high?stone:steel);
    for(const side of sides){
      strip(side*2.06,.115,automated?1.6:1.85,.19,coal);
      if(high)strip(side*4.07,.33,.28,.79,frame);
      if(!low&&!automated)for(const r of [-.56,.56])strip(side*2.06+r,.29,.15,.21,frame);
    }
    // Recessed joint covers small seams and leaves the running surface intact.
    if(i>2)box(path[i-2],y-.83,path[i-1],3.6,1.54,8.38,steel,a);
    if(high){
      const count=Math.max(1,Math.floor(len/34));
      for(let k=0;k<count;k++){
        const t=(k+.5)/count-.5,px=x+dx*t,pz=z+dz*t;
        const base=Math.min(y-2.05,floor(px,pz)-.8);
        box(px,(base+y-1.7)/2,pz,2.4,y-1.7-base,3,stone,a);
        box(px,y-2.1,pz,3.1,.96,7.6,steel,a);
      }
    }
  }
  // Side platforms, glazed station, fascia and a central skylight.
  if(high)at(0,-2.5,0,L,1.48,16.5,steel);
  for(const side of sides){
    at(0,.07,side*6.42,L,1.69,4.65,stone);
    at(0,1.01,side*4.53,L,.13,.37,0xdabc56);
    at(0,2.75,side*8.12,L*.91,3.76,.26,glass);
    at(0,2.07,side*8.17,L*.92,.52,.4,accent);
    const count=low?6:Math.ceil(L/10);
    for(let j=0;j<=count;j++)at((j/count-.5)*L*.9,2.58,side*7.98,.58,4.44,.76,frame);
    at(0,4.99,side*5.25,L*.95,.59,7.88,white);
    at(0,4.72,side*9.18,L*.95,.92,.54,steel);
  }
  at(0,5.18,0,L*.95,.57,2.93,glass);
  if(low)return;
  // A stopped consist. Scene time and live positions are deliberately unrelated.
  const pitch=automated?9.1:19.4,car=Math.min(automated?6:8,Math.floor(L/pitch));
  for(let i=0;i<car;i++){
    const x=(i-(car-1)*.5)*pitch;
    at(x,.69,-2,pitch-.7,.55,2.34,coal);
    at(x,2.29,-2,pitch-.28,2.87,2.85,kind==='red'?accent:frame);
    at(x,2.72,-2,pitch-.68,1.04,2.93,glass);
    at(x,1.97,-2,pitch-.31,.37,2.97,kind==='red'?white:accent);
    at(x,3.92,-2,pitch*.52,.47,1.8,steel);
    for(let j=1;j<(automated?3:6);j++)at(x+pitch*(j/(automated?3:6)-.5),2.69,-2,.37,1.18,3.02,frame);
    if(!i||i===car-1)at(x+(i?1:-1)*(pitch-.29)/2,2.72,-2,.19,1.48,2.56,coal);
  }
}

function portBuilding(site,box,low,floor){
  const {angle,cs,sn,length:L,depth:D,h,kind}=site;
  const base=floor(0,0),sides=[-1,1];
  const at=(x,y,z,l,t,d,c)=>box(x*cs-z*sn,base+y,x*sn+z*cs,l,t,d,c,angle);
  if(kind==='tower'){
    // Two vertical cores support the Kawasaki Marien viewing floor.
    for(const sign of sides){
      at(sign*L*.39,h*.5,0,10,h,12,white);
      at(sign*L*.39,h*.47,0,4,h*.94,12.32,glass);
      at(sign*L*.39,h*.48,0,10.24,h*.95,6,frame);
    }
    for(const v of [10,h]){
      at(0,v,0,L,3.86,D,glass);
      for(const s of sides)at(0,v+s*2.53,0,L+.8,1.31,D+.8,white);
      if(!low)for(let i=-8;i<9;i++)at(i*L/18,v,0,.3,3.9,D+.15,steel);
    }
    at(0,h+3.6,0,L*.67,.96,D*.71,steel);
    return;
  }
  const hotel=kind==='hotel',deck=kind==='deck',lodge=kind==='lodge';
  const floors=hotel?5:kind==='ferry'||kind==='pier'||lodge?2:1;
  const level=h/floors;
  at(0,-.58,0,L+1.5,2.14,D+1.7,stone);
  for(let j=0;j<floors;j++){
    const top=hotel&&j>1;
    const l=top?L*.74:L,d=top?D*.8:D;
    const x=top?-L*.107:0,y=level*(j+.5);
    const finish=hotel||lodge?warm:white;
    at(x,y,0,l,level-.54,d,finish);
    at(x,y+.37,0,l+.2,level*.53,d+.38,glass);
    at(x,y+level*.5,0,l+1.64,.68,d+1.55,finish);
    if(!low){
      const n=Math.ceil(l/(top?4.8:7));
      for(let i=0;i<=n;i++)at(x+l*(i/n-.5),y,0,.42,level-.23,d+.69,frame);
      for(const s of sides){
        at(x,y-1,s*(d/2+.45),l,.27,.6,steel);
        if(top)at(x,y-.25,s*(d/2+.56),l,.78,.27,0x688f96);
      }
    }
  }
  if(kind==='ferry'){
    // Short ends face approaching traffic at Kanaya. Recess the glazing
    // between solid corner piers. Keep the existing ground mask and axes.
    const bays=Math.max(4,Math.round(D/4.6));
    for(const side of sides){
      for(let j=0;j<2;j++){
        const y=(j+.5)*level;
        at(side*(L/2+.16),y+.22,0,.24,level*.53,D*.87,0x284859);
        at(side*(L/2+.29),y+level*.36,0,.57,.25,D*.9,0x686764);
        if(!low)for(let k=0;k<=bays;k++)
          at(side*(L/2+.30),y+.19,D*.87*(k/bays-.5),.24,level*.66,.35,white);
      }
      at(side*(L/2+.78),3.38,0,2.5,.45,D*.71,0xd7ccaf);
      if(!low)for(const k of [-1,0,1])at(side*(L/2+1.64),1.85,k*D*.31,.34,3.39,.31,steel);
    }
    // Separate plant rooms, overhanging eaves and an access core.
    at(0,h+.44,0,L+1.8,.29,D+1.65,0x475968);
    at(-L*.23,h+1.17,.08*D,L*.26,1.49,D*.38,stone);
    at(-L*.23,h+2.01,.08*D,L*.28,.23,D*.41,frame);
    at(L*.22,h+1.04,-.1*D,L*.17,1.33,D*.26,frame);
  }else if(deck){
    for(let j=-4;j<=4;j++){
      at(j*12,11,0,.57,2.3,D+.23,steel);
      at(j*12,12.31,0,8.2,.66,D*.9,frame);
    }
  }else if(lodge){
    for(const s of sides)at(0,h+.71,s*D*.275,L+.9,.91,D*.5,0x496575);
    at(0,h+1.5,0,L+1,.95,D*.39,steel);
  }else if(hotel){
    at(-L*.1,h+1.67,0,L*.44,3.1,D*.39,steel);
    at(-L*.1,h+3.44,0,L*.46,.64,D*.44,stone);
  }else{
    at(0,h+.89,0,L*.6,1.44,D*.58,steel);
    at(0,h-1.06,0,L+.91,.86,D+.49,kind==='pier'?warm:0x317b99);
  }
  if(low)return;
  for(const sign of sides){
    at(0,3.53,sign*(D/2+1.46),L*.76,.43,3.25,white);
    for(let i=-2;i<3;i++)at(L*.174*i,1.86,sign*(D/2+2.5),.34,3.48,.34,steel);
  }
}

export function bayTransit(scene){
  const root=new T.Group();
  root.name='東京湾・沿岸の駅と旅客施設（外観は推定）';
  scene.add(root);
  const geometry=portForm(T,'Plate'),material=new T.MeshLambertMaterial();
  // Retain station footprints for the building mask. The continuous
  // U01–U16 track has its own platforms, except on the compatibility path.
  const entries=sites.map(site=>({site,mesh:null}));
  const m=new T.Matrix4(),tint=new T.Color();
  function build(s,ground,low){
    const rows=[];
    function box(x,y,z,l,h,d,c,yaw){rows.push([x,y,z,l,h,d,c,yaw]);}
    function floor(x,z){return Math.max(1,ground?.(s.x+x,s.z+z)??2.1);}
    (s.path?platform:portBuilding)(s,box,low,floor);
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    mesh.name=s.name+'（外観は推定）';
    mesh.position.set(s.x,0,s.z);
    const scale=new T.Vector3();
    rows.forEach(([x,y,z,l,h,d,c,yaw],i)=>{
      m.makeRotationY(-yaw).scale(scale.set(l,h,d)).setPosition(x,y,z);
      mesh.setMatrixAt(i,m);
      mesh.setColorAt(i,portPaint(tint.setHex(c)));
    });
    root.add(mesh);
    return mesh;
  }
  function release(e){
    if(!e.mesh)return;
    root.remove(e.mesh);e.mesh.dispose();e.mesh=null;
  }
  let previous,coast,wasLow;
  return (sim,camera,day,offset,plan,low=false)=>{
    const enabled=!sim.cover&&(!sim.west||sim.west.geography?.mode==='bay');
    const ground=scene.userData.uragaCity?.terrainAt?.();
    if((!enabled&&coast)||ground!==previous||low!==wasLow||enabled&&coast!==sim.coast){
      entries.forEach(release);
      previous=ground;coast=enabled?sim.coast:null;wasLow=low;
    }
    root.visible=enabled&&!plan;
    if(!root.visible)return;
    root.position.y=-offset;
    const {x,z}=camera.position;
    for(const e of entries){
      const s=e.site,range=(s.path?3100:s.kind==='tower'?7900:5200)*(low?.74:1);
      if(s.kind==='yuri'&&scene.userData.ariake?.visible){release(e);continue;}
      const distance=Math.hypot(x-s.x,z-s.z);
      if(distance>range+480){release(e);continue;}
      if(!e.mesh&&distance<range&&sim.coast.inland(s.x,s.z))e.mesh=build(s,ground,low);
    }
  };
}
