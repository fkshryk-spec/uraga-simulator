# 北海道の流氷と視程

> **対象**　交通・通信・気象・通報 ／ 北海道の流氷と視程
>
> **状態**　調査中　時刻・対象範囲・挙動の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　時刻・対象範囲・挙動。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

国内沿岸の北緯41.5°以北が対象。実航海には使えない。海上警報の配信や航行の許可判定は行わない。

## 霧と視界

- 「現在の日時」と「実天候優先」を選ぶと、[気象庁アメダス](https://www.jma.go.jp/bosai/amedas/)から沿岸17地点のうち18 km以内で最寄りの1地点を照会する。[観測所表](https://www.jma.go.jp/bosai/amedas/const/amedastable.json)の座標と観測所番号を使用。[更新時刻](https://www.jma.go.jp/bosai/amedas/data/latest_time.txt)に対応する3時間単位の地点別JSONから、最新の視程・気温と正時の天気を読む。品質値0、航海時刻と視程観測時刻との差35分以内を基本とする。1時間を超えた天気を描画に用いない。時刻は日本時間で併記する。陸上の視程を海上に適用した結果は推定。気象庁の公開画面用データは仕様変更や欠測の可能性がある。
- 観測を使えない場合は既存の数値予報または推定値を使い、手動天候はそちらを優先する。[釧路の海霧](https://www.data.jma.go.jp/cpd/j_climate/hokkaido/column_fog.html)を参考に、欠測時は道東太平洋側で5〜9月、特に6〜8月に霧を出しやすくした。個別の霧の発生、濃淡、視程の閾値はゲーム用の推定。手動の霧は380 m。
- [海上警報・予報の解説](https://www.jma.go.jp/jma/kishou/know/kurashi/umiyoho.html)と[海上分布予報](https://www.jma.go.jp/jma/kishou/know/kurashi/umi_bunpu.html)を確認。海域別の警報と緯度・経度各0.5°格子の予報は船位の実測値と異なる。画面から[現在の海上警報・予報](https://www.jma.go.jp/bosai/seawarning/)にリンクする。警報や予報図のリアルタイム取込は行わない。
- 視程1 km未満で減速・見張りを促す。この閾値はゲーム上の目安で、海上濃霧警報の発表基準とは異なる。[海上衝突予防法第35条](https://laws.e-gov.go.jp/law/352AC0000000062?occasion_date=20250514)、[航法規則集 第35条](https://navcen.uscg.gov/sites/default/files/pdf/navRules/Handbook/NavRules_Handbook_Corrected_08_08_2024.pdf)を参照。通常の航行中の動力船を想定し、対水の行き足に応じた長音回数を文字で例示する。自動吹鳴、漁具使用中や操縦性能制限船等の信号は再現していない。模擬レーダーは北を上とし、画面の船の相対位置を半径3海里に投影したもの。陸地、クラッター、実際の反射や電波の遮蔽は含まない。

## 流氷

- [オホーツク海の解説](https://www.jma.go.jp/jma/kishou/books/seaice_okhotsk/seaice_okhotsk.pdf)、[海氷分布図](https://www.data.jma.go.jp/kaiyou/db/seaice/okhotsk/okhotsk_extent.html)、[釧路地方気象台の説明](https://www.data.jma.go.jp/kushiro/bosai/season/KushiroWinter.html)を参照。道東太平洋側での漂着は数年に一度の例。2月の「流氷期」設定に限って釧路沖の漂着を演出する。日々の実測分布、実際の発生日を示すものではない。
- オホーツク海沿岸は1〜4月、小樽沖には流氷を配置しない。日付・海域で密接度、粒径、厚みを変え、海流・風と海域別の補正で漂流させる。境界・係数・漂流方向は推定。船団、氷級や氷圧による通航制限の再現は含まない。
- [利用条件](https://www.jma.go.jp/jma/kishou/info/coment.html)に従い気象庁の情報を加工して表示。画像や予報図は転載していない。実装は[気象と海氷の計算](src/hokkaido-weather.js)および[流氷の描画](src/north-effects.js)を参照。
