// All names mark simulated approaches. These polylines come from offshore
// control points and GSHHG land exclusion, not hydrographic soundings.
import paths from './coastal-voyages.json' with {type:'json'};
export const seas={
  jp:'国内沿岸',ak:'アラスカ',uk:'英国',no:'北欧',me:'中東・紅海',cn:'中国沿岸',sa:'南米・パナマ',af:'アフリカ'
};
const rules={
  jp:'港則法・海上衝突予防法。瀬戸内海では海上交通安全法の指定航路に注意。港長の信号・通報、潮流、桁下高、可航水深は照合未了。',
  ak:'南東部の島間フェリーと湾内輸送。米国・カナダの通報や水先条件は水域・船別。アンカレッジは大きな潮位差に注意。運航ダイヤの再現なし。',
  uk:'分離通航帯に沿って進み、横断する場合の船首方位は流れの方向にほぼ直角。CALDOVREP・VTS・水先条件は船別。潮汐は推定。',
  no:'冬の海氷・荒天、島間の浅瀬と狭水道に注意。冬季支援の可否は模擬判定。',
  me:'通常時の民間航路。ホルムズ海峡は入湾が北寄り、出湾が南寄り。フジャイラと、ソハールからサラーラにかけての各港は海峡の外。現況・通航可否は未確認。',
  cn:'長江河口・杭州湾・珠江河口は潮汐・浅瀬・交通集中に注意。VTSの通報、交通規制、水先は港別。交信・許可判定は未再現。',
  sa:'南米沿岸と河川。浚渫区間外の浅瀬、河川の水位差に注意。運河の入峡条件と河港ごとの水先・通報の照合は限定的。',
  af:'通常時の民間航路。港ごとに事前通報・水先・VTSを確認。バラスト水・排出の規制と現地の入港許可判定は未再現。'
};
const details={
 'jp-yokohama':'浦賀水道の北航側から中ノ瀬の西を経て、横浜航路から大さん橋へ向かう模擬経路。港の管制・進路信号は未再現、水深未確認。',
 'jp-yokohama-back':'大さん橋から横浜航路を出て、中ノ瀬の西から浦賀水道の南航側へ入る模擬経路。港の管制・進路信号は未再現、水深未確認。',
 'jp-muroran':'標準航路なし・港内自由航行（推定）。白鳥大橋の下を通って入江地区へ。航路水深・白鳥大橋の橋下余裕は未確認。',
 'jp-tomakomai':'標準航路なし・港内自由航行（推定）。太平洋航路の西港区。信号管制は未再現。水深未確認。',
 'jp-tomakomai-east':'標準航路なし・港内自由航行（推定）。東港区の防波堤開口から周文ふ頭へ。水深未確認。',
 'jp-muroran-aomori':'室蘭入江地区から白鳥大橋・津軽海峡を経て青森を結ぶ模擬航路。航跡・入出港位置は推定。航路水深・白鳥大橋の橋下余裕は未確認。',
 'jp-west-hachinohe':'太平洋側・苫小牧西港発着。西港区の信号管制は未再現。航跡は推定。水深未確認。',
 'jp-west-sendai':'太平洋側・苫小牧西港発着。西港区の信号管制は未再現。航跡は推定。水深未確認。',
 'jp-west-oarai':'太平洋側・苫小牧西港発着。西港区の信号管制は未再現。航跡は推定。水深未確認。',
 'jp-west-nagoya':'苫小牧西港・名古屋は仙台経由。西港区の信号管制は未再現。仙台では自動係留せず折り返します。航跡は推定。水深未確認。',
 'jp-east-akita':'日本海側・苫小牧東港の周文ふ頭発着。津軽海峡を経由。航跡と入出港位置は推定。水深未確認。',
 'jp-east-niigata':'苫小牧東港・日本海の寄港便。途中港は自動で係留せず折り返します。航跡は推定。水深未確認。',
 'jp-east-tsuruga':'日本海側・苫小牧東港の周文ふ頭発着。津軽海峡を経由。航跡と入出港位置は推定。水深未確認。',
 'jp-east-tsuruga-via':'苫小牧東港・日本海の寄港便。途中港は自動で係留せず折り返します。航跡は推定。水深未確認。',
 'jp-hokkaido':'標準航路なし・港内自由航行（推定）。石狩湾からフェリーふ頭、第３号ふ頭、運河の海側へ。運河の内部は対象外。',
 'jp-hidaka':'標準航路なし・自由航行（推定）。浦河と日高沿岸、えりも岬を越えて釧路の西港と東港へ。橋の手前まで。水深未確認。',
 'jp-ice':'標準航路なし・自由航行（推定）。網走から知床岬を回り羅臼まで。流氷・視界に注意。実際の可航域は未確認。',
 'jp-miura':'標準航路なし・港内自由航行（推定）。油壺と諸磯から三崎へ。大型船は沖合の別経路を選択。',
 'jp-misaki':'標準航路なし・港内自由航行（推定）。三崎から城ヶ島大橋の下を経て剱埼沖へ。橋の下の通過可否・水深は未確認。',
 'nw-alaska':'夏季の燃料・建材輸送。浅い沿岸では沖合停泊とはしけ荷役を想定。ノームの深水化は計画と区別。',
 'nw-nuuk':'ヌークからバフィン湾へ渡り、北西航路の起点へ接続。','nw-kugluktuk':'コロネーション湾の沿岸集落へ補給。',
 ak:'インサイド・パッセージからリン運河へ。複数区間をつないだフェリー航行。','ak-anchorage':'クック湾の大潮差。貨物・燃料の拠点へ。','ak-chain':'アリューシャン列島沿いに漁業・補給拠点ダッチハーバーへ。','ak-valdez':'プリンス・ウィリアム湾。対岸には原油積出基地。',
 uk:'英仏海峡の北東航。フェリー横断、サンデッティ浅瀬と分離帯に注意。','uk-west':'英国寄りの南西航。ドーバーの横断交通に注意。','uk-deep':'深喫水船用の深水航路を想定。サンデッティ浅瀬西側、航行可否は未確認。',
 'uk-thames':'サンク沖分離通航からテムズ川へ。浚渫水路・浅瀬・潮流。橋の手前で終了。','uk-bristol':'潮位差の大きいブリストル海峡。岸壁の高さと航路水深に注意。',
 'uk-solent':'ワイト島とソレント海峡。客船、コンテナ船、横断フェリーの模擬交通。','uk-wight':'ワイト島連絡船。横断時は本流の大型船に注意。',
 no:'ノルウェー沿岸の代表港。島間の狭水道と冬の嵐、夏の白夜・冬の極夜。','no-belt':'スカゲラクから大小ベルト海峡へ。船舶通報制度・橋下高に注意。','no-sound':'エーレスンドからカテガット・スカゲラク、オスロフィヨルドへ。',
 me:'通常時の原油積出し。ムサンダム半島沖で東航帯を通りオマーン湾へ。','me-in':'ホルムズ島・ララク島沖の西航帯。LNG船で湾内へ。','me-oman':'ムサンダムからオマーン湾・アラビア海沿い。沖合原油ブイ、LNG、工業港、積替港。','me-doraleh':'タジュラ湾で多目的港・コンテナ岸壁・石油桟橋を巡り、アデン湾へ。','me-red':'アデン湾から紅海へ。バブ・エル・マンデブの北航帯を想定。',
 'sa-amazon':'大西洋側からアマゾン川を遡上。水位と浅瀬は季節別の模擬値。','sa-plata':'ラプラタ川の浚渫水路を想定。両側に浅瀬。','sa-galapagos':'ガラパゴス海洋保護区。上陸・錨泊・航行に許可や区域制限。観賞用。',
 'sa-panama':'旧閘門側の地形と経路。水位操作は本編「パナマ運河」で体験できます。','sa-neo':'新閘門側の経路。旧閘門と区別。閘門操作なし。',
 'af-helena':'ジェームズ湾からルパート湾へ。ナポレオンは1815〜1821年に島に滞在。島の墓から1840年にフランスへ改葬。',
 'af-suez':'スエズ経由。地中海とジブラルタル海峡を経て北海へ。',
 af:'喜望峰経由。南アフリカ東岸のアガラス海流、南大西洋のうねりと南半球の冬の荒天に注意。',
 jp:'崎戸から佐世保湾の港内へ。立神と倉島の間を通る港内景観。','jp-hario':'西海橋のある針尾瀬戸は強潮流。小型船で大村湾方面へ。潮待ち・航行規制を再現しない自由航行。',
 'jp-tsushima':'厳原から比田勝、浅茅湾へ。対馬海峡の東西水道。分離通航の指定範囲は未確認。',
 'jp-lagoon':'美保湾側から境水道、中海、大橋川、宍道湖方面。水路幅・水深・桁下高未確認。小型船限定。',
 'jp-bay':'西大分から別府湾、日出、杵築、国東半島へ。','jp-oki':'境港から隠岐の島前・島後を回る模擬経路。'
};
const titles={
 'jp-tomakomai-east':'北海道・苫小牧東港',
 'jp-muroran-aomori':'北海道・津軽海峡',
 'jp-west-hachinohe':'北海道・八戸線',
 'jp-west-sendai':'北海道・仙台線',
 'jp-west-oarai':'北海道・大洗線',
 'jp-west-nagoya':'北海道・仙台経由',
 'jp-east-akita':'北海道・秋田線',
 'jp-east-niigata':'北海道・秋田経由',
 'jp-east-tsuruga':'北海道・直行',
 'jp-east-tsuruga-via':'北海道・秋田・新潟経由','jp-east-tsuruga-via-back':'北海道・新潟・秋田経由',
 'jp-muroran':'北海道・室蘭港',
 'jp-tomakomai':'北海道・苫小牧港',
 'jp-hokkaido':'北海道・小樽','jp-hidaka':'北海道・日高と釧路','jp-ice':'北海道・流氷','jp-miura':'三浦半島・西岸','jp-misaki':'三崎・城ヶ島',
  jp:'崎戸・佐世保湾',ak:'南東部フェリー','ak-valdez':'プリンス・ウィリアム湾','ak-chain':'アリューシャン列島',uk:'英仏海峡・北東航','uk-west':'英仏海峡・南西航','uk-deep':'ドーバー・深水航路','uk-thames':'テムズ川・ロンドン','uk-solent':'ソレント海峡','uk-east':'東海岸・フォース湾','uk-irish':'アイリッシュ海','uk-clyde':'クライド湾・スコットランド西岸','uk-isles':'オークニー・シェットランド','uk-bristol':'ブリストル海峡',no:'ノルウェー沿岸','no-sound':'エーレスンド海峡','no-bothnia':'ボスニア湾','no-belt':'デンマーク諸海峡',
 me:'ホルムズ海峡・出航','me-in':'ホルムズ海峡・入航','me-gulf':'ペルシャ湾','me-doraleh':'ドラレ・タジュラ湾','me-red':'紅海・アデン湾',cn:'黄海・東シナ海','cn-south':'華南・珠江河口',sa:'ブラジル東岸','sa-panama':'パナマ運河・旧閘門','sa-neo':'パナマ運河・新閘門','sa-west':'太平洋岸','sa-galapagos':'ガラパゴス','sa-magellan':'マゼラン海峡','sa-beagle':'ビーグル水道','sa-amazon':'アマゾン川',af:'喜望峰経由','af-suez':'スエズ経由','af-south':'南部アフリカ','af-east':'東アフリカ','af-west':'西アフリカ','af-north':'地中海・北アフリカ','af-islands':'インド洋の島々','af-atlantic':'大西洋の島々','af-helena':'セントヘレナ島','nw-alaska':'アラスカ北岸補給','jp-tempo':'天保山・安治川','jp-oki':'隠岐航路','jp-bay':'別府湾','jp-lagoon':'境水道・中海','jp-tsushima':'対馬一周'
};

