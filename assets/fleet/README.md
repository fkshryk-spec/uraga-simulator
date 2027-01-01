# 船の近景モデル

> **対象**　民間船・性能・船体 ／ 船の近景モデル
>
> **状態**　試作　近景モデルの試作
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　船の寸法・性能または造形。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

この試作には[船型台帳](../../data/ships.json)の37件を収録しています。台帳には選択対象外の試作や、特定の航路でのみ選べる船も含みます。

[名古屋港・遠洋航海の追加モデル](../../OCEAN.md)は pctc.glb、polarCruise.glb、oceanYacht.glb です。探検クルーズ船とヨットは遠洋航海の選択肢で、上の37件の集計には含めていません。

## 船型と外観の対応

ファイル名は拡張子 `.glb` を省略しています。船種の異なる外観を作るため、船首の形や舷側の高さに合わせて錨や開口部の大きさを変えました。同型船は同じ形状を共有します。

| 種類 | 台帳のキー | 近景のモデル | 外観の主な見どころ |
| --- | --- | --- | --- |
| コンテナ船 | container、container364 | cargo、jpFeeder、container364 | コンテナ間の陰影、舷側通路の配管、係船機 |
| [コンテナ船400m級](../../CONTAINER400.md) | container400 | container400 | 横24列、前方の船橋と後方の煙突、甲板上の積み付け |
| タンカー | tanker、vlcc | tanker、jpTanker | 甲板上の配管と立ち上がり管、船首と船尾の艤装 |
| LNG船 | lng | lng | 球形タンクと覆いの陰影、舷側の昇降部 |
| ばら積み船 | bulk190、cape290 | bulk190、cape290 | 船倉の縁、ハッチの留め具、通風筒 |
| 内航499総トン型 | coastal499、box499、oil499、cement499 | 各キーと同名 | 各船型の乾舷に合わせた錨と舷側の開口部 |
| フェリー | ropax、ferry144、ferry224、cargoFerry121 | ferry、ferry144、ferry224、cargoFerry121 | 車両甲板の通気口、窓の縦枠、トレーラーの縁 |
| [伊勢湾横断のカーフェリー](../../ISE-FERRY-SHIP.md) | ferry73 | ferry73 | 車両扉・換気グリル・2本の煙突・展望席・船橋 |
| 離島航路のフェリー | ferry145 | ferry145 | 船首荷役デリック、船尾両舷の格納式ランプ、船橋脇の救助艇、客室の窓列 |
| 長距離フェリー | ferry199 | ferry199 | 前方の船橋とウイング、右舷と船尾の格納式ランプ、客室のバルコニー、救命艇、段状の展望デッキ |
| RORO船 | roro | roro | 収納中のランプ、閉囲式車両甲板、通風機、救命艇 |
| ケーブル敷設船 | cable | cable | 作業甲板、船尾のAフレームと滑車、クレーン、ドラム |
| 小型艇・高速船 | pleasure、jetfoil | pleasure、jetfoil | 舷側の小開口部、船体周りの陰影。水中翼の浮上量は元の計算を使用 |
| 客船と歴史船 | liner1912、戦艦 131.7m級、外輪船 78.3m級、駆逐艦 129.5m級、駆逐艦 118.5m級 A、駆逐艦 118.5m級 B | [船種ごとの模型定義](../../data/ships.json)を参照 | 舷側の開口部と甲板装備の陰影。外輪と旗は可動部を維持 |
| その他の国内専用船・試作 | escort、escort133、escort161、escort248、escort190、usCruiser、usCarrier | 各キーと同名 | 船型に合わせた舷側の艤装と上部構造物の陰影 |
| 砕氷船 | icebreaker | [専用モデル](../polar/icebreaker.glb) | 甲板の係船機、船橋前面の庇とワイパー、救命艇の窓 |

同じ全長200 m級でも日本近海では `jpFeeder`、海外では `cargo` を使う場合があります。タンカーとVLCCは共通の原型を台帳の全長・幅に応じて縦横に変形します。VLCC専用の実船図面から個別に復元したものではありません。

このフォルダの49個のGLBには、表のほかに他船向けの `generalCargo`、`jpCoaster`、`jpGrab`、`vehicleCarrier`、`patrol`、`patrolSmall`、`utility`、`fishing`、`passenger`、`shirahama`、`tug` も含まれます。遠くの交通船やデータ取得に失敗した場合などは元の軽量な形状を使います。

## 長距離フェリー199m級

