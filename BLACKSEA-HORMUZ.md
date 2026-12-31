# 黒海西部・ホルムズ海峡

> **対象**　海外の民間航路・港 ／ 黒海西部・ホルムズ海峡
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-27）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**民間船の操船シミュレーターです。実航海には使用できません。現実の情勢を反映していません。** 海域境界はゲームの収録範囲です。現地の通航可否、危険区域、港の運用や水深を示すものではありません。機雷・戦闘・軍事施設の詳細は再現していません。

## [黒海西部](data/blacksea.json)

ボスポラス海峡の北端から黒海へ入り、ルーマニアのコンスタンツァ港沖へ向かう約333 kmのコースです。黒海西部の一部に範囲を絞り、ヴァルナ港、コンスタンツァ港と周辺の民間港を表示します。

- 出発付近の分離線、北側進入部の三角形の分離帯、通航路の外縁には[トルコ海峡海上交通規則の英訳・附属書1.1～1.2](https://www.bodursanmarine.com/wp-content/uploads/2024/09/maritime-traffic-regulation-for-turkish-strait.pdf#page=18)の経緯度を使いました。最北の橋は[ボスポラス海峡コースと共通の簡略モデル](TURKEY-MAGELLAN.md)です。
- [同規則14条](https://www.bodursanmarine.com/wp-content/uploads/2024/09/maritime-traffic-regulation-for-turkish-strait.pdf#page=6)と[33条](https://www.bodursanmarine.com/wp-content/uploads/2024/09/maritime-traffic-regulation-for-turkish-strait.pdf#page=11)を参考に、北口を抜けるまでは対地速力10 ktを警告の基準とし、水面上高58 m未満の船を対象にしました。判定範囲は北緯41.2257度までとするゲーム用の近似です。
- コンスタンツァ港沖の形状は、[2012年の入港経路に関する研究、64ページ](https://www.anmb.ro/buletinstiintific/buletine/2012_Issue2/NMS/61-64.pdf#page=4)をもとにした**推定**です。分離帯の両端を結ぶ線から左右へ、幅0.5海里の分離帯と各0.8海里の通航路を構成しました。外海の自船・対向船の参考線はゲーム用です。

## [ホルムズ海峡](data/hormuz.json)

ペルシャ湾側から東航し、オマーン湾へ抜ける約245 kmのコースです。東航は南側、西航は北側を通り、各船から見て右側の通航路を使います。ハサブ、ホール・ファッカーン、フジャイラなどの港を表示します。

海峡部は OpenStreetMap の[分離帯](https://www.openstreetmap.org/way/220138722)、[南側外縁](https://www.openstreetmap.org/way/220138785)、[北側外縁](https://www.openstreetmap.org/way/220138843)、[東航線](https://www.openstreetmap.org/way/220138816)、[西航線](https://www.openstreetmap.org/way/220138792)を使用しました。地図の登録座標を使い、両端から外海へつなぐ参考線はゲーム用に推定しました。最新の航行通報や船位に合わせて分離帯を変更する仕組みはありません。

## データの範囲と利用条件

- 海岸線、港、建物、ホルムズ海峡の分離通航帯は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。2026年12月27日に [Overpass API](https://overpass-api.de/) で取得し、海岸線を閉じて陸地に変換し、細部を簡略化しました。上記JSONの OpenStreetMap 由来の加工データベースは [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。
- 港周辺の一部で、建物外形を長辺の向きに合わせた長方形に置き換え、海面にかかるものを除きました。黒海は1,093棟のうち26棟、ホルムズは564棟のうち22棟に登録された高さがあります。残りの高さは階数×3.1 m、または面積と用途からの推定です。港の記号は代表点で、個別の設備の形状や配置は簡略化しています。
- 陸上の標高は [Mapzen Terrain Tiles の Skadi 格子](https://registry.opendata.aws/terrain-tiles/) を黒海で17秒角、ホルムズで12秒角ごとに抜き出しました。海底地形は含みません。距離はゲーム内の平面座標で測った概算です。[標高データの利用条件・出典](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)を参照してください。
- Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers.
- Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.
