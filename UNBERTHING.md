# 民間船の出港・離岸

2026-12-30 確認。操船ゲーム用。実船の作業手順、索の強度判定、港ごとの必要隻数や港長許可の代わりには使えない。

## 操作

本編で民間船を岸壁に横付けして係留作業が終わると、「出港から」「離岸から」が表示される。目差し係留と遠洋の自動接岸は別の操作を使う。

- 「出港から」では、貨物固定と喫水、主機、舵、スラスターと汽笛・航海灯、投錨準備、水先、タグ、陸側接続、VTSの順に確認する。これらは模擬チェック項目。タグの接近・接続は画面で進む。個別の試運転、ホース外し、実際の無線通報を行ったことにはならない。操船はプレイヤーが担当する。
- 「離岸から」は確認を省いて残す索を選ぶ。必要なタグの接続は省略できない。要請すると沖側の船首・船尾へ各1隻が向かう。既存タグの操作卓では個別に呼べる。
- 船首を開くときは船尾から前に取った後部スプリングを残し、船尾の防舷材を支点にする。機関後進と岸壁側への舵を入れる。船尾を開くときは船首から後方に取った前部スプリングを残し、前進と岸壁側への舵を使う。
- 機関停止後、索の張力と推力が下がってから回収。回収中の機関指令は遮断する。回収後、船首が開いていれば微速前進、船尾が開いていれば微速後進。独立操作中の船は推進装置の操作卓を使う。全索解らんを選ぶと支点を残さず各索を順次回収する。
- タグは押し・引き・停止を指示できる。船首、中央、船尾が岸壁から離れてからタグを解放する。逆風や潮流で押し戻される場合もあり、成功は保証しない。

## 推定値

6本の索の端点は表示と共通で、解らん開始時の係船柱を保持する。索長は船側と岸側の高低差を含む。残索は伸びと仮定した剛性から張力を計算し、支点回りの回転と船の前後変位に反映する。舵角・機関指令とその遅れ、風、潮流、タグ、スラスター、船体寸法を使う。支点は船体中心から全長の48%の位置に近似し、防舷材との重なりを補正する。索の回収時間、ばね係数、推定張力、接触位置・回転上限はゲーム用。実船の索の許容荷重、破断、回収事故、船体変形は扱わない。

本編のタグ対応船に使う推定基準。長さ165 m以上は2隻、130 m以上は1隻、100 m以上で横移動装置なしは1隻を基本とする。130 m以上220 m未満で装備と条件がよい場合は1隻減らす。風速10 m/s以上、流速0.65 m/s以上、危険物を想定した船型、短い岸壁、横移動装置のない80 m以上では最低1隻とする。165 m以上の強風・危険物・短い岸壁は2隻。船型は積荷の代用で、空荷を判別しない。最初の索を取る前は着岸中止が可能。ゲームの離岸判定を全港共通の法規とはしない。

## 出典と適用範囲

- [米国沿岸警備隊補助隊の操艇教材](https://wow.uscgaux.info/Uploads_wowII/R-DEPT/Surface%20docs/Coxswain_Trainee_Study_Guide_Answer_key.pdf#page=5)と[Boat Crew Handbook, Seamanship Fundamentals](https://www.uscgaux-ocnj.org/Training/Crew%20Manuals/BOAT%20CREW%20HANDBOOK%20-%2016114.4A_Seamanship%20Fundamentals.pdf#page=211)。小型艇で残すスプリングの向きと船体保護を参照。商船への力学値の代用にはしていない。
- [Port of Tilbury Mooring Operations Manual](https://www.forthports.co.uk/wp-content/uploads/2018/11/POTLLMooringManual.pdf)の離岸時の連携と索を緩めてから放す手順、[Practical Boat Owner](https://www.pbo.co.uk/seamanship/springing-off-and-on-a-pontoon-90572)の防舷と風の限界を参照。指定の別版と同一内容かは未確認。
- [OCIMF MEG4](https://www.ocimf.org/publications/books/mooring-equipment-guidelines-meg4)は公開概要のみ。House『Ship Handling』、MacElrevey『Shiphandling for the Mariner』の有料本文は未確認。表・図版は転載していない。
- [フェロル港の曳船要領、2012年版 p.8](https://www.apfsc.com/wp-content/uploads/2018/08/20120302-criterios-de-navegacion-y-remolque.pdf#page=8)。通常の離岸例で130–165 mは合計35 t級を1〜2隻、165–210 mでも合計40 t級を1〜2隻。船首スラスター、貨物、気象、操縦性で変わる。「165 m超は必ず2隻以上」とは読み取れない。
- [英国ラーン港 MSMS p.44](https://www.portoflarne.co.uk/app/uploads/2026/03/2026-Larne-MSMS-F.pdf#page=44)では120 m未満で有効なバウスラスターがあれば不要、150 m超は2〜3隻という例がある。[豪州フリーマントル港案内 2018年版 p.83](https://www.fremantleports.com.au/docs/default-source/shipping-docs/port-information-guide-2018.pdf#page=83)の275 m以上の例は少なくともA級2隻。両港の資料は比較用で、現行規則の保証や他港への直接適用はしない。
- [横浜港・入出港の手引き](https://www.city.yokohama.lg.jp/business/bunyabetsu/kowan/business-support/nyuusyukkounotebiki.files/0026_20240131.pdf#page=4)。水先人が乗らない場合のタグ・綱取りボートの要請を横浜付近の模擬確認で案内する。過去の入港経験、操船資格、船籍、積荷を照合した判定はしていない。
- [千葉県・千葉中央ふ頭と千葉出洲ふ頭](https://www.pref.chiba.lg.jp/kouwan/futou/chiba/dezu.html)。交通の場面「出洲・仮バースチャレンジ」は499総トン型ケミカル・油タンカーを出洲ふ頭西岸の約35.59556°N, 140.10644°Eに右舷着けできる姿勢で置く。シミュレーターの既存海岸線に合わせた推定地点。A〜C岸壁の公称7.5 mをこの地点の現在の水深とは扱わない。現実の使用可能バース、積荷の取扱可否は未確認。AISを使わず、他船なし、採点なし。

## 操船用語

前記の米国沿岸警備隊教材、ティルベリー港資料、ラーン港資料を参照。ボタンには短い表現も使用。

| 日本語 | English |
|---|---|
| 離岸 | unberthing / letting go |
| スプリングで船首を開く | springing the bow off |
| スプリングで船尾を開く | springing the stern off |
| 前部スプリング | head spring / forward spring |
| 後部スプリング | aft spring / back spring |
| もやいを減らす | single up |
| もやいを放す | let go |
| タグボートを放す | let go the tug |
| 岸壁から離れた | clear of the berth |
| 船首が開いた | bow is clear |
| 船尾が開いた | stern is clear |
