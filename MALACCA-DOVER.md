# マラッカ・シンガポール海峡とドーバー海峡

> **対象**　海外の民間航路・港 ／ マラッカ・シンガポール海峡とドーバー海峡
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-27）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

本編の浦賀水道とは別に選べる、一般商船向けの追加海域です。図中の経路はゲーム用に簡略化した推定線です。実航海には使用できません。

| 海域 | 自船の参考線 | 対向船の参考線 | 港周辺の建物 |
| --- | --- | --- | ---: |
| [マラッカ・シンガポール](data/malacca.json) | クラン港沖からシンガポール南方を経てホースバーグ灯台東方まで、約482 km | 西航、約476 km | 2,600棟 |
| [ドーバー](data/dover.json) | 英仏海峡から大陸側の通航帯を経て北海へ、約136 km | 英国側を南西航、約117 km | 1,250棟 |

## 航路と分離通航方式

- マラッカ海峡はワンファゾムバンク付近から東側を収録しています。マラッカ海峡西部までは含みません。クラン、マラッカ、タンジュンペレパス、トゥアス、パシルパンジャン、シンガポールを表示します。マラッカは市街地の代表点です。
- シンガポール海事港湾庁の [Singapore Port Information 2025 ルート編、Annexes 1–8](https://file.go.gov.sg/spi2025aug1.pdf#page=7) を参照し、シンガポール海峡中央部でOSMの線が不足する部分は同資料のWGS84座標から分離帯の縁と分離線を補いました。注意海域の境界は通過できます。
- ドーバー港とカレー港を表示します。方向と通航帯の位置関係は英国海事沿岸警備庁の[ドーバー海峡の図](https://www.gov.uk/government/publications/dover-strait-traffic-separation-scheme-chart)と[通航分離方式に関する指針](https://www.gov.uk/government/publications/mgn-364-mf-amendment-2-navigation-safety-traffic-separation-schemes-application-of-rule-10-and-navigation-in-the-dover-strait/mgn-364-mf-amendment-2-navigation-safety-traffic-separation-schemes-application-of-rule-10-and-navigation-in-the-dover-strait)を参照しました。
- 参考線はOpenStreetMapの通航方向を示す線を経路順に接続し、両端を収録範囲に合わせて切り出し、一部を延長したものです。距離は海域ごとの平面投影で計算した概算です。すべての支線、喫水に応じた深水航路、通報・管制や各国の規則を再現してはいません。12 ktはコンテナ船のゲーム内初期設定で、両海域全域の法定速力を意味しません。

## 速力と潮流の簡略化

シンガポール海事港湾庁の[航法に関する通達、Rule 7](https://www.mpa.gov.sg/api/media/fd69bf7a-9bbc-4b10-b843-5af6e68097e6/-pc06-20.pdf#page=4)では、VLCCと深喫水船に対し、対象海域で安全かつ実行可能な限り対地12 kt以下とするよう定めています。東航コースではワンファゾムバンク付近とフィリップ水道・シンガポール海峡の深水航路付近を経度で近似します。実際の対象船、境界、航路選択条件の判定には使えません。

潮流は半日周期を想定した**推定値**です。出航からの経過秒数を t とし、s = sin(2πt / 44,700) として、各区間の参考線に沿った流速を次の式で変化させます。単位は kt で、正値は順流です。実際の潮時、気象による変化、港ごとの流向は反映しません。

| 海域 | ゲーム内の流速 |
| --- | ---: |
| マラッカ、東経103.35度より西 | 0.75s |
| 東経103.35度以東 | 1.6s − 0.45 |
| ドーバー | 1.7s |

## データの加工と利用条件

- 海岸線、港の代表点、建物、通航方向、分離通航帯の基礎データは © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。[Overpass API](https://overpass-api.de/) で2026年12月27日に取得しました。上記JSONに収めたOSM由来の加工データベースは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。再利用の際は出典表示と同ライセンスの条件を確認してください。
- 海岸線をつないで陸地の多角形を作成し、微小な形状を省略しました。海岸や港口の形には誤差があります。港付近の建物は平面形から長辺の向きと面積を求め、少し縮めた直方体に置き換えました。海にかかるものを除き、港ごとに大きく目立つ建物を優先しています。港内の全棟、設備や施設用途を再現したものではありません。
- 軍事用途のタグだけを理由に建物や岸壁の外形を省く処理はありません。建物について収録する情報は位置・幅・奥行き・高さ・長辺の向きです。岸壁の輪郭は海岸線に依存します。海岸線から独立した桟橋などは省略される場合があります。
- 高さはOSMの高さタグがある216棟でその値を丸めて使用し、残りは階数×3.2 m、または面積別の7・10・14 mという**推定値**です。実際の外観・色・高さと一致しない場合があります。
- 標高は [Mapzen Terrain Tiles / Skadi](https://registry.opendata.aws/terrain-tiles/) を間引いたものです。基本間隔はマラッカ35秒角、ドーバー15秒角で、英国側白亜の崖周辺の軸は5秒角の標本を追加しました。標高0 m未満は地形描画用に0に丸めています。海底の測深には使えません。

[標高の提供元と利用条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)

- Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers.
- United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved.
- Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.
- Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.
