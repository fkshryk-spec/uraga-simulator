# 北極海を進むときの氷況と船団

> **対象**　遠洋・極域 ／ 北極海を進むときの氷況と船団
>
> **状態**　調査中　航程・環境再現の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　航程・環境再現。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**実航海不可。** 画面の許可・通報・護衛はシミュレーター内の設定です。実船に対する通航許可や運航判断には使えません。

初期設定は9月で、船団の中の商船を操ります。冬の東シベリア海、夏のカナダ北極諸島、サベッタ方面で、同じ船を選んでも氷況と通航条件が変わります。単独・通常・補助砕氷船付き・近接曳航を選んで比較できます。

## 氷況の出典と取得範囲

- [カナダ環境・気候変動省の全球海氷海洋予測 GIOPS](https://eccc-msc.github.io/open-data/en/msc-data/nwp_giops/readme_giops/) を [GeoMet WMS](https://eccc-msc.github.io/open-data/en/msc-geomet/wms/) の GetFeatureInfo で照会します。通常の日次予報、全球0.2度格子、3時間ごとの有効時刻です。船の現在位置とシミュレーション時刻を使います。衛星画像そのものは取り込みません。
- 対象は現時刻の12時間前から9日先までです。この範囲でも配信時刻外や陸地扱いの格子では欠測します。予報基準時刻が48時間以上古い値、有効時刻が3時間以上離れた値、照会位置から24 km以上離れた値、欠測符号、異なる予報回の混在を避けます。地形が細かい海峡では隣の海面や陸の影響があります。
- 海氷面積率 GL を10倍して密接度に、単位面積当たりの氷体積 GE と積雪体積 SDV を海氷面積率で割って推定氷厚と積雪深に換算します。面積率5%未満では割り算を避けます。内部圧力 SIII は 25,000 N/m を模擬上限とする指数に換算します。漂流速度は UUI の長さから換算し、方向は風と海流から推定します。厚さや速度などの欠測時は個別に推定を補います。
- 予報から外れた9月の設定に、冬の実況を当てはめません。一次情報を取得できない場合は画面に「一次情報未取得・推定」と表示します。月・緯度・経度・海峡・風・流れによる模擬値です。氷の発達段階、多年氷の分率、氷丘脈、定着氷、氷盤サイズ、船の抵抗、着氷の影響は常に推定です。
- [カナダ氷況局の現況図](https://www.canada.ca/en/environment-climate-change/services/ice-forecasts-observations/latest-conditions.html)、[各国の氷況図目録](https://nsidc.org/iicwg/ice-chart-catalog)、[Copernicus Marine の北極海氷モデル](https://data.marine.copernicus.eu/product/ARCTIC_ANALYSISFORECAST_PHY_ICE_002_011/description) は参考資料です。ロシア側管理者の予報、AARI・カナダ氷況局の氷況図の図形や発達段階の自動判読、AISによる開通確認、特定年の史実の再現は含みません。

Data Source: Environment and Climate Change Canada. [Data Services End-use Licence](https://eccc-msc.github.io/open-data/en/licence/) · [Usage policy](https://eccc-msc.github.io/open-data/en/usage-policy/). 各値の換算、表示、判定は本シミュレーター独自のものです。

## 判定と簡略化した規則

- [IMO 極地コード](https://www.imo.org/en/ourwork/safety/pages/polar-code.aspx) と [極地水域での運航・燃料油の規制](https://www.imo.org/en/mediacentre/hottopics/pages/polar-default.aspx) に基づき、適用船の極地船舶証書、区分 A・B・C、運航マニュアルを案内します。北極海での特定の重油の燃料使用・燃料用運搬には例外や経過措置があります。
- [北極海航路管理者の Arc7 許可例](https://nsr.rosatom.ru/upload/iblock/e7c/227042223_r-Yakov-Gakkel_signed.pdf) では期間・海域・氷況で単独航行と護衛の条件が分かれます。個船への2024年の例です。実装は管理区間で許可を得た想定を切り替え、西側と東側、季節、氷級、圧力で模擬判定します。個別の許可証、区域別条件表、法令の全例外は再現していません。
- [カナダの VTS 規則改正案内](https://tc.canada.ca/en/marine-transportation/marine-safety/ship-safety-bulletins/coming-force-vessel-traffic-services-zones-regulations-sor-2025-275-ssb-no-06-2026)、[航行支援情報](https://www.canada.ca/en/canadian-coast-guard/corporate/publications/ice-navigation-in-canadian-waters/chapter-1-icebreaking-shipping-support-services.html)、[AIRSS](https://tc.canada.ca/en/marine-transportation/publications/tp-12259e-arctic-ice-regime-shipping-system-airss-standard) を参考に、300総トン以上等、対象船の原則24時間前通報を簡略案内します。実際は船種や積荷、航行区域等による違いがあります。
- [IMO MSC.1/Circ.1519 の POLARIS](https://pame.is/images/03_Projects/POLARIS/MSC.1_Circ.1519.pdf) の付録、表1.1～1.3を参照しました。開水面を含め各氷種の密接度の合計を10とし、氷種別の密接度と船の氷級別リスク値の積を合算します。腐朽を前提とする軽減は行いません。PC級の RIO が−10以上0未満の場合に減速、−10未満は特別検討域として進入を制限します。IA 級では負値を特別検討として扱います。Arc7 はゲーム内の計算だけに PC4 の係数を仮置きしました。両規格の同等性は保証しません。
- 砕氷船は元の氷況、後続船は砕氷後の開水率と船幅差による未破砕部分を考慮して別々に RIO を計算します。護衛に一律10を加える扱いはしません。船団の順序、隻数、停止距離、間隔、幅、喫水、横からの救援の所要時間は模擬値です。[カナダの氷海航行資料 第4章](https://www.canada.ca/en/canadian-coast-guard/corporate/publications/ice-navigation-in-canadian-waters/chapter-4-navigation-ice-covered-waters.html) を参照しました。近接曳航は民間船による仮想設定です。カナダ沿岸警備隊の砕氷船は同資料で密着曳航装備を持たないとされています。

## 表現上の限界

各船は民間船に限定した架空の代表船型です。船団は航路に沿う位置関係を模擬します。個々の船の機関や曳索に作用する力まで独立に解いていません。船団の組み替えは氷況のしきい値で行います。手動の密接度はゲーム用の上書きです。実在の船団、現時点の閉塞、特定の期間の開通を示すものではありません。除雪車の外観・配置・作業範囲は演出で、作業員には既存の Blender 製係留作業員モデルを再利用します。
