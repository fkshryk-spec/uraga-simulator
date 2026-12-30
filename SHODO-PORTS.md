# 小豆島のフェリー乗り場 4港

2026年12月31日確認。フェリーで島を訪れるゲーム用の再現。岸壁基準線・着岸の余裕・水深・信号は実航海の判断に使えません。

## 取り込んだ違い

|場所|海から見える目印|参照した資料|
|---|---|---|
|土庄港|水道沿いの岸壁と待機列、円形の建物、旅客動線と別の浮桟橋|[香川県の港湾概要](https://www.pref.kagawa.lg.jp/documents/13082/tonosho.pdf)と下記の空中写真|
|池田港|南へ開く港、車列、防波堤と塔、祭りの太鼓台に似た赤い段のある建物|[香川県の港湾概要](https://www.pref.kagawa.lg.jp/documents/13082/ikeda.pdf)、[現地紹介](https://shimaradio.seesaa.net/article/518091941.html)|
|坂手港|南側のフェリー用岸壁と杭、車両用可動橋、4層の旅客棟と渡り通路|[2025年に変わった旅客動線](https://ferry.co.jp/news/news-56995/)と[新しい建物](https://ferry.co.jp/news/news-57820/)。古い空中写真と混用した推定位置|
|福田港|東へ開く内港の小規模な乗り場と細長い桟橋、左右の防波堤、斜めに折れる車列|[姫路方面の航路](https://www.shikokuferry.com/route1)と下記の空中写真|

[小豆島観光協会のアクセス案内](https://shodoshima.or.jp/access/)で方面を区別。ゲーム内の岸壁は各港1つに集約しました。土庄で船種や相手港によって変わる乗船場所までは表しません。

[香川県の係留施設一覧](https://www.pref.kagawa.lg.jp/shakaikiban/kuko-kowan/1008750/1008801/1008815.html)に掲載の土庄2号浮桟橋、池田港浮桟橋、[坂手第1岸壁](https://www.pref.kagawa.lg.jp/_res/projects/default_project/_page_/001/008/815/sakate_port1.pdf)は、それぞれ今回の車両フェリー用に描いた接岸面と一致する資料ではありません。表にある水深と延長を転用していません。

## 地図とモデル

出典は国土地理院「[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)」標準地図と全国最新写真（シームレス）、ズーム16〜18。[利用条件](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に基づく加工。桟橋、待機場、防波堤を目視で読み取って輪郭を簡略化しました。公共測量・海図ではありません。写真を建物の表面には貼り付けていません。4港とも港外の案内点と接岸面を推定し、ゲーム用の長さにそろえました。実際の可動橋幅・接続高、標識の灯質・灯色、車両数、屋根や建物の高さ、植栽、係留設備の配置と数は未確認。標識は地図上の位置から外形のみを置き、灯質を仮定して点滅させていません。

- [土庄](https://maps.gsi.go.jp/#17/34.48928/134.17241/&base=seamlessphoto)、[池田](https://maps.gsi.go.jp/#17/34.47961/134.22569/&base=seamlessphoto)、[坂手](https://maps.gsi.go.jp/#17/34.45576/134.32063/&base=seamlessphoto)、[福田](https://maps.gsi.go.jp/#17/34.54271/134.34437/&base=seamlessphoto)
- [輪郭と水域](src/shodo-coast.js)。粗い海岸の端点5点を岸壁直下で調整し、舗装面や桟橋を追加。
- [描画](src/shodo-ports.js)。Blender 4.5.9から4地点それぞれの[GLB](assets/shodo/)を出力。頂点色を含む5メッシュをMeshoptで圧縮して、接近時に最寄りの港を読み込みます。岸壁背面の標高は描画時のみ調整します。
