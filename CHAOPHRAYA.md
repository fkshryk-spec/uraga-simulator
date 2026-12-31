# チャオプラヤー川の遡航コース

> **対象**　海外の民間航路・港 ／ チャオプラヤー川の遡航コース
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

タイ湾の河口沖からバンコク港、中心市街を経てラーマ8世橋の少し上流まで、小型艇で川をさかのぼります。参考線は約57.4 kmです。ゲームでは下流に向かう流れを0.8 ktと推定しています。潮汐の影響、洪水、橋の開閉、船舶ごとの通航条件は再現していません。**実航海には使用できません。**

民間船を選べます。市街地までの遡航にはプレジャーボートがおすすめです。[入港の試算](src/harbour-space.js)にはバンコク港進入水路の公表水深と直線部の幅を使います。上流の水深や各橋の下を通れることは保証できません。

## 地形と建物

[地理データ](data/chaophraya.json) の海岸、河岸、中心線、橋と港の位置、建物の外形は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) によります。2026年12月27日に [Overpass API](https://overpass-api.de/) から取得しました。これらのデータと加工部分は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。

- 河口の海岸線に本流の水面をつなぎ、細部を簡略化しました。支流や細い運河は省略しています。参考線は本流の中心線を平滑化し、河口沖の接続を補いました。河口付近の対向船用の約7.7 kmの経路はゲーム用の推定です。
- 港の表示には [プラサムットチェディ桟橋](https://www.openstreetmap.org/node/3667972113) と [バンコク港](https://www.openstreetmap.org/relation/19668389) の代表位置を使いました。
- 川沿いの建物と河岸は公開地図から施設の用途を問わず選定しました。建物は河口、港、市街地と中間区間の川沿いから規模や距離、密度に応じて2,900棟を選び、直方体に簡略化しました。水面に張り出すものは除外しています。高さは29棟で地図の記載値を使い、335棟は階数×3.2 m、残り2,536棟は建物の短辺から推定しました。建物の網羅や外観の精密な再現はしていません。
- 標高は [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) の Skadi 格子から経緯度16秒間隔で抽出した標本です。水深の測量値は含みません。[帰属表示と利用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) に従い、Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.

## 橋

上下線や並設する鉄道を一体化し、12本の橋にまとめています。橋の中心を参考線との交点に合わせ、単純な斜張橋または桁橋で表現しました。実際の橋脚の位置、構造、幅や高さとは差があります。

中央径間は [JICA 橋梁調査の表2.3.2](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=25) と [高速道路の斜張橋に関する表48](https://openjicareport.jica.go.jp/pdf/12234258_02.pdf#page=51) を主に参照しました。**下表の高さはすべてゲーム内の推定値です。** 参考資料には橋桁の高さと船舶の高さ制限が混在します。水位の基準も異なるため、実際の橋下の余裕を表す値としては使えません。

| 下流からの順 | 中央径間 | 設定高 | 高さの参考資料 |
| --- | ---: | ---: | --- |
| カンチャナピセーク橋 | 500 m | 52.2 m | [二次資料](https://en.wikipedia.org/wiki/Kanchanaphisek_Bridge) |
| プミポン2橋 | 398 m | 54 m | [JICA 表2.3.6の船舶高](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| プミポン1橋 | 326 m | 46.3 m | [同表の船舶高](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| トッサマラーチャン橋 | 450 m | 41 m | [径間・高さの二次資料](https://en.wikipedia.org/wiki/Thotsamarachan_Bridge) |
| ラーマ9世橋 | 450 m | 41 m | [JICA の橋梁資料](https://openjicareport.jica.go.jp/pdf/11379229_01.pdf#page=41) |
| クルンテープ橋 | 80 m | 7.5 m | [二次資料](https://en.wikipedia.org/wiki/Krungthep_Bridge) |
| ラーマ3世橋 | 220 m | 32 m | [JICA 表2.3.6の船舶高](https://openjicareport.jica.go.jp/pdf/12023446_02.pdf#page=29) |
| タークシン橋 | 92 m | 12 m | [二次資料](https://en.wikipedia.org/wiki/Taksin_Bridge) |
| プラポッククラオ橋 | 100 m | 8.9 m | [二次資料](https://en.wikipedia.org/wiki/Phra_Pok_Klao_Bridge) |
| メモリアル橋 | 60 m | 7.3 m | [二次資料](https://en.wikipedia.org/wiki/Memorial_Bridge_%28Bangkok%29) |
| ピンクラオ橋 | 114 m | 11.5 m | [二次資料](https://en.wikipedia.org/wiki/Phra_Pin-klao_Bridge) |
| ラーマ8世橋 | 300 m | 10 m | [径間の調査論文](https://www.tandfonline.com/doi/abs/10.2749/101686602777965243) と [高さの二次資料](https://bridgeinfo.net/bridge/index.php?ID=172) |
