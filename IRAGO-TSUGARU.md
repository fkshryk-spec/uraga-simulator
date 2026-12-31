# 伊良湖水道・津軽海峡

> **対象**　北海道・伊勢湾・名古屋 ／ 伊良湖水道・津軽海峡
>
> **状態**　調査中　港・航路・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　港・航路・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

浦賀水道の本編とは別に遊べる国内の追加海域です。航路境界と船の参考線は性質が異なります。自船と対向船の線はどちらもゲーム用の推定で、海図や航行指示としては使用できません。

## [伊良湖水道](data/irago.json)

太平洋側から北西に向かい、神島と伊良湖岬の間を抜けて伊勢湾を北上し、名古屋港の金城ふ頭沖まで進みます。入港の参考線は約83 kmです。金城ふ頭沖から太平洋へ出港する場合は約85 kmの南航線を使います。鳥羽港、伊良湖港、神島港、師崎港に加えて名古屋港と金城ふ頭を表示します。[名古屋港入出港の航路、標識、水深、法規、データの扱い](docs/irago-nagoya.md)を参照してください。

- 航路四隅は[海上交通安全法施行令](https://laws.e-gov.go.jp/law/348CO0000000005/)と[日本海洋レジャー安全・振興協会の航路表](https://www.jmra.or.jp/information/information-trafficroutemtsl)を参照しました。神島灯台と伊良湖岬灯台の公表位置を基点に、真方位・距離を局所平面で東西・南北成分に分解して求めました。図中の線は近似です。
- [海上保安庁の航法案内](https://www.kaiho.mlit.go.jp/04kanku/safety/r_j.pdf)にある出入口の通航方向をもとに、北航船は中央の東側、南航船は西側に置きました。水道内の参考線を中央から左右各約240 mずらした値はゲーム用の推定です。中央線は水道の中心位置を示し、幅のある分離帯を示すものではありません。
- 伊勢湾の灯浮標の位置には海上保安庁の[第一号](https://www.kaiho.mlit.go.jp/04kanku/nyusatsu/f181dca90342f628de3280c0e8f4f86816cf6c01.pdf#page=15)、[第二号](https://www.kaiho.mlit.go.jp/04kanku/nyusatsu/ae19a790ec73544709478954468793c75efbdfd3.pdf#page=15)、[第三号](https://www6.kaiho.mlit.go.jp/04kanku/nagoya/anzen/0401_20260709145821126_JA_207_NOR.html)の資料を参照しました。
- 同庁の案内では伊良湖水道航路内での制限は横断船を除き対水12 ktです。長さ130 m以上の船への管制指示や待機条件など、現実の通航条件すべてを再現したものではありません。

## [津軽海峡](data/tsugaru.json)

青森港沖から陸奥湾を北上して津軽海峡を横切り、函館港沖まで進みます。青森港、函館港、大間港、脇野沢港、蟹田港を表示します。

- 青森と函館を結ぶ定期航路の概形を[運航基準図](https://www.tsugarukaikyo.co.jp/cms/wp-content/uploads/unkoukizyun_20250808.pdf#page=11)と照らし合わせ、[OpenStreetMapのフェリー経路](https://www.openstreetmap.org/way/670676201)を簡略化しました。岸壁や港内の旋回部分を省いたため、港沖から港沖の自船参考線は約104 kmです。
- 対向船と自船の参考線は原線から左右に約490 mずつ離しています。これはゲーム上の配置を決める推定値です。この間隔に法的な意味はありません。

## 港周辺の建物

港の代表点から約1 km以内の [OpenStreetMap](https://www.openstreetmap.org/copyright) の建物外形を抜粋しました。名古屋港の追加分は港内の参考線から約2.45 km以内です。

| 海域 | 港別の収録棟数 | 合計 |
| --- | --- | ---: |
| 伊良湖水道・伊勢湾 | 鳥羽181、伊良湖65、師崎32、神島210、名古屋311 | 799 |
| 津軽海峡 | 青森490、函館490、大間180 | 1,160 |

各建物は外形を囲む最小面積の長方形に近似し、海岸線をまたぐものや水上のものは除きました。**高さはすべて推定です。** 伊良湖水道の当初4港では15棟は登録階数に3.1 mを掛け、残りの建物は外形面積に応じて5.5～13 mを基準にしました。ホテル・集合住宅・事務所のタグがある場合は面積による推定値に5 mを加えています。

## 地形・利用条件

- 海岸線、港、フェリー経路、建物外形は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[Overpass API](https://overpass-api.de/) から2026年12月27日に取得しました。上記JSONのOSM由来の加工データベースは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。
- 海岸線から陸地を作成し、一部の小さな形状を省略しました。港の目印は主に旅客ターミナルや桟橋の代表点です。航路長は各海域の局所平面で求めた概算です。
- 標高は [Mapzen Terrain Tiles / Skadi](https://registry.opendata.aws/terrain-tiles/) を伊良湖では7秒角、津軽では13秒角ごとに取り出しました。海面より低い値は0 mに丸めています。水深や船底余裕の測定値は含みません。
- [標高データの出典と利用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.
