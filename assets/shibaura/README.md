# 芝浦のループ橋と浮桟橋

[参考資料と利用条件](../../docs/shibaura.md)に、国土数値情報の鉄道データ、地理院地図の照合位置、建物の住所と高速船の参考例を記載しました。

- [専用モデル](../../scripts/shibaura.py)には一般道、橋脚、アンカレイジ、事務所の候補となる建屋、浮桟橋と高速船が含まれます。寸法、塗装、各部の形、係留方法は模擬用の推定です。高速船は過去に係留例のある場所を示す静止モデルです。
- [道路の中心線](../../scripts/shibaura-path.mjs)は既存のゆりかもめの軌道を基にして、駅付近の線路間隔と軌道の高さを合わせました。軌道と列車の描画は既存処理が行います。高速道路はループに入らず、[上段の桁](../../src/bay-landmarks.js)に続きます。
- [沿岸の建物データ](../../PLATEAU.md)のうち、芝浦側のアンカレイジに相当する2つの外形はループ橋モデルのコンクリート製の構造物に置き換えました。車道にかかる隣接建屋1棟の壁を[表示用データの生成時](../../build-roofs.mjs)に後退させました。元の建物データは保持しています。
- 国土交通省 Project PLATEAU の建物データおよび国土数値情報の鉄道データを加工しました。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)の条件が適用されます。外部の写真、地図画像、事業者ロゴはモデルに含めていません。

Node.js 24を呼び出せる環境で、リポジトリのルートからBlender 4.5 LTSを実行します。

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/shibaura.py
node --test test/shibaura.test.mjs
node build.mjs
```

ビルド時にMeshopt圧縮し、[芝浦の近景表示](../../src/shibaura.js)から必要時だけGLTFLoaderで読み込みます。
