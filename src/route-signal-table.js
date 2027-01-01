// 海上交通安全法施行規則 6条・別表第二 (numbered by the official table).
// https://laws.e-gov.go.jp/law/348M50000800009
// Symbols in a hoist follow the halyard from top to bottom. 1 and 2 are
// substitute pennants, never numerical pennants. Whistle groups on different
// legs of a passage are separate actions, not one concatenated sequence.
const R='--.-', L='--..-', X='----', S='---.', P='---..';
export const overtakingSignals={starboard:'-.',port:'-..'}; // 施行規則5条
export const signalAreas={
  nahaPort:['那覇港','Naha Port'],
  chibaPort:['千葉港','Chiba Port'],
  tokyoPort:['京浜港・東京区','Keihin / Tokyo'],
  kawasakiPort:['京浜港・川崎区','Keihin / Kawasaki'],
  yokohamaPort:['京浜港・横浜区','Keihin / Yokohama'],
  tokyo:['浦賀・中ノ瀬','Uraga / Nakanose'],
  irago:['伊良湖','Irago'],
  akashi:['明石','Akashi'],
  bisan:['備讃・宇高・水島','Bisan / Uko / Mizushima'],
  kurushima:['来島','Kurushima'],
  mizushima:['水島港','Mizushima Port'],
  kanmon:['関門港','Kanmon Port']
};
export const routeSignalTable=[];
function add(area,first,rows){
  for(const [flags,ja,en,...sounds] of rows){
    const id=typeof first==='number'?String(first++):first+'-'+flags;
    routeSignalTable.push({area,id,flags,ja,en,sounds});
  }
}
add('tokyo',1,[
  ['1NS','浦賀→中ノ瀬東側→木更津','Uraga → Nakanose side → Kisarazu',R],
  ['2NS','浦賀→中ノ瀬北口→東側延長線','Uraga → Nakanose N → E line',R,S],
  ['2NP','浦賀→中ノ瀬北口→西端340°線','Uraga → Nakanose N → 340° line',R,P],
  ['2N','浦賀→中ノ瀬北口（その他）','Uraga → Nakanose N (other)',R],
  ['1P','浦賀→横須賀','Uraga → Yokosuka',L],
  ['1NS','横須賀→浦賀横断→中ノ瀬東側→木更津','Yokosuka → Nakanose side → Kisarazu',X,R],
  ['2NS','横須賀→浦賀横断→中ノ瀬北口→東側延長線','Yokosuka → Nakanose N → E line',X,S],
  ['2NP','横須賀→浦賀横断→中ノ瀬北口→西端340°線','Yokosuka → Nakanose N → 340° line',X,P],
  ['2N','横須賀→浦賀横断→中ノ瀬北口（その他）','Yokosuka → Nakanose N (other)',X],
  ['2P','浦賀北口→西端から京浜港までの北向線','Uraga N → west end line to Keihin',P]
]);
add('irago',11,[
  ['2S','北西航→北東側延長線','NW → NE extension',S],
  ['2S','南東航→南西側延長線','SE → SW extension',S],
  ['2P','南東航→北東側延長線','SE → NE extension',P]
]);
add('akashi',14,[
  ['2S','東航→南側延長線','Eastbound → S extension',S],
  ['2S','西航→北端250°線','Westbound → 250° line',S],
  ['1C','明石→横断→岩屋','Akashi → Iwaya',X],
  ['1C','岩屋→横断→明石','Iwaya → Akashi',X]
]);
// 備讃瀬戸海上交通センター 手引き「行先信号」東部・西部
// https://www6.kaiho.mlit.go.jp/bisan/info/tab/tebik_pdf/tebiki_j202202_3_sinro.pdf
add('bisan',18,[
  ['1P','備讃東を西航→高松','Bisan E westbound → Takamatsu',L],
  ['1P','高松→備讃東を西航','Takamatsu → Bisan E westbound',L],
  ['1S','備讃東を西航→宇高東を北航','Bisan E westbound → Uko E northbound',R],
  ['1P','備讃東を東航→宇高東を北航','Bisan E eastbound → Uko E northbound',L],
  ['1P','宇高西→備讃東を東航','Uko W → Bisan E eastbound',L],
  ['1S','宇高西→備讃東を西航','Uko W → Bisan E westbound',R],
  ['1S','備讃東を東航→宇高西を南航','Bisan E eastbound → Uko W southbound',R],
  ['1P','備讃東を西航→坂出','Bisan E westbound → Sakaide',L],
  ['1C','坂出→備讃東を西航','Sakaide → Bisan E westbound',X],
  ['2P','備讃東を西航→バンノ州泊地','Bisan E westbound → Bannosu',P],
  ['1C','坂出・バンノ州→備讃北','Sakaide / Bannosu → Bisan N',X],
  ['1CS','坂出・バンノ州→備讃北→水島を北航','Sakaide / Bannosu → Bisan N → Mizushima N',X,R],
  ['1S','備讃南→坂出・バンノ州','Bisan S → Sakaide / Bannosu',R],
  ['1S','備讃東→備讃北→水島を北航','Bisan E → Bisan N → Mizushima northbound',R],
  ['1S','水島を南航→備讃北を西航','Mizushima southbound → Bisan N westbound',R],
  ['1P','備讃北→水島を南航','Bisan N → Mizushima southbound',L],
  ['1P','備讃南→水島','Bisan S → Mizushima',L],
  ['1P','水島→備讃南を東航','Mizushima → Bisan S eastbound',L],
  ['1P','水島を北航→上濃地島・六口島間','Mizushima northbound → Kaminochi / Mukuchi',L],
  ['1P','水島を南航→西ノ埼・櫃石島間','Mizushima southbound → Nishinosaki / Hitsuishi',L],
  ['1C','西ノ埼・櫃石島間→水島横断→上濃地島・六口島間','Cross Mizushima to Kaminochi / Mukuchi',X],
  ['1C','上濃地島・六口島間→水島横断→西ノ埼・櫃石島間','Cross Mizushima to Nishinosaki / Hitsuishi',X]
]);
add('kurushima',40,[
  ['1C','中水道→今治方面','Naka Suido → Imabari',X],
  ['1C','今治方面→中水道','Imabari → Naka Suido',X],
  ['1C','東水道→来島横断→今治方面','Higashi Suido → Imabari',X],
  ['1C','今治方面→来島横断→東水道','Imabari → Higashi Suido',X]
]);
// 港則法施行規則11条2項・港長公示 (daytime only).
// https://www.kaiho.mlit.go.jp/safety/safety-navigation/items/260601_port-law_11-2.pdf pp.13–15.
// Short location keys for identifying the berth groups; see original for limits.
add('mizushima','M',[
  ['1M','上水島以東から出港','Outbound E of Kamimizushima'],
  ['1T','上水島以西から出港','Outbound W of Kamimizushima'],
  ['2A','西公共物揚場～製油所A工場岸壁','West public landing – refinery A'],
  ['2B','東公共物揚場～製油所B工場桟橋など','East public landing – refinery B, etc.'],
  ['2C','C7桟橋～セメント桟橋','C7 – cement pier'],
  ['2D','倉敷A岸壁～コークス積出桟橋','Kurashiki A – coke pier'],
  ['2TH','高梁川水路・乙島','Takahashi channel / Otoshima'],
  ['2TS','玉島（乙島を除く）','Tamashima except Otoshima'],
  ['2FM','水島南側 A～E錨地','Southern anchorages A–E'],
  ['2FT','玉島人工島南側 F～S錨地','Tamashima anchorages F–S']
]);
add('kanmon','K',[
  ['1E','東口から出港','Depart E entrance'],
  ['1WM','西口・六連島東方から出港','Depart W via east of Mutsure'],
  ['1WS','西口・馬島西方→白州・白島南方','Depart W via south of Shirashima'],
  ['1WA','西口・馬島西方→藍島東方','Depart W via east of Ainoshima'],
  ['2T','田野浦（太刀浦指定岸壁等を除く）','Tanoura except designated Tachiura berths'],
  ['2UW','太刀浦岸壁 1～6','Tachiura 1–6'],
  ['2U','太刀浦岸壁 7～8','Tachiura 7–8'],
  ['2US','太刀浦岸壁 9～29','Tachiura 9–29'],
  ['2UE','太刀浦岸壁 30～42・1号物揚場','Tachiura 30–42 / landing 1'],
  ['2M','門司区','Moji'],
  ['2S','下関区','Shimonoseki'],
  ['2N','西山区（福浦湾を除く）','Nishiyama except Fukuura'],
  ['2NF','福浦湾','Fukuura'],
  ['2KA','高浜船だまりなど','Takahama etc.'],
  ['2KS','砂津・紫川泊地','Sunatsu / Murasaki'],
  ['2KH','日明・日明北泊地','Hiagari / Hiagari N'],
  ['2R','小倉区の指定油槽所B桟橋～堺川方面','Kokura oil pier B – Sakaigawa area'],
  ['2RS','セメント桟橋・若松区一部','Cement piers / part of Wakamatsu'],
  ['2YO','若松1区・堀川公共岸壁など','Wakamatsu 1 / Horikawa quay etc.'],
  ['2YR','若松1区・硫酸1号桟橋方面','Wakamatsu 1 / acid pier 1 area'],
  ['2YK','若松1区・二島岸壁など','Wakamatsu 1 / Futajima etc.'],
  ['2YD','若松1区・黒崎公共岸壁など','Wakamatsu 1 / Kurosaki etc.'],
  ['2YB','若松1区・妙見岸壁など','Wakamatsu 1 / Myoken etc.'],
  ['2Y','若松2区・八幡泊地（指定岸壁を除く）','Wakamatsu 2 / Yawata except designated quay'],
  ['2YE','若松2区・八幡泊地指定岸壁','Wakamatsu 2 / Yawata designated quay'],
  ['2YW','若松2区岬ノ山・3区','Wakamatsu 2 Misakinoyama / 3'],
  ['2YN','若松4区・戸畑商港岸壁など','Wakamatsu 4 / Tobata etc.'],
  ['2YX','若松4区・油脂工場岸壁など','Wakamatsu 4 / oil mill etc.'],
  ['2YH','若松4区安瀬南第1泊地・5区響灘南岸壁など','Wakamatsu 4 Anse S1 / 5 Hibikinada S etc.'],
  ['2Z','若松5区・製鉄戸畑泊地など','Wakamatsu 5 / steel works basin etc.'],
  ['2A','若松6区・安瀬泊地','Wakamatsu 6 / Anse'],
  ['2JB','六連油槽所','Mutsure oil depot'],
  ['2JC','新港ふ頭多目的国際ターミナル','Shinko multipurpose terminal'],
  ['2C','長府区','Chofu']
]);
// 海上保安庁 進路信号表 6・7 (pp.6–9). Short destination labels for practice.
add('chibaPort','CHB',[
  ['2D','第1区・中央〜出洲線以北','Chuo–Dezu line N'],
  ['2C','中央ふ頭南','Chuo S'],
  ['2S','第3区・中央ふ頭南を除く','Section 3 except Chuo S'],
  ['2FS','船橋中央ふ頭南・北E〜M','Funabashi Chuo S / N E–M'],
  ['2FN','葛南・船橋中央〜日の出線以西','Katsunan W of Hinode line'],
  ['2IW','塩浜西側指定岸壁','Shiohama W sector'],
  ['2IE','塩浜東側指定岸壁','Shiohama E sector']
]);
add('tokyoPort','TYO',[
  ['2L','15号地西・北','Area 15 W / N'],
  ['2M','辰巳・建材・木材泊地ほか','Tatsumi / materials & timber'],
  ['2V','10号地その2・お台場ライナー','10-2 / Odaiba Liner'],
  ['2H','晴海〜芝浦線以北','N of Harumi–Shibaura'],
  ['2T','晴海〜豊洲線以東','E of Harumi–Toyosu'],
  ['2A','有明・台場官庁船桟橋','Ariake / Daiba govt pier'],
  ['2S','品川ふ頭','Shinagawa'],
  ['2R','青海コンテナ・国際クルーズ','Aomi / cruise terminal'],
  ['2O','大井コンテナ・水産・食品ほか','Oi terminals'],
  ['2C','中央防波堤内側','Inner Breakwater'],
  ['2CW','中央防波堤外側西','Outer Breakwater W']
]);
const canal=[
  ['1E','京浜運河東口へ通過・出航','Keihin Canal · E exit'],
  ['1W','京浜運河西口へ通過・出航','Keihin Canal · W exit']
];
add('kawasakiPort','KWS',[
  ...canal,
  ['2SU','境運河','Sakai Canal'],
  ['2TU','田辺運河','Tanabe Canal'],
  ['2IU','池上運河','Ikegami Canal'],
  ['2SG','塩浜運河','Shiohama Canal'],
  ['2DU','大師運河','Daishi Canal'],
  ['2OK','大川町南','Okawa S'],
  ['2OT','扇町南','Ogi S'],
  ['2ME','水江町南','Mizue S'],
  ['2TD','千鳥町南','Chidori S'],
  ['2US','浮島町運河側','Ukishima · canal side'],
  ['2HO','東扇島運河側','Higashi-Ogishima · canal side'],
  ['2OG','第1区・扇島北','Ogishima N · section 1']
]);
add('yokohamaPort','YOK',[
  ...canal,
  ['2HM','本牧防波堤灯台307度線以南','Honmoku · S of 307° line'],
  ['2Y','東水堤100度30分線以南','S of east mole 100°30′ line'],
  ['2OS','東水堤〜北水堤線以西','W of east–north mole line'],
  ['2D','北水堤〜大黒船だまり線以北','N of north mole–Daikoku basin'],
  ['2DS','大黒・北水堤〜西灯台線以北','Daikoku S'],
  ['2DE','大黒・東灯台〜ふ頭北東端線以西','Daikoku E'],
  ['2DN','第3区・大黒〜末広線以西','Daikoku N'],
  ['2SH','第4区・末広町','Suehiro · section 4'],
  ['2K','第3区・製鉄所岸壁','Steelworks · section 3'],
  ['2AZ','安善町2丁目南','Anzen S'],
  ['2ON','第4区・扇島北','Ogishima N · section 4'],
  ['2AU','旭運河','Asahi Canal'],
  ['2SU','境運河','Sakai Canal']
]);
add('nahaPort','NAH',[
  ['2N','那覇ふ頭・那覇軍港','Naha wharf / naval port'],
  ['2S','新港ふ頭','Shinko wharf'],
  ['2T','泊ふ頭','Tomari wharf'],
  ['2U','浦添ふ頭','Urasoe wharf']
]);
export const signalById=new Map(routeSignalTable.map(s=>[s.id,s]));

