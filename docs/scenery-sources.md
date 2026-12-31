# 景観の出典と収録範囲

> **対象**　地形・建物・設備・資料 ／ 景観の出典と収録範囲
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[港の基本情報・座標と出典一覧](harbour-guide.md) ／ [建物位置の照合例](harbour-footprints.md) ／ [海岸線と標高の照合例](harbour-terrain-check.md)

港や海峡の名前でこのページを検索すると、使用した地理データまでたどれます。地形・建物には省略、年代の違い、推定を含みます。**実航海、測深、入港・接岸の可否の判断には使えません。**

- 今回変更した場所と描画方法は [東京湾](scenery-tokyo.md)・[ハバナ港](scenery-havana.md)・[各地の共通処理](scenery-general.md) に記載しています。
- [国内の海域](#国内の海域) ／ [海外の海域](#海外の海域) ／ [観賞と世界航行](#観賞と世界航行) ／ [資料の利用条件](#資料の利用条件) ／ [今回取り込んでいない資料](#今回取り込んでいない資料)
- [全体のクレジット](../CREDITS.md)と併せてお読みください。独自のプログラムコードのMITライセンスは地理データには適用されません。地図アプリの画面や第三者の地図画像を切り取って地表に貼る処理はありません。

## 位置と精度の読み方

| 表示するもの | 位置や形の決め方 | 確認できないこと |
|---|---|---|
| 岸線・陸地 | OSMの海岸線・水域や国土数値情報の外周を閉じ、頂点を減らして陸地を構成。広域航行では別の小縮尺データも併用 | 細い突堤や係留設備の現況、潮位ごとの水際 |
| 建物 | PLATEAUや地理院、OSMの外形を抽出。区域によっては外形を回転した長方形に簡略化。高さがない場合は階数・面積などから推定 | 窓、塗装、屋根の細部、現況の棟数・用途 |
| 港湾設備 | 登録された地物や資料で確認できる施設は個別に配置。共通の描画処理では産業用地、岸線の向き、周辺の空きから設備を模擬 | 個々のクレーン・荷役設備の実在、正確な寸法・向き、稼働状況 |
| 港名・参考線 | 港名は地区の代表点。参考線には水域の形から設定した線や資料の座標を補間した線を含む | 港名の位置が乗船地点・着岸点であること、実際の航行許可や指定経路 |

**座標を調べるとき**　各海域のJSONで `bounds` は収録枠の西端・南端・東端・北端（十進度）、`ports` の `lon` は経度、`lat` は緯度です。各地点の出所は `credits`・`source` や個別資料まで遡れる範囲に限られます。OSMの地物IDや測量精度を全件保存しているわけではありません。

東京湾の[基準点](../data/area.json)は東経139.75°、北緯35.25°。経度1°を91,000 m、緯度1°を111,000 mとして東向きにX、南向きにZが増える平面に変換します。その他は[海域別の基準点](../src/world.js)、[各港の設定](../src/ports.js)、[外洋の座標変換](../src/offshore.js)を確認してください。[画面上の座標](../src/coordinates.js)には海域を分離するための平行移動量が含まれます。これらの基準点や収録枠から、個別の岸壁・建物の位置を決めることはできません。

**個別の位置を確かめる例**　横浜ベイブリッジは[橋の座標表](../src/bay-landmarks-data.js)に東経139.674069°、北緯35.454699°と登録しています。これは[地理院の道路中心線・注記・空中写真で照合した景観上の代表点](../TOKYO-BAY-LANDMARKS.md)です。橋長などは同資料に記した公表値、近くの[一般岸壁の小物の位置](../src/port-fittings.js)は模擬用の推定です。

### 一覧の凡例

[出航設定](../src/main.js)と[航程一覧](../src/western.js)を[読込先](../src/area-loader.js)に沿って集約しました。[東京湾口本編の各出発地点](../src/simulation.js)、船型違い、途中出発と復路は同じ地形を使うものをまとめています。航程一覧の121設定のうち、西日本の26設定は共通の岸線を使い、[国内外95設定](../src/world.js)は85ファイルに対応します。

- **岸線・標高**　「OSM・Mapzen」は海岸線や港湾水域にOpenStreetMap、陸の起伏にMapzen Terrain Tilesを使用。ほかの組み合わせは各表の説明を参照してください。
- **格子**　データに保存した標高の経度方向×緯度方向の標本数、または別々の標高区画数です。元の測量の解像度や精度は示しません。
- **建物**　各ファイルの `buildings` の要素数です。地上にある棟数や同時に描く数とは異なります。0は配列が空、—は該当項目がありません。別ファイルの建物、個別の目印、実行時に受信する外形は含めていません。
- **地表画像**　「EOX収録」はファイル内に広域画像 `ortho` あり。「随時」は通信できる場合に必要な場所を取得します。国内近景は地理院の写真が優先される範囲があり、海外や遠景ではEOXを使います。表示時に取得する画像から直接、建物を抽出する処理はありません。
- **追加水深**　[海図用の別ファイル](../data/chart-depth/README.md)がある場合のみリンクしました。「—」は同名の追加格子なし。東京湾・西日本の共通格子や他区域と共有する格子は別記します。

## 国内の海域

### 浦賀水道・東京湾口と東京湾奥

| 海域・出発設定 | 岸線・地形・建物の根拠 | 補足 |
|---|---|---|
| 浦賀水道北航・南航、E線往復、航路外・自由操船、行会い、フェリー横切り、VHF、高速船 | [東京湾口のOSM岸線](../data/coast.json)、[地形](../data/terrain.json)、[地理院写真](../data/uraga-photo.json)、[沿岸建物](../data/coastal-buildings.json) | [浦賀沿岸の詳細](../URAGA-SCENERY.md)。追加外形1,046件は高さを推定。クレーン2か所の中心はOSMの地物から取得 |
| 横須賀、吉倉、田浦、回頭、錨泊、タグ、東京湾の船型別設定 | 東京湾口の共通データ、[横須賀の岸壁](../data/yokosuka-wall.json)と[地理院写真](../data/yokosuka-photo.json)、横須賀・横浜・川崎のPLATEAU、地理院ベクトル | [港内水深の参考資料](../CREDITS.md)。防舷材、係留設備、接岸判定は模擬 |
| 浦賀から中ノ瀬、晴海ふ頭沖、晴海周辺 | [東京都23区の建物](../data/buildings.json)、[晴海の水路](../data/harumi-passage.json)、[東京港湾事務所の晴海ふ頭資料](https://www.pa.ktr.mlit.go.jp/tokyo/facility/harumi.html) | 港内の水深や勾配には補間・推定を含む |
| 東京港、船橋沖、富津・君津から木更津港沖、横須賀港沖、久里浜港沖、千葉港沖、横浜港沖、川崎港沖 | [東京湾全域](../data/bay.json)のOSM岸線・Mapzen標高（130×87）、[湾奥の地理院写真](../data/bay-photo.json)、[千葉の建物](../data/chiba-buildings.json)、[OSM倉庫外形](../data/bay-warehouses.json) | [PLATEAUの収録地区](../PLATEAU.md)、[橋・港湾の目印](../TOKYO-BAY-LANDMARKS.md)、[東京湾の変更箇所](scenery-tokyo.md) |

湾奥の8設定は `bayTokyo`、`bayFunabashi`、`bayKisarazu`、`bayYokosuka`、`bayKurihama`、`chiba`、`yokohama`、`kawasaki` です。東京湾口と西日本は[共通水深格子](../data/depth.json)にGEBCOを使用します。

### 紀伊水道・大阪湾・瀬戸内海・関門海峡

[海岸線](../data/west-coast.json)は国土数値情報の行政区域、起伏は地理院の標高タイル。[沿岸の地理院建物](../data/west-buildings.json)と[西日本22市町のPLATEAU](../PLATEAU.md)は対象範囲だけに収録しました。市町全域の建物は含みません。通過点・経路は[西日本の参考線](../src/west-routes.js)を参照してください。

| 海域・航程 | 設定ID | 共通データ以外の主な資料 |
|---|---|---|
| 紀伊水道、友ヶ島水道、大阪湾、鳴門海峡、淡路島一周、明石海峡、姫路沖、播磨灘、小豆島沖 | `kiiOsaka` `kiiNaruto` `awaji` `akashi` `naruto` `harima` `himeji` | [淡路島周辺](../src/awaji.js)、大阪市・堺市・和歌山市・姫路市などのPLATEAUを部分収録 |
| 備讃瀬戸、水島航路・水島地区・玉島地区、岡山水道・岡山港、宇高東・西航路、宇野港、高松港 | `bisan` `mizushima` `tamashima` `okayama` `uno` `takamatsu` | [各港の設定](../src/bisan-ports.js)、[航路データ](../data/seto-fairways.json)、岡山市・高松市などのPLATEAUを部分収録 |
| 明石から呉、来島海峡東航・西航、広島湾から呉 | `akashiKure` `kurushimaEast` `kurushima` `hiroshima` | [来島](../src/kurushima.js)、[呉の地理院写真・標高](../data/kure-terrain.json)、[呉のPLATEAU](../data/kure-city.json) |
| 江田島湾奥、切串・宇品、小用・呉の各往復 | `etajimaIn` `etajimaOut` `kirikushiUjina` `ujinaKirikushi` `koyoKure` `kureKoyo` | [江田島の港・水域](../ETAJIMA.md)、[地理院建物](../data/etajima-buildings.json)、呉周辺の詳細地形 |
| 呉、伊予灘、周防灘、関門海峡、早鞆瀬戸、門司・下関 | `kureKanmon` `kanmon` `kanmonEast` | [関門の地理院写真・標高](../data/kanmon-terrain.json)、[門司側の建物](../data/kanmon-city.json)。呉発は呉の詳細地形も併用 |

呉・関門では「全国最新写真（シームレス）」ズーム15とDEM10Bズーム13を加工。欠測時に0とした陸上の標高は水深を表しません。

### その他の国内港・海峡

岸線・標高はOSM・Mapzen。[伊良湖・津軽](../IRAGO-TSUGARU.md)と[国内6港](../JAPAN-PORTS.md)の個別資料には、灯標位置、航路の採用箇所と推定の範囲を記載しています。青森・函館はOSMの[フェリー経路](https://www.openstreetmap.org/way/670676201)、新潟と舞鶴は水路誌追補を参考にしています。平良は宮古島の港周辺を扱います。

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| 伊良湖水道 · 太平洋 → 伊勢湾口 | [irago](../data/irago.json) | 326×300 | 488 | 随時 | — |
| 津軽海峡 · 青森港沖 → 函館港沖 | [tsugaru](../data/tsugaru.json) | 290×331 | 1,160 | 随時 | [GEBCO](../data/chart-depth/tsugaru.json) |
| 青森港・沖館 | [aomori](../data/aomori.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/aomori.json) |
| 函館港・港町 | [hakodate](../data/hakodate.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/hakodate.json) |
| 新潟港・西港 | [niigata](../data/niigata.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/niigata.json) |
| 舞鶴港・西港、舞鶴港・東港（東港は maizuruEast） | [maizuru](../data/maizuru.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/maizuru.json) |
| 仙台塩釜港・仙台区 | [sendai](../data/sendai.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/sendai.json) |
| 大洗港 | [oarai](../data/oarai.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/oarai.json) |
| 宮古島・平良港 | [miyako](../data/miyako.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/miyako.json) |

### 島への外洋コース

岸線・標高は各ファイルの `source` にあるNatural Earth、OSM、地理院DEMを併用。各島の格子は離れており、格子間の外洋を同じ密度で収録していません。伊豆諸島は東京港沖・横須賀沖からの出発を含みます。硫黄島コースの建物数は父島側など航程全体の合計です。

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| 対馬コース · 博多 → 厳原 → 比田勝 | [tsushimaRun](../data/tsushimaRun.json) | 3区画 | 3,223 | 随時 | [GEBCO](../data/chart-depth/tsushimarun.json) |
| 佐渡島コース · 新潟 → 両津・小木 | [sadoRun](../data/sadoRun.json) | 1区画 | 1,679 | 随時 | [GEBCO](../data/chart-depth/sadorun.json) |
| 伊豆諸島コース · 大島 → 三宅島 → 御蔵島 | [izuRun](../data/izuRun.json) | 4区画 | 1,352 | 随時 | [GEBCO](../data/chart-depth/izurun.json) |
| 小笠原コース · 東京 → 父島 → 母島 | [ogasawara](../data/ogasawara.json) | 6区画 | 573 | 随時 | [GEBCO](../data/chart-depth/ogasawara.json) |
| 硫黄島コース · 父島 → 硫黄島沖 | [iwoto](../data/iwoto.json) | 4区画 | 573 | 随時 | [GEBCO](../data/chart-depth/iwoto.json) |
| 南鳥島・最果てコース · 東京 → 南鳥島沖 | [minamitori](../data/minamitori.json) | 4区画 | 0 | 随時 | [GEBCO](../data/chart-depth/minamitori.json) |

## 海外の海域

### ハバナ・マリエルとキューバ一周

岸線・標高はOSM・Mapzen。フロリダ海峡とキューバ一周は別の範囲を抜き出したもので、両方に収録された建物があります。マイアミの自由航行には別の地形ファイルがあります。

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| マイアミ ↔ ハバナ（havana）・ポート・エバーグレーズ ↔ マリエル（mariel） | [cuba](../data/cuba.json) | 561×537 | 16,212 | EOX収録 | [NOAA](../data/chart-depth/cuba.json) |
| キューバ一周 · 全周・区間航行 | [cubaLoop](../data/cubaLoop.json) | 1353×821 | 23,573 | EOX収録 | — |

- **カサブランカと対岸の関係**　JICA『[キューバ国全国運輸マスタープラン策定プロジェクト](https://openjicareport.jica.go.jp/pdf/1000050716_02.pdf#page=63)』4-137頁、図4.5.7と本文で、カサブランカ、レグラ、ムエル・デ・ルスの旅客桟橋を確認できます。地区の位置関係を確認する参考に限定しました。個々の建物、桟橋の寸法・頂点をこの図から採っていません。報告書の図版や写真の転載はありません。[JICAサイトポリシー](https://www.jica.go.jp/policy/index.html)
- **東岸の建物外形**　Microsoft Global ML Building Footprints の Cuba（2026年2月3日版、QuadKey `032023230`）から、住宅規模の外形をカサブランカ21件・レグラ36件の計57件、[別ファイル](../src/havana-homes.js)に収録しました。表の建物数には含めていません。機械抽出された外形の最小外接長方形から中心と向きを採り、辺を7%短縮。高さが得られない場合は推定しています。用途・現況は確認できません。[配布条件の全文](CDLA-Permissive-2.0.txt)
- [ハバナの個別の建物と位置の根拠](havana.md) ／ [今回の景観の変更箇所](scenery-havana.md) ／ [標高の原データと加工](../scripts/havana-relief.mjs)。ハバナの詳細地形はMapzenのUSGS SRTM 1秒角から再標本化しています。細かな岩の形・石積みにはこの格子から求められない表現を含みます。
- [一周の区間](../src/cuba-stages.js)はハバナ、バラデロ、北岸沖、東端沖、サンティアゴ、トゥルキーノ山沖、カリブ海沖、シエンフエゴス、青年島、西端沖、北西沖、マリエル。沿岸・沖合、両方向で同じ地形です。NOAAの追加水深はハバナ・マリエルおよび米国側2港のアプローチ付近に限定され、海峡全域やハバナ湾奥の水深を保証しません。

### 海峡・運河・河川

岸線・標高はOSM・Mapzen。各ファイルの `credits` に航路や水域の別資料がある場合があります。通航分離帯や標識の位置資料は、周辺建物の形を裏付けるものではありません。

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| スエズ運河 · ポートサイド → スエズ（大苦湖経由） | [suez](../data/suez.json) | 137×364 | 1,389 | 随時 | — |
| ジブラルタル海峡 · 地中海 → 大西洋 | [gibraltar](../data/gibraltar.json) | 304×255 | 1,420 | 随時 | — |
| マラッカ海峡・シンガポール海峡 · クラン沖 → シンガポール海峡 | [malacca](../data/malacca.json) | 388×238 | 2,600 | EOX収録 | — |
| スンダ海峡 · インド洋 → ジャワ海 | [sunda](../data/sunda.json) | 445×411 | 1,327 | EOX収録 | — |
| ドーバー海峡 · 英仏海峡 → 北海 | [dover](../data/dover.json) | 520×327 | 1,250 | 随時 | — |
| パナマ運河 · 大西洋 → 太平洋（閘門経由） | [panama](../data/panama.json) | 152×155 | 1,700 | 随時 | — |
| ボスポラス海峡 · マルマラ海 → 海峡北口手前 | [bosporus](../data/bosporus.json) | 347×260 | 1,050 | 随時 | — |
| ダーダネルス海峡 · エーゲ海 → マルマラ海 | [dardanelles](../data/dardanelles.json) | 411×344 | 1,050 | 随時 | — |
| マゼラン海峡 · 大西洋 → 太平洋 | [magellan](../data/magellan.json) | 1058×330 | 694 | 随時 | — |
| チャオプラヤー川 · 河口 → バンコク | [chaophraya](../data/chaophraya.json) | 74×98 | 2,900 | 随時 | — |
| 黒海 · ボスポラス北口 → コンスタンツァ | [blacksea](../data/blacksea.json) | 436×672 | 1,093 | 随時 | — |
| ホルムズ海峡 · ペルシャ湾 → オマーン湾 | [hormuz](../data/hormuz.json) | 434×647 | 564 | 随時 | — |

[スエズ・ジブラルタル](../INTERNATIONAL.md) ／ [マラッカ・ドーバー](../MALACCA-DOVER.md) ／ [パナマ](../PANAMA.md) ／ [トルコ・マゼラン](../TURKEY-MAGELLAN.md) ／ [チャオプラヤー](../CHAOPHRAYA.md) ／ [黒海・ホルムズ](../BLACKSEA-HORMUZ.md)。スンダは海岸・埠頭・建物の簡略外形にOSM、クラカタウ周辺の標高にMapzenを使用。火山活動後の形状を保証しません。

### 広域航行

Natural Earthの陸域、OSM、Mapzenの標高を併用。港名があっても個別の市街地を収録していない場合があります。

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| アデン湾・IRTC · 船団航行・東航／西航 | [aden](../data/aden.json) | 2区画 | 0 | 随時 | — |
| 紅海・黒海縦断 · ジブチ → スエズ → クリミア沖 | [redSea](../data/redSea.json) | 5区画 | 0 | 随時 | — |
| 黒海・アゾフ海 · ボスポラス → オデーサ沖 → ケルチ → アゾフ海 | [blackFree](../data/blackFree.json) | 23区画 | 2,616 | 随時 | — |

黒海・アゾフ海の港名はオデーサ、チョルノモルスク、ピウデンニー、ムィコラーイウ、ヘルソン、イズマイール、セヴァストポリ、ヤルタ、フェオドシヤ、ケルチ、ベルジャーンシク、マリウポリ、コンスタンツァ、ヴァルナ、ブルガス、イスタンブール、サムスン、トラブゾン、バトゥミ、ポティ、ノヴォロシースク、ソチ。各港の収録状況は [blackFree](../data/blackFree.json) の `ports` と `inventory` を参照してください。

### 海外の港とシンガポール海峡

下の全港の岸線・標高はOSM・Mapzen。[港別データの作り方](../PORTS.md)に記載した標準港は、建物の面積・高さなどから最大450件を選びました。地形の収録枠に隣接港すべてを含むとは限りません。

#### 北米・欧州・アフリカ

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| ニューヨーク港 | [newyork](../data/newyork.json) | 180×136 | 450 | 随時 | [GEBCO](../data/chart-depth/newyork.json) |
| ロサンゼルス港 | [losangeles](../data/losangeles.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/losangeles.json) |
| ロングビーチ港 | [longbeach](../data/longbeach.json) | 164×164 | 333 | 随時 | [GEBCO](../data/chart-depth/longbeach.json) |
| ヒューストン港 | [houston](../data/houston.json) | 164×164 | 235 | 随時 | [GEBCO](../data/chart-depth/houston.json) |
| ニューオーリンズ港 | [neworleans](../data/neworleans.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/neworleans.json) |
| シアトル港 | [seattle](../data/seattle.json) | 164×164 | 62 | 随時 | [GEBCO](../data/chart-depth/seattle.json) |
| サンフランシスコ港 | [sanfrancisco](../data/sanfrancisco.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/sanfrancisco.json) |
| マイアミ港 | [miami](../data/miami.json) | 164×164 | 132 | 随時 | — |
| ロッテルダム港 | [rotterdam](../data/rotterdam.json) | 472×80 | 373 | 随時 | [GEBCO](../data/chart-depth/rotterdam.json) |
| ハンブルク港 | [hamburg](../data/hamburg.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/hamburg.json) |
| アントワープ港 | [antwerp](../data/antwerp.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/antwerp.json) |
| ル・アーヴル港 | [lehavre](../data/lehavre.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/lehavre.json) |
| フェリクストウ港 | [felixstowe](../data/felixstowe.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/felixstowe.json) |
| ジェノヴァ港 | [genoa](../data/genoa.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/genoa.json) |
| バルセロナ港 | [barcelona](../data/barcelona.json) | 164×164 | 388 | 随時 | [GEBCO](../data/chart-depth/barcelona.json) |
| ピレウス港 | [piraeus](../data/piraeus.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/piraeus.json) |
| ジブチ港 | [djibouti](../data/djibouti.json) | 228×120 | 0 | 随時 | [GEBCO](../data/chart-depth/djibouti.json) |

[ニューヨーク、ロッテルダム、ジブチの個別資料](../HARBOURS.md)に橋脚・門扉・港湾施設などの根拠があります。ジブチの建物欄の0は、ドゥラレの設備などを別にモデル化しているため、設備の有無を示しません。

#### 東アジア・東南アジア・南アジア

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| 高雄港 | [kaohsiung](../data/kaohsiung.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/kaohsiung.json) |
| 基隆港 | [keelung](../data/keelung.json) | 164×164 | 372 | 随時 | [GEBCO](../data/chart-depth/keelung.json) |
| 台中港 | [taichung](../data/taichung.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/taichung.json) |
| 釜山港 | [busan](../data/busan.json) | 164×164 | 188 | 随時 | [GEBCO](../data/chart-depth/busan.json) |
| 仁川港 | [incheon](../data/incheon.json) | 164×164 | 189 | 随時 | [GEBCO](../data/chart-depth/incheon.json) |
| 蔚山港 | [ulsan](../data/ulsan.json) | 164×164 | 345 | 随時 | [GEBCO](../data/chart-depth/ulsan.json) |
| 上海港・洋山 | [shanghai](../data/shanghai.json) | 164×164 | 31 | 随時 | [GEBCO](../data/chart-depth/shanghai.json) |
| 寧波港・北侖 | [ningbo](../data/ningbo.json) | 164×164 | 238 | 随時 | [GEBCO](../data/chart-depth/ningbo.json) |
| 深圳港・塩田 | [shenzhen](../data/shenzhen.json) | 164×164 | 282 | 随時 | [GEBCO](../data/chart-depth/shenzhen.json) |
| 広州港・南沙 | [guangzhou](../data/guangzhou.json) | 164×164 | 68 | 随時 | [GEBCO](../data/chart-depth/guangzhou.json) |
| 青島港・前湾 | [qingdao](../data/qingdao.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/qingdao.json) |
| 天津港 | [tianjin](../data/tianjin.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/tianjin.json) |
| マニラ港 | [manila](../data/manila.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/manila.json) |
| セブ港 | [cebu](../data/cebu.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/cebu.json) |
| ハイフォン港・ラックフェン | [haiphong](../data/haiphong.json) | 164×164 | 60 | 随時 | [GEBCO](../data/chart-depth/haiphong.json) |
| ホーチミン港・カットライ | [hcmc](../data/hcmc.json) | 164×164 | 165 | 随時 | — |
| クラン港 | [klang](../data/klang.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/klang.json) |
| シンガポール港、シンガポール海峡（海峡は singaporeStrait） | [singapore](../data/singapore.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/singapore.json) |
| ジャカルタ港 | [jakarta](../data/jakarta.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/jakarta.json) |
| スラバヤ港 | [surabaya](../data/surabaya.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/surabaya.json) |
| マカッサル港 | [makassar](../data/makassar.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/makassar.json) |
| ムンバイ港 | [mumbai](../data/mumbai.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/mumbai.json) |
| チェンナイ港 | [chennai](../data/chennai.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/chennai.json) |
| コルカタ港 | [kolkata](../data/kolkata.json) | 164×164 | 233 | 随時 | — |
| ムンドラ港 | [mundra](../data/mundra.json) | 164×164 | 127 | 随時 | [GEBCO](../data/chart-depth/mundra.json) |

[シンガポール港と海峡](../HARBOURS.md)は1ファイルを共有します。マラッカからの通航コースは別データです。ホーチミンとコルカタは補間可能な海底セルを確保できず、追加水深格子を収録していません。

#### オーストラリア・南太平洋

| 海域・港 | 地形ファイル | 格子 | 建物 | 地表画像 | 追加水深 |
|---|---|---:|---:|---|---|
| シドニー港・ボタニー | [sydney](../data/sydney.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/sydney.json) |
| メルボルン港 | [melbourne](../data/melbourne.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/melbourne.json) |
| ブリスベン港 | [brisbane](../data/brisbane.json) | 164×164 | 189 | 随時 | [GEBCO](../data/chart-depth/brisbane.json) |
| フリーマントル港 | [fremantle](../data/fremantle.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/fremantle.json) |
| ポートヘッドランド港 | [porthedland](../data/porthedland.json) | 164×164 | 450 | 随時 | [GEBCO](../data/chart-depth/porthedland.json) |
| ダーウィン港 | [darwin](../data/darwin.json) | 164×164 | 450 | EOX収録 | [GEBCO](../data/chart-depth/darwin.json) |
| ケアンズ港 | [cairns](../data/cairns.json) | 164×164 | 450 | EOX収録 | [GEBCO](../data/chart-depth/cairns.json) |
| ポートモレスビー港・パプアニューギニア | [portmoresby](../data/portmoresby.json) | 164×164 | 450 | EOX収録 | [GEBCO](../data/chart-depth/portmoresby.json) |
| ホニアラ港・ガダルカナル島（ソロモン諸島） | [honiara](../data/honiara.json) | 164×164 | 450 | EOX収録 | [GEBCO](../data/chart-depth/honiara.json) |
| スバ港・フィジー | [suva](../data/suva.json) | 164×164 | 450 | EOX収録 | [GEBCO](../data/chart-depth/suva.json) |

[ダーウィンとケアンズ](../AUSTRALIA.md)は港別の資料も併用。ポートモレスビーは米国NGA Pub.164、ホニアラ・スバはPub.126を航路の参考とし、建物・埠頭はOSMから簡略化しています。各ファイルに `credits.channelSource` を記載しています。

## 観賞と世界航行

[観賞モード・世界航行](../OBSERVER.md)の地点は[観賞の位置一覧](../src/observer.js)と[キューバの位置一覧](../src/watch-cuba.js)で指定。地点は視点を合わせる座標です。[表示範囲に応じた読み込み](../src/watch-land.js)ではOpenFreeMap、EOX、Mapzen、国内の一部で地理院写真・PLATEAUを使います。上表の建物件数はこの表示には当てはまりません。航空機観賞の[地球儀](../AIR-TRAFFIC.md)は陸域がNatural Earth、空港が[OurAirports](https://ourairports.com/data/)（パブリックドメイン）です。

## 資料の利用条件

下表は収録データと表示時に取得する資料の区別です。再利用時は、対象の版・加工物ごとの利用条件を確認してください。

| 出典 | 使用内容・加工 | 利用条件 |
|---|---|---|
| © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | 水域・岸線・建物・灯標・橋など。Overpass API等で取得し範囲抽出、簡略化・再投影 | OSM由来の加工地理データは[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。帰属表示と、改変したデータベースを公開・配布する際の継承条件に注意 |
| [OpenFreeMap](https://openfreemap.org/) · [© OpenMapTiles](https://www.openmaptiles.org/) · [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | [港の近景](../src/port-scenery.js)で地物のベクトルデータを取得し、建物外形、産業用地、岸壁候補に加工 | OpenMapTilesとOSMの帰属表示。OSMデータはODbL |
| 国土地理院 [地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)・[標高](https://maps.gsi.go.jp/development/demtile.html)・[最適化ベクトル](https://github.com/gsi-cyberjapan/optimal_bvmap) | 全国最新写真を結合・再投影・圧縮、標高を間引き・補間、建物外形を簡略化 | [国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。出典・加工を表示。タイルの個別条件に従い、基本測量成果の複製・使用には申請が必要な場合がある |
| 国土交通省・各自治体 [Project PLATEAU](https://www.mlit.go.jp/plateau/site-policy/) | CityGML・二次配布タイルから建物外形・屋根・高さを抽出。地域と年度は[自治体別の表](../PLATEAU.md)。近景では[2023年度の加工データ](https://github.com/shiwaku/mlit-plateau-bldg-pmtiles)も一部取得 | 個別条件優先。出典と加工内容を表示し、本作の対象データは[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)で利用。加工元は国土交通省、各自治体、indigo-lab、shiwaku、Pacific Spatial Solutions等 |
| 国土交通省 [国土数値情報・行政区域2025年版](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html) | 西日本の陸域。JGD2011の行政区域を結合・簡略化 | 当該年度はCC BY 4.0。出典・加工を表示 |
| [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | 陸の標高を再標本化。USGSのSRTM・GMTED2010、NOAAのETOPO1、欧州ではEU-DEM等を含む複数の原典 | [原典別の帰属表示](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)を参照。利用した格子にすべての原典が含まれるとは限らない |
| [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) | ハバナのカサブランカ・レグラに限り、直接配布版の機械抽出外形を加工 | [CDLA Permissive 2.0](https://cdla.dev/permissive-2-0/)。データとともに[規約本文](CDLA-Permissive-2.0.txt)を提供。Overtureの建物テーマ経由の取得はなし |
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | 広域の陸地や外洋の島の輪郭を抽出・簡略化 | パブリックドメイン |
| [EOxCloudless by EOX IT Services GmbH](https://cloudless.eox.at/) (Contains modified Copernicus Sentinel data 2016) | [Sentinel-2](https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2)由来の合成画像。範囲抽出、再投影、色と陰影を加工 | 採用した[2016年版](https://cloudless.eox.at/documentation/faq)はCC BY 4.0。新しい版は別条件。最新の岸線・埋立地の位置確認には不向き |
| GEBCO Bathymetric Compilation Group 2026 (2026), [The GEBCO_2026 Grid](https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa) | 15秒角格子を抽出・補間、陸域除外、符号変換。港の細かな深さには粗い | [利用条件](https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid)でパブリックドメイン。出典を明記し、公認・推奨を示唆しない。航海への使用不可 |
| NOAA NCEI (2022), [ETOPO 2022](https://doi.org/10.25921/fd45-gt74) | N30W090の15秒角格子からキューバ航路の港周辺だけを抽出。米国側を含む | [NOAAのメタデータ](https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/gov.noaa.ngdc.mgg.dem%3Aetopo_2022/html)でCC0 1.0 |
| 港湾当局・公的機関の資料 | 例として[横浜市・南本牧ふ頭](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/minamihonmoku.html)、[東京港の施設](https://www.tptc.co.jp/guide/container/institution)、[ジブチ港の公表諸元](https://www.portdedjibouti.com/doraleh-multi-purpose-port/)。位置関係や施設種別・規模を照合 | 個別資料の記載範囲で参照。公開されていることから写真・平面図等の再配布許諾は推定しない |

## 今回取り込んでいない資料

以下は新たな配布素材には含めていません。このうちGoogle Open BuildingsとOvertureは[プンタ・アレナスの建物133件](harbour-footprints.md)、LandsatとCopernicus DEMは[ハバナ湾と浦賀水道の岸線・標高](harbour-terrain-check.md)の照合に使いました。照合結果は各対象範囲に限られます。

候補資料の利用可否と、実際にこの版の地理データへ組み込んだかを分けます。既存の配布物の作成者が利用した原典と、本作が直接取得したものも区別しています。

| 候補と公式資料 | 配布条件・検討結果 |
|---|---|
| [Overture Maps Buildings](https://docs.overturemaps.org/attribution/) | 建物テーマはODbL。OSM等と重なるため、別途の重複排除や外形の照合を行わずに追加することは避けた。独自の建物レイヤーとして未収録 |
| [Google Research Open Buildings](https://sites.research.google/gr/open-buildings/) | 建物ポリゴンはCC BY 4.0またはODbL 1.0を選択可能。対象地域・信頼度・誤検出・位置ずれの照合が必要。今回の建物位置の根拠には使用していない |
| [Landsat](https://www.usgs.gov/media/images/landsat-product-citation-screenshot) | USGSのLandsat製品はパブリックドメイン。今回は地理院写真とEOX合成画像を使うため独立した地表画像を追加していない。新たなSentinel-2単一観測シーンの取得もなし |
| [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) | GLO-30・GLO-90は専用の無償ライセンス。建物や樹木を含む地表面モデルで、建物高や岸壁天端の測量値にそのまま転用できない。既存の陸上標高を維持。海流に使うCopernicus Marineとは別 |
| 海上保安庁 [海しるAPI](https://portal.msil.go.jp/agreement) | 利用登録・キーと海洋状況表示システムのコンテンツ利用条件がある。対象データごとの再配布条件や取得手順を今回の地形処理に組み込んでいない。海上保安庁の公表資料の参照先は[クレジット](../CREDITS.md) |
| [JICA報告書の図・写真](https://www.jica.go.jp/policy/index.html) | 地区や旅客ターミナルの照合は本文を参照。個々の図版・写真をシミュレーターの素材として再配布できる根拠を確認していないため、画像は未収録 |
