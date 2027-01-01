# 浦賀水道・東京湾の描画用資料台帳

照合・取得日は作業PCの2027年1月1日。撮影・計測年は別記。照合専用の写真やPDF、点群、CAD、外部の3Dモデルは同梱していない。リンク先が公表された資料でも素材ごとの再配布権を前提にしない。

## 加工して使うデータと表示

|名称・提供者・時期・元資料|適用条件、商用／改変／再配布|編集内容と配布先|
|---|---|---|
|[地理院タイル（国土地理院）](https://maps.gsi.go.jp/development/ichiran.html) 標高タイルDEM1A・DEM5A。個別測量年未確認|[国土地理院](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)の標高タイル区分。出典と加工の表示を条件に可／可／可。基本測量成果の原ファイルは対象外|地理院タイル（国土地理院）を加工。1Aと5Aを4点補間し、灯台基礎と沿岸に接続。data/cape-relief.json の heights。元タイル未収録|
|[Zanaga et al. 2022, ESA WorldCover 10 m 2021 v200](https://doi.org/10.5281/zenodo.7254221), ESA WorldCover consortium|[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。表示、原典リンク、改変明示を条件に可／可／可|© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. N33E138の樹林区分を加工し建物・灯台近傍を除外した推定配置。data/cape-relief.json の stands。樹高は推定|
|[OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 既存の2026年12月岸線|ODbL 1.0。帰属表示、派生データベース等の同条件義務に注意して可／可／可|既存 data/coast.json の輪郭を実行時に表示用補間。src/second-fort.js。元データのライセンスを維持|
|[PLATEAU](https://www.mlit.go.jp/plateau/faq/) 横須賀市2020年度ほか。市別帰属はCREDITS.md参照|既存のCC BY 4.0等の帰属条件を維持。CC BY 4.0は表示等の条件で可／可／可|既存の建物範囲を地盤との照合と植生除外に利用。新しい建物データの収録なし|
|プロジェクトの assets/fleet/*.glb と assets/harbor/visit-wood.glb|既存の自作形状と塗装の再加工。第三者の地形・表示データにプロジェクトのMITを適用しない|scripts/vessel-lod.mjs と既存の meshoptimizer による再メッシュと簡略化、assets/vehicles/lod*.glb 13組。樹冠GLBは再利用。外部モデル追加なし|

## 照合専用

以下の商用・改変・再配布の可否は原則として個別に未確認。各権利者の写真・文面・図表は配布しない。対象ファイルは独自作図または比較用の数値と推定箇所を示す。国土交通省関東地方整備局の[利用条件](https://www.ktr.mlit.go.jp/guide/copyright.html)では、対象となる公開情報には[公共データ利用規約1.0](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0)を適用。出典・加工表示と第三者の権利に留意。未配布の基礎データには援用しない。

- 東京湾口航路事務所 [地形測量と断面](https://www.pa.ktr.mlit.go.jp/wankou/history/pdf/chapter3.pdf)（2004年測量）、[維持管理と3次元モデル](https://www.ktr.mlit.go.jp/ktr_content/content/000885485.pdf)（2021・22年度等）、[護岸工事](https://www.pa.ktr.mlit.go.jp/wankou/work/index2.htm)（2025年3月完了）、国土交通省 [Grasp](https://www.magazine.mlit.go.jp/discover/d012/)（2025年公表）。第二海堡の地盤・護岸・構造物の概形と地表色の推定。src/second-fort.js と src/environment.js。元の点群・護岸CAD・維持管理モデルは未使用。
- [燈光会・観音埼灯台](https://www.tokokai.org/tkkwp/wp-content/uploads/2023/02/06_kannon_leaflet.pdf)（2023年掲載・写真撮影年未確認）。既存灯台の形、高さ、樹冠と灯器の関係の照合。写真未収録。src/cape-patch.js、src/cape-forest.js。
- 東京湾フェリー [船体紹介](https://www.tokyowanferry.com/guide/hull/)・[運航案内](https://www.tokyowanferry.com/diagram/)・[両港案内](https://www.tokyowanferry.com/doarding/kurihama_kanaya/)（年未確認）。船長と塗装、港の位置関係。src/bay-transit.js の庇・窓割り・屋上は推定。
- [センコーグループの内航船](https://www.senkogrouphd.co.jp/sustainability/news/assets/20240605.pdf#page=2)（2024年）と[德翔海運の2,700 TEU船](https://www.tslines.com/tw/newsdetail/%E6%96%B0%E8%81%9E/%E3%80%8C%E5%BE%B7%E7%BF%94%E8%9B%87%E5%8F%A3%E3%80%8D%E8%BC%AA%E4%BA%A4%E8%88%B9%E5%8A%A0%E5%85%A5%E4%B8%AD%E5%9C%8B-%E8%8F%B2%E5%BE%8B%E8%B3%93%E8%88%AA%E7%B7%9A)（照合対象年未確認）。同規模船の寸法比較に限る。既存の499総トン、200m級は特定の実船の再現ではない。材質は src/hull-optics.js の推定値。
- [横須賀市・浦賀レンガドック](https://www.city.yokosuka.kanagawa.jp/0810/uraga-dock.html)、[同・新港ふ頭](https://www.city.yokosuka.kanagawa.jp/5820/minato/guide_wharves/shin.html)、[千葉県・浜金谷港](https://www.pref.chiba.lg.jp/kouwan/futou/hamakanaya.html)（各対象年未確認）。既存の港の視認点の照合。港湾平面図の収録なし。

## 不採用

- 神奈川県の[3次元点群](https://catalog.opendata.pref.kanagawa.jp/dataset/e078cff42ece2e6f42dd395dd59cf8ae)、[市のGIS](https://www2.wagmap.jp/yokosuka/OpenData)、[ETH樹高モデル](https://langnico.github.io/globalcanopyheight/) は今回の生成には未使用。個別の加工記録、権利確認なしに追加しない。
- 画像生成、画像からの3D変換、Gaussian Splatting は今回未使用。写真自体の許諾と、手法のコード・学習済み重みの利用条件は個別に確認が必要。

## 種子島南東岸　2027年1月1日取得・照合

- **加工した地形**　地理院タイル（国土地理院）を加工。[標高タイル DEM5A](https://maps.gsi.go.jp/development/ichiran.html) の PNG、ズーム15、列28302–28306・行13475–13479の範囲。個々の測量年と精度は未確定。scripts/yoshinobu-relief.py で周辺を平均化し、8m・32mの二段階の景観メッシュ用高さに再標本化。欠測域、道路・造成地を推定し0.5m単位で丸め、assets/ryukyu/yoshinobu-dem.gz に収録。原タイル、測量成果そのもの、地図用標高データは配布しない。出典と加工を明記して[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)のもとで利用。商用・編集・再配布は同規約及び第三者の権利に従う。地形は[地図として使わない景観表現](https://service.gsi.go.jp/onestop/navi/nav5-1/)で、地図用に転用する場合の手続は別途確認する。
- **照合のみ**　国土地理院 [全国最新写真の撮影情報](https://maps.gsi.go.jp/xyz/seamlessphoto_spec/11/1769/842.geojson)（主な照合域は2025年8～10月）、JAXA [施設案内 p.2](https://www.jaxa.jp/projects/pr/brochure/files/centers02.pdf#page=2)（組立棟の高さ81m、幅64m、奥行34.5m）、[H-IIB初号機資料 pp.10–12](https://www.jaxa.jp/countdown/h2bf1/pdf/presskit_tnsc_j.pdf#page=10)（2009年の設備と移動経路）、日本宇宙少年団 [施設ジオラマ教材](https://learning-tanegashima-launch-site.yac-j.or.jp/diorama/map.html)（2022年、避雷鉄塔74.5m・75.5m、扉の寸法）。図面や写真の転用・商用改変・再配布を前提としない。旧点検塔と発射時の機体は置いていない。
- **写真での外観照合**　[ウニウニ 2009年](https://commons.wikimedia.org/wiki/File:Osaki_Range.jpg)（CC BY-SA 3.0）、[NASA / Bill Ingalls 2014年](https://gpm.nasa.gov/image-gallery/gpm-launch-site-tanegashima-space-center)（NASA画像等利用方針）、nvs-live.com [2024年2月](https://commons.wikimedia.org/wiki/File:2024.2.17H3ロケットTF2打上げ.jpg)・[同年9月](https://commons.wikimedia.org/wiki/File:2024.09.26H-IIAロケット49号機_情報取集衛星レーダ8号機打上げ.jpg)（CC BY 4.0）、[Tane Sola たねそら](https://www.youtube.com/watch?v=VYQnBwZcMc0)（2024年、CC BY 3.0の静止画）。配布物に写真や動画は含めていない。
- **自作模型**　scripts/yoshinobu.py から assets/ryukyu/yoshinobu.glb を生成。配置、補助棟、色、周囲の崖と樹木、個々のタンク寸法は外観から推定。模型、描画コードと地理院由来の地形の利用条件は区別する。

## 吉信崎と遠洋の沿岸　2027年1月2日

[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) 国土地理院。2027年1月2日取得分はdem_png z14、既存分はDEM5A。編集した標高合成格子だけを assets/ryukyu/yoshinobu-dem.gz に収録。[利用条件](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)。[航空写真の撮影時期](https://maps.gsi.go.jp/xyz/seamlessphoto_spec/11/1769/842.geojson) 2025年8〜10月分は位置関係の確認専用。[地質資料](https://ir.kagoshima-u.ac.jp/record/559/files/AN00408518_1988_003.pdf#page=4) は照合用。加工スクリプトは scripts/yoshinobu-relief.py。

[JAXA調達結果2頁16番](https://stage.tksc.jaxa.jp/compe/zui/nendo/zui2026nendo.pdf#page=2)の吉信第一射点多目的避雷塔他撤去工事の契約期間は2026/10/16〜2027/3/31。実際の撤去日を示す記録ではない。[12月17日発信](https://x.com/tnsc_JAXA/status/2133483238974967816)は検索索引経由の本文で上部撤去中と読める。原画像は未取得。[施設資料](https://www.jaxa.jp/about/centers/tnsc/pdf/centers02.pdf#page=2)と[施設図](https://learning-tanegashima-launch-site.yac-j.or.jp/diorama/map.html)を参照。画像・図の再配布なし。
ゲーム内の日本時間12月17日以降は第一射点の塔を下9/14節に、翌4月1日以降は基礎のみに切替。日付・残る節数・工期後の姿は推定。第二射点は維持。Blenderで独自作成した assets/ryukyu/yoshinobu.glb の Pad1、Strip1、Base1 のうち1個の幾何だけを配置。

#### 海岸から見える塔

2027-01-02照合。写真・図面・第三者モデルの転載なし。座標と寸法に基づく手続き生成。材質、各部寸法、窓、配色、塔頂は推定。

- [神戸ポートタワー公式](https://www.kobe-port-tower.com/)・[古写真](https://www.kobe-port-tower.com/assets/images/home/about-pic.jpg)・[全日本タワー協議会](https://www.japantowers.jp/kobe_port_tower/)・[構造参考](https://clubsetoken.com/cn11/Kobe_Port_Tower.html)・[位置参考](https://en.wikipedia.org/wiki/Kobe_Port_Tower)。108m、展望階・低層開口を参照。古写真の撮影年不明。
- [Matanzas 2018 p.26](https://cubamemorias.com/wp-content/uploads/2021/03/Anuario_Estadistico_Matanzas_2018.pdf#page=26)。Punta Mayaの灯高34mと塔高を区別。白色円筒、地盤上32mは概算。資料座標と約1km差があり[OSM位置](https://www.openstreetmap.org/node/4773926456)を参照。© OpenStreetMap contributors [ODbL](https://www.openstreetmap.org/copyright)。
- Florida Lighthouse Association [Cape Florida](https://www.floridalighthouses.org/florida-lighthouses/cape-florida/) 95ft、[Key West](https://www.floridalighthouses.org/florida-lighthouses/key-west/) 86ft。位置参考 [Cape Florida](https://en.wikipedia.org/wiki/Cape_Florida_Light)・[Key West](https://en.wikipedia.org/wiki/Key_West_Lighthouse)。後者に73ft表記もあり基準差未解決。高さを確定値としない。

収録先は src/port-profiles.js。このページの写真と図版は照合のみで、商用利用、改変、再配布の許諾は推定しない。地理院の標高のみ出典と加工表示を付して利用。OSMの帰属とODbLは維持。

#### 浦賀水道の模擬経路

[海上保安庁の案内](https://www.kaiho.mlit.go.jp/03kanku/yokosuka/04_info/Tokewan_kouhou/tokewan_kouhou.pdf#page=2)・[海上交通安全法第五条](https://laws.e-gov.go.jp/law/347AC0000000115)・[同施行規則第四条](https://laws.e-gov.go.jp/law/348M50000800009)を照合。ジェットフォイルの西側経路はゲーム内の地形と航路境界に基づく独自の試算。実航跡・指定経路ではなく実航海には使えない。
