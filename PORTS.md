# 港周辺の自由航行

> **対象**　海外の民間航路・港 ／ 港周辺の自由航行
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

本編は浦賀水道です。下表の50港（海外49港と国内の平良港）と[青森・函館・新潟・舞鶴・仙台・大洗の国内6港](JAPAN-PORTS.md)では自由に航行できます。標準の収録範囲は緯度・経度ともに0.18度で、逆方向は同じ参考線を逆にたどります。[ニューヨーク港・ロッテルダム港・ジブチ港](HARBOURS.md)は範囲を拡張し、進行方向ごとに参考線を分けました。シンガポール港のデータには、海峡の東航・西航コースも含みます。
[ダーウィン港・ケアンズ港](AUSTRALIA.md)の地形は2026年12月28日に取得したデータを使用しました。両港の潮位・航路・港湾規則の出典と再現範囲は個別資料に記載しています。

**実航海には使用できません。** 港名の位置と参考線はゲーム用の推定です。実在の指定航路、通航の可否、水深、潮位、岸壁の利用条件、着岸位置を示すものではありません。

## 入港の可否と水先人

[法規の確認状況](src/regulatory-audit.js)では、速力制限、水先強制、通航方式・VTS、船型・喫水・UKC、水先人乗船位置の5項目を表示します。[海外各港の出典](src/foreign-audit.js)は項目ごとに記載しています。未確認の項目を理由に出航を止めたり、減点したりすることはありません。

[入港の試算](src/harbour-space.js)では、対象水路・回頭水域の公表寸法を優先します。[国内の寸法と資料](src/home-clearance.js)も区間ごとに参照できます。次のいずれかに当たると「推定：この船型は入港困難」と理由を表示し、出航を止めます。

- 喫水が水深以上。水深の資料がない場合は判定を保留します。潮位による個別補正はケアンズ港のみです。
- 船幅が水路幅を超える。幅の公表値がない場合は、収録した海岸線と参考線を使い、進路を横切る方向の両岸の間隔を概算します。
- 全長が回頭水域の直径を超える。直径の公表値がない場合は、参考線の終点付近で船を回すために使える広さを概算します。船自身の旋回性能とは別の値です。

幅や回頭余地も概算できない場合は判定保留です。各値は掲載区間の目安です。全航程の最小水深、個別の岸壁条件、船の旋回中の動きはこの試算に含みません。

[水先人の乗船地点](src/pilot-boarding.js)が収録範囲内にあり、対象の商船で参考線に合流できる場合は、入航の初期位置をその地点に合わせます。出港、区間練習、航海の再開では移動しません。乗船位置が未確認の港や乗船地点が収録範囲外の港は通常の開始位置を使います。H旗は演習上の乗船状態を示します。強制水先の対象かどうかは法規表示の「水先強制」で確認できます。

## 収録データ

港名を選ぶと個別データを開けます。棟数は描画候補として収録した数で、港内の建物総数や同時に描画される数とは異なります。距離は参考線に沿った概算です。

