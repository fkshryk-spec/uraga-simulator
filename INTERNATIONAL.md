# 海外の追加海域と出典

> **対象**　海外の民間航路・港 ／ 海外の追加海域と出典
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

浦賀水道を本編とする操船ゲームの追加コースです。参考線、船団、潮流、橋の開閉状態にはシミュレーション用の推定・簡略化があります。航行許可、最新の航行規則、可航水深、橋下の安全を表すものではありません。**実航海には使用できません。**

## 海域別の資料と船の選択

- [マラッカ・シンガポールとドーバー](MALACCA-DOVER.md)
- [黒海西部とホルムズ海峡](BLACKSEA-HORMUZ.md)
- [港の自由航行](PORTS.md)
- [パナマ運河と閘門](PANAMA.md)
- [ボスポラス、ダーダネルス、マゼラン](TURKEY-MAGELLAN.md)
- [チャオプラヤー川](CHAOPHRAYA.md)

海外では民間船を選べます。商船に限る港があります。[港ごとの入港の試算](PORTS.md#入港の可否と水先人)と[海峡・運河の確認範囲](src/passage-audit.js)を分けて表示します。[選船](src/passage-rules.js)では推定した水面上高を理由に出航を止めません。

- スエズは[運河庁規則](https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=75)の通常枠から全長・幅を照合します。船幅・積荷などで変わる喫水条件、特別取扱いの個別審査は未再現です。
- パナマは[運河庁の船舶要件](https://pancanal.com/wp-content/uploads/2021/08/N01-2026-Vessel-Requirements_BMV.pdf)の旧閘門の通常枠を使い、船種別の全長・幅・熱帯淡水喫水を照合します。200 m級コンテナ船は軽荷状態で喫水12 mと仮定します。

## 海岸線・港・水路・橋

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。2026年12月27日時点のデータを [Overpass API](https://overpass-api.de/) から取得しました。両海域の海岸線を閉じて陸地ポリゴンに変換し、細部を簡略化しています。港の表示位置は、港湾地区・民間ターミナルなどの代表位置です。専用施設の詳細は収録対象外です。

[スエズ](data/suez.json)・[ジブラルタル](data/gibraltar.json) のうち、OpenStreetMap を加工した地理データ（陸地、港、建物、橋、運河の参考線）は [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。標高と海峡の分離通航帯の出典は下記のとおりです。

建物はポートサイド・スエズ・イスマイリア周辺に1,389棟、ジブラルタル・タンジェメッド・アルヘシラス周辺に1,420棟を収録しています。用途を問わず外形から面積を近似した直方体に簡略化し、海上にはみ出すものは除外しました。高さは30棟でOSMの高さを採用し、残りは階数×3.2 mまたは面積別の7・10・14 mという推定値です。

## 標高

[Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) の Skadi 標高格子を再標本化してメートル単位に丸め、陸地に適用しています。海底地形の資料には使っていません。ジブラルタルの岩山付近は約50～60 m間隔で標高を収録しました。格子内の最高値は401 mです。標本間の補間や描画の簡略化により尾根や崖の形状は実際と異なります。

- Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers.
- Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.
- [提供元の帰属表示と利用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

## スエズ運河

- ポートサイド港外から大苦湖を経てスエズ湾入口へ南下します。沖合の浚渫航路を含む全長とは区間が異なります。OpenStreetMap の運河中心線をつなぎ、両岸からの距離と屈曲に合わせて平滑化しました。大苦湖内から複線区間に至る北航船用の参考線は一部推定です。[スエズ運河庁の複線区間の説明](https://www.suezcanal.gov.eg/English/About/SuezCanal/Pages/NewSuezCanal.aspx)を参照し、船団の運行時刻や管制手順を簡略化しています。
- [スエズ運河庁の通航規則第54条](https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=75) にある通航速度を、ゲーム内で超過を判定する目安に採用しました。コンテナ船などは16 km/h（約8.64 kt）、喫水44フィートを超える油槽船は載貨状態を想定して14 km/h（約7.56 kt）です。積荷・船種ごとの全例外や個別の許可条件は扱いません。
- スエズ運河平和橋の桁下70 m・主塔154 mは [JICA](https://www.jica.go.jp/english/overseas/egypt/activities/activity15.html)、中央径間404 mは [BridgeInfo](https://bridgeinfo.net/bridge/index.php?ID=344) を参照しました。エル・フェルダン鉄道橋の回転軸間340 mは [設計者の説明](https://www.maffeis.it/index.php/portfolio-items/el-ferdan-railway-bridge-2/) によります。浮橋の種類は [スエズ運河庁の建造資料](https://www.suezcanal.gov.eg/English/Shipyards/PSShipyard/Documents/Marine%20vessels-built.pdf#page=7) を参照しました。開放状態の橋の形状・高さや浮橋の寸法は演出用の推定です。

## ジブラルタル海峡

- 地中海から大西洋へ向かう西航船は北側、東航船は南側を通ります。[IMO COLREG.2/Circ.66 附属書1](https://cimrc.shmtu.edu.cn/_upload/article/files/63/dc/35c66be74d12873254dc88a2ef00/e19dfa3e-82bd-401d-99c2-cc5a3227e6f3.pdf#page=3)（2015年6月1日適用）の経緯度を十進度に変換し、幅0.5海里の分離帯2区間、通航路外縁、予防水域2か所のデータを収録しました。操船用の参考線はゲーム用の経路です。
- [ジブラルタル政府の海況資料](https://www.gibraltar.gov.gi/new/sites/default/files/HMGoG_Documents/Eastside/B.pdf#page=23) と [海峡の潮流を扱った研究](https://os.copernicus.org/articles/22/459/2026/index.html) を参照しました。大西洋から東へ流れる表層水と半日周期の変動を表すため、平均東流1.4 kt、振幅1.8 kt、周期12時間25分の正弦波を仮定しています。強さ・位相はゲーム用の推定で、実際の時刻や海域ごとの観測・予報には対応していません。
