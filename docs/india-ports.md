# インドの4港

> **対象**　海外の民間航路・港 ／ インドの4港
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

「おまけ海域 → 海外の港・自由航行」でムンバイ、チェンナイ、コルカタ、ムンドラを選べる。4港とも民間船のみ。収録区間は港付近だけで、コルカタはフーグリー川の一部。法規は4港とも部分確認。現地の指定航路、個々の岸壁への着岸許可、現在の可航水深は未確認。実航海不可。

## 収録座標

順序は北緯、東経（度）。港の代表点は地名表示の基準、護岸の端点は地形に含まれる線分の例。灯台表番号と[標識の収録値](../data/light-survey.json)を対応させた。座標の桁数は収録精度を保証しない。

| 港と地形ファイル | 港の代表点 | 護岸・岸壁付近の収録線分 | 標識の例 |
| --- | --- | --- | --- |
| [ムンバイ](../data/mumbai.json) | 18.943, 72.855 | 18.950490, 72.846489 → 18.948030, 72.846812 | インディラ・ドック導灯前灯 F 0528 は 18.9336, 72.8432 |
| [チェンナイ](../data/chennai.json) | 13.096, 80.297 | 13.091070, 80.300298 → 13.097857, 80.303265 | 港口の東側 F 0943 は 13.0984, 80.3027、西側 F 0944 は 13.0989, 80.3015 |
| [コルカタ](../data/kolkata.json) | 22.546, 88.310 | 22.546565, 88.307114 → 22.546733, 88.309994 | [Lower College Sand](https://www.openstreetmap.org/node/6259634614) は 22.5502500, 88.3019000、[Upper College Sand](https://www.openstreetmap.org/node/6259634613) は 22.5489333, 88.3076833 |
| [ムンドラ](../data/mundra.json) | 22.733, 69.699 | 22.731000, 69.697365 → 22.731671, 69.701739 | レーダービーコン F 0362 は 22.7310, 69.7064 |

コルカタの2浮標はOSMの左舷標識属性に合わせた。旧ガイドは下流側の標識から約4 mまで接近していた。終盤2点を南に約111 m移し、上流へ進むと両標識が左手に残る。線と標識中心の最短距離は下流側約106 m、上流側約67 m。これはゲーム内の幾何計算。現地の浮標の現況や灯質は未確認。

## 水深、管制、水先

| 港 | 参照した一次資料と確認範囲 |
| --- | --- |
| ムンバイ | 港湾局の[港湾計画](https://mumbaiport.gov.in/WriteReadData/RTF1984/1766470291.pdf#page=29)の主航路は水深15 m、幅450 m。ドック支線や岸壁には適用しない。[VTS手引き](https://www.mumbaiport.gov.in/WriteReadData/RTF1984/1693803281.pdf#page=6)の300 GRT以上の対象船はVHF 12で連絡。[水先に関する公示](https://mumbaiport.gov.in/WriteReadData/RTF1984/1693896108.pdf#page=1)では100 GT未満は原則任意。 |
| チェンナイ | 港湾局の[マスタープラン](https://www.chennaiport.gov.in/api/static/default/inner_content/mp2022.pdf#page=29)で内港航路の海図基準面からの水深18.6 mを参照。[料金表](https://chennaiport.gov.in/api/static/default/inner_content/Indexed%20SOR%20270625.pdf#page=12)では200 GRT以下などに水先の例外がある。 |
| コルカタ | 港湾局の[2024年度年報の表5.1](https://smportkolkata.shipping.gov.in/smpk/wp-content/uploads/2026/04/Administrative-Report-2024-2025-Soft-Copy_compressed.pdf#page=116)ではPanchpara砂州の乾季平均可航水深が6.6 m。[2026年6月の喫水予報](https://smportkolkata.shipping.gov.in/smpk/wp-content/uploads/2026/04/KOLKATA-June-2026-2.pdf#page=1)では変更の有無をSagar VTSに照会する。日別・船長別で変わるため、一律の法定喫水として使わない。 |
| ムンドラ | [インド灯台局](https://www.dgll.nic.in/about-DGLL/Service-reminders/vts)のVTS-GOKはカッチ湾を対象とする。[港湾運営者の案内 §3.5](https://www.adaniports.com/-/media/Project/Ports/PortsAndTerminals/Mundra-Documents/Marine-Documents/port-information-booklet.pdf#page=10)に複数の水先乗船点があり、管制が指定する。[同書の施設利用条件 (f)](https://www.adaniports.com/-/media/Project/Ports/PortsAndTerminals/Mundra-Documents/Marine-Documents/port-information-booklet.pdf#page=32)では水先は全船対象。個別の乗船点は未指定。港全体の最大岸壁水深をこのコースの水深には当てはめていない。 |

ガイド線と港の景観は模擬用の推定。水深資料は特定の地点や時期の参考値に限る。[動作試験](../test/india-ports.test.mjs)は模擬他船を伴う全長79 mのフェリーで各コースを往復し終点の160 m以内まで進めるかを調べる。着岸や船底余裕はこの試験の対象外。

## 利用条件

- 海岸線とコルカタの浮標は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) のデータを加工。[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) が適用される。
- 陸地の標高は [Mapzen Terrain Tiles の出典・条件](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)に従う。USGS、NOAAほか原資料の条件が適用される。
- 灯台表番号は [NGA List of Lights](https://msi.nga.mil/Publications/NGALOL) 系の既存データを参照。[航路標識の出典](aid-sources.md)に整理版の利用と推定の範囲を記載。全標識の原表と最新通報の再照合は未実施。
- 港湾管理者・港湾運営者の文書は個別の事実の確認と参照リンクに使用。各資料の著作権と利用条件に従い、写真、図面、原文の写しは収録しない。
