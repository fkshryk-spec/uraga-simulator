# 沿岸の建物と出典

> **対象**　地形・建物・設備・資料 ／ 沿岸の建物と出典
>
> **状態**　調査中　収録範囲・制作条件の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-27）
>
> **推定・未確認の範囲**　収録範囲・制作条件。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/) の建物外形と高さを海岸線に合わせて加工。横須賀市・横浜市・川崎市・東京都23区では従来の建物データを再利用し、海岸線と交差する外形を除きました。建物を約2.6 km角に分割し、自船周囲を順次読み込みます。通常表示で3.4 km以内は外形の細部を残し、遠景では主な建物を優先します。建物の外壁・窓は模擬表現です。

## 東京湾奥の追加コース

[千葉市の3D都市モデル（2024年度）](https://www.geospatial.jp/ckan/dataset/plateau-12100-chiba-shi-2024)の屋根外形と高さから4,664件を抽出し、従来の沿岸データと合わせて東京湾奥の海岸線で再検査しました。出典は千葉市・国土交通省 Project PLATEAU。CC BY 4.0に基づく加工です。千葉・横浜・川崎の港沖を目指す[海岸線](data/bay.json)は © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL 1.0）。参考線から左右220mの水面にはゲーム内の想定水深を適用します。岸線・陸地との衝突判定は残ります。標高は[Mapzen Terrain Tiles](INTERNATIONAL.md#標高)を加工しました。

国内外とも公開地図・都市モデルに含まれる建物や岸壁の外形は用途を問わず景観に使います。収録範囲、データの年代、簡略化、遠景の省略により実景と異なります。施設の警備や内部の運用は再現していません。

## 西日本の沿岸建物

国土交通省 [Project PLATEAU](https://www.mlit.go.jp/plateau/open-data/) の3D都市モデル（各市町に著作権が帰属）を[利用規約](https://www.mlit.go.jp/plateau/site-policy/)に従って加工しました。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) で利用しています。

海から見える建物を優先し、22市町から55,223件の外形を追加しました。CityGMLの建物外周線、屋根外周線またはLOD1立体の水平面を簡略化し、建物高さ（measuredHeight）を使って立体化しました。窓・色は演出です。海岸線と重なる外形を除き、地理院データと重なる建物はPLATEAUを優先しました。対象は沿岸の一部です。

| 提供元と整備年度 | 追加件数 |
| --- | ---: |
| [大阪市 2025年度](https://www.geospatial.jp/ckan/dataset/plateau-27100-osaka-shi-2025) | 3,300 |
| [堺市 2024年度](https://www.geospatial.jp/ckan/dataset/plateau-27140-sakai-shi-2024) | 2,050 |
| [岸和田市 2024年度](https://www.geospatial.jp/ckan/dataset/plateau-27202-kishiwadashi-2024) | 1,050 |
| [忠岡町 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-27341-tadaoka-cho-2020) | 157 |
| [姫路市 2023年度](https://www.geospatial.jp/ckan/dataset/plateau-28201-himeji-shi-2023) | 3,650 |
| [加古川市 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-28210-kakogawa-shi-2020) | 1,100 |
| [たつの市 2023年度](https://www.geospatial.jp/ckan/dataset/plateau-28229-tatsuno-shi-2023) | 650 |
| [和歌山市 2023年度](https://www.geospatial.jp/ckan/dataset/plateau-30201-wakayama-shi-2023) | 1,500 |
| [岡山市 2025年度](https://www.geospatial.jp/ckan/dataset/plateau-33100-okayama-shi-2025) | 1,650 |
| [備前市 2023年度](https://www.geospatial.jp/ckan/dataset/plateau-33211-bizen-shi-2023) | 1,200 |
| [広島市 2024年度](https://www.geospatial.jp/ckan/dataset/plateau-34100-hiroshima-shi-2024) | 7,200 |
| [呉市 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-34202-kure-shi-2020) | 7,300 |
| [竹原市 2023年度](https://www.geospatial.jp/ckan/dataset/plateau-34203-takehara-shi-2023) | 1,400 |
| [福山市 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-34207-fukuyama-shi-2020) | 2,200 |
| [海田町 2025年度](https://www.geospatial.jp/ckan/dataset/plateau-34304-kaita-cho-2025) | 226 |
| [周南市 2024年度](https://www.geospatial.jp/ckan/dataset/plateau-35215-shunan-shi-2024) | 2,900 |
| [徳島市 2023年度](https://www.geospatial.jp/ckan/dataset/plateau-36201-tokushima-shi-2023) | 1,000 |
| [美波町 2025年度](https://www.geospatial.jp/ckan/dataset/plateau-36387-minami-cho-2025) | 490 |
| [高松市 2022年度](https://www.geospatial.jp/ckan/dataset/plateau-37201-takamatsu-shi-2022) | 6,900 |
| [さぬき市 2024年度](https://www.geospatial.jp/ckan/dataset/plateau-37206-sanuki-shi-2024) | 1,450 |
| [松山市 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-38201-matsuyama-shi-2020) | 2,600 |
| [北九州市 2020年度](https://www.geospatial.jp/ckan/dataset/plateau-40100-kitakyushu-shi-2020) | 5,250 |

[G空間情報センターのPLATEAU公開目録](https://front.geospatial.jp/plateau_portal_site/)に、下関市、今治市（来島）、明石市、神戸市、淡路市、江田島市、鳴門市、坂出市、玉野市は掲載されていません。倉敷市の[2024年度版](https://www.geospatial.jp/ckan/dataset/plateau-33202-kurashiki-shi-2024)では建築物メッシュが児島・水島の海岸線まで届きません。これらの範囲には今回のPLATEAU建物を追加していません。
