# 港の建物位置の照合例

> **対象**　地形・建物・設備・資料 ／ 港の建物位置の照合例
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

チリのプンタ・アレナス港周辺で、[収録データ](../data/magellan.json)の建物133件を2種類の公開データと照合しました。港名ラベルの代表点とは別に、建物の中心と平面の大きさを調べています。今回の照合で建物の追加や移動はしていません。

## 照合結果

対象は西経70.882度から70.850度、南緯53.145度から53.122度の範囲です。各データの中心がこの範囲に入るものを抽出しました。

| 照合資料 | 範囲内の候補 | 収録133件のうち中心差5 m以内 | 同10 m以内 | 同20 m以内 | 10 m以内かつ面積比0.5〜2倍 |
|---|---:|---:|---:|---:|---:|
| Google Open Buildings v3（信頼度0.829以上） | 734 | 73 | 98 | 122 | 83 |
| Overture Maps Buildings（表示用タイル） | 595 | 114 | 122 | 126 | 122 |

収録建物ごとに最も近い候補を1件選びました。距離は緯度1度を111,319 m、経度1度をその値に緯度53.12158度の余弦を掛けた長さとして近似しました。面積比は候補の平面積を収録した建物の幅と奥行きの積で割った値です。Googleは配布元の面積・重心、Overtureはタイル内の最初の外周から求めた面積・重心を使いました。後者は角の簡略化や投影誤差、複数部分・中庭の影響を受けます。

近接は同一建物の証明になりません。同じ候補が複数回選ばれる場合もあります。建物の分割方法、衛星画像の撮影時期、コンテナの誤検出などでも件数が変わります。OvertureにはOpenStreetMapとGoogle由来のデータも入っており、2資料の一致を独立した二重の裏付けには使えません。高さ・用途、他港の精度はこの集計では評価していません。

## 取得元と利用条件

- [Google Research｜Open Buildings](https://sites.research.google/open-buildings/) のv3（2023年5月に推論）。[S2レベル4の区画 bdb](https://storage.googleapis.com/open-buildings-data/v3/polygons_s2_level_4_gzip/bdb_buildings.csv.gz) の全299,290件中、範囲内は3,023件でした。[区画別の推奨閾値](https://storage.googleapis.com/open-buildings-data/v3/score_thresholds_s2_level_4.csv)で適合率90%相当の0.829以上を集計しました。この港での適合率を保証する値ではありません。配布条件はCC BY 4.0またはODbL 1.0を選択でき、今回は[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)に基づき抽出・集計しました。日本の港はv3の対象地域に含まれません。
- [Overture Maps Foundation｜Buildings](https://docs.overturemaps.org/guides/buildings/) の2026-12-16.0版。[公式のPMTiles配布方法](https://docs.overturemaps.org/examples/overture-tiles/)に従い、`tiles/2026-12-16.0/buildings.pmtiles` のズーム13・列2483・行5528から `building` 802件を読みました。表示用のタイルと全件版のデータには差があり得ます。[帰属・利用条件](https://docs.overturemaps.org/attribution/)により建物データは[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)です。© OpenStreetMap contributors, Overture Maps Foundation。提供元にMicrosoft Global ML Building Footprints、Google Open Buildingsなどを含みます。
- シミュレーターの地図の出典は[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、ODbL 1.0です。このページは比較方法と集計値のみを掲載し、取得した個別の建物形状や衛星画像は配布していません。