| 港・対象地区 | 建物（棟） | 片道（km） |
| --- | ---: | ---: |
| [ニューヨーク港](data/newyork.json) | 2,502 | 36.2（ニューアーク湾へは45.1） |
| [ロサンゼルス港](data/losangeles.json) | 845 | 9.5 |
| [ロングビーチ港](data/longbeach.json) | 333 | 10.6 |
| [ヒューストン港](data/houston.json) | 235 | 12.4 |
| [ニューオーリンズ港](data/neworleans.json) | 568 | 10.0 |
| [シアトル港](data/seattle.json) | 62 | 12.6 |
| [サンフランシスコ港](data/sanfrancisco.json) | 1,099 | 19.3 |
| [マイアミ港](data/miami.json) | 132 | 12.5 |
| [ロッテルダム港](data/rotterdam.json) | 373 | 87.9 |
| [ハンブルク港](data/hamburg.json) | 1,234 | 8.6 |
| [アントワープ港](data/antwerp.json) | 484 | 10.5 |
| [ル・アーヴル港](data/lehavre.json) | 911 | 9.7 |
| [フェリクストウ港](data/felixstowe.json) | 1,449 | 9.7 |
| [ジェノヴァ港](data/genoa.json) | 605 | 10.5 |
| [バルセロナ港](data/barcelona.json) | 388 | 9.4 |
| [ピレウス港](data/piraeus.json) | 4,331 | 9.4 |
| [高雄港](data/kaohsiung.json) | 1,024 | 9.4 |
| [基隆港](data/keelung.json) | 372 | 8.3 |
| [台中港](data/taichung.json) | 1,382 | 10.1 |
| [釜山港](data/busan.json) | 188 | 10.1 |
| [仁川港](data/incheon.json) | 189 | 9.6 |
| [蔚山港](data/ulsan.json) | 345 | 12.1 |
| [宮古島・平良港](data/miyako.json) | 5,443 | 9.5 |
| [上海港・洋山](data/shanghai.json) | 31 | 10.9 |
| [寧波港・北侖](data/ningbo.json) | 238 | 9.5 |
| [深圳港・塩田](data/shenzhen.json) | 282 | 9.8 |
| [広州港・南沙](data/guangzhou.json) | 68 | 11.6 |
| [青島港・前湾](data/qingdao.json) | 734 | 12.7 |
| [天津港](data/tianjin.json) | 626 | 9.6 |
| [マニラ港](data/manila.json) | 4,514 | 8.8 |
| [セブ港](data/cebu.json) | 680 | 10.9 |
| [ハイフォン港・ラックフェン](data/haiphong.json) | 60 | 11.0 |
| [ホーチミン港・カットライ](data/hcmc.json) | 165 | 12.8 |
| [クラン港](data/klang.json) | 3,802 | 7.5 |
| [シンガポール港](data/singapore.json) | 3,799 | 10.9 |
| [ジャカルタ港](data/jakarta.json) | 6,246 | 11.0 |
| [スラバヤ港](data/surabaya.json) | 5,875 | 9.1 |
| [マカッサル港](data/makassar.json) | 7,198 | 9.5 |
| [ムンバイ港](data/mumbai.json) | 2,230 | 10.2 |
| [チェンナイ港](data/chennai.json) | 10,377 | 7.6 |
| [コルカタ港](data/kolkata.json) | 233 | 8.5 |
| [ムンドラ港](data/mundra.json) | 127 | 8.7 |
| [シドニー港・ボタニー](data/sydney.json) | 454 | 12.6 |
| [メルボルン港](data/melbourne.json) | 3,187 | 12.1 |
| [ブリスベン港](data/brisbane.json) | 189 | 13.2 |
| [フリーマントル港](data/fremantle.json) | 1,371 | 11.2 |
| [ポートヘッドランド港](data/porthedland.json) | 646 | 13.7 |
| [ダーウィン港](data/darwin.json) | 1,116 | 13.2 |
| [ケアンズ港](data/cairns.json) | 3,171 | 12.4 |
| [ジブチ港](data/djibouti.json) | 商港設備を個別に造形 | コンテナ港20.9、多目的港17.5、旧港14.8 |

上海は洋山、シドニーはボタニー湾、平良は宮古島を対象にしています。複数ある港区の一部を切り出しているため、隣接する港区まで連続した地形は収録していません。

## 出典と加工

- 海岸線、河川・港の水域、建物は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) です。[Overpass API](https://overpass-api.de/) から取得したデータを使用しました（2026年12月27日）。各港の加工済み地理データベースは [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。
- 海岸線の向きと水域の外周を使って陸地を作り、輪郭を簡略化しています。小さな島、桟橋、防波堤、内水面の一部は省略されることがあります。参考線は陸地との距離を考慮して水面上に設定したもので、狭い港口などでは個別に調整しています。
- 建物は港付近の公開外形を長辺の向きに沿う長方形に近似し、面積に応じて縮小しました。従来の各港450棟の枠を撤廃し、[陸地に収まる建物を照合して追加](WATERFRONT-SOURCES.md)しました。元データの収録密度には地域差があり、特に洋山・ラックフェン・南沙では建物が少なめです。
- 高さは数値で取得できる場合に OSM の `height` を使用しました。高さがない場合は階数×3.2 m、階数もない場合は平面積に応じて7 m、10 m、14 mと推定しています。
- 標高は [Mapzen Terrain Tiles / Skadi](https://registry.opendata.aws/terrain-tiles/) を標準で緯度・経度方向に各4秒間隔で抽出しました。拡張した4海域の間隔と追加の建物の扱いは[拡張海域](HARBOURS.md)に記載しています。負の値は0 mとしており、海底の深さには使えません。[標高データの帰属表示](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) を参照してください。

Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.
