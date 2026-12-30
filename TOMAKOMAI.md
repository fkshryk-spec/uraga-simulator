# 苫小牧港の岸壁と臨海地区

2026-12-31 照合。ゲーム内の背景・接岸用モデル。現況の精測や実船の入港可否を示すものではありません。実航海には使えません。

| 岸壁 | 延長 / 参考水深 | 表現した特徴 |
|---|---|---|
| 西港1号 | 238 m / 8.5 m | 大洗方面、中央棟から西へ曲がる連絡通路 |
| 西港2号 | 238 m / 8.5 m | 仙台・名古屋方面と八戸の一部、中央から突き出す連絡通路 |
| 西港3号 | 193 m / 7.5 m | 八戸方面、短い東側の接岸面 |
| 東港・周文2号 | 240 m / 12 m | 日本海側のフェリー、人道橋・車列・青屋根の倉庫 |
| 東港・中央2号、3号 | 各330 m / 14 m | 南から2号、3号。ガントリー4基とタイヤ式6基、ヤード |

- 西港の延長と参考水深は[土木学会・苫小牧港西港区の動揺観測](https://www.jstage.jst.go.jp/article/jscejoe/76/2/76_I_55/_pdf)、行先と車両動線は[西港ターミナル場内図](https://www.tomakai.com/ferry/wp-content/uploads/2026/06/parkingarea_20260611.pdf)によります。
- 周文2号は[国交省・令和5年の海難審判裁決](https://www.mlit.go.jp/jmat/saiketsu/saiketsu_kako/R05nen/1hd/hdR0509/5hd008.pdf)の法線034°、防舷材を含む間隔約1.5 mを採用。新設計画の隣接岸壁は含めません。
- 東港コンテナ地区は[運営者の施設概要](https://www.tict.jp/equipment/index.html)を採用。古い[被害調査資料](https://www.ejec.ej-hds.co.jp/web/wp-content/uploads/topics190123.pdf)では2号が12 m。クレーンは施設概要の個別リストと[港の紹介](https://port-of-tomakomai.com/spot/)の4基を採用。岸壁の公称長を利用可能な船長とみなせません。[港湾管理者の安全運航に関する申合せ](https://www.jptmk.com/_files/00002172/kokusaikontenamoushiawase-4.pdf)の運用条件すべての再現はしていません。
- 産業の分布は[市の臨海工業基地資料](https://www.city.tomakomai.hokkaido.jp/kigyoritchi/kogyodanchi/tomakomaiseibu.html)、[中央北ふ頭の倉庫・飼料設備](https://www.mlit.go.jp/common/001283118.pdf)、[港湾管理者の長期構想](https://www.jptmk.com/_upload/pdf/%E8%8B%AB%E5%B0%8F%E7%89%A7%E6%B8%AF%E9%95%B7%E6%9C%9F%E6%A7%8B%E6%83%B3-190516__.pdf)と地理院地図を参考にしました。西の油槽、精製、火力、化学、自動車、木材、飼料、製紙等、東の火力と石炭の合計14区画。現在の各事業所の稼働・製造品目は未確認です。
- 出典は[国土地理院の標準地図と全国最新写真](https://maps.gsi.go.jp/development/ichiran.html)。[利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に基づき出典表示。接岸面と代表施設の配置を目視で読み取り、現地の緯度に合わせた局所座標に変換。画像や看板をモデルへ貼り付けていません。
- Blender 4.5.9で作成。Three.jsとGLTFLoaderで西・東を別々に遅延読込。6岸壁各々の原点は防舷材前面中央、X正が岸壁方向、Y正が上、Z正が陸。係船柱はゲーム共通のpostXsに合わせた推定配置。甲板ランプ受け、建物高さ・外観、車両数、歩廊、機材位置、工業区画、材質、灯具は推定です。可動橋の実船への自動接続や全岸壁の再現は含みません。
