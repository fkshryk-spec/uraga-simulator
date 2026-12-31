// Published reference dimensions and physical fit checks, without charts,
// tide datasets or other simulation dependencies.
import {reportSources as refs} from './vts-registry.js';
import {extraClearance} from './extra-clearance.js';
import {homeClearance} from './home-clearance.js';
const ft=.3048;
export const waterDimensions={
  ...homeClearance,...extraClearance,
  auckland:{depth:12.5,note:'ランギトト水道の最低浚渫水深。余裕水深や潮位を除く。',url:refs.nzAKL+'#page=7'},
  wellington:{depth:11,note:'2018年の港内リスク評価に記載された入口航路の参考値。現況未確認。',url:refs.nzWLG2018},
  lyttelton:{depth:13.3,basin:615,note:'主航路の維持水深と外側回頭水域の幅。岸壁別の条件は未確認。',url:refs.nzLYT},
  tauranga:{depth:14.5,note:'内港航路の浚渫水深。外側の15.8 mや岸壁水深とは別。',url:refs.nzTRG.split('#')[0]+'#page=20'},
  honiara:{depth:11,basin:300,note:'ポイントクルーズ沖の回頭水域。岸壁の最大喫水とは別',url:refs.honiaraInfo},
  suva:{depth:20,basin:300,note:'スバ港の回頭水域。岸壁の最大喫水とは別',url:refs.suva},
  kaohsiung:{depth:17,width:183,basin:600,note:'第二港口・航路17.6 m、回頭水域17 m',url:'https://www.twport.com.tw/zh-tw/business/PortInfo?a=512'},
  keelung:{depth:15,width:275.6,basin:650,note:'東西防波堤間と内外航路・回頭池',url:'https://www.twport.com.tw/business/PortInfo?a=311'},
  taichung:{depth:16,width:400,basin:1000,note:'南北主航路・北回頭池',url:'https://www.twport.com.tw/zh-tw/business/PortInfo?a=317'},
  porthedland:{depth:14.9,width:162,note:'港内維持水深・最狭部。高潮利用は含まない',url:'https://www.pilbaraports.com.au/about-pilbara-ports/publications/forms-and-publications/forms-and-publications/handbook/2025/february/port-of-port-hedland-handbook#page=14'},
  chennai:{depth:18.6,note:'内港航路・海図基準面',url:'https://www.chennaiport.gov.in/api/static/default/inner_content/mp2022.pdf#page=29'},
  chaophraya:{depth:8.5,width:150,note:'バンコク港進入水路・直線部。上流や各橋の寸法を含まない',url:'https://www.port.co.th/port/wp-content/uploads/2024/08/ARPAT2021EN-%E0%B8%9A%E0%B8%B5%E0%B8%9A%E0%B8%AD%E0%B8%B1%E0%B8%94_compressed.pdf#page=82'},
  newyork:{depth:53*ft,note:'アンブローズ水路の公称水深。上湾・支線の最浅値は未確認',url:'https://www.nan.usace.army.mil/Media/Fact-Sheets/Fact-Sheet-Article-View/Article/487404/fact-sheet-new-york-and-new-jersey-harbor-ny-nj-arthur-kill-channel-and-kill-va/'},
  losangeles:{depth:53*ft,note:'主航路の公称水深',url:'https://portoflosangeles.org/business/statistics/facts-and-figures'},
  miami:{depth:50*ft,width:500*ft,basin:1500*ft,note:'外航路幅、フィッシャー島・ラマス島回頭池の水深と直径',url:'https://www.saj.usace.army.mil/About/Congressional-Fact-Sheets-2025/Miami-Harbor-FL-O-M/'},
  cairns:{width:90,note:'進入水路。水深9 m＋潮位表の推算値で別途照合',url:'https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns'}
};
export function fitReasons(ship,space,en=false){
  const out=[],m=n=>Number(n.toFixed(3))+' m';
  if(ship.draft>=space.depth)out.push((en?'Draft ':'喫水')+m(ship.draft)+(en?' ≥ water depth ':' ≧ 水深')+m(space.depth));
  if(ship.beam>space.width)out.push((en?'Beam ':'船幅')+m(ship.beam)+(en?' > channel ':' ＞ 水路幅')+m(space.width));
  if(ship.length>space.basin)out.push((en?'Length ':'全長')+m(ship.length)+(en?' > turning diameter ':' ＞ 回頭径')+m(space.basin));
  return out;
}
export const fitLabel=en=>en?'Estimate: entry difficult for this ship':'推定：この船型は入港困難';
