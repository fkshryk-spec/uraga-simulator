# 潮流パネルの4地点の推定値

2027年1月1日。ゲームの潮流パネル用。操船物理や水深は変更していません。実航海には使えません。

## 収録範囲

2026年12月1日 00時から2027年1月7日 23時まで。すべて日本時間です。収録外では数値を表示せず、12月25日 08時の例を開けます。その時刻の浦賀水道はモデル主軸に沿って171°・1.3 ktです。針路170°では順流、350°では逆流の判定になります。

## データと計算方法

[Open-Meteo Marine](https://open-meteo.com/en/docs/marine-weather-api) が提供する [Copernicus Marine 表層流 SMOC](https://data.marine.copernicus.eu/product/GLOBAL_ANALYSISFORECAST_PHY_001_024/description) を加工しました。Generated using E.U. Copernicus Marine Service Information. [出典 DOI](https://doi.org/10.48670/moi-00016) ／ [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。データライセンスと[無料 API の利用条件](https://open-meteo.com/en/terms)は別です。パネルは計算済み係数のみを使い、API へ接続しません。

[4地点の取得指定](https://marine-api.open-meteo.com/v1/marine?latitude=35.275,34.581,32.58,33.92&longitude=139.781,136.988,130.18,132.62&hourly=ocean_current_velocity,ocean_current_direction&timezone=Asia%2FTokyo&start_date=2026-11-26&end_date=2027-01-07&wind_speed_unit=ms&cell_selection=nearest&models=meteofrance_currents) で1月1日に取得した毎時値を使用。再取得時に予報が更新される場合があります。各点1,032時間、欠測なし。約8 km格子で潮汐・海流・波の影響を含みます。海峡中央の実測値ではありません。

- 11月26日から12月31日の36日で東・北成分を定数と6分潮 M2・S2・N2・K1・O1・Q1 の正弦・余弦に最小二乗で当てはめました。定数成分を除き、振動が最も大きい軸に投影しました。周波数は [NOAA 技術資料 Appendix C](https://tidesandcurrents.noaa.gov/ofs/publications/CS_Techrpt_024_SkillAss_WLsCUs_2006.pdf) を参照。短期解析では近い周期を十分に分離できません。
- 1月1日から7日の168時間を当てはめから除外し、同じ格子・同じ軸の平均を除いた SMOC 値と比較しました。表の誤差はこの内部比較の二乗平均平方根です。予報を含む同一モデル内の差であり、実海域の精度は未確認です。
- 取得した JSON を入力として `node scripts/fit-nearby-streams.mjs input.json data/nearby-streams.json` で係数を再計算できます。

| 海域 | モデル格子 北緯、東経 | 主軸方位 | 内部比較の誤差 |
| --- | --- | --- | --- |
| 浦賀水道 | 35.250°, 139.750° | 351° / 171° | 0.127 kt |
| 伊良湖水道 | 34.583°, 137.000° | 019° / 199° | 0.091 kt |
| 早崎瀬戸 | 32.583°, 130.167° | 283° / 103° | 0.172 kt |
| 釣島水道 | 33.917°, 132.583° | 033° / 213° | 0.106 kt |

## 海上保安庁の案内

[横須賀港沖・旧第三海堡](https://www6.kaiho.mlit.go.jp/tokyowan/currenttide.html) と [伊良湖水道](https://www6.kaiho.mlit.go.jp/isewan/currenttide.html) は各センターの現況案内を直接参照できます。表の推定には使っていません。特に伊良湖は格子の流向が[海保の伊良湖水道資料](https://www1.kaiho.mlit.go.jp/KAN1/tuho/2017/tide_rp0412.pdf#page=5) の北西・南東方向と違い、水道中央の流れを再現できません。[早崎瀬戸の調査資料](https://www1.kaiho.mlit.go.jp/kenkyu/report/rhr39/rhr39-03.pdf) と [瀬戸内海の参考資料](https://www.kaiho.mlit.go.jp/seisaku/10hsetonaka.pdf) も対象日の時刻別推算ではありません。

## 忽那諸島・伊予灘の局地補間（2027-01-02）

海上保安庁 [平成29年及び30年潮汐表修正版](https://www1.kaiho.mlit.go.jp/KAN1/tuho/2017/tide_rp0412.pdf#page=13) の最強時の時差、強さの比と流向を参考にした独自のゲーム用近似。釣島側13点には上記の SMOC 釣島相当格子の軸成分、南側6点には既存の速吸瀬戸の時系列を利用。最強時の差だけを位相に適用し、転流ごとの時間差、潮目、海底地形に沿った流れは未再現。楕円の広がりは推定し、距離の二乗の逆数と境界減衰でベクトルを合成。補正後の参照時刻が各データ期間外ならその点は使わない。現行の局地予報、実測値、操船の目安としては使えない。

## 操船側への反映　2027年1月2日

- 備讃瀬戸は [第六管区海上保安本部](https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/tidalc_forecast.html) の既存推算時系列（34°25′N 133°57′E、西向き正）を潮流パネルと共有。伊良湖水道は上記 SMOC 成分の時刻・符号・大きさを共有し、[海上保安庁の水路誌追補](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-01.pdf) を参考に狭い部分で北西・南東と仮定した。モデル主軸、実際の流向と同一ではない。[伊勢湾海上交通センター](https://www6.kaiho.mlit.go.jp/isewan/currenttide.html) は現在の状況の照合用で、その値を過去や他の日付に代入していない。
- 津軽・スンダ・ホルムズ・シンガポールは海峡ごと3格子、計12格子。2026-12-01～2027-01-07 JSTの912時間。Open-Meteo提供の Copernicus Marine SMOC を東向き・北向き成分に変換し、cm/s単位に丸めてdata/passage-currents.jsonへ収録。node scripts/coastal-currents.mjs で取得URLを表示し、応答JSONのファイル名を引数にして再作成できる。向きは流れの行き先。時計方向をそのまま補間せず、ベクトルで毎時値を補間した。
- 空間重みと減衰距離はゲーム用推定。広域モデルの潮汐・波・海流を含む表層流なので二重加算を避ける。対象外や期間外では既存の処理に戻す。従来の出発地海況や手動設定が優先される場合がある。港や岸近くの流れ、転流時刻と左右岸の差の一致は未検証。世界の全海域やすべての港へ一律には広げていない。
