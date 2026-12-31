# 港、船、係留作業の試作資料

> **対象**　地形・建物・設備・資料 ／ 港、船、係留作業の試作資料
>
> **状態**　試作　公開前の比較記録
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

公開前の比較用です。実船・実港の名称は資料での照合に使い、画面の船は汎用の船型です。実航海や係留作業の判断には使えません。

## 場所と根拠

| 収録範囲 | 何を確認したか |
|---|---|
| 博多・芦辺・厳原と郷ノ浦の変更後の計画 | [2経路の違いと時刻](../IKI-ROUTE.md)・[岸壁、水深、灯台](../IKI-PORTS.md) |
| 鹿児島新港から那覇まで | [寄港地と経路](ryukyu-route.md)・[7港の岸壁と未確認点](ryukyu-ports.md)・[法令、21標識、サンゴ分布、145 m級の出典](ryukyu-signals.md)・[ターミナルの形状と建物位置](../assets/ryukyu/README.md) |
| 東京港の芝浦と仙台港 | [進入から綱放しまで](berth-approach.md)・[ループ橋と桟橋](shibaura.md)・[推進装置](docking-drive.md) |
| 伊良湖水道・伊勢湾・名古屋港 | [進入線、灯標、水深と法令の整理](irago-nagoya.md) |
| 昭和基地航路 | [条約と気象](antarctic-rules.md)・[気象と海氷データ](polar-weather.md)・[基地とラミング](SYOWA.md) |
| 各海域の共通モデル | [海域別地形の出所](scenery-sources.md)・[建物](../assets/harbor/README.md)・[港湾設備](../assets/equipment/README.md) |
| 船型 | [船種別の外観と参考資料](../assets/fleet/README.md)・[RORO船とケーブル敷設船](roro-cable.md) |
| 係留と支援 | [甲板員と岸壁作業員](../assets/crew/README.md)・[綱取り、潮位調整、綱放し](mooring-work.md)・[曳船](tug-work.md) |

## 描画と容量

船や港湾設備の共通部品をBlenderで作り、Meshopt圧縮したglTF Binaryを遅延読込します。[Three.js](https://github.com/mrdoob/three/blob/dev/LICENSE) のGLTFLoaderと [Meshoptimizer](https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md) を使用しています。いずれもMITライセンスです。参照資料、地図や地形データの利用条件は各項目に従います。

船と港に使う[共通の表面素材](../assets/surfaces/marine.webp)は生成した質感見本から作った1024 pxのテクスチャです。模様や塗装、色の経年変化は推定です。ゲーム画面を撮った写真と動画には生成した背景を合成していません。遠景、岸壁形状、動くロープ、航路標識の明滅、海面、地面などは既存の座標ベースの描画や手続き生成も使います。各港の全建物、各船の装備と塗装を実地で確認したものではありません。

[glTF展開検査](../scripts/audit-glb.mjs)は配布用の変換後バッファを復号します。[航路検査](../scripts/audit-world-routes.mjs)は既定の開始位置と地形を確認します。[近景検査](../scripts/audit-harbor.mjs)は建物の配置処理と解放を確認します。これらの機械検査だけで全港の景観や水深の正確さは判断できません。
