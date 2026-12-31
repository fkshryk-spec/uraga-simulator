# 係留設備と作業員の描画経路

> **対象**　操船・離着岸・共有 ／ 係留設備と作業員の描画経路
>
> **状態**　古い資料　作業前の描画経路を含む。後の変更は対象外
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　操作条件・船体応答。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

## 作業前の棚卸し

| 場面 | 既存の Blender データ | 残っていた簡易描画 |
|---|---|---|
| 通常の係留 | crew/mooring.glb の作業員、合成繊維索、ウインチ、フェアリーダ。equipment/kit.glb の金具 | quay-fittings の柱本体、V型・セル型・円筒型、浮遊防舷材と岸壁天端。読み込み失敗時は簡易作業員と索 |
| 係留済みの相手への目差し | 自船側の要員と索は通常係留と共通 | alongside-view の防舷材、吊索、ビット、舷梯 |
| プレイヤー同士の目差し | harbor/raft.glb の防舷材、索、ビット、舷梯 | 既存の動的配置を継続 |
| 東京湾の装飾岸壁、音戸、江田島 | 航行の対象面は通常係留と共通 | bay-detail、ondo-scenery、etajima-quays の岸壁上の柱と防舷材 |
| 遠洋・沿岸 | harbor/atlantic.glb の岸壁、柱、防舷材、荷役アーム、ホース、係留索と一点係留ブイ | north-quays の標準港と浮き桟橋、係留漁船の線表示、荷役作業中の人員 |
| 有明・青海、音戸 | 専用 GLB なし | 三次元断面の組立てと描画を実行時に行っていた |

## 更新後の描画

| 場面 | Blender で作成した部材 | 実行時の処理 |
|---|---|---|
| 通常の岸壁 | [fittings.glb](assets/crew/fittings.glb) の係船柱、V型・セル型・円筒型・浮遊防舷材、昇降はしご、天端 | 岸壁線と既存の水空き計算に合わせて間隔と向きを決定。浮遊防舷材は接近に応じて展開。天端は継ぎ目、コンクリートの粗さ、ボラードの基部の錆と接地影を岸壁に沿って連続表示。千葉中央では既存の日陰表現も併用 |
| 係留作業 | [mooring.glb](assets/crew/mooring.glb) の上着、手袋、救命胴衣、ヘルメット、靴、巻取機、合成繊維索、投げ綱の先端 | 手袋と索を別の色調に調整。作業時に投げ綱を手の到達点に合わせる。手足の関節と索の曲がりは時刻、船位、姿勢、潮位に従って計算。499総トン型の係留索径は引き続き推定44 mm |
| 係留船への目差し | fittings.glb の浮遊防舷材、吊索、係船柱と [raft.glb](assets/harbor/raft.glb) の舷梯 | 舷梯両端を各船の甲板に合わせる。95 m 級補給船と145 m 級フェリーが対になった場合のみ、後部スプリングと交差しないよう自船の船尾寄りから船首方向に上がる配置とし、フェリー側の着地点をモデルの甲板高10.32 mに合わせる。解らん開始時に舷梯を収納 |
| プレイヤー同士の目差し | 既存の raft.glb | 既存の通信・係留処理のまま |
| 湾内・港別の岸壁設備 | 東京湾、有明、青海、ハバナ、音戸、江田島で fittings.glb の当て板・係船柱、該当岸壁では昇降はしごも使用 | 建物や岸壁側の既存の座標系に置き、固定岸壁と浮き桟橋の位置関係を維持。近景用の部材は船から840 m以内に絞る |
| 遠洋・沿岸の港 | [atlantic.glb](assets/harbor/atlantic.glb) の専用岸壁、設備、索、ブイを継続。標準岸壁、浮き桟橋、係留中漁船の索と柱には fittings.glb を使用 | 漁船の索は船体の上下動に追従。6本の係留索がある荷役・沿岸岸壁は接近してから mooring.glb を読み、各索の進行に合わせて岸上の作業員の手と姿勢を更新。沖合の一点係留ブイには岸上要員を置かない |
| 有明・青海 | [ariake.glb](assets/harbor/ariake.glb) の東京ビッグサイト会議棟と東西南の展示棟、2か所の旅客施設の屋根・ガラス面、駅と高架、2種類の鉄道車両 | 共有する寸法と線形をもとに Blender で外壁、斜格子、屋根、機器、車体、走行路の断面を成形。列車は既存ダイヤと走行曲線に従って描画。線路と駅舎の原点を車両とは別に管理 |
| 音戸 | [ondo.glb](assets/harbor/ondo.glb) の新旧2橋、取付道路、アーチ、桁、斜吊材、継板、桁下表示板、街並みの切妻の妻面 | 橋軸・航路判定は変更せず。中央灯のレンズは共通 GLB、表示板の文字は実行時に描画 |

