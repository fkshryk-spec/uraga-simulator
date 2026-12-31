# 中東・北米補給地・南大西洋の港湾風景

> **対象**　海外の民間航路・港 ／ 中東・北米補給地・南大西洋の港湾風景
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[制作スクリプト](scripts/supply_models.py) で Blender 4.5.9 から [12メッシュの GLB](assets/harbor/supply.glb) を生成。[描画](src/supply-landmarks.js) では端末内で展開し、地形に重ねます。写真、海図、他者のモデルは複製していません。参照先の資料には各サイトの利用条件が適用されます。以下は模擬景観です。実航海には使えません。

## 補給と港湾活動

係船位置、設備、外観は推定です。船は付近の水面、フレアは近傍の陸上で簡略地形と一致する場合に配置します。居場所を観測したAIS船や、実在施設の稼働状況を示すものではありません。

|海域|対象|表現|
|---|---|---|
|北西航路|ポンド・インレット、レゾリュート、グジョア・ヘイブン、ケンブリッジ・ベイ、クグルクトゥク、トゥクトヤクトゥク|補給用はしけ・小型作業船|
|アラスカ北岸|ノーム、コツェビュー、レッドドッグ沖、ウェインライト、ウトキアグヴィク沖、プルドー湾沖、カクトヴィク沖|同上|
|アラスカ南側|ダッチハーバー、アンカレッジ、コディアック、バルディーズ|同上|
|中東・紅海|カサブ、マスカット、スール、ドバイ、ドーハ、クウェート、サラーラ、アデン、ジブチ|木造動力ダウ、舷側の木張り、高い船首、帆桁、船室|
|中東|ラス・タヌラ、ラスラファン、カルハット、ジュバイル、ヤンブー|フレアスタックのトラス・作業床と発光する模擬炎|

参照は [ヌナブト準州の海上輸送](https://www.gov.nu.ca/en/transportation/sealift-services)、[北西準州の補給](https://dot.alaska.gov/stwdmno/ports/assets/pdf/northern_waters_final.pdf#page=26)、[アラスカ州の地域港資料](https://www.inf.gov.nt.ca/en/services/exploring-barge-delivery-biomass-remote-communities)、[ドバイの旧市街と船](https://www.visitdubai.com/en/articles/discover-dubais-old-town)、[世界銀行のフレア解説](https://www.worldbank.org/en/programs/gasflaringreduction/gas-flaring-explained)。活動の背景のみを参照しました。

## アフリカ南端とセントヘレナ島

|地点|緯度・経度の目安|再現と資料|
|---|---|---|
|ケープタウン|−33.959, 18.410|[テーブルマウンテン](https://www.sanparks.org/parks/table-mountain/what-to-do/attractions/table-mountain)。約1,085 mの平頂と段状の岩壁。頂上の詳細形状、裾は推定|
|ケープポイント|−34.35359, 18.49023／−34.35706, 18.49719|[旧灯台](https://www.sanparks.org/parks/table-mountain/explore/heritage/old-cape-point-lighthouse)と[新灯台](https://www.sanparks.org/parks/table-mountain/explore/heritage/new-cape-point-lighthouse)。円塔と角塔を別モデルとし、旧塔は無灯。[位置の参考](https://www.lighthousessouthafrica.com/uploads/1/3/7/1/137110215/cape_point_lighthouse__new_.pdf#page=2)。灯弧・灯質は未再現|
|ジェームズ湾・ルパート湾|−15.9203, −5.7201／−15.9159, −5.7074|断崖と細長い谷、ジェームズタウンの街路沿いの建物列は模式化。[島の紹介](https://sthelenatourism.com/top-experiences/)|
|ディアナ峰|−15.97260, −5.70026|[測量基準点](https://www.sainthelena.gov.sh/wp-content/uploads/2012/08/Geodetic_Datum_Modernisation_for_St-Helena_v3-FINAL.pdf#page=9)に基づく位置。[島の観光資料](https://sthelenatourism.com/adventure-week/)の約823mを採用。標高818mとする[地名データ](https://www.geonames.org/3370993)もあり、山容は推定|
|ロングウッド・ハウス|−15.95004, −5.68305|[歴史資料](https://fondationnapoleon.org/en/activities-and-services/telling-history/napoleon-year-2021/2021-annee-napoleon-domaines-nationaux-de-sainte-helene-the-french-domains-on-st-helena/)と[位置の参考](https://en.wikipedia.org/wiki/Longwood_House)。平屋の主棟・別棟・庇・窓・樹木は推定|
|旧墓所|−15.95852, −5.69817|[位置の参考](https://johntyrrell.blogspot.com/2008/03/valley-of-tomb-napoleons-burial-place.html)。石の覆いと柵・庭。位置、外観とも推定。1821年埋葬、1840年改葬。[経緯](https://en.wikipedia.org/wiki/Valley_of_the_Tomb)|

谷や山の内側の小さな建物は海上から隠れる場合があります。現地の地表面標高を詳細に復元したものではありません。
