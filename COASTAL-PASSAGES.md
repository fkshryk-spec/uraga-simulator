# 沿岸航路と港の資料

> **対象**　瀬戸内海・西日本・離島 ／ 沿岸航路と港の資料
>
> **状態**　調査中　寄港地・航程・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　寄港地・航程・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

2026年12月30日確認。本編は浦賀水道・東京湾です。**実航海には使用できません。** 画面の参考線、接岸アシスト、岸壁延長から出す船種候補はシミュレーター内の目安です。通航許可、最新の測深、余裕水深、荷役の可否を示しません。

## 出航・入港

[地図とセーブ](DEPARTURE-ATLAS.md)から国内・国外を切り替え、港名を入力します。船種、長さ、経路の有無を絞れます。港のカードは航路・岸壁長・設備の推定条件を併用します。周辺を航行する場合は同じ海域の航路カードで出発できます。港の30 km以内では接岸補助の対象を探索します。停止と接近に必要な模擬水面が取れない場合は手動で位置を変えてください。

- [経由点](scripts/coastal-waypoints.json)と[模擬経路の計算](scripts/coastal-passages.py)。[地形資料と利用条件](NORTH-LAND.md)に基づくGSHHGと海陸の標高を使用。経路中心線の陸地交差を試験します。[水路の補正](scripts/coastal-channels.json)は粗い地形で消える水路を描いた推定で、運河の実際の閘門制御は含みません。
- 国土交通省 [国土数値情報・行政区域データ 2025年](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html) を加工。[抽出](scripts/jp-water.py)で三浦、小樽、浦河、釧路、網走、羅臼、佐世保、志布志、隠岐、別府、大阪、神戸の行政界を結合し沿岸の輪郭を近似しました。行政界と実際の汀線・岸壁線は一致しない場合があります。
- [Blender制作](scripts/coastal_models.py)の市場、車両ランプ、サイロ、造船所設備、橋等と[港湾部品](scripts/atlantic_models.py)を組み合わせています。[地点ごとの配列](src/atlantic-plans.js)は湾岸・キューバ等で明示指定し、他の港では用途、位置、模擬延長によって共通部品を選択します。各棟の位置と形・色・数量は推定です。海岸線に沿う地形、天候、水面、動く索と航跡はThree.jsで生成します。
- [接岸計算](src/gulf-berth.js)の水面は海陸マスクによる水平距離で、水深ではありません。回頭中の船首尾、他船、波・潮位、橋下高などの実航行条件を全面的には判定しません。

## 国内の確認範囲

