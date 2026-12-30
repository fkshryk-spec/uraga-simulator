import {callSites} from './amami-calls.js';
import {iseTerminals} from './ise-ferry.js';
import {ferryPorts} from './sakura-route.js';
import {taneMarkers} from './tane-route.js';
import {harbours} from './harbour-directory.js';
import {regions} from './world.js';

// Globe markers only. Launch through the normal id + part selector, never at
// the marker's coordinates (a port representative point can be on a pier).
// Keep the full regional charts lazy, including the island ferry charts.
export const globeAreas=[];
function area(id,lon,lat,part=0,[name,en]=regions[id].label){
  globeAreas.push({id,part,name,en,lon,lat,kind:'area'});
}
function port(id,part,portId,name,en,lon,lat){
  globeAreas.push({id,part,portId,name,en,lon,lat,kind:'port'});
}

// Local reference points from the main scenario and the navigable tracks
// in west-routes, Awaji and the Kanmon lanes. Keep both sailing directions.
area('north',139.781,35.218,0,['浦賀水道','Uraga Channel']);
area('akashiKure',134.302,34.391,0,['明石海峡 → 呉','Akashi to Kure']);
area('kureKanmon',132.011,33.748,0,['呉 → 関門海峡','Kure to Kanmon']);
area('akashi',135.01,34.6271,0,['明石海峡','Akashi Strait']);
area('bisan',133.823,34.3783,0,['備讃瀬戸','Bisan Seto']);
area('kurushima',132.996,34.135,0,['来島海峡・西航','Kurushima · westbound']);
area('kurushimaEast',132.9989,34.129,0,['来島海峡・東航','Kurushima · eastbound']);
area('kanmon',130.90534,33.90813,0,['関門海峡・西航','Kanmon · westbound']);
area('kanmonEast',130.91213,33.90584,0,['関門海峡・東航','Kanmon · eastbound']);
area('hiroshima',132.508,34.266,0,['広島湾','Hiroshima Bay']);
area('ondoKure',132.53882,34.2053,0,['音戸瀬戸','Ondo Seto']);
area('etajimaIn',132.442,34.239,0,['江田島湾・入湾','Etajima Bay · inbound']);
area('etajimaOut',132.4355,34.2424,0,['江田島湾・出湾','Etajima Bay · outbound']);
area('kiiOsaka',134.974,34.307,0,['紀伊水道 → 大阪湾','Kii Channel to Osaka Bay']);
area('kiiNaruto',134.6475,34.247,0,['紀伊水道 → 鳴門海峡','Kii Channel to Naruto']);
area('naruto',134.633,34.283,0,['鳴門海峡','Naruto Strait']);
area('harima',134.38,34.566,0,['播磨灘','Harima Nada']);
area('awaji',135.013,34.425,0,['淡路島周回','Around Awaji']);

// Representative waypoints copied from the chart tracks, not the centres
// of projection (several different routes share the same local plane).
area('irago',136.812,34.728,1);
area('tsugaru',140.73587,41.310496);
area('suez',32.336846,30.513956);
area('gibraltar',-5.608,35.9572);
area('malacca',102.051582,2.061882);
area('sunda',105.8028,-5.91446);
area('cubaLoop',-76.24479,19.92384);
area('dover',1.621694,51.029873);
area('panama',-79.77224,9.11232);
area('bosporus',29.06208,41.0989);
area('dardanelles',26.39244,40.14899);
area('magellan',-71.84848,-53.77346);
area('chaophraya',100.57307,13.70224);
area('blacksea',29.008,42.578);
area('hormuz',56.61132,26.46796);
area('singaporeStrait',103.8715,1.19139);
area('syowa',39.58361,-69.00694,129);
area('tsushimaRun',129.956,33.864,1);
area('sadoRun',138.61,38.14);
area('izuRun',139.488,34.778,2);
area('ogasawara',142.032,27.13,2);
area('iwoto',141.384,24.8,2);
area('minamitori',153.952,24.309,2);
area('aden',49,13.08333,2);
area('redSea',37.85,21);
area('blackFree',34.23,44.35);