### 読み込みと検証

Blender 4.5.9 LTS の出力を [build-meshopt.mjs](build-meshopt.mjs) で可逆圧縮し、[GLTFLoader と MeshoptDecoder](src/model-runtime.js) で読み込む。表の右端は圧縮済みモデルのバイト数。転送スクリプト、符号化や他の地形などは含まない。

| ファイル | GLB | Meshopt | Meshopt＋gzip |
|---|---:|---:|---:|
| crew/fittings | 228,360 | 103,428 | 32,564 |
| crew/mooring | 458,080 | 280,020 | 132,091 |
| harbor/raft（既存） | 213,168 | 90,392 | 25,628 |
| harbor/ariake | 11,550,300 | 6,117,092 | 1,315,958 |
| harbor/ondo | 2,149,164 | 1,132,288 | 194,584 |

モデル再生成には [係留部材](scripts/berth_fittings.py)、[作業員・索](scripts/crew_models.py)、[地域の寸法抽出](scripts/landmark_profiles.mjs)、[地域の Blender 作成スクリプト](scripts/landmark_models.py) を用いる。

```sh
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/berth_fittings.py
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/crew_models.py
node scripts/landmark_profiles.mjs ../landmark_profiles.json
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/landmark_models.py
node --test --test-concurrency=1 test/berth-hardware.test.mjs test/crew.test.mjs test/landmark-model.test.mjs
```

[係留設備のテスト](test/berth-hardware.test.mjs) は実 GLB の復号、防舷材の張出量、係船柱と索端の位置、甲板上の舷梯両端、解らん時の撤収、陸側の手と索端を照合する。[有明・音戸のテスト](test/landmark-model.test.mjs) は地域ごとに一度だけ復号し、橋の位置と中央部の高さ、会議棟の頂部、屋根、鉄道構造物の範囲と車両の移動を確認する。

### 根拠と残る制約

- 係留機器と作業中の立ち位置は [IMO Safe Mooring](https://www.imo.org/en/ourwork/safety/pages/safemooring.aspx)、[英国海事沿岸警備庁 MGN 592 改訂2](https://www.gov.uk/government/publications/mgn-592-mf-anchoring-mooring-towing-or-hauling-equipment/mgn-592-mf-amendment-2-anchoring-mooring-towing-or-hauling-equipment-on-all-vessels) の機器、索の輪、作業者と張力に関する注意事項を参照。現場の標準配置や実測寸法を示すものではない。数値と位置の根拠は [船橋と係留](BRIDGE-AND-MOORING.md)、[米国湾岸の荷役](GULF-BERTHS.md)、[その他の港](ATLANTIC-PORTS.md) も参照。
- [東京ビッグサイト](docs/ariake-halls.md) は東京都・国土交通省 PLATEAU の建物データ、[鉄道](docs/ariake-rail.md) は国土数値情報鉄道データの加工に基づく。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)。[有明・青海の岸壁](docs/ariake-quays.md) は © OpenStreetMap contributors、[ODbL](https://www.openstreetmap.org/copyright)。[音戸瀬戸](ONDO.md) は広島県の橋梁記録、国土地理院の道路中心線など。各リンク先に対象範囲と加工内容を示した。既存資料の位置・寸法を使用し、外部の写真や図面はモデルに収録していない。
- 作業員の人数、装具、索径、作業順、手の位置、防舷材の配置、橋・建物・列車の細部はいずれも模擬表現。張力に対する実際の危険範囲や設備の強度は判定しない。実航海・実作業には使えない。
- モデル読み込み待ちや通信失敗時には従来の形状を使う経路がある。追加装具や作業員を省略する場合もある。航路・地形の衝突判定には表示用モデルを用いない。全港での個別の実画面確認、現地の各係船柱位置や全船の甲板上の足元照合は未実施。
