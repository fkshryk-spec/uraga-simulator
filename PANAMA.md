# パナマ運河の南航コース

> **対象**　海外の民間航路・港 ／ パナマ運河の南航コース
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-27）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

コロン沖のカリブ海からガトゥン湖、クレブラ・カット、ミラフローレス湖を経て、バルボア沖の太平洋へ抜けます。両端の沖合区間を含むゲーム内の参考線は約89.0 kmです。パナマックス用の従来閘門の西列を通ります。拡張閘門の通航は扱っていません。**実航海には使用できません。**

## 地形と水路

[地理データ](data/panama.json) の海岸線、湖岸、運河の中心線、閘門、橋・港の位置、建物外形は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) によります。2026年12月27日に [Overpass API](https://overpass-api.de/) から取得しました。これらのデータと加工部分は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。

- 海岸線と [ガトゥン湖](https://www.openstreetmap.org/relation/1410768)、[ミラフローレス湖](https://www.openstreetmap.org/relation/2314152)、各閘室の水面をつないで岸線を簡略化しました。微小な島は省略しています。陸地の形状と閘室の壁は別に描くため、陸地の判定用には参考線の左右に通常約64 m、閘室内で37 m以上の水面を確保してから簡略化しています。これは描画と判定用の補正で、実際の航路幅や水深を示す値には使えません。
- 参考線は運河の中心線を閘門の位置に合わせて平滑化しました。沖合の接続線と、ガトゥン湖内の対向船用の約7.7 kmの経路はゲーム用の推定です。対向船との間隔や運用時刻は実際と異なります。
- コロン側931棟、バルボア側769棟を、岸線を越えない直方体に簡略化しました。公開地図の建物と岸線は施設の用途を問わず選定し、建物は規模や航路からの距離で絞りました。高さは12棟で記載値を使い、204棟は階数×3.2 m、残り1,484棟は建物の短辺から推定しました。港名は各港域内の代表位置に表示します。
- 標高は [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) の Skadi 格子から経緯度16秒間隔で抽出した標本です。海底地形や水深の測量値は含みません。[帰属表示と利用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) に従い、Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.

## 閘門と通航設定

| 南航順 | 段数 | ゲーム内の水面の高さ |
| --- | ---: | ---: |
| ガトゥン | 3 | 0 → 26 m |
| ペドロ・ミゲル | 1 | 26 → 16.5 m |
| ミラフローレス | 2 | 16.5 → 0 m |

入口に向かって南航すると自動通過に切り替わり、各閘室の中央で水位が変わります。1か所の通過は複数の閘室を含めて約12秒に短縮しました。通過中だけ時間倍率を1倍にし、移動を速力計には加算しません。スキップするとその閘門群の出口へ進みます。通過後は進入前の速力で操船に戻ります。

[パナマ運河庁による閘門の説明](https://pancanal.com/en/design-of-the-locks/) と [従来閘門の寸法](https://pancanal.com/en/discover-the-expanded-canal/) を参考に、閘室の有効長を304.8 m、幅を33.53 mとしました。ミラフローレス湖の水位は [閘門の運用資料](https://www.pupgroup33.com/Web-Content/documents/books/panama_canal/Lockage_Procedures.pdf#page=125) にある54フィートを丸めています。水位は潮汐や季節変動を省いた固定の代表値です。閘門群の全長と向きは地図上の両端から求めた概算です。水位の変化や通過時間はゲーム用に簡略化しています。

[パナマ運河庁の船舶要件 N-1-2025](https://pancanal.com/wp-content/uploads/2025/02/N01-2025-Vessel-Requirements-Rev-1.pdf#page=9) のパナマックスの定義と水面上高に関する記載をもとに、ゲーム内では全長294.13 m、幅32.31 m、喫水12.04 m、水面上高57.91 mを選船の上限としました。実際の許可条件には船種ごとの違いや例外があります。

200 m級コンテナ船は喫水12 mの軽荷状態を仮定します。8.5 ktはゲーム内の初速です。個々の船の通航可否、指示速力、当日の湖水位や喫水制限は再現していません。

## 橋

径間と高さは次の資料の代表値を使用します。橋の形状、主塔や桁の寸法は簡略化した推定です。アメリカ橋のアーチ形状は簡易な桁で表示します。

| 橋 | 中央径間 | 高さの目安 | 参照先 |
| --- | ---: | ---: | --- |
| アトランティック橋 | 530 m | 75 m | [施工者の説明](https://www.vinci.com/en/newsroom/press-releases/vinci-construction-delivers-atlantic-bridge-panama) |
| センテニアル橋 | 420 m | 80 m | [パナマ観光庁](https://www.atp.gob.pa/wp-content/uploads/2024/05/GUIADEESTUDIOpag.pdf#page=64) |
| アメリカ橋 | 344 m | 61.3 m | [米国水路誌 Pub. 153](https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub153bk.pdf#page=166) |

## 閘室の水面と陸上設備

2027年1月2日に、従来閘門の西列を通る南航コースの描画を改めました。3群の壁、操作棟、門柱は地面に固定され、閘扉は支点を軸に回ります。閘室の水面はそれぞれ独立し、自船は注排水中の水位に追従します。俯瞰では注排水中のカメラの高さを保ち、船橋では眼高を船体に合わせます。船橋からは水位が上がるにつれて岸壁が低く見えます。

- [パナマ運河庁の沿革・閘門の役割](https://pancanal.com/en/history-of-the-panama-canal/)と[閘門の設計](https://pancanal.com/en/design-of-the-locks/)を2027年1月2日に照合。水位の段数と観音開きの扉の参考にしました。水平面を段ごとに描き分け、注排水の流れや水位の実時間変動は省略しています。
- [Panama Canal Museum のガトゥン操作棟](https://www.canalmuseum.com/canalphotos/gatunlocks-017.html)と[Norwegian Cruise Line 掲載の写真](https://www.ncl.com/au/en/shore-excursions/CLN_16/Land-Divided-World-United)を同日に目視照合。白壁、青い腰壁、赤い二段屋根、暗色の開口、扉上部の黄色い手すりを参考に独自形状を作りました。撮影年と改修時期は未確認です。操作棟の寸法、左右の配置、牽引設備、法面、扉角、周囲の地盤高は推定です。太平洋側2群の建物も同じ表現に簡略化しました。
- 資料と写真はいずれも照合専用です。画像・図面・テクスチャは収録していません。商用利用・改変・再配布の許諾は未確認で、プロジェクトのライセンスの対象に含めません。二つの湖面は同梱の地理データを基にした描画用の範囲です。地理データに対する帰属・ライセンスは上記のとおりです。

生成・描画の対象は [水位面と岸の高さ](src/canal-profile.js)、[閘門](src/lock-view.js)、[操作棟と法面](src/lock-banks.js) です。湖面の接続と低地の補正は表示専用です。地形判定、水深、航路、警告、通過時間は従来の値を使います。
