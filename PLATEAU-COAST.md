# 横浜・横須賀の沿岸建築物

2026年12月30日確認。横浜市・横須賀市の3D都市モデルを国土交通省 [PLATEAU VIEW 配信目録](https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets) から取得・加工した。G空間情報センターのカタログは取得時に一時休止中だったため、配信元の建築物 3D Tiles LOD1 を使用。以下の年度は整備年度を表し、撮影年や現在の建物の存否は保証しない。[PLATEAU利用条件](https://www.mlit.go.jp/plateau/site-policy/) に基づき [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) で利用。都市モデルの著作権は各市に帰属。

| 建築物データ | 抽出候補 | 岸線照合後 |
|---|---:|---:|
| [横浜市2024年度](https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024) | 1,010 | 991 |
| [横須賀市2020年度](https://www.geospatial.jp/ckan/dataset/plateau-14201-yokosuka-shi-2020) | 206 | 203 |

横浜市は鶴見区119、神奈川区127、西区211、中区215、磯子区164、金沢区155件。横須賀市は東京湾側が中心。両市合わせて125タイルから海岸線まで約1,350m以内の建物を選んだ。全市・全棟は収録していない。

[加工データ](data/kanagawa-plateau.json) は建物IDで重複を除き、地球中心座標から経緯度を復元。三角形の水平投影を結合して主な外周を0.5m格子に簡略化し、建物高さは measuredHeight を使用した。[配信用の変換処理](build-roofs.mjs) で bay と shore の各岸線を照合し、陸上に収まる1,194件を両方の表示に共用。既存の[沿岸データ](URAGA-SCENERY.md)との重複を置き換えた件数を含む。収録範囲外には従来の建物も残る。このうち近景165棟には[LOD2の屋根と壁の実形状](data/kanagawa-lod2.md)を使用。外装、窓、屋根材、残りの屋根の細部は推定。実航海不可。

## 横須賀沿岸の地表画像　2026年12月31日

[国土地理院の全国最新写真（シームレス）](https://maps.gsi.go.jp/development/ichiran.html)を加工した既存の横須賀用画像を同じ範囲でWebPに再圧縮しました。港に接近すると標準版（3960 × 3060）または縮小版（1980 × 1530）を読み込みます。縮小版の後に高画質を指定した場合は標準版へ切り替えます。起動画面に画像本体は含めません。建物の立体形状、PLATEAUの収録範囲、岸線、灯台や水深の判定は画像の解像度に依存しません。撮影時期と現況は異なり得ます。実航海には使えません。
