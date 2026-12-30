# 鑑賞画面で過去の船を探す

2026年12月30日確認。**実航海不可。** 追跡できるのは公開受信記録がある範囲です。AISを送信していても海域、受信局、時期、船種、出典、照会上限によって表示できないことがあります。個人向け非商用の公開APIを使用します。

1. 出航画面から「世界マップ鑑賞」を開き、「AIS履歴」を押します。
2. 船名の先頭から2文字以上、またはMMSIを入力して検索します。画面で選んだ受信船も候補にできます。検索語は直接 [Open Waters](https://openwaters.io/api/ais/) に送信されます。候補は船種、番号の末尾4桁と最終受信日で区別します。
3. 開始日時を **UTC** で入力し、1、6、24時間から区間を選びます。日本時間の午前9時は同日のUTC 0時です。「この船を再生」で1隻を追尾します。停止、時刻スライダー、1、60、300、900倍を使用できます。「現在に戻る」で最新分を再照会します。

## 時刻と精度

- 広域は表示用に間引かれたベクトルタイル、拡大時は表示範囲の報告です。現在の鑑賞では画面が見える状態の等速再生中に約62秒ごとに再照会します。停止、倍速、履歴、移動演出中は定期照会を止めます。操船時は出航時に取得します。受信から30分を超えた位置は現在の交通には使いません。架空交通・前回取得分は区別します。取得後の移動は推定です。
- 履歴は1隻ずつ。日時を遡れる範囲は提供元に依存します。全世界の全船を過去時点に巻き戻す機能、全期間の保証、常時録画はありません。2026年10月5日の試験でフィンランド系受信データ344点を取得し、300倍で再生しました。
- 1、6、24時間で要求間隔は10、30、120秒です。最大1000点を指定。取得できた最初から最後の時刻を示し、受信点間の表示位置は補間します。提供元による区切り、時差が10分を超える箇所、異常な跳躍、出典不明の点をまたいで線を引きません。欠測中は船を消します。取得できない日の模擬再生は行いません。
- 船の外観は船種コード、付加分類、推定寸法に対応する汎用モデルです。分類が粗いときの船型、欠けた針路や寸法、細部は特定船の事実を示しません。[係留表示と除外方針](AIS-MOORING.md)も参照してください。

## 利用条件

[API仕様・制限](https://openwaters.io/api/ais/)と[出典別利用条件](https://openwaters.io/ais/faq/license/)を参照。地図の「出典」で描画に使った提供元を示します。ゲームの保存ファイルに受信記録や識別番号は書き出しません。データベースの配布・再販売用に使えません。商用利用には別途提供元の条件確認が必要です。

- [Fintraffic / digitraffic.fi](https://www.digitraffic.fi/en/terms-of-service/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Norwegian Coastal Administration](https://www.kystverket.no/sjotransport-og-havn/ais/tilgang-pa-ais-data/) · [NLOD 2.0](https://data.norge.no/nlod/en/2.0) および [BarentsWatch](https://www.barentswatch.no/en/articles/api-terms-and-conditions/)
- [Open Waters AIS volunteer database](https://openwaters.io/ais/) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- [AISHub contributors](https://www.aishub.net/terms) · 出典付き表示。生データや航跡ファイルの再配布は行いません。

[抽出と補間](src/ais-history.js) ・ [画面の操作](src/ais-replay.js) ・ [船型の割当](src/watch-vessels.js) ・ [欠測と日付変更線のテスト](test/ais-history.test.mjs)
