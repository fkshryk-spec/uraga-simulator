# 昭和基地の気象と南半球の海氷

> **対象**　交通・通信・気象・通報 ／ 昭和基地の気象と南半球の海氷
>
> **状態**　調査中　時刻・対象範囲・挙動の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　時刻・対象範囲・挙動。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

航海の日付、気象予報の時刻、海氷の集計日は別々に扱う。ゲームの過去航海に最新の観測状況を当てはめたと解釈しないこと。現場の航行判断には使えない。

## 昭和基地の予報

[国立極地研究所の昭和基地IGS点](https://www.nipr.ac.jp/antarctic/jarestations/)は南緯69度00分25秒、東経39度35分01秒。緯度 −69.006944、経度 39.583611 を [Open-Meteo Forecast API](https://open-meteo.com/en/docs) に指定し、基地付近の数値予報モデルの現在値を取得する。気象観測所の実測値ではない。UTCの時刻、気温（地上2 m）、地上10 mの風速と風向、雲量、視程、降水量、天気コードを使う。降水量は応答に記載の集計期間ごとの値。

通信は南極航路の読み込み時にだけ行い、同じ予報期間に続けて開いた場合は応答を共用する。取得失敗時、単位不一致、現在時刻から1時間以上離れた応答の場合は、日付を保持した保存予報に切り替える。保存分がなければ欠測。

[Open-Meteo](https://open-meteo.com/) 提供。データは [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) に基づきモデルの項目を抽出して表示用に整形。[無料APIの条件](https://open-meteo.com/en/terms)は非商用で、1日10,000件、1時間5,000件、1分600件をそれぞれ下回る利用に限る。

## 海氷

[NSIDCの指標の解説](https://nsidc.org/learn/ask-scientist/what-difference-between-sea-ice-area-and-extent)に従い、密接度が15％以上の格子を対象に集計した二つの量を区別する。

| 画面の値 | 集計 | 更新元 |
| --- | --- | --- |
| 海氷域面積（extent） | 対象格子の全面積の合計。南半球の日別値 | [Sea Ice Index 南半球日次CSV](https://noaadata.apps.nsidc.org/NOAA/G02135/south/daily/data/S_seaice_extent_daily_v4.0.csv) |
| 海氷面積（area） | 各対象格子の面積に密接度を乗じて集計。南半球の月平均 | [同月次CSV一覧](https://noaadata.apps.nsidc.org/NOAA/G02135/south/monthly/data/) |

日次CSVにはareaの列がないので日別の海氷面積は欠測。月平均は別の年月で表示する。元資料の単位は百万km²、内部の単位はkm²。南半球の総量や公称25 kmの格子から、昭和基地付近の氷厚、航行可否、ラミング回数は算出しない。

**海氷データの出典**　Fetterer, F., Knowles, K., Meier, W. N., Savoie, M., Windnagel, A. K. & Stafford, T. (2025). [Sea Ice Index, G02135, Version 4](https://doi.org/10.7265/a98x-0f50). National Snow and Ice Data Center, Boulder, Colorado, USA. 南半球の日別extent・月別areaの抜粋。[配布元の引用条件](https://nsidc.org/data/g02135/versions/4)に従い、取得日は[保存ファイル](../data/polar-weather.json)の `accessed` にUTCで記録している。

## 手元での更新

2026年12月29日にゲームの配信元をOriginとして試験した。Open-Meteoはクロスオリジンの読み取りを許可している。NSIDCの上記2種のCSVは許可ヘッダーがない。静的配信の海氷と、ファイルを直接開いた場合の海氷・予報には同梱した日付付きの値を使用する。

`node serve.mjs` による手元プレビューでは、南極航路を選んだときに限り、同一オリジンの専用API `GET /api/polar-ice` で南半球の集計値を読む。転送先はNSIDCの所定のCSVに固定し、外部URLやクエリは受け付けない。サーバーは当日の取得結果をメモリで共有する。航行中にUTC日付が変わった場合は、次に南極航路を選択したときに更新する。失敗時には取得済みの値と日付を維持する。サーバーを再起動すると再取得の対象になる。バックグラウンドの定期実行や公開操作は行わない。

リポジトリ直下で `node scripts/update-polar-weather.mjs` を実行すると、公式CSVから直近の日次値と収録済みの直近の月次値、Open-Meteoの保存用予報を抽出する。入力値が不正な場合は書き込み前に終了する。2026年12月29日の取得例は12月28日の海氷域面積617.7万km²、11月の月平均海氷面積1,029万km²。
