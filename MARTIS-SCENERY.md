# 東京湾海上交通センターと観音崎の景観

2026-12-31 に資料を確認。ここで追加したのは外観のみ。航路、灯質、レーダーの動作、管制・無線の状態とは独立した表現です。

## 3 地点の区別

- [海上保安庁の所在地一覧](https://www.kaiho.mlit.go.jp/soshiki/koutsuu/kanseikan/inspection.html)で現在のセンターを横浜市中区北仲通5丁目57番地の横浜第2合同庁舎と確認。[管制の一元化の解説](https://www.kaiho.mlit.go.jp/safety/cat/4koutiku.html)では平成30年1月の新体制移行と横浜への集約を説明しています。
- [横須賀市・鴨居地区](https://www.city.yokosuka.kanagawa.jp/5810/minato/guide_gaiyou/photot/ka.html)が、観音埼レーダー施設を旧センターとして掲載。[地図の照合点](https://www.mapion.co.jp/phonebook/M14001/14201/21430248407/)から約3.47 mの既存建物中心に景観を配置しました。地図の施設名には旧称が残ります。
- [観音埼灯台](https://www.city.yokosuka.kanagawa.jp/2752/uraga_walk/kannon8.html)は別の建物です。灯台表2030の灯台はそのまま残し、旧センターをゲームの現地座標で西168.28 m、北182.67 m、直線約248.36 mの位置に置きました。灯台の位置と光り方の根拠は [東京湾の標識資料](TOKYO-BAY-LANDMARKS.md)にあります。

## 実装と推定の範囲

- 横浜は[関東地方整備局の施設概要](https://www.ktr.mlit.go.jp/yokohamaez/yokohamaez00118.html)にある旧4階の外観復元と地上23階の高層部の後退を表現。国土交通省 [Project PLATEAU 横浜市2024年度](https://www.geospatial.jp/ckan/dataset/plateau-14100-yokohama-shi-2024) の建築物 bldg_36aceda9-3fe8-48a4-bb42-8ea05b286639 の処理済み配置表を参照し、東経139.6372409、北緯35.4506322、上端108.9 m、外形の主要軸約67.52 m × 52.58 mを基準としました。PLATEAUデータを加工して利用。利用条件は[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)。低層棟の張り出しは既存の沿岸建物外形を参考に再構成。建物の高さは地上高で、海面基準の標高ではありません。
- 観音崎は既存の地形に、白い円筒状の塔、張り出した窓帯、基部、屋上外形を配置。模型高46.45 mはアンテナ上端を含む推定値で、実施設の公称高としては扱いません。
- 横浜と観音崎の色・窓割り・付属物と基礎は推定です。[横浜の外観の参考](https://gipsypapa.exblog.jp/20757864/)と[観音崎の外観の参考](https://yokosuka-promenade.blogspot.com/2013/06/blog-post.html)は画像検索の説明を参照。現地写真を素材として取り込んでいません。夜間の室内照明、設備の稼働、内装、実物と全寸法の一致は再現対象外です。
- 独自作成の[Blenderスクリプト](scripts/martis.py)から頂点色付き GLB を2個書き出し、観音崎は9 km、横浜は10 km以内の自船接近時に個別取得します。既存建物の旧版4レコードと横浜の更新版1レコードが各々読み込まれる場合に標準の建物描画を抑え、既存の灯台と隣接建物を残します。配信時のメッシュ圧縮は他の沿岸モデルと共通です。
