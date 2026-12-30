export const atlasEnglish=()=>globalThis.document?.documentElement?.lang==='en';
const labels={
 "入港練習画面": "In-game harbour approach",
 "砂州の推定表示": "Simulated sandbar (estimated)",
 "浦賀水道": "Uraga Channel",
 "航行範囲": "Coverage",
 "保存・再開": "Saved trips",
 "一覧・詳細設定": "All settings",
 "港・県名・海域・船種　/　Search": "Port, region or ship type",
 "場所・船種を検索": "Search places and ships",
 "地域": "Region",
 "種類": "Type",
 "船で絞り込む": "Ship type",
 "選択する船の全長": "Ship length",
 "標準航路の有無": "Route availability",
 "保存と履歴": "Favourites and history",
 "港と航路の地図。検索結果のボタンでも選択できます。": "Ports and routes. Use the search results to select a place.",
 "拡大": "Zoom in",
 "縮小": "Zoom out",
 "全域": "Reset",
 "模擬航路・実航海不可": "Simulated routes · Not for navigation",
 "選択した場所": "Selected place",
 "お気に入り": "Favourites",
 "開始地点": "Start from",
 "自船　·　先頭が推奨船": "Your ship · recommended first",
 "周辺の航路を選ぶ": "View nearby route",
 "岸壁・水深・法規・出典": "Berth, depth, rules and sources",
 "出航設定へ　→": "Set up voyage →",
 "地図に戻る": "Back to map",
 "国内": "Japan",
 "国外": "Overseas",
 "すべて": "All",
 "おすすめ": "Featured",
 "最近使った場所": "Recent",
 "日本発・国外": "From Japan · overseas",
 "世界": "World",
 "日本": "Japan",
 "東アジア": "East Asia",
 "東南アジア": "Southeast Asia",
 "オセアニア": "Oceania",
 "南アジア": "South Asia",
 "中東": "Middle East",
 "ヨーロッパ": "Europe",
 "北欧": "Nordic region",
 "北アメリカ": "North America",
 "南アメリカ": "South America",
 "アフリカ": "Africa",
 "北極": "Arctic",
 "南極": "Antarctica",
 "港": "Port",
 "航路": "Route",
 "海域": "Area",
 "海峡": "Strait",
 "河川": "River",
 "鑑賞モード": "Viewer",
 "鑑賞": "Explore",
 "港内から・目差し係留": "Harbour · moor alongside",
 "横須賀から": "Yokosuka",
 "昭和基地の手前から": "Near Syowa Station",
 "航路途中から": "Mid-route",
 "港周辺から（推定）": "Near port (estimated)",
 "最寄りの区間から": "Nearest leg",
 "航路の始点から": "Route origin",
 "接岸から（岸壁に接近）": "Docking approach",
 "自由航行（手動）": "Free sailing (manual)",
 "浦賀水道・北航": "Uraga Channel · northbound",
 "南航": "Southbound",
 "E線から北航": "Northbound from line E",
 "南口から南航": "Southbound from south entrance",
 "晴海ふ頭沖へ": "Towards Harumi",
 "浦賀港口沖から入港": "Uraga Harbour entrance",
 "渡船場沖からレンガドックへ": "Ferry to brick dock",
 "この港の開始地点": "Port approach",
 "標準の開始地点": "Default start",
 "接岸から（横付け練習）": "Berthing practice",
 "港外から": "Outside port",
 "自由航行（港内側）": "Free sailing in port",
 "始点から": "Route start",
 "50 m 未満": "Under 50 m",
 "50〜99 m": "50–99 m",
 "100〜199 m": "100–199 m",
 "200 m 以上": "200 m or longer",
 "全長": "Length",
 "標準航路あり": "Route available",
 "標準航路なし": "No route",
 "標準航路": "Route",
 "日本海": "Sea of Japan",
 "太平洋": "Pacific Ocean",
 "東シナ海": "East China Sea",
 "オホーツク海": "Sea of Okhotsk",
 "大西洋": "Atlantic Ocean",
 "インド洋": "Indian Ocean",
 "北極海": "Arctic Ocean",
 "南極海": "Southern Ocean",
 "参考画面 · 浦賀水道": "Sample view · Uraga Channel",
 "参考画面 · 西之表港の高速船": "Sample view · Hydrofoil at Nishinoomote",
 "参考画面 · 北東航路": "Sample view · Northeast Passage",
 "参考画面 · 北西航路": "Sample view · Northwest Passage",
 "接近時の操船画面": "Port approach",
 "操船画面": "Simulation view",
 "未確認": "Unverified"
};
export const atlasText=value=>atlasEnglish()?labels[value]??value:value;
const seaHulls={container:'Container ship',lng:'LNG carrier',tanker:'Fuel tanker',bulk:'Bulk carrier',cargo:'General cargo ship',breaker:'Civilian icebreaker',research:'Research vessel',cruise:'Expedition cruise ship',supply:'Ice-class supply ship',trawler:'Trawler',tour:'Large cruise ship',pleasure:'Yacht',ferry:'Passenger ferry',roro:'Ro-ro ship',whale:'Whale-watching vessel',reefer:'Reefer',squid:'Squid fishing vessel',crude:'Crude oil tanker',vlcc:'Very large crude carrier',windlng:'LNG carrier with twin wing sails',shortsea:'Small cargo ship',suezmax:'Suezmax tanker',aframax:'Aframax tanker',lpg:'LPG carrier',product:'Product tanker',tuna:'Tuna fishing boat',cruise230:'Cruise ship'};
export const shipEnglish=(v,ocean)=>ocean?seaHulls[v.id]??v.en??v.id:v.en||v.id;
export const atlasShip=(v,ocean)=>atlasEnglish()?shipEnglish(v,ocean):v.name;
// Static form fields keep their Japanese source, so switching languages
// never destroys listeners, values or references held by the map.
export function bindAtlasLabels(root){
  const writes=[];
  for(const el of root.querySelectorAll('*')){
    for(const attr of ['title','aria-label','placeholder']){
      const text=el.getAttribute(attr);
      if(text&&labels[text])writes.push(()=>el.setAttribute(attr,atlasText(text)));
    }
    for(const node of el.childNodes){
      if(node.nodeType!==3)continue;
      const source=node.nodeValue,key=source.trim();
      if(labels[key])writes.push(()=>{node.nodeValue=source.replace(key,atlasText(key));});
    }
  }
  return ()=>writes.forEach(update=>update());
}
