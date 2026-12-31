# 東京湾の航路標識

> **対象**　航法・水深・標識・橋 ／ 東京湾の航路標識
>
> **状態**　調査中　規則・対象区間・数値の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-27）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[marks.json](data/marks.json) には、海上保安庁の水路通報などに位置が掲載された29地点を収録しました。浦賀水道航路の中央と側方、中ノ瀬航路の側方、東京湾口、東京沖、沿岸の灯台を対象にしています。実在の標識26基と、海上に標体を持たないバーチャルAIS 3地点が含まれます。

**シミュレーター専用です。** 資料掲載時点の位置を採用しています。最新の移設、消灯、仮灯、工事、浮標の振れ回りは反映していません。実際の航海には使用できません。

## 位置の出典

第三管区海上保安本部の『三管区水路通報』と案内図を参照しました。北緯・東経を度分秒から十進度へ変換し、`lat` と `lon` に記録しています。小数点以下の桁数は変換結果で、元の資料の位置精度は秒単位または0.1秒単位です。

| 収録対象 | 基数・地点数 | 既存収録データの位置の出典 |
|---|---:|---|
| 浦賀水道航路中央第1・2号灯浮標 | 2 | [2018年6号 113項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2018/pdffile/201806.pdf#page=4) |
| 同中央第3～5号灯浮標 | 3 | [2021年43号 1096項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2021/pdffile/202143.pdf#page=12) |
| 同中央第6号灯浮標 | 1 | [2017年6号 121項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2017/pdffile/201706.pdf#page=12) |
| 浦賀水道航路第1・3号灯浮標 | 2 | [2019年48号](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201948.pdf#page=15) |
| 同第2・4・8号灯浮標 | 3 | [2019年8号 228項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201908.pdf#page=12) |
| 同第5・7号灯浮標 | 2 | [2007年29号 703・704項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2007/pdffile/200729.pdf#page=5)、[2015年48号 928項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2015/pdffile/201548.pdf#page=11)、[2017年30号 616項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2017/pdffile/201730.pdf#page=13) |
| 中ノ瀬航路第1～8号灯標 | 8 | [2018年30号 661項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2018/pdffile/201830.pdf#page=12)、[2017年17号 349項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2017/pdffile/201717.pdf#page=17) |
| 東京沖灯浮標 | 1 | [2007年29号 東京沖灯浮標の設置](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2007/pdffile/200729.pdf#page=11) |
| 観音埼灯台、第二海堡灯台 | 2 | [2020年41号 1136項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2020/pdffile/202041.pdf#page=15)、[2019年43号](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201943.pdf#page=8) |
| 海獺島灯台、剱埼灯台 | 2 | [2019年5号 138項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201905.pdf#page=14) |
| 東京湾口第1～3号バーチャルAIS | 3 | [東京湾口における航路標識の再編](https://www.kaiho.mlit.go.jp/03kanku/ichigenka/pdf/kokuji_j.pdf#page=2)、[2019年8号 巻末資料](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201908.pdf#page=21) |

## 表示の読み方

- 浦賀水道航路の中央第1号は実在する灯浮標で、リアルAISの識別名 `URAGA-CENTER-NO1LB` を同じレコードに収録しました。東京湾口の `V/TOKYOWAN-NO1` ～ `NO3` は電子表示専用で、海面には3D物体を置きません。
- 側方の旧第6号は[2007年29号 704項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2007/pdffile/200729.pdf#page=5)で第8号への改称が予告され、[2019年8号 228項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201908.pdf#page=12)に第8号として掲載されています。中央第6号とは別の標識です。
- 海獺島灯台は東京湾口の経路指定に使われた[2019年5号 138項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2019/pdffile/201905.pdf#page=14)の北緯35度12分44秒・東経139度44分06秒に配置しています。浦賀水道航路の区域を計算する[海上交通安全法施行令](https://laws.e-gov.go.jp/law/348CO0000000005/)別表の基準点は北緯35度12分43秒・東経139度44分07秒です。
- 色は昼間に種類を識別するための簡略表示です。側方は入湾方向の左を緑、右を赤、中央と東京沖の安全水域標識を赤白縦じまにしました。[海上保安庁の浮標式の解説](https://www.kaiho.mlit.go.jp/08kanku/tsuruga/lh/funatosi/toudai_cont2.htm)と[横須賀海上保安部の安全水域標識の説明](https://www6.kaiho.mlit.go.jp/03kanku/yokosuka/info/annzennkoritutokyusyu.html)を参考にしています。仮想標識の黄色は画面上の識別色です。
- 灯台・灯標・灯浮標の高さ、形、台座は描画用の近似です。海獺島は同梱の海岸線に島の輪郭がないため、小さな岩礁状の台座を付けています。

## 4灯台の灯質

日中は灯台の塔体だけを描き、閃光や光のにじみを表示しません。夜間は灯色、周期、閃光の回数と方位による違いを表示します。方位は各視点から灯台を見た真方位で、北を0°として時計回りに測ります。例えば観音埼の明弧は152°から北を通って017°までです。

シミュレーションの日時とカメラの位置から、[米国海洋大気庁の太陽位置の近似式](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)で太陽高度を求めます。高度が0°以上の間は閃光を消し、0°から−6°の間で徐々に明るくします。空、海、陸地、建物の明るさは−6°から＋6°の範囲で移り変わります。これらは画面上の演出用の設定です。実際の灯器の点灯条件、雲や地形による日没時刻の変化、建物ごとの照明の状態は再現していません。

| 灯台 | 1周期の光り方 | 見える方位と灯色 | 表示上限 | 資料 |
|---|---|---|---:|---|
| 観音埼 | 15秒に白2閃 | 152°～017° | 19海里 | [燈光会](https://www.tokokai.org/tourlight/tourlight05/)、[三管区水路通報 2020年41号 1136項の変更前の値](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2020/pdffile/202041.pdf#page=15)、NGA 5076 |
| 海獺島 | 3秒に白1閃 | 方位制限の記載なし | 7海里 | NGA 5056 |
| 第二海堡 | 5秒に1閃 | 222°～310°は赤、他は白 | 13海里 | NGA 5092 |
| 剱埼 | 30秒に白2閃と緑1閃 | 207°～075° | 17.5海里 | [海上保安庁「灯台の諸元」](https://www.kaiho.mlit.go.jp/ope/nyusatsu/r5/20240829cyou1134koukoku.pdf#page=37)、[千葉海上保安部](https://www.kaiho.mlit.go.jp/03kanku/chiba/toudai/100_todai.html)、NGA 5044 |

NGA は米国国家地球空間情報局の [List of Lights 第112巻](https://msi.nga.mil/api/publications/download?key=16694312%2FSFH00000%2FUpdatedPub112bk.pdf&type=view#page=93) の標識番号です。方位の読み方は同巻の “Sector limits and arcs of visibility” に従いました。表示上限は資料の光達距離を使用しています。見通しは3D地形などに遮られます。光の大きさ、明るさや地球の曲率・大気の影響は実際の見え方を再現していません。

元の実装で採用したのは周期と群の構成までです。実際の点灯時刻との同期は行わず、シミュレーションの開始を0秒とします。各閃光の長さは表示用に0.5秒とし、白2閃は周期内の0秒と1.5秒、剱埼の緑は15秒からとした近似です。第二海堡は[2026年12月18日発表の仮灯設置情報](https://www6.kaiho.mlit.go.jp/n/03kanku/kinkyu/0300_20261217180104128_JA_107_EME.html)に基づき、同日17時45分から12月26日までの夜間表示では赤分弧を使わず白色5秒1閃光を表現します。仮灯の厳密な設置位置や光達距離は未確認で、表示には通常灯台の位置と距離を使用しています。12月27日以降はデータ確認期間外として通常の灯質を描画します。これは復旧の確認日ではありません。その他の通報は自動反映されません。

## 灯浮標・固定灯標の灯質

浦賀と中ノ瀬を優先し、東京湾の灯浮標14基と固定灯標8基に灯火を付けた。固定灯標は海底に固定される構造物のため潮位に合わせて水面からの高さを変える。灯浮標は水面に追従する。無灯の立標や未収録港の個別標識は今回の収録外。下表の周期はゲーム内秒で、倍速が大きいと短い閃光が画面に現れない場合がある。

| 種類 | 昼の見分け方 | 夜の光り方 |
|---|---|---|
| 安全水域 | 赤白縦じま、赤い球の頭標 | 浦賀中央第1～6号、東京沖は白で明2秒・暗2秒 |
| 左舷標識 | 緑、円筒の頭標 | 浦賀第1・7号と中ノ瀬第1・7号は緑6秒2閃。浦賀第3・5号と中ノ瀬第3・5号は緑3秒1閃 |
| 右舷標識 | 赤、上向き円すいの頭標 | 浦賀第8号と中ノ瀬第2・8号は赤6秒2閃。浦賀第2・4号と中ノ瀬第4・6号は赤3秒1閃 |

**灯質推定** は浦賀中央第6号と側方第7・8号。位置は上記資料、光り方は同種標識からの推定。ゲーム内の出典一覧にも明記した。残りも現行灯台表との全面照合はしていない。模型寸法、点灯幅、群内間隔、位相、光の広がりは描画上の推定。各灯の表示距離は目安とし、浮標・灯標は5～8海里に設定した。

- 海保の[中央第1号の光達距離変更](https://www6.kaiho.mlit.go.jp/03kanku/yokosuka/info/pdf/urachu1hen.pdf) に従い表示上限を8海里とした。[三管区水路通報2007年29号](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2007/pdffile/200729.pdf#page=5)には浦賀第5号の灯質と[東京沖の設置時の灯質](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2007/pdffile/200729.pdf#page=11)がある。
- 補助資料は「日本の灯台」の個別記事。例として[中央第3号](https://www.lighthouse-japan.com/kanagawa/uragasuidokourochuodai3tofuhyo/uragasuidokourochuodai3tofuhyo.html)、[中央第5号](https://www.lighthouse-japan.com/kanagawa/uragasuidokourochuodai5tofuhyo/uragasuidokourochuodai5gotofuhyo.html)、[浦賀第1号](https://www.lighthouse-japan.com/kanagawa/uragasuidokourodai1gotofuhyo/uragasuidokourodai1gotofuhyo.html)、[浦賀第2号](https://lighthouse-japan.com/kanagawa/uragasuidokourodai2gotofuhyo/uragasuidokourodai2gotofuhyo.html)、[中ノ瀬第2号](https://www.lighthouse-japan.com/chiba/nakanosekourodai2gotohyo/nakanosekourodai2gotohyo.html)、[中ノ瀬第3号](https://www.lighthouse-japan.com/chiba/nakanosekourodai3gotohyo/nakanosekourodai3gotohyo.html)を参照した。掲載当時から変更の可能性がある。
- 西日本の[収録標識38基](data/west-marks.json)のうち35基の灯浮標も同じ描画処理で発光する。各標識の位置精度・出典はデータ内の precision・source 欄を参照。光達距離は画面用推定値。横須賀港の防波堤灯は[別データ](data/yokosuka-wall.json)。
- 回帰テストは [test/mark-signals.test.mjs](test/mark-signals.test.mjs) に収録。東京湾・西日本の3D灯器数、昼夜、潮位追従、代表的な点滅周期と仮灯を確認できる。