// Only ports served by a selectable route or a local harbour scenario.
// A harbour-directory entry on its own does not imply a navigable route.
const stops={
  uragaPort:['bayTokyo',158],
  tatsumi:['bayTokyo',148],
  tokyo:['bayTokyo',2],kisarazu:['bayKisarazu',2],kimitsu:['bayKisarazu',0],
  futtsu:['bayKisarazu',0],yokosuka:['bayYokosuka',2],kurihama:['bayKurihama',2],
  chiba:['chiba',2],yokohama:['yokohama',2],kawasaki:['kawasaki',2],
  jetty0:['kirikushiUjina',0],jetty6:['ujinaKirikushi',0],
  jetty2:['koyoKure',0],jetty7:['kureKoyo',0],
  mizushima:['mizushima',2],tamashima:['tamashima',2],uno:['uno',2],
  takamatsu:['takamatsu',2],okayama:['okayama',2],himeji:['himeji',2],
  osaka:['kiiOsaka',2],nagoya:['irago',2],ryotsu:['sadoRun',2],ogi:['sadoRun',1],
  futami:['ogasawara',2],hitakatsu:['tsushimaRun',2],
  havana:['havana',24],mariel:['mariel',25],everglades:['mariel',0],
  cienfuegos:['cubaLoop',32],santiago:['cubaLoop',29],
  doraleh:['djibouti',11],djiboutiOld:['djibouti',13],
  portsaid:['suez',0],suezPort:['suez',2],colon:['panama',0],balboa:['panama',2],
  bangkok:['chaophraya',2],constanta:['blacksea',2],odesa:['blackFree',1],kerch:['blackFree',2]
};
for(const h of harbours){
  const stop=stops[h.id];
  if(!stop&&!regions[h.id]?.port)continue;
  const [id,part]=stop??[h.id,0];
  port(id,part,h.id,h.name,h.en,h.lon,h.lat);
}

// Supplement the directory from the bay chart, docking-starts and the
// ikiTsushima / ryukyu chart ports. Each stop has its own launch segment.
port('bayFunabashi',2,'funabashi','船橋沖','Off Funabashi',139.983,35.647);
port('bayTokyo',130,'shibaura','芝浦ふ頭','Shibaura Wharf',139.760404,35.640878);
port('ikiTsushima',144,'hakata','博多港','Hakata',130.387095,33.60361);
port('ikiTsushima',1,'gonoura','郷ノ浦新港','Gonoura New Port',129.6783405,33.7462095);
port('ikiTsushima',145,'ashibe','芦辺港','Ashibe',129.752533,33.8087005);
port('ikiTsushima',146,'izuhara','厳原港','Izuhara',129.2920545,34.1968035);
for(const p of iseTerminals)port('irago',p.part,p.key,p.name,p.en,p.lon,p.lat);
for(const p of ferryPorts)port('ryukyu',p.part,p.key,p.name,p.en,p.lon,p.lat);
for(const p of taneMarkers)port('ryukyu',p.part,p.key,p.name,p.en,p.lon,p.lat);
port('ryukyu',0,'kagoshima','鹿児島新港','Kagoshima',130.56869,31.580565);
port('ryukyu',1,'naze','名瀬港','Naze',129.494905,28.387398);
port('ryukyu',2,'kametoku','亀徳港','Kametoku',129.023888,27.738067);
for(const p of callSites)port('ryukyu',p.part,p.key,p.name,p.en,p.lon,p.lat);
port('ryukyu',140,'wadomari','和泊港','Wadomari',128.665588,27.398251);
port('ryukyu',141,'yoron','与論港・供利地区','Yoron · Tomori',128.400393,27.039079);
port('ryukyu',142,'motobu','本部港','Motobu',127.879937,26.640516);
port('ryukyu',143,'naha','那覇港','Naha',127.670231,26.210741);
