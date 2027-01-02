// Directed traffic centrelines, in [longitude, latitude]. Port endpoints are
// offshore simulation goals only. No depths, pilotage, berths or VTS clearance.
// Each direction gets its own vertices so a junction doesn't force oncoming
// ships to aim at the same point. In narrow straits the tracks are explicit.
import {westRoutes} from './west-routes.js';
import {awajiRoutes} from './awaji.js';
import {kurushima} from './kurushima.js';
import {fixedEpoch} from './coordinates.js';

const trunk=westRoutes.akashiKure.points, western=westRoutes.kureKanmon.points;
const rev=a=>a.slice().reverse();
const cache=new Map();

// Use the right side of shared, open-water exercise tracks. Units are metres.
function parallel(path,metres){
  const normals=path.slice(1).map(([x,y],i)=>{
    const dx=(x-path[i][0])*91000,dy=(y-path[i][1])*111000;
    const d=Math.hypot(dx,dy);
    return [dy/d,-dx/d];
  });
  return path.map(([x,y],i)=>{
    const [a,b]=normals[i-1]??normals[i], [c,d]=normals[i]??normals[i-1];
    const f=(Array.isArray(metres)?metres[i]:metres)/(1+a*c+b*d);
    return [x+f*(a+c)/91000,y+f*(b+d)/111000];
  });
}

