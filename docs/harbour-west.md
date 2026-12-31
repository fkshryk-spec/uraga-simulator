# 東京湾西岸の港名表示と出典

> **対象**　浦賀水道・横須賀・東京湾 ／ 東京湾西岸の港名表示と出典
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[港の表示データ](../src/harbour-west.js)は、港ごとに代表的な岸壁を例示しています。3港とも、全域共通の最大船長と最大喫水は未確認です。岸壁の延長や水深から使用できる船の限度は算出していません。入港の可否や実航海の判断には使用できません。

港名の位置は[収録岸線の区間中心](../src/bay-landmarks-data.js)を参照します。WGS84の代表点で、当局指定の着岸地点ではありません。地図データの由来と利用条件は[東京湾の景観資料](scenery-tokyo.md)を参照してください。

<a id="yokohama"></a>

## 横浜港

- [横浜市｜南本牧ふ頭](https://www.city.yokohama.lg.jp/kanko-bunka/minato/yokohamako/gaiyo/minamihonmoku.html)のバース別表で、コンテナ岸壁MC-3は延長400 m・水深18 m、MC-4は500 m・18 m以上です。港名の代表点は「南本牧・東」です。
- [横浜市｜港湾を取り巻く状況](https://www.city.yokohama.lg.jp/city-info/yokohamashi/yokohamako/kkihon/keikaku/yamashita/joi/kentouiinkai.files/gakushikikaigisiryoR051130.pdf#page=33)で、2021年3月のMC-4に23,656 TEUの船の寄港例を確認しました。TEUは20フィートコンテナに換算した積載能力です。
- [横浜市｜客船ターミナル](https://www.city.yokohama.lg.jp/kanko-bunka/minato/kyakusen/terminal.html)は大さん橋、新港、大黒の3か所です。フェリーの運航は未確認です。
- [東京湾水先区水先人会｜横浜・川崎区](https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html)の横浜航路経由の乗船例を表示します。経由水路と行先で位置が異なります。横浜側では危険物を積まない一般船は原則1万総トン以上が強制水先の対象です。
- [東京湾海上交通センター｜京浜港の事前通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=19)による横浜航路の対象は、一般船で長さ160 m以上、油送船で1,000総トン以上です。

<a id="kawasaki"></a>

## 川崎港

- [川崎市｜川崎港コンテナターミナル](https://www.city.kawasaki.jp/580/page/0000022057.html)には、延長431 m・水深14 mと全長200 m級の2隻同時着岸の説明があります。港名の代表点は「川崎・東扇島」です。
- 市の施設紹介では対象船を50,000 DWT級以下としていますが、[川崎市｜公共・営業用岸壁一覧](https://www.city.kawasaki.jp/580/cmsfiles/contents/0000021/21884/2504koukyoueigyou.pdf#page=2)の川崎コンテナ1号岸壁は40,000 D/Wの表記です。載貨重量の上限としてはどちらも採用していません。
- [川崎市｜川崎港クルーズツアー](https://www.city.kawasaki.jp/kawasaki/cmsfiles/contents/0000175/175422/kawasakiport.pdf)は企画便の募集例です。定期客船・フェリーの有無は未確認です。
- 上記のターミナル案内と[水先法施行令第5条](https://laws.e-gov.go.jp/law/339CO0000000354)を区別しました。一般船について、東扇島の当ふ頭では市が1万総トン未満を対象外と案内しています。政令が定める内側の水域・運河を通る場合は3,000総トン以上が対象です。危険物積載船は別条件です。
- [東京湾水先区水先人会｜横浜・川崎区](https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html)の川崎航路経由の例は主に川崎1区・大師運河向けです。東扇島の全船向けに固定していません。
- [東京湾海上交通センター｜京浜港の事前通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=18)による川崎・鶴見航路の対象は1,000総トン以上です。

<a id="tokyo"></a>

## 東京港

- [東京港埠頭｜大井コンテナ埠頭](https://www.tptc.co.jp/guide/oi/about)の施設表で、O1〜O7は合計2,354 m・水深15 mです。O3が354 m、O7が350 m、ほかは各330 mです。1万TEU級の船が着岸しています。港名の代表点は「大井・南」です。
- [東京湾水先区水先人会｜バース別引受基準](https://www.tokyobay-pilot.jp/guide/tkberthhikiuke.html)の（6）大井コンテナふ頭の13.63 mは、水先業務の常時引受喫水です。最大喫水としては扱っていません。
- [東京港埠頭｜竹芝客船ターミナル](https://www.tptc.co.jp/terminal/guide/takeshiba)から伊豆・小笠原諸島への客船、[東京港フェリーターミナル](https://www.tptc.co.jp/terminal/guide/ferry)から徳島経由の新門司航路があります。
- [東京湾水先区水先人会｜東京区](https://tokyobay-pilot.jp/guide/yosei_tokyo.html)の乗船海域は東京沖灯浮標から北へ1海里の地点を中心に半径1.5海里です。東京湾区の指定水域では原則1万総トン以上が強制水先の対象です。
- [東京湾海上交通センター｜京浜港の事前通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=18)では、一般船は東京東航路で長さ150 m以上、東京西航路で300 m以上が対象です。油送船は東1,000総トン以上、西5,000総トン以上です。

## 3港の共通事項

- 水先の要否は[水先法施行令第4・5条](https://laws.e-gov.go.jp/law/339CO0000000354)と[海上保安庁海洋情報部｜強制水先区及び対象船舶](https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-06.pdf#page=7)を参照しています。危険物の積載、船籍、航海区分、通過水域、免除の有無で変わります。
- [東京湾海上交通センター｜利用の手引き](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=12)の京浜港の管制信号と速力規定を要約しました。港内と港界付近では他船に危険が及ばない速力を保ちます。港全体に適用する一律の数値は未確認です。
- 京浜港の対象水路は原則前日正午までの事前通報を要します。浦賀水道航路の通報と連続航行等による省略条件があります。[東京湾への入域通報](https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=22)は別の手続きで、所定事項をAISで適切に送信している船を除く長さ50 m以上の船が対象です。

## 利用条件

数値、事実の要約、出典へのリンクを収録しています。図表・画像・PDF・原文の再配布はしていません。

- 横浜港の[横浜市サイトポリシー](https://www.city.yokohama.lg.jp/aboutweb/sitepolicy.html)は数値データの利用を認め、著作物の無断転用を制限しています。
- 川崎港の[川崎市の著作権・リンク条件](https://www.city.kawasaki.jp/main/site_policy/0000000027.html)は、市サイトへのリンクと分かる表示を求め、無断複製・転用を制限しています。
- 東京港の[東京港埠頭のサイトポリシー](https://www.tptc.co.jp/support/policy)はリンクを原則自由とし、フレーム内の表示と著作物の無断転用を認めていません。
- 3港共通の[東京湾海上交通センター](https://www6.kaiho.mlit.go.jp/tokyowan/info/poricy.htm)へのリンクは非営利利用で原則自由です。[海上保安庁海洋情報部](https://www1.kaiho.mlit.go.jp/copyright.html)の資料では出所を明記し、水路図誌の転載はしていません。水先人会の資料は再配布条件を確認できていないため、事実の要約とリンクに限っています。
