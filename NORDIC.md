# 北欧の航海と海氷

> **対象**　海外の民間航路・港 ／ 北欧の航海と海氷
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

2026年12月30日確認。民間船の航行を体験するための模擬設定です。実航海、入港可否の判断、支援要請には使用できません。

## 確認した規則と、画面に反映する範囲

- ノルウェー沿岸では、基線の内側で全長70 m以上の船が原則として強制水先の対象です。水域や積荷などで例外があります。VTSの交通規則は主に24 m以上の船を対象とし、水先とは別に扱います。シミュレーターでは海域による違いを注記しています。船別の免除、許可、水先人の乗船、通報は判定していません。[ノルウェー沿岸管理局の水先規則](https://www.kystverket.no/en/navigation-and-monitoring/pilotage/compulsory-pilotage/)・[VTS規則](https://www.kystverket.no/en/navigation-and-monitoring/vts---vessel-traffic-service/requirements-for-vessels-operating-in-vts-areas/)
- ガイランゲルなど対象の世界遺産フィヨルドでは、旅客船に対するゼロ排出要件が1万総トン未満に2026年1月1日から、1万総トン以上には2032年1月1日から適用されます。条件を満たすバイオガスの代替措置や利用可能な場所での陸電使用規定があります。船長だけで大型船の入港可否を決めることはできません。ソグネフィヨルド全域、ハルダンゲル、リュセにこの要件を一律適用しません。船ごとの総トン数、排出設備、港の受入枠、岸壁長・水深・桁下高の適合は未確認です。[ノルウェー海事局の採択通知](https://www.sdir.no/en/legislation/circulars/adoption-of-zero-emission-requirements-for-cruise-ships-tourist-boats-and-ferries-in-the-world-heritage-fjords)・[対象区域の資料 §2](https://www.sdir.no/contentassets/a02cc093e63a4049a05c50d82ae24aca/soa_nullutslippskrav_verdensarvfjordene_menon-pub_final.pdf#page=15)
- バルト海はMARPOL附属書IVの特別海域です。旅客船の汚水排出には禁止規定があり、認証を受けた処理装置の運転などの条件で例外があります。処理装置や排出操作は未実装です。[IMOの汚水規制](https://www.imo.org/en/ourwork/environment/pages/sewage-default.aspx)
- エーレスンドの[SOUNDREP](https://www.sjofartsverket.se/en/services/maritime-traffic-information/soundrep/)とグレートベルトの[BELTREP](https://www.forsvaret.dk/da/organisation/soevaernet/civile-opgaver/beltrep/)には対象船の通報制度があります。リトルベルトへの流用はしていません。カテガットとスカゲラクには推奨経路や分離通航方式があります。画面の線は模擬用中心線です。分離帯の境界、船別の適用、橋下通航、リトルベルトの個別制限、フェロー諸島の入港要件は未確認です。[デンマーク海事局の航路解説](https://www.dma.dk/Media/637643511955073403/NewShippingRoutes.pdf)
- ボスニア湾での砕氷支援には港別の制限があります。スウェーデンでは氷級と載貨重量、船体・乗組員等の要件があり、平年の表から当年の可否は決められません。フィンランド側も実際の支援条件や待ち時間は未確認です。[スウェーデン海事局 Winter Navigation §§2.2–2.4](https://www.sjofartsverket.se/globalassets/tjanster/isbrytning/pdf-vintersjofart/vintersjofart_engelska_2026_web10.pdf#page=7)

## 演出と推定

[フィンランド気象研究所の季節解説](https://en.ilmatieteenlaitos.fi/ice-season-in-the-baltic-sea)では、ボスニア湾北部やフィンランド湾奥から凍結が始まり、範囲は年により大きく変わります。引用元の氷図や画像は組み込んでいません。

- 「1月」でボスニア湾では民間砕氷船による船団の先導、バルト海フェリーでは薄い流氷を体験できます。自船が砕氷船の場合、追加の先導船は出しません。「7月」「9月」は両方とも開水面です。
- 月別の重みと緯度・経度からボスニア湾は11〜5月、バルト海フェリーは12〜3月の密接度と厚さを生成します。現在の日付でも実測氷図には連動しません。北極の船型モデルを再利用し、ボスニア湾で密接度が2/10を超えると先導、船間距離・減速・雪・氷脈も推定です。実際の氷級、支援の手配・適格性を保証しません。
- 天気が取得できないときの季節気温・風・海面温度は演出用の近似です。太陽高度は位置と日時から、オーロラは[NOAAの短時間予報と推定](AURORA.md)から表示します。