function network(north){
  const lanes=[], nodes=new Map();
  function add(from,to,name,points,route,id=from+'-'+to){
    // Exact alignment at joins. Never bridge between the two opposing tracks.
    for(const [key,index] of [[from,0],[to,points.length-1]]){
      const p=points[index];
      if(!nodes.has(key))nodes.set(key,p);
      else points[index]=nodes.get(key);
    }
    lanes.push({id,from,to,name,points,...(route?{route}:{})});
  }
  function split(points,branches,names,route){
    let last=0;
    for(let i=1;i<branches.length;i++){
      const [end,name]=branches[i];
      add(branches[i-1][1],name,names[i-1],points.slice(last,end+1),route);
      last=end;
    }
  }
  function paired(points,width,branches,labels,route){
    for(const s of [1,-1]){
      const signs=Array.isArray(width)?width.map(n=>s*n):s*width;
      const p=parallel(points,signs);
      const keys=branches.map(([i,w,e])=>[s>0?i:points.length-1-i,s>0?w:e]);
      if(s>0)split(p,keys,labels,route);
      else split(rev(p),rev(keys),rev(labels),route);
    }
  }
  function link(a,b,label,inner=[],route){
    add(a,b,label,[nodes.get(a),...inner,nodes.get(b)],route);
  }
  // Incoming traffic can approach a port from either direction. Outbound
  // traffic chooses a separate leg back to its onward side of the trunk.
  function access(a,b,via,width){
    if(via.length)return parallel([a,...via,b],width).slice(1,-1);
    const d=Math.hypot((a[0]-b[0])*91000,(a[1]-b[1])*111000);
    if(d<750)return [];
    const p=parallel([a,b],Math.min(width,.05*d));
    return [.25,.75].map(t=>p[0].map((x,i)=>x*(1-t)+p[1][i]*t));
  }
  function port(key,label,pos,joins,via=[],width=95,route){
    nodes.set(key,pos);
    for(const [a,b] of joins){
      link(a,key,label+'沖',access(nodes.get(a),pos,via,width),route);
      link(key,b,label+'沖',access(pos,nodes.get(b),rev(via),width),route);
    }
  }

  // Leave Sumoto offshore buoy to port when crossing both designated lines.
  // https://www.kaiho.mlit.go.jp/05kanku/post-25.html
  // https://www6.kaiho.mlit.go.jp/osakawan/info/tab/07_users_manual.pdf
  add('kii','kiin','紀伊水道北航',[[134.93,33.445],[134.919,33.66],[134.916,33.88]]);
  add('kiis','kii','紀伊水道南航',[[134.89,33.88],[134.885,33.66],[134.93,33.445]]);
  add('kiin','yuran','由良瀬戸北航',[[134.916,33.88],[134.969,34.064],[134.984,34.2],[134.983,34.267],[134.989,34.306],[135.02,34.3556],[135.06,34.433],[135.126,34.508]]);
  add('yuras','kiis','由良瀬戸南航',[[135.104,34.505],[135.036,34.433],[134.992,34.356],[134.974,34.304],[134.974,34.267],[134.968,34.201],[134.945,34.063],[134.89,33.88]]);
  port('wakayama','和歌山',[135.097,34.199],[['kiin','kiis']],[[135.025,34.093]]);
  link('yuras','wakayama','和歌山沖',[[135.036,34.433],[134.992,34.356],[134.974,34.304],[134.974,34.267],[135.001,34.216]]);
  link('wakayama','yuran','和歌山沖',[[135.004,34.209],[134.983,34.267],[134.989,34.306],[135.02,34.3556],[135.06,34.433]]);
  // The two Akashi lanes pass north/south of the three central marks.
  add('akashiw','harimaw','明石海峡西航',[[135.074,34.589],...trunk.slice(2,6)],'akashi');
  add('harimae','akashie','明石海峡東航',[[134.93,34.605],[134.983,34.618],[135.008,34.6196],[135.046,34.599],[135.071,34.584]],'akashi');
  link('yuran','akashiw','大阪湾・明石方面',[[135.122,34.545]]);
  link('akashie','yuras','大阪湾・友ヶ島方面',[[135.102,34.542]]);
  add('hanshinw','akashiw','神戸沖西航',[[135.282,34.602],[135.238,34.604],[135.187,34.601],[135.108,34.592],nodes.get('akashiw')]);
  add('akashie','hanshine','神戸沖東航',[nodes.get('akashie'),[135.106,34.578],[135.187,34.581],[135.239,34.584],[135.28,34.588]]);
  port('kobe','神戸',[135.227,34.625],[['akashie','akashiw'],['yuran','yuras']],[[135.19,34.592]]);
  port('osaka','大阪',[135.347,34.615],[['hanshine','hanshinw'],['yuran','yuras']]);
  port('sakai','堺泉北',[135.344,34.536],[['hanshine','hanshinw'],['yuran','yuras']]);
  for(const [a,b] of [['kobe','sakai'],['sakai','osaka'],['osaka','kobe']]){
    for(const [from,to] of [[a,b],[b,a]])link(from,to,'大阪湾内',access(nodes.get(from),nodes.get(to),[],180));
  }
  add('harimaw','bisangatew','播磨灘西航',[trunk[5],trunk[6],[134.508,34.47],[134.323,34.405],[134.271,34.39],trunk[9]]);
  add('bisangatee','harimae','播磨灘東航',[[134.222,34.3988],[134.266,34.38],[134.324,34.389],[134.522,34.452],[134.856,34.568],[134.93,34.605]]);
  port('himeji','姫路',[134.675,34.735],[['harimaw','harimae']],[[134.691,34.612]]);
  port('himeji','姫路',[134.675,34.735],[['bisangatee','bisangatew']],[[134.267,34.382],[134.346,34.39],[134.613,34.541],[134.684,34.608]]);
  // Naruto branches start near the strait. Do not send through Kii–Bisan
  // traffic into Naruto merely because a shortest-path search finds it shorter.
  const nar=awajiRoutes.kiiNaruto.points.slice(4,12);
  paired(nar,[340,260,180,80,120,160,240,310],[[0,'narutosouth','narutoreturn'],[7,'naruton','narutos']],['鳴門海峡']);
  link('naruton','bisangatew','鳴門・播磨灘西航',[[134.497,34.361],[134.375,34.353],[134.291,34.357]]);
  link('naruton','harimae','鳴門・明石方面',[[134.665,34.342],[134.746,34.441],[134.825,34.547]]);
  link('narutoreturn','kiis','鳴門・紀伊水道方面',[[134.827,33.961]]);
  link('naruton','himeji','鳴門・姫路方面',[[134.636,34.422],[134.693,34.604],[134.68,34.704]]);
  // Optional routes are derived from the same game guides as the helm.
  // Keep both directions separate at Naruto and the northern branch.
  const northShodo=awajiRoutes.harima.points;
  add('naruton','shodo','播磨灘・小豆島北方',parallel(northShodo,125));
  lanes.at(-1).terminal={ja:'小豆島北方',en:'North of Shodoshima'};
  add('shodo','narutos','小豆島北方・播磨灘',parallel(rev(northShodo),125));
  link('harimaw','narutos','淡路島西岸・鳴門方面',[[134.821,34.548],[134.742,34.443],[134.661,34.344]]);
  link('kiin','narutosouth','紀伊水道・鳴門方面',[[134.839,33.965]]);
  link('narutoreturn','kiin','鳴門・友ヶ島方面',[[134.832,33.963]]);

  // Bisan East uses the starboard half. Under Seto Ohashi the North route
  // is westbound only, the South route eastbound only. Do not reverse one
  // list to produce the other. Mizushima crosses both near Ushijima.
  // https://www6.kaiho.mlit.go.jp/bisan/info/tab/tokuchou.htm
  // https://www6.kaiho.mlit.go.jp/bisan/info/tab/kouhou.htm
  // https://www.jmra.or.jp/information/information-trafficroutemtsl
  split([trunk[9],[134.139,34.4366],[134.0586,34.4479],[134.011,34.427],[133.9308,34.412],
    [133.838,34.384],[133.823,34.3787],[133.811,34.378],[133.804,34.378],[133.791,34.375],
    [133.766,34.3654],[133.681,34.3394],[133.6217,34.3115]],
    [[0,'bisangatew'],[2,'ogiw'],[8,'mizuw'],[12,'mushimaw']],['備讃瀬戸東航路西航','備讃瀬戸北航路西航','備讃瀬戸北航路西航'],'bisan');
  split([[133.621,34.2928],[133.67,34.2927],[133.692,34.3063],[133.7697,34.3417],[133.808,34.3585],[133.826,34.366],
    [133.853,34.383],[133.935,34.405],[134.014,34.421],[134.0596,34.4411],[134.136,34.4306],[134.222,34.3988]],
    [[0,'mushimae'],[4,'mizue'],[9,'ogie'],[11,'bisangatee']],['備讃瀬戸南航路東航','備讃瀬戸南航路東航','備讃瀬戸東航路東航'],'bisan');
  const {takamatsu,uno,okayama,mizushima,tamashima}=westRoutes;
  port('takamatsu','高松',takamatsu.points.at(-1),[['ogiw','ogie'],['ogie','ogiw']],
    [[134.077,34.416],[134.074,34.389],[134.054,34.371],...takamatsu.points.slice(-3,-1)],45);
  // Distinct ferry directions through the two one-way gates. Midpoints
  // inside the gates are from data/seto-fairways.json. Ends are estimates.
  add('takamatsu','uno','宇高東航路・北航',uno.points.slice(),'uko','ukoEast');
  add('uno','takamatsu','宇高西航路・南航',takamatsu.points.slice(),'uko','ukoWest');
  port('okayama','岡山',okayama.points.at(-1),[['ogiw','ogie'],['ogie','ogiw']],
    [[134.051,34.456],[134.034,34.477],...okayama.points.slice(13,-1)],70);
  // Keep inbound and outbound legs distinct up to the branch for Tamashima.
  const inner=[[133.80191,34.38655],[133.79396,34.40585],[133.78239,34.42461],
    [133.76598,34.44176],[133.761,34.4474]];
  for(const junction of ['mizuw','mizue']){
    const mouth=junction==='mizue'?[[133.80686,34.36814]]:[];
    add(junction,'mizuin','水島航路・北航',parallel([nodes.get(junction),...mouth,...inner,[133.7568,34.4578]],95),'mizushima');
    add('mizuout',junction,'水島航路・南航',parallel([[133.7568,34.4578],...rev(inner),...mouth,nodes.get(junction)],95),'mizushima');
  }
  port('mizushima','水島',mizushima.points.at(-1),[['mizuin','mizuout']],
    [[133.751,34.47],[133.747,34.4795]],85,'mizushima');
  port('tamashima','玉島',tamashima.points.at(-1),[['mizuin','mizuout']],
    tamashima.points.slice(11,-1),95,'mizushima');
  add('mushimaw','hiuchiw','六島西航',[trunk[20],trunk[21],trunk[22],trunk[23],[133.385,34.171]]);
  add('hiuchie','mushimae','六島東航',[[133.39,34.161],[133.485,34.243],[133.559,34.279],[133.59,34.291],[133.621,34.2928]]);
  add('hiuchiw','imaw','燧灘西航',[[133.385,34.171],[133.346,34.152],[133.264,34.151],[133.162,34.141],[133.101,34.104],[133.065,34.097]]);
  add('imae','hiuchie','燧灘東航',[[133.065,34.087],[133.104,34.097],[133.16,34.131],[133.263,34.136],[133.348,34.142],[133.39,34.161]]);
  port('fukuyama','福山',[133.442,34.408],[['mushimaw','mushimae']],[[133.539,34.289],[133.493,34.316],[133.462,34.345],[133.433,34.38]]);
  port('fukuyama','福山',[133.442,34.408],[['hiuchie','hiuchiw']],[[133.48,34.277],[133.48,34.32],[133.462,34.345],[133.433,34.38]]);
  port('niihama','新居浜',[133.293,34.014],[['hiuchiw','hiuchie'],['imae','imaw']]);
  port('imabari','今治',[133.036,34.061],[['imaw','imae'],['imae','imaw']],[[133.058,34.074]]);

  // Sea Traffic Safety Act art.20, ordinary transit. Preserve the selected
  // approach north or south of the pair of virtual AIS marks (line B).
  // https://www6.kaiho.mlit.go.jp/kurushima/info/tab/guide/guide_j/jyunchu.htm
  // https://www.kaiho.mlit.go.jp/06kanku/safety/kurushima-keiroshitei.html
  const {points:middle,westPoints:west}=westRoutes.kurushima;
  const channel=mid=>'来島海峡・'+(mid?'中水道':'西水道');
  add('imaw','akiw',channel(north)+'西航',[nodes.get('imaw'),...(north?middle:west),[132.804,34.111]],'kurushima','kurushimaW');
  add('akie','imae',channel(!north)+'東航',[[132.807,34.098],...rev(north?west:middle),nodes.get('imae')],'kurushima','kurushimaE');
  paired(trunk.slice(43,49),265,[[0,'akiw','akie'],[5,'kuraw','kurae']],['安芸灘']);
  paired(trunk.slice(48,62),140,[[0,'kuraw','kurae'],[2,'etaw','etae'],[11,'hilow','hiloe'],[13,'bayn','bays']],['江田島南方','広島湾','呉港北方']);
  port('kure','呉',trunk[70],[['bayn','bays']],trunk.slice(62,70),82);
  port('hiroshima','広島',[132.457,34.341],[['hilow','hiloe']]);
  // Direct inbound/outbound link for Kure–Hiroshima.
  link('hiroshima','kure','広島湾・呉方面',[[132.475,34.327],...parallel(trunk.slice(62,70),88)]);
  link('kure','hiroshima','広島湾・広島方面',[...parallel(rev(trunk.slice(62,70)),88),[132.48,34.327]]);
  paired([[132.478,34.02],...western.slice(21,38)],[180,140,105,120,150,...Array(13).fill(205)],
    [[0,'iyow','iyoe'],[5,'matsuw','matsue'],[12,'suw','sue'],[15,'ubew','ubee'],[17,'sekib','sekia']],
    ['伊予灘東部','伊予灘西部','周防灘','部埼沖']);
  link('kuraw','iyow','安芸灘・伊予灘方面');
  link('iyoe','kurae','伊予灘・安芸灘方面');
  link('etae','iyow','広島湾・伊予灘方面',[[132.469,34.04]]);
  link('iyoe','etaw','伊予灘・広島湾方面',[[132.475,34.043]]);
  // Simulated branches only. Neither the historic nor the later published
  // heading is a verified centreline for the entire approach.
  paired([[132.804,34.111],[132.745,34.09],[132.674,34.066],[132.612,34.017]],
    165,[[0,'akiw','akie'],[3,'islandSW','islandNE']],['安芸灘島しょ部・模擬']);
  for(const [id,label,arc] of [
    ['kudako','クダコ島西方',[[132.576,33.99],[132.563,33.976],[132.551,33.961]]],
    ['heya','部屋ノ瀬戸',[[132.582,33.986],[132.572,33.969],[132.564,33.96]]]
  ]){
    paired([[132.612,34.017],...arc,[132.55,33.954]],[165,120,95,110,125],
      [[0,'islandSW','islandNE'],[2,id+'SW',id+'NE'],[4,'futagamiSW','futagamiNE']],
      [label+'北・模擬',label+'南・模擬']);
  }
  paired([[132.55,33.954],[132.519,33.946],[132.487,33.936],[132.47,33.902]],125,
    [[0,'futagamiSW','futagamiNE'],[3,'matsuw','matsue']],['伊予灘東部・模擬']);
  port('matsuyama','松山',[132.646,33.903],[['matsuw','matsue'],['matsue','matsuw']],[[132.551,33.881]]);
  port('tokuyama','徳山',[131.784,33.968],[['suw','sue'],['sue','suw']],[[131.9,33.794],[131.79,33.897],[131.782,33.94]]);
  port('ube','宇部',[131.249,33.914],[['ubew','ubee'],['ubee','ubew']]);
  // Kanmon, normal powered traffic: keep right and do not build a shortcut
  // across the Hayatomo bend. The two legs merge only out at Hibiki Nada.
  // https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3
  const kan=westRoutes.kanmon.points;
  const offset=kan.map((p,i)=>i<4?165:i<=8?98:i<14?105:143);
  paired(kan,offset,[[0,'sekib','sekia'],[9,'mojiw','mojie'],[13,'portw','porte'],[kan.length-1,'kanmon','kanmon']],
    ['関門航路・早鞆瀬戸','関門航路・門司沖','関門航路・六連島東方'],'kanmon');
  port('moji','門司',[130.933,33.918],[['mojiw','mojie'],['mojie','mojiw']]);
  port('shimonoseki','下関',[130.906,33.91],[['portw','porte'],['porte','portw']]);
  return lanes;
}

// Epoch is the current JST scenario instant in Unix milliseconds. The
// override scenarios use time since start instead of the archive's phase.
export function westernLanes(epoch=fixedEpoch,flow='archive',seconds=0){
  const north=kurushima({lon:132.9985,lat:34.118,travel:'west',epoch,flow,seconds}).flow==='N';
  if(!cache.has(north))cache.set(north,network(north));
  return cache.get(north);
}
