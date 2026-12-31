# 大阪湾の港景観と安治川

> **対象**　瀬戸内海・西日本・離島 ／ 大阪湾の港景観と安治川
>
> **状態**　調査中　寄港地・航程・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　寄港地・航程・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

確認日 2026年12月30日。実航海には使えません。船舶交通と信号は鑑賞用で、実時刻の運航や交通管制に同期しません。

## 位置と制作

国土数値情報の行政区域 N03 で河口が陸として閉じていた箇所に、[国土地理院・最適化ベクトルタイル](https://github.com/gsi-cyberjapan/optimal_bvmap) z16 の水域 WA を加工して安治川の両岸を追加。[共通海岸線](src/ajigawa.js)を描画、地図、陸地判定に使います。安治川上流の切断面と支流の省略、接続部は推定です。水深の補間や船底余裕の保証はしません。

周辺28タイルの水域・建築物・道路中心線を照合し、[遊園地の建物外周と水面](scripts/osaka-shapes.json)は BldA・WA の図形を結合、簡略化したものです。国土地理院の[利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)と[地図の利用手続](https://www.gsi.go.jp/LAW/2930-index.html)を参照してください。背景には既存の[PLATEAU](https://www.mlit.go.jp/plateau/)加工データを使用します。高さ、屋根、色、細部、建物の用途、簡略化による位置のずれは推定です。

|対象|確認・推定の区別|
|---|---|
|大観覧車|[公表寸法](https://www.senyo.co.jp/ferriswheel/gw-tmp/)の地上高112.5m、直径100m、60台を参考に、[約15分](https://osaka-info.jp/special/universal/course02/spot03/)で一周するリムと水平を保つ客室を別メッシュ化。基礎、支柱、配色は推定|
|海遊館・天保山公園、客船ターミナル|[配置案内](https://www.kaiyukan.com/info/access/)と地理院の外周を参考にした外形。赤い屋根、青い壁面、窓、庇、樹木、中央突堤と天保山岸壁の設備は模擬|
|天保山と桜島の渡船|[大阪市の渡船資料](https://www.city.osaka.lg.jp/kensetsu/page/0000011249.html)で両岸と岸壁間約400mを確認。船型、発着点、往復周期は演出。客船、コンテナ船も動く背景モデルでAIS・衝突判定の対象外|
|安治川北側|[テーマパーク付近の位置](https://mapcarta.com/N4921054633)。施設のロゴ・キャラクターを含めず、軌道を独自の略形で制作|
|港大橋|[橋梁管理者](https://www.hanshin-exp.co.jp/company/skill/minato-bridge/outline/)の全長980m、中央径間510m、桁下51mを参照。主構と上下段の道路を分離。橋下通航は判定しません|
|なみはや大橋|[大阪市の資料](https://www.city.osaka.lg.jp/kensetsu/page/0000023822.html)のS字曲線をモデル化。細かな勾配と橋脚は推定|
|咲洲・夢洲・舞洲|[港湾計画](https://www.city.osaka.lg.jp/port/cmsfiles/contents/0000556/556319/keikakusho.pdf#page=13)と[庁舎概要](https://www.pref.osaka.lg.jp/documents/91374/shiryou1tatemonogaiyousyo.pdf#page=1)を参考。高層棟、コンテナ設備、倉庫を配置。荷役位置は推定|
|神戸・魚崎浜|[公開所在地](https://www.mod.go.jp/msdf/hanshin/access/access.html)と[港湾計画](https://www.city.kobe.lg.jp/a49918/shise/kekaku/minatosokyoku/kobeko/kowankeikaku/index.html)、国土地理院の図形で確認。岸壁と建物の量感だけを国内景観として扱います。建物用途は特定せず、現況の配備や保安設備は再現しません|

## 信号・航路

[港則法](https://laws.e-gov.go.jp/law/323AC0000000174)、[大阪湾海上交通センターの手引き](https://www6.kaiho.mlit.go.jp/osakawan/info/tab/intro/08_j.pdf#page=26)、[大阪海上保安監部の資料](https://www.kaiho.mlit.go.jp/05kanku/osaka/14application_and_registration/act_on_Port_Regulations_manual/pdf/all.pdf#page=20)と[管制信号情報](https://www6.kaiho.mlit.go.jp/osakawan/control.html)を参照。大阪区の南港水路に係る南港・南港第二の信号所を別々に配置し、自由信号 F を表示例に固定しています。実際には許可や待機の条件が現示や船舶によって変わります。安治川の交通信号として扱わず、船舶への入出航許可や現示遷移を再現していません。

[Blender制作スクリプト](scripts/osaka_models.py) ／ [Three.js配置と演出](src/osaka-landmarks.js)
