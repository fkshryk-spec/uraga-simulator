# 港湾設備の近景モデル

[作成スクリプト](../../scripts/equipment_models.py)で作ったオリジナルの部材を [kit.glb](kit.glb) に収録。Blender 4.5.9 LTS のメートル単位で制作した。スクリプトと作成したメッシュは本リポジトリの MIT ライセンスに従う。実在するメーカーの製品画像やロゴ、外部の配布モデルは含まない。

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/equipment_models.py
```

配布物はビルド時に Meshopt で圧縮し、Three.js の GLTFLoader で読み込む。部材の色とくぼみの陰影は頂点色に焼き込み、専用の画像テクスチャは不要。[描画処理](../../src/equipment-model.js) は表示中の地物に登録された取付位置を使い、近いものから同種の部材をまとめて描く。視点の移動に合わせて、遠景では既存の簡略形状だけを残す。

| 対象 | 部材 | 表示する距離の上限 | 位置の参照元 |
| --- | --- | --- | --- |
| 岸壁 | 係船柱の台座、セル型・V型の防舷材板、円筒型の吊り部、はしご | 180〜245 m | [岸壁・係留](../../BRIDGE-AND-MOORING.md)、[岸壁の配置処理](../../src/quay-fittings.js) |
| 灯台・灯標・灯浮標 | 回廊の支え、灯室の笠、灯標と浮標の支柱 | 490〜950 m | [標識の配置処理](../../src/marks.js)、[信号・資料](../../src/aid-profile.js) |
| タンク・クレーン・ターミナル | 屋根の手すり、運転室、ひさし、搭乗通路 | 700〜1,350 m | [東京湾の地物](../../TOKYO-BAY-LANDMARKS.md)、[有明周辺](../../docs/ariake-quays.md)、[汎用港湾設備](../../src/port-fittings.js)、[海外の地物](../../src/foreign-scene.js) |
| 橋脚 | 点検用踊り場とはしご | 740 m | [東京湾](../../src/bay-landmarks.js)、[関門](../../src/kanmon-bridge.js)、[音戸](../../src/ondo-bridges.js) 等の既存の橋脚モデル |

既存の地物や岸壁を基準に部材を載せる。部材の有無、寸法、塗色、取付位置はすべて景観用の推定。個別港の実測や現況の確認は行っていない。標識の灯質、測距基準、橋下の通航高さ、係留や衝突の判定は従来のデータを使う。地理データの権利は各出典に帰属し、OpenStreetMap に由来する部分には [© OpenStreetMap contributors・ODbL](https://www.openstreetmap.org/copyright) が適用される。実航海には使用できない。
