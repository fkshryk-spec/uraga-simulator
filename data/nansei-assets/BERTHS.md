# 鹿児島・沖縄航路の寄港地と目印

この試作はゲーム専用です。港口の線、接岸位置、標識の見え方を実際の航海や入出港の判断に使わないでください。

## 位置の読み方

地理院タイル（標準地図・全国最新写真）を加工して作成しました。[国土地理院のタイル一覧](https://maps.gsi.go.jp/development/ichiran.html)と[コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)を参照してください。位置と形状の参考にした地図、写真、事業図をゲームのテクスチャには使用していません。外部資料の権利と利用条件はそれぞれの提供元に従います。

- 座標は十進度の [経度, 緯度] です。岸壁の端と建物中心は主にズーム17の地図・写真を港湾図や乗り場案内と照らして読み取り、Webメルカトルから変換しました。小数の桁数は変換結果を保存するためのもので、測量精度を表しません。
- `quay` はシミュレーター内で使う接岸面の両端です。岸壁番号が確認できない港では、旅客棟やフェリーの表示に近い岸壁面から区間を選びました。施設の公称寸法と載せた区間の長さには読み取りや丸めによる差があります。
- `approach` は岸壁前の水域から港外へ向かう順の点列です。地理院地図や空中写真で防波堤や港口の位置を見ながら置いた全59点はゲーム用の推定です。実船の航跡、法定航路の中心線、測深済みの可航水域を表しません。
- `buildings` には中心、幅・奥行きの目安（m）、幅方向の方位（北から時計回りの度）を記録しました。全件で `estimated` を有効にしました。建物の用途、縮尺、高さ、色と現況には未確認部分があります。撮影時点の違いや改修による差もあります。

## 旅客岸壁とターミナル

表の「旅客棟」は地理院地図、「乗り場」は運航会社の案内にリンクしています。施設の水深・法令は[港別の資料](PORTS.md)を参照してください。

| 港 | 旅客棟の推定中心（経度、緯度） | ゲームで選んだ面と資料 |
| --- | --- | --- |
| 鹿児島新港 | [130.56871, 31.58041](https://maps.gsi.go.jp/#17/31.58041/130.56871/) | [県の新港区施設写真と寸法](https://www.pref.kagoshima.jp/ak16/infra/port/minato/kagoshima/shinkou/sinkouku-page1.html)と[乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3714/)から6号岸壁側の約190 m。 |
| 名瀬 | [129.49486, 28.38762](https://maps.gsi.go.jp/#17/28.38762/129.49486/) | [九州地方整備局の供用資料と航空写真](https://www.pa.qsr.mlit.go.jp/nishinoomote/newtopics/240322kisyahappyou.pdf#page=2)に従い、本港地区2号岸壁の220 mを使用。2024年4月から旅客船が利用。1号との間にある新旅客棟の位置は資料中の建設中の表示から推定。[新旅客棟の供用式典](https://www.pref.kagoshima.jp/chiji/ugoki/2612/261220.html)・[乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3173/)も参照。 |
| 亀徳 | [129.02390, 27.73812](https://maps.gsi.go.jp/#17/27.73812/129.02390/) | [乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3109/)の東側約220 m。岸壁号数と便ごとの使用範囲は未確認。 |
| 和泊 | [128.66557, 27.39820](https://maps.gsi.go.jp/#17/27.39820/128.66557/) | [乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3110/)の南西側約190 m。岸壁号数と便ごとの使用範囲は未確認。 |
| 与論 | [128.40040, 27.03910](https://maps.gsi.go.jp/#17/27.03910/128.40040/) | [乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3111/)がある供利地区の約190 m。[鹿児島県の港別施設表](https://www.pref.kagoshima.jp/aq01/chiiki/oshima/chiiki/zeniki/gaikyou/documents/127876_20260423151810-1.pdf#page=8)を亀徳・和泊・与論の区間長の参考にしました。茶花地区への変更は再現していません。 |
| 本部 | [127.87997, 26.64050](https://maps.gsi.go.jp/#17/26.64050/127.87997/) | [県の事業図](https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/020/443/2802_motobukou_zu.pdf)と[乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3112/)から、旅客棟寄りの約190 mをゲーム用に選定。岸壁全体の延長は別途資料に記載。 |
| 那覇 | [127.67027, 26.21076](https://maps.gsi.go.jp/#17/26.21076/127.67027/) | [那覇ふ頭地区図](https://nahaport.jp/userfiles/files/R6NahaWharfArea.pdf)と[乗り場](https://www.aline-ferry.com/stop-guide/kagoshima/3113/)から旅客待合所前の約165 mを選定。実際の便ごとの割り当ては未確認。 |

## 岸から見える施設

- 名瀬の長浜地区の約280 mの岸壁は[鹿児島県の港湾計画図](https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/documents/10632_20230113135119-1.pdf)と斜めの岸壁線を照合し、`otherQuays` に分けました。フェリーの発着面は本港地区です。資料の年度による1号・2号岸壁の寸法の差は港別資料を参照してください。
- 旅客棟7棟に加え、倉庫・上屋などの屋根を持つ建物20棟を代表として選びました。平面図と空中写真で建物の存在を確認し、用途が不明なものについては屋根の形状を基に倉庫型の模型を当てています。
- [名瀬の湾口西側](https://maps.gsi.go.jp/#17/28.40191/129.49571/&base=seamlessphoto&ls=seamlessphoto&disp=1)の4基と[那覇の港口北側](https://maps.gsi.go.jp/#17/26.21733/127.66348/&base=seamlessphoto&ls=seamlessphoto&disp=1)の8基は写真で確認した円形の槽などです。内容物と用途は未確認です。
- [那覇の国際コンテナターミナル](https://maps.gsi.go.jp/#16/26.2350/127.66730/&base=seamlessphoto&ls=seamlessphoto&disp=1)では西岸に並ぶガントリークレーン3基を写真の位置から推定しました。[那覇港管理組合の施設配置資料](https://nahaport.jp/userfiles/files/s04_buturyu-torikumi.pdf#page=15)も参照しました。旅客棟から北に約2.5～3 km離れています。移動式のため当日の位置や現役台数は未確認です。
- 他の岸壁で円形槽や常設クレーンの位置が不明な場合は、その施設を追加していません。
