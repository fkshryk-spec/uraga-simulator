# 南極・昭和基地コース

> **対象**　遠洋・極域 ／ 南極・昭和基地コース
>
> **状態**　調査中　航程・環境再現の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　航程・環境再現。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

「砕氷船 138m級」専用の模擬航海です。出発地点を選ぶと自動航行を開始します。舵・機関を操作すれば手動操船に切り替わります。自動航行に戻す場合は参考線から 1 NM 以内で再開してください。実航海には使用できません。

## ５つの開始地点

| 地点 | 初期日時（UTC） | 場面 |
| --- | --- | --- |
| 横須賀沖 | 2026年11月11日 01時00分 | 東京湾を出て、インドネシアを通り豪州へ。内港で停船して観測隊が乗船します。 |
| フリーマントル | 2026年12月1日 02時00分 | 内港から南北モールの間を抜けて南下します。 |
| 南緯55度 | 2026年12月6日 11時30分 | 初氷山を見た後、南緯60度付近から西へ向かいます。 |
| 定着氷 | 2025年12月21日 06時00分 | この地点だけはラミングを体験できる年を初期値にしています。 |
| 昭和基地沖 | 2026年12月22日 05時15分 | オングル海峡から定着氷上の接岸点まで進みます。 |

初期時刻と各地点をつなぐ参考線は推定です。横須賀を11月11日に出る場合は12月1日までフリーマントルに停泊します。別の日に出る場合や遅着時は乗船に10分を見込みます。豪州からの所要時間は観測に要する時間を含め約21日になるよう、区間ごとに平均速力を設定しました。倍率は最大2,000倍です。「昭和基地沖」を選ぶとラミング区間は通過済みです。

## 船と氷

