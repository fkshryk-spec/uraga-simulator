# ハバナ港の建物位置と出典

> **対象**　海外の民間航路・港 ／ ハバナ港の建物位置と出典
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

景観用に収録した建物の位置と、その位置を決めた資料をまとめています。高さ、屋根、壁、窓などの外観は模擬用の推定を含みます。現況や水深を示す資料として実航海には使用できません。

## ハバナ港の東岸

旧市街の対岸には、レグラ区に属するカサブランカ地区があります。地区に造船所があることまでを地理の解説に用いました。報道の「4区画」から独立した建物の数、並び、座標を特定することはできません。以前の版で独自に並べた倉庫4棟は削除しました。移設先や個別の建物を示す印は設けていません。

- [Reporte Índigo の地区紹介](https://www.reporteindigo.com/internacional/casablanca-cuba-barrio-ataque-estados-unidos-la-habana-20261228-0040.html) は地区の所属と旧市街との位置関係を説明しています。
- [EL PAÍS の現地取材](https://english.elpais.com/international/2026-12-28/havana-wakes-following-us-attack-there-was-a-smell-of-burning.html) からは、造船所のある地区名だけを採用しました。
- [CBS News の記事](https://www.cbsnews.com/miami/live-updates/cuba-military-strike-updates-south-florida-reactions/) に出てくる区画数は、建物配置の根拠には使っていません。

## 個別に描画する主な建物

座標はシミュレーターで使用する代表点です。世界測地系の十進度で、西経は負数です。OSMを出典とする下表の代表点は2026年12月28日収録の建物外形内にあることを確認しました。小数点以下の桁数は測量精度を表しません。

| 建物・目印 | 北緯 | 経度 | 位置の出典 |
|---|---:|---:|---|
| シエラ・マエストラ客船ターミナル 北桟橋の上屋 | 23.137834 | -82.346829 | [OSM 415366060](https://www.openstreetmap.org/way/415366060) |
| 中央桟橋の上屋 | 23.136703 | -82.3464195 | [OSM 358554268](https://www.openstreetmap.org/way/358554268) |
| 南桟橋の上屋 | 23.135541 | -82.345978 | [OSM 241185592](https://www.openstreetmap.org/way/241185592) |
| 旧市街側の渡船場 Emboque de Luz | 23.133847 | -82.347101 | [OSM 352160584](https://www.openstreetmap.org/way/352160584) |
| ハバナ大聖堂 | 23.1413504 | -82.3518553 | [OSM 23870813](https://www.openstreetmap.org/way/23870813) |
| サン・フランシスコ・デ・アシス聖堂 | 23.137043 | -82.348423 | [OSM 38575195](https://www.openstreetmap.org/way/38575195) |
| エル・テンプレテ | 23.140567 | -82.348940 | [OSM 31868962](https://www.openstreetmap.org/way/31868962) |
| 旧大統領官邸・革命博物館 | 23.141590 | -82.356690 | [OSM 23872614](https://www.openstreetmap.org/way/23872614) |
| プラド通りとマレコンの角の建物 | 23.145269 | -82.358692 | [OSM 23906180](https://www.openstreetmap.org/way/23906180) |
| 国会議事堂（カピトリオ） | 23.135300 | -82.359400 | [GeoNames 6956651](https://www.geonames.org/6956651/el-capitolio.html) |
| プンタ要塞 | 23.146189 | -82.357499 | [OSM 23870781](https://www.openstreetmap.org/way/23870781) |
| モロ要塞の灯台 | 23.150228 | -82.357202 | [OSM 242669481](https://www.openstreetmap.org/way/242669481)・[周囲の歴史的建築](https://www.openstreetmap.org/way/23918434) |

客船桟橋3本と渡船場の区別は[JICA キューバ運輸交通マスタープラン調査報告書の図4.5.5〜4.5.7](https://openjicareport.jica.go.jp/pdf/1000050718_02.pdf#page=8)を参考にしています。[レグラ側の渡船場の建物](https://www.openstreetmap.org/way/1204506608)は収録データで `building=ruins` のため通常の上屋を描いていません。各桟橋や渡船の現在の営業状況は未確認です。

## 一般の街並み

[座標データ data/cuba.json](../data/cuba.json) の `buildings` 配列の先頭8,911件がハバナの一般建物の候補です。各行は経度、緯度、長辺、短辺、高さ、向きの順です。収録時のOSM建物外形を平面に投影して最小外接長方形を求め、その中心を緯度経度に戻した値と照合しています。海上にはみ出すものや、上表の建物と重なるものなどは描画から除外します。道路や広場の空きに建物を自動で追加しません。

- [ハバナ港内の上屋と住宅](../src/havana-harbour.js)・[旧市街](../src/havana-city.js)・[モロ要塞](../src/havana-morro.js)・[入港時の解説](../src/havana-guide.js)
- 地理データ © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)）。国会議事堂の代表点 © [GeoNames](https://www.geonames.org/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。
