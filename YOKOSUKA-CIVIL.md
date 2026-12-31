# 猿島・走水の港湾施設

> **対象**　浦賀水道・横須賀・東京湾 ／ 猿島・走水の港湾施設
>
> **状態**　実装済み　猿島・走水の追加形状と地図表示
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-31）
>
> **推定・未確認の範囲**　連絡部の形状は推定。着桟可否と深さは未確認。衝突判定の追加なし

2026年12月31日確認。ゲーム内の景観と海図表示用。実航海に使用できません。

|施設|公表値|模型の中心線長|根拠|
|---|---|---|---|
|猿島さん橋|延長25 m、水深欄 −2 m|24.975 m|横須賀市『横須賀港港湾計画資料（その1）』令和6年6月改訂 [表III-2-1、紙面39](https://www.city.yokosuka.kanagawa.jp/5830/minato/kikaku/documents/r606keikakusiryou1_kaitei.pdf#page=45)|
|連絡部|未確認|93.199 m|[国土地理院・全国最新写真](https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/17/116396/51790.jpg)から推定|
|走水物揚場防波堤|90 m|90.00 m|横須賀市 [表III-5-1、紙面53](https://www.city.yokosuka.kanagawa.jp/5830/minato/kikaku/documents/r606keikakusiryou1_kaitei.pdf#page=59)・[位置の参照写真](https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/17/116411/51799.jpg)|
|走水防波堤|199 m|199.00 m|横須賀市 [表VIII-4-9、紙面110](https://www.city.yokosuka.kanagawa.jp/5830/minato/kikaku/documents/r606keikakusiryou1_kaitei.pdf#page=116)・[位置の参照写真](https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/17/116411/51800.jpg)|

横須賀市の現況表の寸法および地理院タイル（全国最新写真）を参照して作成。[地理院地図利用規約](https://maps.gsi.go.jp/help/termsofuse.html)。写真の撮影年は未確認。写真・海図・資料の図版を同梱しない。ゲーム内座標系に換算した延長の一致は位置精度を保証しない。

灯台表番号2031・2032の既存位置を基点にした。方位、折れ点、幅、天端、基礎、桟橋の杭、手すり、防舷材の形と配置は推定。写真と位置の丸め、従来地形の輪郭差があり、堤体横に下地が見える箇所がある。[2031の消灯通報](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2026/pdffile/202635.pdf#page=14)と既存の灯火状態を維持。復旧の有無は未確認。[2032の過去の通報](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2003/pdffile/200335.pdf#page=9)も参照。公表水深欄は施設の参考値。周辺水深、航行可否、接岸許可、衝突判定の追加には使っていない。

データは [座標表](data/yokosuka-civil.json) に集約した。Blender 4.5.9 で [生成スクリプト](scripts/yokosuka-civil.py) をバックグラウンド実行すると assets/harbor に2つのGLBを出力する。海図の中心線は同じ座標表による。