- [造船所の主要目](https://www.jmuc.co.jp/news/2017/10/post-54.php)に記載の全長199.70 m、型幅27.20 mを参考に、ゲーム用に全長199 m、幅27 mの汎用船体を設計しました。[運航会社の船内案内図](https://www.sunflower.co.jp/route/facilities/twilight/inboard-map/pdf/inboard-map_01.pdf)で5～7階の配置を、[船の紹介記事](https://advectionfog.net/ocean/photo_sf_furano2017.html)で船橋より後ろにある右舷ランプと右舷のプロムナードの位置関係を確認しました。
- [軽量モデル](../../src/ferry199.js)と[近景用の艤装](../../scripts/fleet_models.py)は船名・会社のロゴ・実船の塗装を使わずに作成しました。船首の係船機、両舷の救命艇、煙突、船尾ランプなどの形状や配置は推定です。喫水6.8 m、船体中央から前方66 mの視点、眼高24.8 m、水面上の最高点40.5 mはいずれもゲーム用の値です。ランプは航走中の格納状態で固定しています。

## 奄美・沖縄航路のフェリー145m級

- [運航事業者による船の紹介と外観写真](https://www.aline-ferry.com/kagoshima/room/ship_akebono/)を参照し、船首側にせり出す船橋とウイング、単一の煙突、救助艇、舷側の窓列の見え方を調整しました。
- [海上技術安全研究所の広報誌 2008年秋号](https://www.nmri.go.jp/archives/newsletter/pdf/2008-autumn.pdf#page=19)を参照して、船尾両舷に車両用ランプ、船首にコンテナの荷役用デリックを置きました。
- [乗船記に掲載された船内案内図](https://advectionfog.net/ocean/trip-f_akebono_1_1.html)で4～6階の配置を照合しました。造船所の一般配置図は未確認です。各甲板の高さ、窓の数と間隔、係船機器、救助艇の形・配置は推定です。
- [船体の基本形](../../src/ferry145.js)と[Blenderで加えた艤装](../../scripts/fleet_models.py)は模擬用に作成しました。実船の塗装や名称、資料の写真と図は収録していません。[7港の建物や岸壁の資料](../ryukyu/README.md)も参照してください。

## 資料・利用条件・推定範囲

- 既存の寸法、採用条件、参照資料のリンクと参照箇所は[船型別の出典台帳](../../data/ship-sources.json)にあります。護衛艦 190m級は[外観試作の記録](../../ESCORT190.md)に分けています。船体の基礎形状は本作既存の[三次元モデル](../../src/boats.js)と各船のモデル生成コードに基づいています。
- [RORO船とケーブル敷設船](../../docs/roro-cable.md)には、運航者の資料、採用値、記載の異なる数値、資料の利用条件を記載しました。ランプは収納時の形、ケーブル機器は航走中の外観を表現しています。荷役、海底へのケーブル敷設、機器の操作は扱いません。
- [内航499総トン型](../../docs/coastal499.md)と[砕氷船・昭和基地](../../POLAR.md)の資料は各ページにあります。水面から上の高さは[表示モデルに基づく計算](../../SHIP-HEIGHTS.md)です。
- 船体の曲面、船色、窓、機器、通風口、錨、梯子、配管と作業甲板の配置は、既存の外形に合わせた模擬用の推定です。ゲーム用に設計した色と形で、外部の写真、船体図面、会社ロゴ、船名入りテクスチャは取り込んでいません。実航海や実船の性能判断には使用できません。
- このリポジトリで作成した形状と生成コードには[プロジェクトのMITライセンス](../../LICENSE)を適用します。外部資料の権利と再利用条件は各発行者に帰属します。[Three.jsのライセンス](../../THREE-LICENSE.txt)は別途収録し、Meshoptimizerのライセンスはビルド時に読み込みコードへ同梱します。

## 生成と読み込み

Node.js 24とBlender 4.5 LTSを使い、リポジトリのルートで実行します。Blenderのプロセスから `node` を呼び出せる環境が必要です。

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/fleet_models.py
blender -b --factory-startup --python-exit-code 1 -P scripts/polar_models.py -- --ship-only
node build.mjs
node --test test/fleet-model.test.mjs test/polar-models.test.mjs test/bridge-camera.test.mjs test/ship-height.test.mjs test/paint.test.mjs
```

2船のみ作り直す場合は最初のコマンドの末尾に `-- roro cable` を付けます。

1. [船体の書き出し](../../scripts/fleet-reference.mjs)で、軽量表示にも使う各船の形状と塗装を一時ファイルに保存します。
2. [Blenderの生成処理](../../scripts/fleet_models.py)で艤装を加え、船体に合わせて開口部や錨を投影します。甲板などの短い距離の陰影を頂点色に焼き込み、塗り分けと法線を保って重複頂点を整理します。各船の原型は単一メッシュで、個別の画像ファイルを必要としません。
3. [配布用のビルド](../../build.mjs)で各GLBを[Meshopt圧縮](../../build-meshopt.mjs)し、展開したデータと元のバイト列を照合します。ここに置かれたGLBは圧縮前の編集用です。
4. [共通の読み込み処理](../../src/model-runtime.js)が必要なモデルをThree.jsのGLTFLoaderで展開します。[船体の切り替え](../../src/fleet-model.js)では自船と近くの他船にだけ近景を使い、同型の各船でジオメトリを再利用します。船の物理計算、視点、航海灯、外輪、水中翼は船体形状から独立して動作します。
