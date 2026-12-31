# 灯台・灯標・灯浮標の資料と読み方

> **対象**　航法・水深・標識・橋 ／ 灯台・灯標・灯浮標の資料と読み方
>
> **状態**　調査中　規則・対象区間・数値の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-29）
>
> **推定・未確認の範囲**　規則・対象区間・数値。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**実航海には使用できません。** 収録した標識を選ぶと、資料で分かる項目と出典を確認できます。資料の発行年は標識ごとに異なり、移設、消灯、仮灯、工事に伴う変更を自動更新していません。

## 東京木材投下泊地防波堤西灯台

赤色の塔で、**3秒に1回、赤く光ります**。略号は **Fl R 3s**。3秒は、閃光が始まってから次の閃光が始まるまでの時間です。

[東京ビッグサイト会議棟の屋根中央](ariake-halls.md)（北緯35.6297838°、東経139.7940769°）から約2.54 km。東京都の施設一覧にある東京港の灯台・灯標の位置を比較しました。水に浮かぶ灯浮標も含めると、東京東第9号灯浮標の方が近く、約2.16 kmです。位置は海上保安庁の秒単位の座標を優先しました。

| 項目 | 収録値 | 根拠 |
| --- | --- | --- |
| 名称・位置 | 北緯35°37′03″、東経139°49′04″ | [海上保安庁海洋情報部・三管区水路通報 2021年第43号 第1090項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2021/pdffile/202143.pdf#page=7)（灯台表第1巻 2189.5） |
| 塔の色・形、灯質 | 赤色塔形、単閃赤光、周期3秒 | 東京都港湾局『東京港港勢』第IX章「東京港の港湾施設一覧」航行補助施設・航路標識②、米国NGA灯台表 |
| 灯高・塔高・光達距離 | 12 m、約8.5 m、7海里 | [NGA List of Lights 第112巻 5284 / M 6427.8](https://msi.nga.mil/api/publications/download?key=16694312%2FSFH00000%2FUpdatedPub112bk.pdf&type=view#page=97)。塔高は28フィートを換算 |

灯高は海面の基準から灯火までの高さ、塔高は塔そのものの高さです。光達距離は公表値で、実際の見え方は視程や遮蔽物に左右されます。発光の長さ、点滅の開始時刻や模型の細部は表示用の近似です。

防波堤の向きと長さは[国土地理院「全国最新写真（シームレス）」](https://maps.gsi.go.jp/#17/35.6175/139.817778/&base=seamlessphoto)を参照し、西端の灯台を基準に概形を作成しました。写真の収録はありません。幅、天端高、塔の細部は模擬用の推定で、構造物は景観用です。[地理院タイルの利用条件](https://maps.gsi.go.jp/development/ichiran.html)

## 海域別の出典

東京西航路第6号は[三管区水路通報 2021年第10号 第289・290項](https://www1.kaiho.mlit.go.jp/KAN3/tuho/2021/pdffile/202110.pdf#page=10)に従い、海図上のバーチャルAIS航路標識として扱います。塔や灯火は置いていません。

個々の標識の出典は [東京湾の追加標識](../data/bay-aids.json)、[西日本の標識](../data/west-marks.json)、[各海域の補足標識](../data/light-survey.json) と [各海域のデータ](../data/) の `marks`・`credits` に記録しています。同じ標識を複数のコースで使うことがあります。

| 海域 | 資料と収録範囲 |
| --- | --- |
| 浦賀水道・東京湾・横須賀 | [海上保安庁の水路通報と地点別の対応](../MARKS.md)、[灯台表の追加表、東京都港湾局、NGA、OSMの使い分け](../TOKYO-BAY-LANDMARKS.md)、[横須賀港の防波堤灯](../data/yokosuka-wall.json) |
| 瀬戸内海・関門・国内各港・島嶼 | 海上保安庁の灯台表・水路通報、NGA、自治体資料など。[国内6港の資料と推定範囲](../JAPAN-PORTS.md)。[備讃の水島港付近](../src/bisan-ports.js)は位置と灯質の確認範囲が異なります。 |
| 世界各地 | [NGAの刊行物案内](https://www.nga.mil/resources/Maritime_Safety_Products_and_Services.html)と [List of Lights](https://msi.nga.mil/Publications/NGALOL)。一部は [list.lighting](https://list.lighting/) 整理版を使用。灯台表番号で原典を参照できます。 |
| 米国沿岸 | [米国沿岸警備隊の灯台表](https://navcen.uscg.gov/weekly-light-lists) 第1・3・4・6巻。LLNRは標識番号です。[ニューヨークの抽出条件](../HARBOURS.md)も参照してください。 |
| 欧州・カリブ海 | ロッテルダムの固定灯は[オランダ水路部 HP2A 2025年版](https://english.defensie.nl/site/binaries/site-content/collections/documents/2022/07/27/download-hp2a/HP2A_lichtenlijst_2025_01.pdf#page=48)。同港の浮標や[ハバナの港口灯](../data/cuba.json)にはOpenStreetMapの標識属性を使用。 |
| マラッカ・シンガポール・スンダ・ジブチ | [シンガポール海事港湾庁の港湾資料](https://file.go.gov.sg/spi2025may1.pdf#page=65)、[マレーシア海事局の通報番号とURL](../data/malacca.json)、NGA、[ジブチ港湾案内](https://www.portdedjibouti.com/wp-content/uploads/2015/07/Finale.pdf#page=7)。[港別の採用項目](../HARBOURS.md) |
| ハイフォン | [VMSA HPG-38-2020](https://vmsa.vn/thong-bao-hang-hai-247/hai-phong-253/ve-tam-hieu-luc-ban-ngay-cua-he-thong-bao-hieu-hang-hai-cac-doan-lach-huyen-kenh-ha-nam-bach-dang-song-cam-vat-cach-luong-hang-hai-hai-phong-8591-2.html) のWGS 84座標を使用。昼間の視認距離と夜の光達距離は区別し、灯質の参照先は[ベトナム海事当局](https://enc.vinamarine.gov.vn/ChiTietTuyenLuong.aspx?ID=1)。 |
| インド | [ムンバイ・チェンナイ・コルカタ・ムンドラの収録座標と確認範囲](india-ports.md)。コルカタの河川浮標はOSM参照。 |
| 豪州・南太平洋 | [豪州水路部の通報](https://www.hydro.gov.au/notices-to-mariners)、[ケアンズ港規程第5章](https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns)、[豪州2港の推定範囲](../AUSTRALIA.md)。ホニアラは[英国水路部 2025年第38週 K4936](https://msi.admiralty.co.uk/NoticesToMariners/DownloadFile?batchId=d843c835-be61-4a2b-9e95-8ce649872211&fileName=38wknm25.pdf&frequency=Weekly&mimeType=application%2Fpdf#page=100)、ポートモレスビーとスバはNGAとOSM。 |

## 確認範囲と利用条件

「確認済み」「一部確認」「未確認」は、収録項目を資料で確認できた範囲を示します。未確認は無灯や距離ゼロを意味しません。模型の色や点滅から未確認の灯質を判断しないでください。緯度経度の小数桁には度分秒からの換算結果が含まれ、原資料の精度を超えません。

- 海上保安庁の公表事項を参照し、座標や灯質の表記を加工しました。[海上保安庁海洋情報部の利用条件](https://www1.kaiho.mlit.go.jp/copyright.html)には、出典と加工の明記、第三者の権利、水路業務法による制約があります。東京都港湾局の資料は数値等の照合に使用し、図表や写真は転載していません。同局は著作権法で認められる場合を除き無断複製・転用を禁じています。
- 米国資料は[事実と表現の区別](https://copyright.gov/help/faq/faq-protect.html)と[米国著作権法第105条](https://www.copyright.gov/title17/92chap1.html#105)を参照。外国資料、第三者の著作物、整理版の権利は別途確認が必要です。
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。OSM由来のデータには[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)が適用されます。帰属表示と、派生データベースの公開時には同ライセンスの継承条件を確認してください。
- © State of Queensland（Maritime Safety Queensland）。位置・灯質の記載を加工しました。[同局の条件](https://www.msq.qld.gov.au/Help/Copyright)では別記のない資料に [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) が適用されます。[豪州水路部](https://www.hydro.gov.au/copyright)・[英国水路部](https://copyright.ukho.gov.uk/)の資料の複製等は別の許諾条件に従います。
- オランダ水路部（© 2025 De Staat der Nederlanden）、シンガポール海事港湾庁などの刊行物には個別の著作権表示があります。各地の通報・港湾案内を含め、原典の包括的な再配布許諾は未確認です。本体のMITライセンスは外部資料に及びません。
