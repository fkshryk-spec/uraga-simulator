# 遠洋航海の海岸線と陸上地形

> **対象**　遠洋・極域 ／ 遠洋航海の海岸線と陸上地形
>
> **状態**　調査中　航程・環境再現の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2027-01-01
>
> **推定・未確認の範囲**　航程・環境再現。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

画面は模擬用です。実航海には使用できません。海岸線の判定は水深、潮位、船幅や船底余裕を保証しません。岩礁、砂州、港の拡張工事、河川の季節変化、港湾施設や内水面には省略があります。

## 使用したデータと利用条件

- 海岸線の基礎は Paul Wessel と Walter H. F. Smith による [GSHHG 2.3.7](https://www.soest.hawaii.edu/pwessel/gshhg/) です。2017年6月15日公開の [Shapefile 版](https://www.soest.hawaii.edu/pwessel/gshhg/gshhg-shp-2.3.7.zip) から GSHHS の full、Level 1 を抽出しました。範囲外の位置関係を見るための広域図だけに intermediate、Level 1 を使います。エニセイ川とハタンガ川には WDBII の full、Level 01 の水域を加え、河口の途切れを模擬接続しました。ミシシッピ川下流では WDBII の full、Level 02 の線を中心に片側0.00355度（およそ350〜395 m）の範囲を模擬河道とし、河口とニューオーリンズ港口の間を補間しています。川幅も水深も実測値ではありません。海岸線の出典は Wessel & Smith (1996), [JGR 101, 8741–8743](https://doi.org/10.1029/96JB00104) です。
- GSHHG 由来の部分には LGPL v3 以降が適用されます。原配布物の[利用条件](assets/north/LICENSE.TXT)、[LGPL v3](assets/north/COPYING.LESSERv3)、[GPL v3](assets/north/COPYINGv3) と[加工用スクリプト](scripts/north-land.py)を同梱しています。
- ハバナ、マリエル、マイアミ、ポート・エバーグレーズ、ニューオーリンズの港口は [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) の海岸線を別区画で使用しています。[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 適用のデータは [data/cuba.json](data/cuba.json) と [data/neworleans.json](data/neworleans.json) の polygons です。五つの抽出範囲はスクリプト内の caribbean と mississippi を参照してください。この処理が使うのは海岸線のみです。
- 陸上の大きな起伏は [GMT 配布の earth_gebco_02m_p](https://www.generic-mapping-tools.org/remote-datasets/earth-gebco.html) を基にしています。配布元資料にある原典は GEBCO Compilation Group (2025), [GEBCO 2025 Grid](https://doi.org/10.5285/37c52e96-24ea-67ce-e063-7086abc05f29) です。[GEBCO の利用条件・免責事項](https://www.gebco.net/data-products/gridded-bathymetry-data)を参照してください。公開データの加工物で、GEBCO やデータ提供元による認証はありません。2 分格子は南北約3.7 km、東西は緯度により変わります。陸上の表示には海面下の値を使用していません。

シエンフエゴス湾には[キューバ周遊用OSMの追加区画](ATLANTIC-QUAYS.md)を使用しています。米国湾岸の一部では[模擬水路](GULF.md)を加えています。

## 出航地点周辺の陸上標高

2027年1月1日、[Copernicus Digital Elevation Model](https://registry.opendata.aws/copernicus-dem/) の GLO-90 を加工しました。元の地表面モデルには樹冠や建物を含む場合があります。配布元の [データ仕様とライセンス](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) を参照してください。

- 遠洋13地域の出航地点周辺は、3秒間隔の緯度方向と緯度に応じて間隔が異なる経度方向を3秒の格子で読み、5×5標本を平均して15秒格子に収録しました。各地点から約15kmまでは詳細格子、約17kmまでは従来の2分格子へ徐々に移る固定の範囲です。出航地点が重なる場所は近い方の格子を使います。地域ごとの海岸線と一緒に読み込むため航行中にタイルを新たに取りに行くことはありません。
- 南北約463m間隔で、東西の間隔は緯度で異なります。配布値を平方根で量子化し、双線形補間後に海岸線付近と港などで地面を低くしています。離れた陸地では地形分割数が減るため稜線の高低差が小さくなる場合があります。格子の値は実景との一致を保証しません。従来の水域判定・浅海判定には使用していません。
- 国内の壱岐・対馬コースでは宗像沖ノ島と周辺を同データの GLO-30 で再収録しました。西方の小さなOSM輪郭は資料で高さを確認できず、海面に重なる部分を推定の最低表示高で描きます。硫黄島の沖にあった2つの三角形は国土地理院地図、GLO-30・GLO-90とOpenStreetMapを見比べ、陸地の切り出しによる誤差と推定して除きました。海底障害物がないことを意味しません。
- Produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA, all rights reserved.
- Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA, all rights reserved.

## 早送りと浅海の目安

遠洋航海の設定倍率は 1、5、20、100、600、1,000、2,000、3,000 倍です。港、海岸線、接近する他船、国内の狭水路、浅海域では画面に理由と適用倍率を表示し、離れたところで設定倍率に戻ります。固定隊列の僚船は接近判定から外しています。接岸アシスト中は最大20倍です。

[浅海格子の作成手順](scripts/north-shoals.py)は、上記の GEBCO 由来の同じ地形データから、収録海域内で標高が −20 m 以上かつ 0 m 未満のセルを抽出します。2分格子のため細かな瀬や浚渫水路を判別できません。潮位・船底余裕を示す資料ではありません。表示に減速理由が出ない場合でも水深が確認済みとは限りません。

[自動減速のしきい値](src/north-rate.js)は操作しやすさのための推定値です。シミュレーター内の再生時間にのみ作用し、法定速力や実船の機関出力を表すものではありません。実航海には使えません。

## 収録範囲と表現

| 読込単位 | 詳細表示の範囲 | 特に考慮した部分 |
|---|---|---|
| 北東 | 東経22°から180°、北緯58〜83°。西経180〜158°、北緯58〜75° | ロシア北岸、河口、島々と日付変更線 |
| 北西 | 西経180〜59°、北緯61〜82° | カナダ北極諸島と浅い海峡、ボーフォート海側 |
| アイスランド | 西経27°から東経13°、北緯54〜68° | 西・北・東岸のフィヨルド、フェロー諸島、デンマーク側 |
| フォークランド諸島 | 西経73〜50°、南緯58〜32° | スタンリー港口、周辺の島々、南米側 |
| キューバ | 西経99〜62°、北緯7〜32° | フロリダ海峡、カリブ海、メキシコ湾、ミシシッピ川下流、パナマ北岸 |

海岸線は1度区画に切り、場所に応じて約0.000075〜0.002度の許容差で簡略化しています。小島や細い水路が消えることがあります。海面より高い格子点を平方根で量子化し、境界をまたいで補間しています。沿岸の斜面、岩肌、浜、植生色、雪線および細かな起伏は推定です。港口の岸線と描画メッシュの間にはずれがあります。実際の岸壁や防波堤を測量したデータとしては扱えません。

地図と陸地判定は共通の座標データを使い、3D では自船を中心に約39 kmまでの地形を生成します。遠景は格子を粗くし、近景では海岸線の輪郭を追加します。海域選択時にその海域の圧縮データだけを読み込み、背景の内部地図を外部タイルに依存させない構成です。

## 加工と検証

Python 3.12、NumPy、Shapely 2、pyshp、rasterio（JP2OpenJPEG）を使います。[GMT 配布ディレクトリ](https://oceania.generic-mapping-tools.org/server/earth/earth_gebco/earth_gebco_02m_p/)の2分格子18枚と上記 ZIP を用意し、リポジトリのルートで実行します。

```sh
python scripts/north-land.py gshhg-shp-2.3.7.zip /path/to/earth_gebco_02m_p --jp-extracts /path/to/jp-extracts
python scripts/north-detail.py /path/to/glo90-cache --fetch
python scripts/north-detail.py /path/to/glo90-cache --write
node --test test/north-land.test.mjs test/north-height.test.mjs
```

テストでは、各航程の中心線を約50 m間隔で読み、同梱した陸地に重なる標本がないか調べます。さらに日付変更線をまたぐ座標、データ読み込みの競合、描画メッシュの頂点と解放を検査します。これらは実海域の可航性の判定には使えません。
