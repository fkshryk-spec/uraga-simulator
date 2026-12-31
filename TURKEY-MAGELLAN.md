# トルコの二海峡とマゼラン海峡

> **対象**　海外の民間航路・港 ／ トルコの二海峡とマゼラン海峡
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-28）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

浦賀水道シミュレーターの追加コースです。実際の海図、通航許可、当日の潮流や規制を確認する機能はありません。**実航海には使用できません。**

| 海域 | 自船の参考線 | 対向船の参考線 | 港周辺の建物 |
| --- | --- | --- | ---: |
| [ボスポラス海峡](data/bosporus.json) | マルマラ海から海峡北口の手前まで北航、約32 km | 南航 | 1,050棟 |
| [ダーダネルス海峡](data/dardanelles.json) | エーゲ海からマルマラ海まで北東航、約76 km | 南西航 | 1,050棟 |
| [マゼラン海峡](data/magellan.json) | 大西洋から太平洋まで西航、約623 km | 東航 | 694棟 |

距離はゲーム内の平面座標で測った概算です。トルコの二海峡はそれぞれ独立したコースで、黒海への航行は含みません。

## 海岸、民間港、建物、標高

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。2026年12月27日取得の [Overpass API](https://overpass-api.de/) データから、海岸線を閉じて簡略化し、民間港やフェリーターミナルの代表点、橋の位置・方向、建物を取り出しました。上表の各データに含まれる OpenStreetMap 由来の地理データは [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) で提供します。

イスタンブール、チャナッカレ周辺、プンタ・アレナスなど一部の港周辺に限り、建物の外形を長辺の向きに合わせた長方形に近似しました。海面にかかるものは除外しました。高さは登録値を優先し、未登録なら階数×3.1 m、階数もない場合は地域別の推定値を使っています。低い岩礁、小さな島、細い突堤などは簡略化で欠けることがあります。

陸の標高は [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) の Skadi 格子をボスポラスで5秒、ダーダネルスで8秒、マゼランで24秒間隔に再標本化しました。海底水深は収録していません。[提供元の帰属表示](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)に従います。

- Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers.
- Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data from the U.S. National Oceanic and Atmospheric Administration.

## トルコ

- [トルコ海峡海上交通規則](https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatNo=1426&MevzuatTertip=5&MevzuatTur=21)の附属書をもとに、両海峡の通航路外縁、分離線、ダーダネルス南口の分離帯を描きました。前後の接続部を含む操船用参考線はゲーム用の推定です。
- 同規則第14条の対地速力10 ktを警告の基準にしました。保針のための例外、随伴船の手配、管制による入峡制限は再現していません。[トルコ運輸省の適用指針](https://denizcilik.uab.gov.tr/media/denizcilik/rf0f5d1u/antetli-tbdtyuy-ve-tum-ekleri-07-10-2025.pdf#page=4)に水面上高に応じた事前手続きがあります。ゲームでは推定船高を使った出航制限は設けていません。
- 橋の中央支間と高さの参考値は南から順に、[7月15日殉教者の橋、ファーティフ・スルタン・メフメト橋](https://www.kgm.gov.tr/SiteCollectionDocuments/KGMdocuments/Bolgeler/17Bolge/FatihSultanMehmetTarihce.pdf#page=2)が1,074 m・64 mと1,090 m・64 m、[ヤウズ・スルタン・セリム橋](https://www.kgm.gov.tr/SiteCollectionDocuments/KGMdocuments/Projeler/ABProjeleri/5-ICA%20SHMS%20Presentation%20Rev%2006.pdf#page=4)が1,408 m・64 mです。[1915チャナッカレ橋](https://www.1915canakkale.com/cmsfiles/Galleries/6796/non-techical-summary-nts.pdf#page=9)は中央支間2,023 m、高さ70 mで、資料上の航行用の幅は1,600 mです。橋脚、ケーブルなどの形状は簡略化しています。
- [ボスポラスの水交換](https://www.mdpi.com/2073-4441/16/16/2335)と[ダーダネルスの二層流](https://link.springer.com/article/10.1007/s10236-024-01604-z)を参考に、各コースの進行方向と逆に流れる表層流を設定しました。平均1.65 kt・振幅0.55 ktと平均1.15 kt・振幅0.45 ktはゲーム用の推定です。

## マゼラン海峡

- チリ海事当局 DIRECTEMAR の[水先規則45条](https://www.directemar.cl/directemar/site/docs/20170126/20170126121246/tm_008__actualizada_20_may_2025.pdf#page=17)を参考に、第一・第二狭水道、パソ・ヌエボ、パソ・イングレス、パソ・トルトゥオソ、パソ・ラルゴ、パソ・デル・マールを経由します。
- [同資料の付録1・附属書A](https://www.directemar.cl/directemar/site/docs/20170126/20170126121246/tm_008__actualizada_20_may_2025.pdf#page=48)の数値から、プンタ・アレナス港への入出港用分離帯と外縁を表示しました。海峡東部は推奨経路12点に沿わせ、そこから両方向に分けた線と、中央部・西部の参考線はゲーム用の推定です。海峡全長に分離通航帯があるという意味ではありません。
- [DIRECTEMAR の海峡概要](https://www.directemar.cl/directemar/general-information-on-the-strait-of-magellan)を参考に、第一狭水道付近で振幅3.4 kt、その他の東部で1.4 kt、西側で0.4 ktの往復流を仮定しました。三海峡とも12時間25分周期の正弦波を用いており、強さと位相は推定です。