* [海上自衛隊の砕氷艦資料](https://www.mod.go.jp/msdf/equipment/ships/agb/shirase/) の主要寸法は全長138 m、幅28 m、喫水9.2 mです。平坦氷厚約1.5 mまでの連続砕氷は3 kt、厚い氷での助走前の後退は200〜300 mです。船の上限19.5 kt、加減速、旋回、船橋位置、波浪・氷への応答は模擬用の推定です。
* [統合幕僚監部、2026年12月22日発表](https://www.mod.go.jp/js/pdf/2026/p20261222_01.pdf) によると、日本出発は11月11日、観測隊61名が乗船したフリーマントル出港は12月1日です。12月22日08時31分（昭和基地時間）に南緯69度00.3分、東経39度36.9分の定着氷へ接岸しました。燃料ホースを展張できる距離まで進むのがゴールです。公表の最寄り陸岸までの距離は280 mです。データの丸めと海岸線の違いによりゲーム内距離には誤差があります。
* [国立極地研究所、接岸記録とラミング回数](https://nipr-blog.nipr.ac.jp/jare/20261222post-792.html) に基づき、選んだ日付の年で往路の総回数を変えます。2024年は645回、2025年は20回、2026年は0回です。他の年の回数と全年の氷厚分布は推定です。自動ラミングは氷厚、氷路長、進入時の船速に応じて200〜300m後退します。突入速力と進出距離は推定値で、手動では助走距離・機関出力で変わります。
* [国立極地研究所、第68次隊の氷山観測](https://nipr-blog.nipr.ac.jp/jare/20261206post-786.html)、[過去の初氷山観測例](https://www.nipr.ac.jp/jare-backnumber/now/back52/20101205.html)、[南極観測の概要図](https://www.nipr.ac.jp/antarctic/jare/topics64-65/6465pamphlet20240412.pdf#page=4)を参考にしました。氷山の位置、形、出現時刻の組み合わせは演出です。
* 荒天時の向い波による船底衝撃がスラミングです。船首の向きと速力で発生頻度が変わります。厚い氷での過速や強い衝撃が続くと警告し、危険が蓄積すると航行を終了します。警告中は減速してください。判定時間や南極の荒天プリセットは模擬値です。実際の安全基準には使用できません。[気象データの説明](polar-weather.md)

## フリーマントル

* スワン川河口の内港を中心に、北岸のコンテナターミナルとビクトリア岸壁の旅客ターミナルを分けました。位置の基準は OpenStreetMap の海岸線、岸壁と建物です。旅客ターミナルのモデル中心は東経115.747612度、南緯32.047554度付近です。[港湾当局の旅客ターミナル資料](https://www.fremantleports.com.au/docs/default-source/default-document-library/fremantle-passenger-terminal-50-years-anniversary-booklet.pdf?sfvrsn=b706ac6f_2#page=6)を参考にしました。屋根、窓、上屋、積荷、クレーンの台数と位置は模擬用です。ゲージ・ローズは概略位置で、指定錨地の境界や投錨点は示していません。
* [Fremantle Ports、2025年港湾案内表17](https://www.fremantleports.com.au/docs/default-source/shipping-docs/fpa-port-information-guide-2025.pdf?sfvrsn=55215337_1#page=47) には内港F・Gバースで各10.2 m、11番で11.0 mの公示水深があります。[港湾通報の例](https://www.fremantleports.com.au/docs/default-source/shipping-docs/notices/ntm-1%28t%29-2024---ih-declared-depths.pdf?sfvrsn=45a481bb_5#page=1)も参照しました。公示水深は時期・場所で変わります。表示水深は推定と欠測を含み、各地点の公示水深や船底余裕は保証しません。
* [同港の水先に関する説明](https://www.fremantleports.com.au/docs/default-source/shipping-docs/fpa-port-information-guide-2025.pdf?sfvrsn=55215337_1#page=63) では全長24 m超の商船に水先または資格要件があります。今回の観測船への適用、曳船・速力等の法規は未確認です。このコースに一律の制限は設けていません。
* 航路標識は [米国NGA灯台表](https://msi.nga.mil/Publications/NGALOL) をもとにしています。北モール灯台 Q1764 は東経115.7245度、南緯32.0539度で赤の超急閃光、南モール灯台 Q1765 は東経115.7325度、南緯32.0559度で緑の超急閃光です。各灯の細かな点滅の長さ、形状と一部の灯高は推定です。[Fremantle Ports 年報](https://www.fremantleports.com.au/docs/default-source/annual-reports/2022-annual-report.pdf?sfvrsn=ec0ded08_8#page=49)も参照しました。

## 地理データと利用条件

| 出典 | 使用範囲と利用条件 |
| --- | --- |
| [Natural Earth 1:10m Land](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/) | 航路周辺の陸地を抽出して簡略化。縮尺1,000万分の1。[パブリックドメイン](https://www.naturalearthdata.com/about/terms-of-use/) |
| [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | 日本・豪州・東オングル島周辺の海岸線や港湾、建物の地理データ。改変・再配布するデータベースには ODbL 1.0 が適用されます。抽出・簡略化した形状は [syowa.json](../data/syowa.json) に収録しています。 |
| [国土交通省 PLATEAU](https://www.mlit.go.jp/plateau/open-data/)、[LOD1 建物データ](https://github.com/shiwaku/plateau-lod1-bldg-pmtiles)、[国土地理院](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html) | 横須賀近辺は既存の東京湾建物データの一部を加工。各原データの CC BY 4.0 等の条件に従い、出所と加工を明示します。 |
| [Terrain Tiles の出所別表示](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) | フリーマントルは既存の地形データを再利用。地域ごとの原典・帰属表示はリンク先を参照してください。 |
| [NGA](https://msi.nga.mil/Publications/NGALOL)、[灯台表の公開データ変換](https://github.com/k-yle/lol-import) | 米国政府の灯台表に基づく位置と灯質の数値・符号を使用。[標識資料](aid-sources.md)も参照してください。 |

上記の調査資料からは諸元・観測事実を参照し、原資料の写真や図表は同梱していません。ゲーム本体のライセンスと外部データの条件はそれぞれの出典に従います。
