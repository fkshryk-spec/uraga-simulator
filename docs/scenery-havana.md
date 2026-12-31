# ハバナ湾から見える街並み

> **対象**　海外の民間航路・港 ／ ハバナ湾から見える街並み
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

入港する船の進行方向に向かって、左舷にカサブランカ、右舷に旧市街が見えます。入港船を湾内から振り返って撮る場合は画面の右がカサブランカ、左が旧市街です。レグラ区にはカサブランカ地区と、その南の市街地があります。

## 地形・建物の位置

- 海岸線、桟橋、一般建物の外形は [data/cuba.json](../data/cuba.json) に収録した © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) のデータです。[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) が適用されます。緯度・経度と方位を保ち、四隅と各辺の中点が水上に出る場合は外接長方形を縮めるか、描画を省きます。地図の空き地に住宅を生成する処理はありません。
- 高さは [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) の Skadi 1秒角格子を収録した [標高データ](../data/havana-relief.json) から補間しています。[収録手順](../scripts/havana-relief.mjs) と [海岸付近の高さの補正](../src/havana-terrain.js) を公開しています。建物や樹木の影響を含むため、実測された敷地の高さとは差があります。
- カサブランカの Artes、Echarte、Carretera del Asilo、レグラの Maceo、Martí など17区間の道路中心線は同じOSM収録分です。[街並みのコード](../src/havana-neighbourhoods.js) の `streets` の各キーがOSMのway番号です。例として [Artes](https://www.openstreetmap.org/way/297553023)、[Martí](https://www.openstreetmap.org/way/420149994) を参照できます。
- モロの灯台、プンタ要塞、大聖堂、シエラ・マエストラ客船ターミナルの各桟橋と旧市街の歴史的建築は[建物別の位置と出典](havana.md)に記載しています。

### 東岸の住宅外形の補足

[Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) の Cuba、2026年2月3日版、QuadKey `032023230` から、カサブランカ21件とレグラ36件の合計[57件](../src/havana-homes.js)を収録しました。海岸線から32m以上内陸にあり、OSMの道路や収録済みの建物外形と重ならない住宅程度の大きさの輪郭を選びました。画像から機械的に抽出したデータのため、位置も用途も推定です。実際の住宅数を示すものではありません。

最小外接長方形の中心と方位を使い、長辺と短辺をそれぞれ93%に縮めています。高さが不明な場合は面積に応じて5mまたは8mを設定しました。色、窓、屋根などの装飾は推定です。Microsoft のデータは [CDLA-Permissive-2.0](CDLA-Permissive-2.0.txt) で提供されています。

## 東岸の目印

| 目印 | 位置・寸法に用いた資料 | 外観の推定範囲 |
|---|---|---|
| ハバナのキリスト像 | [OSM 1551270928](https://www.openstreetmap.org/node/1551270928) の[表示座標](https://mapcarta.com/es/N1551270928)を代表点とし、[キューバ観光ガイド](https://www.cuba.travel/Portals/0/Publicaciones/Destinations/Habana/Gu%C3%ADa%20gratis%20para%20viajar%20a%20La%20Habana%202020.pdf?ver=VRkIdZnzlvq-tZ-VIEacUw%3D%3D#page=28)の像20m、台座3mを採用 | 服のひだ、手の形、台座幅、向きは海上から見える輪郭の概略です。 |
| ラ・カバーニャ | [ユネスコ世界遺産 204-003](https://whc.unesco.org/en/list/204/maps/) の登録地代表点と面積 | 海側の歴史的な石壁を地形に沿って簡略化しました。長さ、屈曲、色、高さは推定です。 |
| カサブランカの教会 | [OSM 1558389699](https://www.openstreetmap.org/way/1558389699) の建物外形 | 東岸の同じ敷地から通常の住宅を除き、身廊と屋根、鐘楼を簡略化しています。 |
| レグラの聖母教会 | [OSM 39075952](https://www.openstreetmap.org/way/39075952) の建物外形 | 屋根、壁、窓と鐘楼の高さや形状は推定です。 |

## 模擬用の外観

- 丘の住宅は地面の高低差を基礎の高さで吸収します。階数、壁の塗装、窓、庇、屋根の形、植栽、道路の幅や舗装は模擬用の推定です。壁と樹木はプログラムで描いています。写真や他者の3Dモデルを貼り込んでいません。
- 岸壁の輪郭に沿う防舷材、係船柱、街灯、はしご、荷役クレーンや船台は[岸壁の描画処理](../src/havana-harbour.js)で追加する装飾です。クレーンと船台は十分な奥行きがある平らな岸壁の陸側に限り、既存の建物から離して配置します。台数、位置、形式は推定です。
- レグラ側の遠景に見える円筒形は、収録時のOSMの `man_made=storage_tank` が集中する約500m四方の区画から作った集合シルエットです。個々の設備の位置、個数、大きさ、用途や現況を示すものではありません。
- この景観はシミュレーター用です。航路、水深、通航可否や現況の判断には使用できません。
