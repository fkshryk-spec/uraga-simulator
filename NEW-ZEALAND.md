# ニュージーランドの4港

> **対象**　オークランド、ウェリントン、リトルトン、タウランガ
>
> **状態**　実装済みの4海域。港間を結ぶ連続航行は未実装
>
> **最終更新日**　2026-12-31
>
> **推定・未確認**　曲線と経路の一部は推定。最新の水深、標識、潮位、入出港条件は未確認

出航地図で「ニュージーランド」を検索し、民間船を選びます。各港で港外からの入港、途中からの開始、港内からの出港ができます。**自由航行で到着目標はありません。** 海域図の斜線がエリア外です。境界に近づくと残りの距離が表示され、越えると航行が中断します。実航海には使えません。

## 参考線と資料

| 港 | 参考線の根拠 | 参考水深と注意点 |
| --- | --- | --- |
| オークランド | [Port of Auckland の入港計画](https://www.poal.co.nz/customer-centre/forms-and-resources/bravo-ps-to-fergusson-fx) にあるCSVのうち、Bravoからランギトト水道を通るCOMPORTまでを参照。船型によってAlphaから途中合流。着岸は含みません。 | [Port Information Handbook 2026年10月版 p.7](https://www.poal.co.nz/sites/default/files/2026-10/Port%20Info%20Handbook%20Oct%2026.pdf#page=7) の航路最低浚渫水深は12.5 m。実際の余裕水深の条件は判定に含みません。乗船点は同書p.10の概位を採用しています。 |
| ウェリントン | [CentrePort の標準経由点](https://www.centreport.co.nz/what-we-do/marine-services/pilotage-information) を参照。入港はAlphaからSWP04、出港はSWP05から09です。両者をソーンドン埠頭沖につなぐ部分は推定です。 | [Greater Wellington の2018年港内リスク評価 p.51](https://www.gw.govt.nz/assets/Documents/2022/10/Wellington-Harbour-Risk-Assessment-March-2018.pdf#page=51) にある入口付近の11 mを参考値としています。砂の移動があり、現在の値は未確認です。 |
| リトルトン | [Lyttelton Port Company の推奨経路](https://www.lpc.co.nz/our-services/marine/) を参照。ゴドリー岬沖のBravoからキャンプ湾沖で向きを変え、カシン埠頭沖へ進みます。 | 同社の主航路の維持水深は13.3 m、外側回頭水域の幅は615 m。各岸壁の水深は未確認です。 |
| タウランガ | [Port of Tauranga の船長向け案内 p.18](https://www.port-tauranga.co.nz/wp-content/uploads/Port-information-for-Ships-Masters-1.pdf#page=18) のFoxtrotからタネアを経てステラ水道に至る経由点を参照。Zuluへの切替条件は未確認です。 | [同案内 p.20](https://www.port-tauranga.co.nz/wp-content/uploads/Port-information-for-Ships-Masters-1.pdf#page=20) の外側の進入部は15.8 m、内港航路は14.5 m。[港の浚渫資料](https://www.port-tauranga.co.nz/dredging/) で計画値と区別しています。 |

船の選択では、参考水深以上の喫水を持つ船を対象から外しています。ウェリントンとオークランドはカーフェリー、他の2港はコンテナ船を最初の候補にしています。水深は選択時の比較値です。全域の海底や実際の通航可否は表していません。

## 作り方と利用条件

- [生成処理](scripts/nz-ports.mjs) で経由点の間を曲線と直線で結びました。ウェリントン以外の3港の出港線は、入港線を逆向きにして右へ約46 mずらしたゲーム用の推定です。通航帯の指定ではありません。海図そのものは収録していません。
- 海岸線・桟橋・建物・標識・クレーンの位置には [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) のデータを加工して使用しています。派生データは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) です。Contains data sourced from the [LINZ Data Service](https://data.linz.govt.nz/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- 地表は [EOxCloudless by EOX IT Services GmbH](https://cloudless.eox.at) の2016年の加工済みCopernicus Sentinelデータを切り出し、再投影・再標本化しています。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) が適用されます。陸上標高は [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) 由来です。個別の帰属情報は各港データの `credits` に記載しています。
- 側面標識はOSM収録点から参考線付近の一部のみを抽出しました。灯高、点灯時間の配分、灯達距離、建物の高さ、クレーンの向き、貨物配置には推定を含みます。