// Only symmetric pairs belong here. Both Yokohama directions have explicit tracks.
const whole=new Set([
 'jp-tomakomai-east','jp-muroran-aomori','jp-west-hachinohe','jp-west-sendai','jp-west-oarai','jp-west-nagoya','jp-east-akita','jp-east-niigata','jp-east-tsuruga','jp-east-tsuruga-via',
 'jp-tomakomai','jp-muroran','jp-kobe','jp-hakata','jp-ice','jp-hidaka','jp-hokkaido','jp-yard','ak-valdez','ak-cordova','uk-calais','uk-dunkirk','uk-wight','jp-beppu','jp-oita','jp-shibushi','jp-oki']);
const anchors=/レッドドッグ|ウェインライト|プルドー湾|カクトヴィク|ウトキアグヴィク|コツェビュー|クグルクトゥク|ミナ・アル・ファハル|バスラ沖/;
const sea=/洋$|ロフォーテン諸島$|港外$|灘$|北口$|南口$|航路$|瀬戸$|沖$|方面|海峡|水道$|海$|湾$|海流|河口|水路|半島|東航|出航|入航|浅瀬|海峡|ナローズ|フィヨルド$|ベル[ト]$|ノールカップ|スカゲラク|カテガット|喜望峰|岬$|タワー|クレブラ|閘門|ガトゥン湖|ハンバー|海$|ナイル川|ラプラタ川|アマゾン川|中海|デルタ|三角州|島々|九十九島|弓ヶ浜|安治川|浚渫/;
const industry=/ホーマー|ドゥクム|ソハール|アンカレッジ|ティーズ|イミンガム|グランジマウス|ミルフォード|キルケネス|ハンメル|釧路・西港|前畑|ングクラ|バルク|サルダーニャ|リチャーズ|レッキ|アパパ|サラテ/;
function kindOf(name,id){
  if(anchors.test(name))return /ミナ・アル|バスラ沖/.test(name)?'loop':'barge';
  if(name.includes('LNG'))return 'lng';
  if(/原油|石油|ラス・タヌラ|サロム・ヴォー|フジャイラ|ヤンブー|ジュバイル|アッサブ|ボニー|バルディーズ/.test(name))return 'crude';
  if(/コンテナ|ドバイ|ジェベル|サラーラ|ジェッダ|サントス|フェリク|ロンドン・ゲート|シンガポール|ポートサイド|タンジェ|ダーバン|コロン|バルボア|大連|天津|青島|上海|洋山|寧波|厦門|香港|塩田|蛇口|南沙/.test(name))return 'container';
  if(/三崎|油壺|諸磯|城ヶ島|釧路・東港|浦河|羅臼|網走|カウズ|シトカ|フィッシュボーン|魚市場|ダッチ|ピーターヘッド|タリン漁港|七類/.test(name))return 'fishing';
  if(/第３号|大さん橋|中央ふ頭|第四突堤|サウサンプトン|ジュノー|天保山|浦頭|ガイランゲル|ジェームズタウン|カナリア|グリニッジ/.test(name))return 'cruise';
  if(industry.test(name))return 'cargo';
  if(/ラングル|ベロー|パナマ|マルメ|針尾|崎戸|立神|倉島|日出|杵築|米子|ロゼッタ|スール|ボマ|マナウス|ノーム/.test(name))return 'small';
  return /^(jp|ak|uk|no)/.test(id)?'ferry':'cargo';
}
function shipFor(id){
  if(/^jp-(hidaka|ice|misaki|miura)/.test(id))return 'tuna';
  if(/^jp-(kobe|yokohama|hakata)/.test(id))return 'cruise230';
  if(/^nw/.test(id))return id==='nw-alaska'?'supply':'research';
  if(/^me/.test(id))return id==='me-in'?'lng':id==='me'?'vlcc':id==='me-gulf'?'suezmax':'product';
  if(/jp-(hario|lagoon|fish|yard)|af-(nile|niger)|uk-thames/.test(id))return 'pleasure';
  if(/jp-(bay|bulk)|sa-amazon|af-congo|jp$/.test(id))return 'research';
  if(/uk-deep|^cn|^af$/.test(id))return 'container';
  if(/no-(geiranger|lyse|sogne|hardanger)|sa-(magellan|beagle|galapagos)/.test(id))return 'cruise';
  return /^(ak|uk|no|jp)/.test(id)?'ferry':'cargo';
}
export function addCoasts(routes,ports,notes){
  Object.assign(notes,rules);
  notes.nw='集落補給・資源輸送・調査・探検クルーズが中心で通過貨物は少数。浅い海峡、未測量・旧測量、海氷の年変動に注意。港と救難拠点は限られます。';
  rules.nw=notes.nw;
  const nw=routes.find(r=>r.id==='nw');
  const b=nw.points.findIndex(p=>p[2]==='バフィン湾');
  nw.points.push(...paths['nw-nome'].slice(1));
  nw.name+=' → ノーム';nw.note=notes.nw+' ノームの深水化は計画と区別。';
  for(const [id,source] of Object.entries(paths)){
    const region=id.slice(0,2),points=source.map(p=>p.slice());
    if(id==='nw-nuuk')points.push(...nw.points.slice(0,b).reverse());
    const from=points[0][2],to=points.at(-1)[2];
    const title=key=>titles[key]?titles[key]+'　':'';
    const note=details[id]??(id.startsWith('no-baltic')?'多島海のフェリーを想定。現行ダイヤや運航の有無は未確認。':
      /sa-magellan|sa-beagle/.test(id)?'鑑賞・自由航行。水先・通航条件未確認。':
      /af-(nile|congo|niger)/.test(id)?'河口の浅瀬と水位は季節別の推定。':rules[region]);
    for(const [lon,lat,name] of points){
      if(!name||sea.test(name)&&!anchors.test(name)&&!['上海','サルダーニャ湾','立神沖','スカパ・フロー','浅茅湾'].includes(name))continue;
      if(ports.some(p=>p.region===region&&p.name===name))continue;
      const kind=kindOf(name,id);
      const info=name==='ノーム'?'浅い港。深水港化は将来計画。':kind==='barge'?'沖合停泊・はしけ荷役想定。':
        name==='アンカレッジ'?'大きな潮位差。貨物・燃料。':name==='ダッチハーバー'?'漁業・補給とベーリング海方面の拠点。':name==='新若浜・コンテナ'?'国際コンテナ岸壁。':'';
      ports.push({region,name,lon,lat,kind,coastal:true,key:id+'-'+name,note:info+'港湾配置は推定・可航水深未確認'});
    }
    const sets=whole.has(id)||id.startsWith('no-baltic')?[false,true]:[false];
    for(const back of sets)routes.push({region,id:id+(back?'-back':''),name:title(back&&titles[id+'-back']?id+'-back':id)+(back?to+' → '+from:from+' → '+to),note,
      points:back?[...points].reverse():points,defaultShip:shipFor(id),coastal:true,localOnly:note.startsWith('標準航路なし')});
  }
  const ferry=routes.find(r=>r.id==='is-ferry');
  routes.push({...ferry,region:'no',id:'no-faroe',name:'フェロー諸島　ヒアツハルス → セイジスフィヨルズル',defaultShip:'ferry'});
  for(const p of ports.filter(p=>p.region==='is'&&/ヒアツハルス|トールスハウン|セイジス/.test(p.name)))ports.push({...p,region:'no',key:'no-'+p.name,coastal:true});
}
