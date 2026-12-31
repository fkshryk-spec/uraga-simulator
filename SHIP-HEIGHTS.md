# 橋をくぐるときの船の高さ

> **対象**　民間船・性能・船体 ／ 橋をくぐるときの船の高さ
>
> **状態**　調査中　船の寸法・性能または造形の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　船の寸法・性能または造形。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

橋の通過判定では、水面からマストやアンテナを含む一番高い部分までの距離を比べます。ゲームの船体模型を水平に置き、模型の水面を基準に測りました。**実船の水面上高は未確認です。実際の航行には使えません。**

たとえば、79 m級フェリーの模型の最高点は水面から24.94 mです。[音戸大橋の桁下表示23.5 m](ONDO.md)を超えます。内航コンテナ船499総トン型の模型は21.4 mです。音戸瀬戸には、この高さの判定に加えて民間船に限るゲーム上の制限があります。

## 船型ごとの判定値

[船型一覧](data/ships.json)の29件を対象とし、航路限定の船型と通常は選択できない模型も含めています。小数点以下の桁数は計算結果を再現するためのものです。

| 船型 | 模型の水面上高（m） | 実船の水面上高 | 模型の出典 |
|---|---:|---|---|
| プレジャーボート | 3.658 | 未確認 | [pleasure](src/boats.js) |
| 高速ジェット船 | 12.46 | 未確認 | [jetfoil](src/boats.js) |
| 内航一般貨物船499総トン型 | 18.8 | 未確認 | [coastal499](src/coaster499.js) |
| 内航コンテナ船499総トン型 | 21.4 | 未確認 | [box499](src/coaster499.js) |
| 内航ケミカル・油タンカー499総トン型 | 18.3 | 未確認 | [oil499](src/coaster499.js) |
| 内航セメント・石灰石船499総トン型 | 19.5 | 未確認 | [cement499](src/coaster499.js) |
| カーフェリー79m級 | 24.94 | 未確認 | [ropax](src/boats.js) |
| フェリー144m級 | 32 | 未確認 | [ferry144](src/civil-ferries.js) |
| フェリー224m級 | 41 | 未確認 | [ferry224](src/civil-ferries.js) |
| コンテナ船200m級 | 44.91 | 未確認 | [container](src/container.js) |
| コンテナ船364m級 | 60.482 | 未確認 | [container364](src/container.js) |
| ばら積み船190m級 | 35 | 未確認 | [bulk190](src/bulk190.js) |
| ケープサイズ級バルカー292m | 46 | 未確認 | [cape290](src/cape290.js) |
| LNG船 | 56 | 未確認 | [lng](src/lng-carrier.js) |
| タンカー180m級 | 38.045 | 未確認 | [tanker](src/coastal-merchant.js) |
| VLCC 330m級 | 70.318 | 未確認 | [vlcc](src/coastal-merchant.js) |
| 1912年 大型客船 | 52.018 | 未確認 | [liner1912](src/ocean-liner.js) |
| 戦艦 131.7m級 | 42.63 | 未確認 | [模型の定義](src/mikasa.js) |
| 外輪船 78.3m級 | 35.936 | 未確認 | [模型の定義](src/historic-ships.js) |
| 駆逐艦 129.5m級 | 24.925 | 未確認 | [模型の定義](src/historic-ships.js) |
| 駆逐艦 118.5m級 A | 23.413 | 未確認 | [模型の定義](src/historic-ships.js) |
| 駆逐艦 118.5m級 B | 22.932 | 未確認 | [模型の定義](src/historic-ships.js) |
| 護衛艦 151m級 | 48.36 | 未確認 | [escort](src/escort.js) |
| 護衛艦 248m級 | 49 | 未確認 | [escort248](src/escort248.js) |
| 護衛艦 161m級 | 48.6 | 未確認 | [escort161](src/escort161.js) |
| 護衛艦 133m級 | 32.5 | 未確認 | [escort133](src/escort133.js) |
| ASEV（想定モデル） | 55.4 | 未確認 | [asev](src/asev.js) |
| 巡洋艦 172.8216m級 | 43.21 | 未確認 | [usCruiser](src/us-cruiser.js) |
| 航空母艦 332.85m級 | 65 | 未確認 | [usCarrier](src/us-carrier.js) |

## 調べた資料と測り方

- 出典　海上自衛隊ホームページの[護衛艦 151m級](https://www.mod.go.jp/msdf/equipment/ships/dd/takanami/)、[護衛艦 248m級](https://www.mod.go.jp/msdf/equipment/ships/ddh/izumo/)、[護衛艦 161m級](https://www.mod.go.jp/msdf/equipment/ships/ddg/kongou/)、[護衛艦 133m級](https://www.mod.go.jp/msdf/equipment/ships/ffm/mogami/)の主要要目。船体の「深さ」を水面からマスト頂部までの高さに読み替えることはできません。[東京湾フェリーの船舶紹介](https://www.tokyowanferry.com/guide/hull/)でも、かなや丸の全長は確認できましたが、水面から最高点までの高さは確認できませんでした。その他の船型の参考資料は[船舶別資料](FLEET.md)と[出典一覧](data/ship-sources.json)にあります。
- [船体生成処理](src/boats.js)では、水面がローカル座標の Y = 0 です。[操船画面](src/view.js)と同じ船型、全長、幅を渡し、部品の拡大縮小と配置を反映した全頂点のうち最大の Y を採用しました。国内用と共通の外観が異なる場合は高い方を使います。高速ジェット船は翼走時の最大上昇量を含めます。
- 海面の波や船体の揺れ、積載の変化、画面表示用の位置調整は含めていません。喫水欄の手入力で模型の高さは変わりません。模型が特定できないときは高さを未確認とします。
- [橋の判定用データ](src/ship-height.js)は、頂点の浮動小数点誤差を考慮して模型の値をミリメートル単位で切り上げています。[再測定テスト](test/ship-height.test.mjs)は `node --test test/ship-height.test.mjs` で実行できます。
