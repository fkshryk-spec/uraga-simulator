# 昭和基地と砕氷船の試作モデル

南極航海の選択画面では、横須賀沖、フリーマントル、初氷山、定着氷、昭和基地沖の5地点から出航できます。自動ラミングの例を見るには「定着氷・ラミング」の開始地点を選び、初期の2025年のまま20倍で進めます。操舵や機関操作は自動航行を解除します。

## 地図と模型の対応

[Geofabrik 南極抽出](https://download.geofabrik.de/antarctica.html)から取得した © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の地物を加工しました。[位置データ](assets/polar/site.json)は [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) の派生データベースです。制作コードのMITライセンスとは別に扱います。地図や衛星写真を画面に貼り付けてはいません。

- 東経39.59度、南緯69.005度をモデルのローカル原点にしました。この原点は測量基準点とは別です。東西は1度あたり40,012 m、南北は111,540 mの局所近似です。座標は東、北の順にメートル単位で格納しました。海岸線は島の外周です。
- 建物に分類した82件とタンク17基は、地図上の輪郭の最小回転外接矩形から中心、長辺、短辺、東から反時計回りの角度を求めました。幅1 m未満の4件は小構造物にしています。円筒形タンクは軸対称です。88標高点で起伏を補間し、海岸へ向けて低くしました。建物の高さや外観、地面の雪と露岩、配管の細部、設備の一部配置は推定です。
- 82件は地図の分類件数です。[国立極地研究所の基地紹介](https://www.nipr.ac.jp/antarctic/jarestations/)には建物62棟と記載があります。時期や地物の数え方に差がある可能性があり、82棟の現存を示す数字ではありません。施設の識別は[第63次南極地域観測隊資料の配置図](https://www.nipr.ac.jp/antarctic/jare/outline63/63pamphlet20211029.pdf#page=4)も参考にしました。
- [海上自衛隊の砕氷艦紹介](https://www.mod.go.jp/msdf/equipment/ships/agb/shirase/)を寸法と連続砕氷、ラミングの参考にしました。甲板配置、クレーン、マスト、船橋、救命艇の細部や性能は簡略化した推定です。
- [国立極地研究所・接岸記録](https://nipr-blog.nipr.ac.jp/jare/20261222post-792.html)を参考に、桟橋を設けず定着氷上に燃料ホースを展張します。輸送車、ヘリ、航海時の氷山の位置、氷厚や割れ方、1回あたりの進出量は模擬値です。実航海には使用できません。

## 制作と読み込み

[Blender 4.5 LTS](https://www.blender.org/)で生成しました。リポジトリ直下から `blender -b --factory-startup --python-exit-code 1 -P scripts/polar_models.py` で再生成し、`node build.mjs` で手元用にビルドできます。1単位は1 m、glTFではY軸が上、船首は−Z方向です。製作用ソフト、原データ一式、未圧縮モデルはプレイ時に転送しません。

Three.js r180 の GLTFLoader と BufferGeometryUtils は[Three.jsのMITライセンス](THREE-LICENSE.txt)に従います。モデルは gzip と Base64 で個別に梱包しました。航路を選ぶと地図、出航時に描画処理と砕氷船、基地のモデル原点から12.5 km以内で島と建物を読み込みます。通信失敗時には船の簡易形状を残します。WebGLの簡易互換表示では詳細モデルを使いません。

[航路と港湾の資料](docs/SYOWA.md)　[気象・海氷データの取得条件](docs/polar-weather.md)　[水深と島名の資料](SYOWA-CHART.md)
