# 東京港・有明の東京ビッグサイト

## 位置と外形の根拠

東京都・国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/) の東京都23区 3D都市モデル（CityGML 2020年度）を [indigo-lab/plateau-lod2-mvt](https://github.com/indigo-lab/plateau-lod2-mvt) が変換した建物データを使用しました。[PLATEAU利用規約](https://www.mlit.go.jp/plateau/site-policy/)および [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) に基づく加工です。著作権は原データの各地方公共団体に帰属します。

[タイル 14/14554/6454](https://indigo-lab.github.io/plateau-lod2-mvt/14/14554/6454.pbf) と [14/14554/6455](https://indigo-lab.github.io/plateau-lod2-mvt/14/14554/6455.pbf) の建物レイヤーから屋根面の輪郭と高さ属性を読み、シミュレーターの東京湾平面に投影しました。会議棟の屋根中央は北緯約35.62978度、東経約139.79408度です。ここを原点とし、東展示棟のガレリアの向きに合わせて東から北へ約33.6度回した軸上で各棟の相対位置を読み取りました。座標は模擬景観用に丸めています。

| 棟 | 参照した主なタイル内地物番号 | 形状への反映 |
| --- | --- | --- |
| 会議棟 | 554493–554498、554525、554542、554557、554565、554570 | 約94 m四方の張り出し、中央のひし形屋根と隅の塔屋4か所 |
| 西展示棟 | 553878、553881、553928、553939、553992 | 屋上展示場の段差とアトリウム周囲のL字状の屋根 |
| 南展示棟 | 555738、555745、555750–555753、555820 | 2区画の大屋根、側面の通路、南端の低い付属部 |
| 東展示棟 | 556218–556220、556514、556517、561395–561402 | 中央通路、両側の大屋根、斜辺のある東7・8ホールの外形 |

## 施設の公式資料

- [会議棟](https://www.bigsight.jp/organizer/facilities/conference/)の施設概要と[会議棟基本レイアウト](https://www.bigsight.jp/organizer/download/pdf/C_layout.pdf)の外観図の説明を参照し、会議階の張り出しと斜格子を表現しました。
- [西展示棟](https://www.bigsight.jp/organizer/facilities/west.html)の2層構造と屋上展示場、[南展示棟](https://www.bigsight.jp/organizer/facilities/south.html)の2層の展示スペースと連絡通路、[東展示棟](https://www.bigsight.jp/organizer/facilities/east.html)の90 m四方の6ホールとガレリアの配置を確認しました。

施設ウェブサイトは形状や規模を照合するために参照しました。掲載写真や図面の転載、衛星写真の貼り付けは行っていません。

## 模擬表現の範囲

屋根の高さ属性は屋根面の高低の平均を基にした値を含みます。傾斜面の勾配、幕板、窓と格子、柱の断面、広場の舗装と植栽、設備の色、案内板、通路の細部は船上からの見え方を優先した推定です。施工図に基づく復元ではありません。航行・接岸には使用できません。