[港則法](https://laws.e-gov.go.jp/law/323AC0000000174)と[海上保安庁の海上交通法令](https://www.kaiho.mlit.go.jp/safety/cat/2hourei.html)を参照。法定航路と画面の参考線は区別してください。国内すべての港に浦賀水道の通航側や速力制限を適用していません。各港の当日の管制信号、工事・閉鎖、特定船別の水先、排出規制、岸壁別の使用許可は未確認です。従来の[国内6港](JAPAN-PORTS.md)も参照してください。

|場所|資料で確認した範囲とモデルの制約|
|---|---|
|小樽|[北海道開発局の第3号ふ頭資料](https://www.hkd.mlit.go.jp/ky/jg/gijyutu/dcmh0u0000001hvo-att/dcmh0u0000001i7e.pdf)の延長362 m、水深10 mを参照。フェリーは別の模擬岸壁。運河は沖からの景観です。|
|浦河・釧路・網走・羅臼|[浦河町](https://www.town.urakawa.hokkaido.jp/gyosei/business/?content=59)で水産と貨物の用途を確認。[釧路市の立入制限](https://www.city.kushiro.lg.jp/sangyou/umisora/1006541/1006542/1006546.html)は実際の区域への立入りを許可するものではありません。[海霧・流氷の表示](HOKKAIDO-WEATHER.md)。日高の山並みと街、河口の外観は近似です。|
|三崎・城ヶ島・油壺・諸磯|[県の大橋資料](https://www.pref.kanagawa.jp/docs/pj3/2022/16.html)と[市の市場案内](https://www.city.miura.kanagawa.jp/shigoto_sangyo_machizukuri/sangyoshinko/5/1/4441.html)を参照。小型船向け。剱埼灯台は既存標識表を使用。城ヶ島、日和山、襟裳岬、釧路埼、高後埼、美保関の目印は位置や灯質を含め推定。|
|佐世保・九十九島・針尾瀬戸|[佐世保海上保安部の公示](https://www.kaiho.mlit.go.jp/07kanku/sasebo/kouchoukouji.html)、[佐世保市の公開資料](https://www.city.sasebo.lg.jp/kichisei/documents/r6kichidokuhon.pdf)。崎辺・倉島・立神は沖から見える一般化した外観。現在の在港船、非公開施設は再現しません。|
|別府湾・大分・志布志|[大分海上保安部の入出港届](https://www.kaiho.mlit.go.jp/07kanku/oita/guide/komu/youryou01.htm)、[鹿児島県の新若浜地区資料](https://www.pref.kagoshima.jp/aa02/chiji/kaiken/r03/documents/96370_20220121191452-1.pdf)を参照。旅客岸壁、コンテナ、バルクの用途を分け、個別の入出港手続は省略。|
|鳥取・境港・隠岐・対馬|地形と港の代表点に基づく模擬経路です。中海、宍道湖方面の水路や浅茅湾の詳細な水深、定期便の全寄港順は未確認。[壱岐・対馬の既存資料](IKI-PORTS.md)。|
|大阪・神戸|[大阪湾の資料](OSAKA-BAY.md)を参照。景観の施設名に関わらず、現在の配置や操業を示しません。|

## クルーズ船230 m級

[建造者の公表要目](https://www.meyerwerft.de/en/press/press_detail/cruise_ship_asuka_iii_before_ems_passage.jsp)の全長230 m、幅29.8 mと、[船舶概要](https://www.asukacruise.co.jp/asuka3)の最高20ノットを参照。船体・バルコニー・救命艇は汎用意匠。喫水、風圧、ポッド応答、船位保持の制御は推定です。[船位保持試験](test/cruise230.test.mjs)では横流れ0.10 m/sと潮流の東西成分0.05 m/s・南北成分0.02 m/sの組み合わせで左右各360秒を計算しています。実船の公試性能ではありません。

## 海外の資料と未確認点

[北極・アラスカ](ARCTIC-SUPPLY.md) ／ [英国](BRITAIN.md) ／ [北欧](NORDIC.md) ／ [中国・中南米](ASIA-SOUTH.md) ／ [中東・ドラレ](MIDEAST.md) ／ [アフリカ](AFRICA.md) ／ [景観](SUPPLY-LANDMARKS.md) ／ [大西洋側の港](ATLANTIC-PORTS.md) ／ [米国湾岸](GULF-BERTHS.md) ／ [硬翼帆](WIND-LNG.md) ／ [オーロラ](AURORA.md) ／ [南極](POLAR.md)

## 北海道発着の港内練習と道外航路（2026年12月31日確認）

[室蘭](MURORAN.md)の入江、[苫小牧](TOMAKOMAI.md)の西港と東港から、[道外へ向かう9航路](HOKKAIDO-FERRIES.md)を往復できます。[接岸練習と資料上の限界](HOKKAIDO-PORTS.md)を確認してください。実航海には使えません。

## 横浜と津軽海峡の経路照合（2027年1月2日）

- 横浜・大さん橋と浦賀水道北口の間は、往路・復路を別々の折れ線で作成。横浜航路の出入口、中ノ瀬西方の通航分離と浦賀水道航路の向きを照合した。北口の名称は通過する入口を示す。模擬区間は北口より南の航路内まで続く。大さん橋側は船席を確定したものではない。横浜へ向かう場合の進路信号をそのまま出航側に転用しない。遠洋モードでの信号・管制や他船の同時通航の再現は未確認。
  [東京湾海上交通センター利用の手引き（2025年7月、別図2ほか）](https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/20250701_tokyowantebiki_jp.pdf#page=33) ／ [第三管区水路通報（2016年43号、灯標の位置の参考）](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2016/pdffile/201643.pdf#page=11)
- 津軽海峡は大間埼灯台の真西で、北航と南航の基準点の差を約3.1海里として経路を推定。全区間の間隔や実際の船の航跡を示すものではない。港口への接続と中間の折れ線は推定。
  [津軽海峡フェリー 運航基準（2025年8月、別表3-1・別表5）](https://www.tsugarukaikyo.co.jp/cms/wp-content/uploads/unkoukizyun_20250808.pdf#page=11) ／ [青森海上保安部 大間埼灯台](https://www.kaiho.mlit.go.jp/02kanku/aomori/main_menu/toudai_ibento/ooma/ooma.html)
- 国内外の遠洋経路は同梱した陸地との交差を、各経路の標準船の半幅を加えて検算した。船幅を考慮した直線区間と折れ点の検査のみ。海図水深、旋回時の船首尾、全船型の余裕、航行規則への適合を保証しない。参照した図・写真は収録していない。実航海には使用不可。
