# 名古屋港の岸壁景観

> **対象**　北海道・伊勢湾・名古屋 ／ 名古屋港の岸壁景観
>
> **状態**　調査中　港・航路・景観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　港・航路・景観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

2026年12月31日確認。港湾資料の岸壁番号と、地理院地図の空中写真、ゲーム内の既存の海岸線を見比べ、5地区を別々のBlenderモデルにした。実航海、現地の入出港可否や空きバースの判断には使えない。

## 地区ごとに照合した事項

- **空見**　[フェリーふ頭の施設案内](https://www.nptc.co.jp/ferry/index.html)では第一・第二とも延長215 m、水深7.5 m。定期便の記載は第二のみ。模型は西のV1と一段張り出した東のV2に分かれる。旅客棟、連絡通路、車両待機場、トレーラー、ランプ台を配置した。V1西端・V2東端のランプ台と船尾方向は遊び方の例。実船の向き、船ごとのランプ可動域や乗降手順は未確認。
- **金城**　[客船の着岸場所](https://www.port-of-nagoya.jp/kanko/senpaku/cruiseguide/1004445.html)と[係留施設資料](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/001/501/2-1-r9.pdf)を参照。西側の80・81を北から南に配置し、荷さばき用の広場、柵、照明、完成車列を分けた。モデルでの利用例は客船、自動車船、在来貨物船。現行の専用用途を示すものではない。
- **飛島東**　[管理組合の施設案内](https://www.port-of-nagoya.jp/business/jigyoshashisetsu/container/1000908.html)はガントリークレーン6基。[埠頭運営者の設備表](https://nptc.co.jp/container/index4.html)は改良工事中のR2を含めて4基。この試作では後者の状態を採用し、北からR3に2基、R2に工事区画、R1に2基を配置。大小2種類の張り出しとレール幅を分けた。RTGとAGVは台数未確認のため描いていない。改良後の岸壁との位置差を残し、陸地判定と合わせてゲームの直線岸壁約897 mに投影した。R2に現実に接岸できるとの意味はない。
- **飛島南**　[運営者の岸壁別設備表](https://nptc.co.jp/container/index.html)と[管理組合の設備集計](https://www.port-of-nagoya.jp/business/jigyoshashisetsu/container/1000911.html)に従い、西のTS1と東のTS2にそれぞれガントリー3基。水深16 m。ヤードにRTG 25基、AGV 34台を静止配置した。遠隔運転の仕組みや荷役動作は未実装。
- **ガーデン**　[客船の着岸場所](https://www.port-of-nagoya.jp/kanko/senpaku/cruiseguide/1004445.html)と港図を参照。西の3号と東の2号に、係船用ドルフィン、連絡橋、旅客棟、緑地、フェンス、照明を配置。展望施設と対岸の水族館はシルエットを簡略化。西端の係船設備や岸壁の境界、柵の位置は推定。

## 作成方法と利用条件

[名古屋港図](https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/003/994/0-02.pdf)および[国土地理院の全国最新写真](https://maps.gsi.go.jp/development/ichiran.html)を視覚的な確認に利用した。確認資料の空中写真は地理院タイルを結合して作成。公開アセットには写真、港図、整備者のロゴや標章を収録していない。[国土地理院の利用条件](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)を参照。位置合わせの海岸線は既存の[OpenStreetMap contributors](https://www.openstreetmap.org/copyright)由来のデータを使用（ODbL）。

`scripts/nagoya-yards.py`をBlender 4.5のバックグラウンドモードで実行すると、`assets/nagoya/sites.json`の起点と方向を用いて地区別GLBを出力する。近接時にゲームのGLTFLoaderで読み込む。箱型の建物の共通自動配置は重なる区域を除外。空見・ガーデンの低平地は施設を地面に合わせるため、描画用標高を2.65 mに揃えた。施設、車両数、色、照明位置、背後地、岸壁の分割位置、作業範囲と機器の停車位置には推定を含む。所在地や設備をリアルタイムに表したものではない。
