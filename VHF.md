# 国際VHF字幕の発生条件

> **対象**　交通・通信・気象・通報 ／ 国際VHF字幕の発生条件
>
> **状態**　調査中　時刻・対象範囲・挙動の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　時刻・対象範囲・挙動。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

このシミュレーターは実際の電波を送受信しません。字幕と音声は初期状態でオフです。字幕の「見込み」はシミュレーション内の運動からの予測です。相手から回答や了解があったとは扱いません。実航海には使えません。

## 何を表示するか

- 通常の反航では黙ります。互いに航路の正しい側を進み、最接近時にも十分離れるなら、相手が見えても字幕を出しません。
- [発生判定](src/radio-encounter.js)は全海域で共通です。浦賀水道、中ノ瀬、伊良湖、明石、備讃、来島、早鞆、東京湾の港内航路、分離通航帯などは本編にある航路情報も使います。指定のない水域に浦賀の右側通航を当てはめません。
- 最接近までの時間が240秒以内で距離も小さいとき、逆航、通航位置、横断、追越し、危険な接近を区別します。相手の動きが不明で既存の危険判定があるときには、分からない情報を補いません。距離の閾値は両船の船幅と長さから決めるゲーム用の推定です。
- 追越しは誰が誰のどちら側を通る見込みかを表示します。追越し禁止区間では禁止を表示します。通過舷が不明なら不明とします。通常の遭遇を交信の合意に変える処理はありません。
- [浦賀での試験を含む回帰試験](test/radio.test.mjs)と別に、字幕オンで反航と追越しを撮影しました。反航では字幕なし。追越しは前方250 m、左へ65 m離れた北航7 ktの模擬船に対し、自船が相手の右舷側を通過する予測を表示しました。

## 東京マーチスの模擬交信

「航行ルート」の「国際VHF」で受信をオンにし、CH16またはCH13で呼び出します。呼び出し後は「航行情報」「入域通報例」「交信終了」を選択できます。日英両方に対応しています。通常反航や航路への進入だけでは呼び出しません。接近時の警告は既存の接近判定に追加表示し、同時にもう一件の交信を作りません。

- [東京湾海上交通センター利用の手引き、本文4–5ページ](https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/riyounotebiki.pdf#page=7)に沿い、浦賀水道と中ノ瀬で通航方向を分けています。ゲームの横断判定中には12 ktの制限案内を出しません。湾内でも両航路外なら各港航路または「東京湾広域」と表示します。
- [同12ページ](https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/riyounotebiki.pdf#page=15)を参照し、ゲームにある東京西・川崎・横浜・千葉の4航路では応答後の照会に水域の識別名を付けます。実際の通信用チャンネルは複数あります。CH14を使う展開と交信の180秒制限はこのゲームの設定です。
- [同19ページ](https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/riyounotebiki.pdf#page=22)にある入湾時の入域通報を練習します。長さ50 m以上が対象です。「適正AIS想定」は必要事項を適切に送信している場合の免除を仮定し、入域通報を省略します。実際のAISの送受信とは連動しません。
- 剱埼と洲埼の灯台を結ぶ近似線を湾内へ越えたことが確認できたときだけ、120秒間「入域通報」を表示します。湾内開始時などは「入域通報例」です。通報例では架空の船名・呼出符号、自船の全長・現在地・喫水を使います。仕向港は横須賀行きと晴海行きで明示し、不明なら確定時に記すよう表示します。指定海域への入域全般、航路通報・事前通報、聴守義務の範囲や実管制は再現しません。
- [同20–22ページ](https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/riyounotebiki.pdf#page=23)を参照し、状況説明と危険への注意喚起を「情報」「警告」と表示します。作中で通航許可や実際の指示は出しません。表示範囲、接近のしきい値、交信文、時間制限はゲーム用の近似です。実際の送信・受信・情報照会には利用できません。

## 判断の根拠

[海上交通安全法第11条](https://laws.e-gov.go.jp/law/347AC0000000115)で定める浦賀水道航路の通航部分と、[海上衝突予防法第14条](https://www.mlit.go.jp/jmat/monoshiri/houki/yobouhou/yobouho14.htm)で扱う衝突のおそれがある動力船の行会いを区別します。通常反航時の字幕を抑えるのは本作の演出上の判断です。[運輸安全委員会の事故調査](https://jtsb.mlit.go.jp/jtsb/ship/detail.php?id=12825)は、追越しの意図が伝わっていない状況で双方の認識が食い違った例として参照しました。

[IMO SMCP](https://www.imo.org/en/ourwork/safety/pages/standardmarinecommunicationphrases.aspx)と[決議 A.918(22)](https://wwwcdn.imo.org/localresources/en/OurWork/Safety/Documents/A.918%2822%29.pdf)、[IMO 決議 A.954(23)](https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/AssemblyDocuments/A.954%2823%29.pdf)を参照。字幕は状況を短く示す独自の要約です。[英国MCA MGN 324](https://www.gov.uk/government/publications/mgn-324-mf-amendment-2-navigation-watchkeeping-safety-use-of-very-high-frequency-vhf-radio-and-automatic-identification-system-ais/mgn-324-mf-amendment-2)はVHFの相手の誤認や交信による回避の遅れに注意を促しています。[米国沿岸警備隊の聴守規定](https://navcen.uscg.gov/radio-watchkeeping-regulations)は米国での取扱いの参考です。CH16の遭難・安全・呼出、CH13の船橋間安全通信、CH70のDSC専用という役割を区別し、世界中の港で同一のチャンネル指定を表示しません。

[ITUの海上業務刊行物](https://www.itu.int/hub/2022/06/seafarer-day-itu-maritime-publications/)、[英国水路部ALRS](https://www.admiralty.co.uk/publications/publications-and-reference-guides/admiralty-list-of-radio-signals)、[ICS Bridge Procedures Guide](https://www.ics-shipping.org/press-release/ics-launches-new-bridge-procedures-guide/)は刊行物の案内です。有料本の全文や個別港の最新無線表は照合対象に含めていません。
