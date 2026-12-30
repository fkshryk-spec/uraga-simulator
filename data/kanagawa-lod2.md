# 横浜・横須賀の沿岸建物の屋根

[PLATEAU VIEW 配信目録](https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets) 掲載の横浜市2024年度・横須賀市2020年度建築物モデル LOD2、テクスチャなし 3D Tilesを加工した。出典と権利者は[既存LOD1](../PLATEAU-COAST.md)と同じ各市。[PLATEAU 利用条件](https://www.mlit.go.jp/plateau/site-policy/)に基づき [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) で利用。

[変換処理](../scripts/plateau_lod2.py)は、先に整備した沿岸LOD1データの外周と中心を照合し、元データの GML ID を復元した。LOD2配信タイルのうち既存の沿岸地点に該当する上位階層、背の高い棟、横須賀市を優先して抽出。両LODで同一の GML ID を持ち、上向き面の高低差が0.5m以上あり、元の外形・高さから大きく外れない166棟の立体を[加工データ](kanagawa-lod2.json)に収録した。

配信時は既存の陸域検査とタンク判定を経て、横浜163棟と横須賀2棟を12区画のタイルへ統合。対象の近景で壁から屋根までを丸ごと置き換える。縮尺・表示距離によっては従来の簡略表示となる。全市全棟の収録ではない。経緯度と楕円体高を復元して各棟の中心および最低標高を基準に0.1m単位へ量子化し、屋根と壁の面分割を使用。地形への接続、外壁材、窓、色は推定。整備後の現地の変化は反映していない。実航海不可。

再生成は Python、DracoPy、Shapely 2、NumPy を用い、初版に用いた125個の LOD1 B3DM ファイル（ファイル名の先頭は市区コード5桁）と目録 kanagawa-list.json のあるディレクトリーを指定して `python scripts/plateau_lod2.py <入力ディレクトリー> --fetch`。後続の変換で通信が不要な場合は `--fetch` を外す。加工データは kanagawa-plateau.json の行番号に対応しているため、LOD1データを更新する際には必ず再生成する。