# 米国湾岸9地点の接岸資料

> **対象**　海外の民間航路・港 ／ 米国湾岸9地点の接岸資料
>
> **状態**　調査中　民間港・航路・制限の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　民間港・航路・制限。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

**シミュレーター用。実航海、入港可否の判断、実船の係留や荷役には使用できません。** 数値は各資料の発行時点の記載です。現在の測深値、水先人の判断、通航許可は取得していません。

[湾岸航路の出航点](GULF.md) は船の開始位置です。地図上の接岸目標はゲームの岸線と各港の[配置設定](src/atlantic-plans.js)から算出します。資料の岸や水域を参照していますが、桟橋中心、方位、ドルフィン間隔、アーム基部、ホース、配管、船上の接続口は模擬配置です。水路の形も簡略化しています。原図、写真は転載していません。資料の権利・利用条件は各リンク先に従います。

## 公表値と模擬船の比較

単位は m。1 ft を 0.3048 m とし、端数は原則として小数第2位に丸めました。フリーポートの船幅と水深は施設のメートル表記を採用しました。表の「未」は対象バースの数値を確認できなかった項目、「対象外」は岸壁を使わない項目です。[実装上の値](src/gulf-dimensions.js) はどちらも null です。浚渫計画だけがある場合は下の港別説明に分けました。

|地点・照合先|報告水深|係船延長|船幅の上限例|接近航路の代表幅|模擬船の幅|航路幅から模擬船幅を引いた値|
|---|---:|---:|---:|---:|---:|---:|
|ヒューストン・ベイポート入口|未|未|未|138.68|32.2|106.48|
|フリーポート LNG 1号|14.17|320.04|54.8|182.88|49|133.88|
|イングルサイド原油岸壁|12.19|304.80|未|161.54|32.2|129.34|
|サビン・パス東岸|未|未|53.34（契約）|152.40|49|103.40|
|ゴールデン・パス西岸|未|未|未|152.40|49|103.40|
|キャメロン|未|未|49.99（契約）|121.92|49|72.92|
|カルカシュー・パス|未|未|未|121.92|49|72.92|
|プラケマインズ|未|未|未|約579.12|49|約530.12|
|ルイジアナ沖の一点係留ブイ|35.05（ブイ付近）|対象外|未|対象外|60|対象外|

- **横方向**　右端は直線で船が航路と平行な場合の単純な差で、左右を合計した値です。曲がり、行き会い船、浅所、風潮流、タグ、水路側斜面を考慮していません。バース横で使える水域の幅は未確認です。49 m 幅のLNG船と資料上の船幅上限との差はフリーポート1号で5.8 m、サビンで4.34 m、キャメロンで約0.99 mです。後二者は契約上の比較例で、港の運用規則とは区別しています。
- **縦方向**　NOAA の係船延長は船をとめるための空間を表し、連続した岸壁床の長さや最大許容船長とは異なります。フリーポートは模擬LNG船289.5 mに対し30.54 m、イングルサイドは模擬原油船180 mに対し124.80 mの差です。他港で見える岸壁の長さは推定です。
- **鉛直方向**　静水で報告水深から模擬喫水を引いた単純差は、フリーポートで14.17 − 11.9 = 2.27 m、イングルサイドで12.19 − 11 = 1.19 m、沖合ブイで35.05 − 20 = 15.05 mです。潮汐、密度、船体沈下、波浪、堆積、測量時点を補正していません。実船の船底余裕は判定できません。

## 港別の照合根拠

### ヒューストン航路

- [NOAA Coast Pilot 5 第11章 (293)–(296)](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_WEB.pdf#page=432) でベイポートの入口と回頭水域を照合。南西側の石油化学品用岸壁1・2の例は587 ft（178.92 m）、前面40 ft（12.19 m）。西側の別施設は岸壁100 ft、ドルフィンを含む係船延長240 ft。どちらも本作の原油用模擬桟橋と同定できないため表には採用していません。
- [米陸軍工兵隊のベイポート入口測量図 BP 02 ENT](https://www.swg.usace.army.mil/Portals/26/Missions/Operations/Navigation/HydroSurveyData/02_GTCH/BP/BP_02_ENT.pdf) の幅455 ftを採用。湾内の本航路幅や入口航路の認可深を接岸地点へ転用していません。原油用アームは演出です。

### フリーポート

- [施設の運用マニュアル 2024年8月版、Berth Specifications](https://freeportlng.com/files/docs/FLNG_Marine_Operations_Manual_August_2024.PDF#page=12) は航路西側の1号を右舷付け、船首方位45.5°T、船長上限345 m、船幅上限54.8 m、船の喫水上限12.8 m、バース水深14.17 mと記載。2号は右舷付け224.5°T、船長上限300 m、船幅上限52 mで別条件です。入口と防波堤間の航路幅は600 ft。1号のアーム構成は液用2、気相用1、兼用1で間隔4 m。接岸ドルフィン4、係船ドルフィン6の記載があります。
- [NOAA Coast Pilot 5 第11章、Freeport 港湾施設表](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_WEB.pdf#page=446) は LNG 1・2 を北緯28°56′21″、西経95°18′30″、係船延長1,050 ft、報告水深42 ft（12.80 m）としています。**水深の記載に差があります。** 上表は船の許容喫水と水深を個別に記載した施設側の1号の値を優先しました。

### コーパスクリスティ・イングルサイド

- [NOAA Coast Pilot 5 第11章、Corpus Christi 港湾施設表](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_WEB.pdf#page=456) の原油取扱岸壁は北緯27°49′08″、西経97°11′59″、係船延長1,000 ft、水深40 ft。原油の受入・払出は資料記載、アーム本数と接続位置は推定です。
- [港湾当局の水路事業](https://portofcc.com/business-capabilities/corpus-christi-ship-channel/) は水路幅530 ft、航路の水深54 ft（MLLW）。この増深後の航路値を岸壁水深に使用していません。

### サビン・パス

- [米連邦エネルギー規制委員会の評価書](https://www.ferc.gov/sites/default/files/2020-04/CP19-11-EA.pdf#page=24) で水路東岸を確認。第3バースの計画例では接岸ドルフィン4基、係船ドルフィン6基、液用2・気相用1・兼用1のアームがあります。第3バースの寸法を既設2バースには適用していません。
- [米陸軍工兵隊 SWG-2004-00465](https://www.swg.usace.army.mil/Media/Public-Notices/Article/1570524/swg-2004-00465-sabine-pass-lng-lp-sabine-pass-cameron-parish-louisiana/) にある旧許可の既設バース浚渫深は45 ft（13.72 m、MLT）。[取引所規則 第240章 Appendix B・A](https://www.cmegroup.com/content/dam/cmegroup/rulebook/NYMEX/2/240.pdf) の受渡設備要件は船長1,140 ft（347.47 m）、幅175 ft、喫水40 ft（12.19 m）までの船が基準です。これは設備の契約要件です。
- [米陸軍工兵隊の航路計画 Appendix A §2.1.5 および拡幅代替案](https://www.swg.usace.army.mil/Portals/26/Projects/Navigation/Sabine%20Neches%20Waterway%20Section%20203/Appendix%20A%20%20-%20Engineering.pdf#page=11) の Sabine Pass Channel の比較基準幅500 ftを、両岸の2地点に採用。拡幅案の600/700 ftは使用していません。

### ゴールデン・パス

- [環境影響評価書の付録](https://www.ferc.gov/sites/default/files/2020-05/FEISGoldenPassAppendix-A-K.pdf#page=33) でサビン水路西岸を確認。[設計者の説明](https://www.moffattnichol.com/project/golden-pass-lng-terminal) では掘り込み式の2バースで、各バースに接岸ドルフィン3基、係船ドルフィン6基、車両・配管用の連絡橋があります。[輸出設備の計画](https://www.ferc.gov/sites/default/files/2020-05/DEISGoldenPass.pdf) は既設アームの払出対応を含みます。
- [米陸軍工兵隊 SWG-2004-02118 Table B](https://www.swg.usace.army.mil/Portals/26/docs/regulatory/PN%20July/20250707%20SWG-2004-02118%20GPLNG%20Blanket%20Permit%20MOD%20Project%20PN%20Plans.pdf?ver=5KJJs7EGiKKKKPAOYWP1Yg%3D%3D#page=9) の申請浚渫深は45.95 ft（14.01 m、MLLW）。追加の余掘りや維持浚渫分は水深に算入していません。対岸の船幅上限を流用していません。

### キャメロン

- [米エネルギー省の環境影響評価書 EIS-0488](https://www.energy.gov/sites/prod/files/2014/08/f18/EIS-0488-FEIS-2014.pdf) でハックベリー北方の水路西岸を確認。工事用バージ桟橋の浚渫値はLNG船に使用していません。
- [取引所規則 第240章 Appendix B・C](https://www.cmegroup.com/content/dam/cmegroup/rulebook/NYMEX/2/240.pdf#page=72) は2バース、LNGアーム3本、船長1,050 ft、幅164 ft、淡水到着喫水40 ftまでが要件です。[代理店の北・南バース一覧](https://www.moranshipping.com/locations/ports/lake-charles-la/terminals/cameron-lng) でも各数値を照合しました。喫水制限から岸壁水深を推定していません。
- [米陸軍工兵隊の航路諸元](https://www.mvn.usace.army.mil/About/Projects/Calcasieu-River-Pass-LA/) の防波堤からレイクチャールズ側の水路幅400 ftを、キャメロンとカルカシュー・パスに採用。外海側の800 ftや計画航路深40 ftを使用していません。

### カルカシュー・パス

- [2018年の環境影響評価書 第1巻 §2.1.7](https://www.energy.gov/sites/prod/files/2018/10/f57/final-eis-0510-calcasieu-pass-project-v1-2018-10.pdf#page=57) および[同資料の浚渫計画](https://www.energy.gov/sites/prod/files/2018/10/f57/final-eis-0510-calcasieu-pass-project-v1-2018-10.pdf#page=70) を参照。河口近くの東岸で、船だまりを共有する2バース、各バースに接岸ドルフィン4基、係船ドルフィン6基、液用アーム3本、戻りガス用1本を計画。計画浚渫深は42 ft（12.80 m、MLG）。回頭水域の大きさは岸壁延長を表しません。
- [MVN-2018-00250-WLL](https://www.mvn.usace.army.mil/Missions/Regulatory/Public-Notices/Article/3196303/mvn-2018-00250-wll/) の北緯29.7705°、西経93.3527°は対岸の別事業の位置です。東岸設備の係船位置・水深の根拠から除外しました。

### プラケマインズ

- [米陸軍工兵隊 MVN-2015-02098-EPP](https://www.mvn.usace.army.mil/Missions/Regulatory/Public-Notices/Article/3623260/mvn-2015-02098-epp/) は下流方向に見たミシシッピ川右岸の54〜55マイル標付近。記載座標は工事ヤードの位置です。
- [米エネルギー省の環境影響評価書 EIS-0539 第2章](https://www.energy.gov/documents/final-eis-0539-plaquemines-lng-2019-05-1chapterspdf) の55マイル標付近の航路幅は約1,900 ft。[桟橋の設計](https://www.ferc.gov/sites/default/files/2020-05/05-03-19-FEIS.pdf#page=70) は3つのLNG桟橋、各桟橋に接岸ドルフィン4基、係船ドルフィン6基、液用アーム3本、戻りガス用1本を想定。敷地の河岸延長約7,000 ftと航路の必要最小水深45 ftは、個別桟橋の長さ・水深から除外しました。

### ルイジアナ沖・海上原油港

- [NOAA Coast Pilot 5 第9章 (80)–(81)](https://nauticalcharts.noaa.gov/publications/coast-pilot/files/cp5/CPB5_WEB.pdf#page=384) で海上ポンプ施設と一点係留ブイ3基を確認。[州の港湾資料](https://dotd.la.gov/media/qqdkbe0t/2024-lla-profiles-of-public-ports.pdf#page=15) のブイ付近水深は115 ft。[施設の Port Booklet](https://www.loopllc.com/api/document/view/20) には係留ブイと浮遊ホースによる接続の記載があります。
- ゲームの対象は模擬ブイ1基です。着岸用の床、固定アームや陸上の係船延長はありません。実際のブイ位置、接続可否、海域への進入条件を表すものではありません。

## 解釈と権利

深さの基準は各原典の表記を維持しています。MLLW（Mean Lower Low Water）、MLT（Mean Low Tide）、MLG（Mean Low Gulf）は別の基準です。互いの標高差は換算していません。NOAA の引用箇所は Coast Pilot 5 の2026年版で確認したPDFページです。更新によりページ番号が変わる場合があります。数値や設備の種類を要約し、資料の画像・図面・全文は同梱していません。原典に掲載された施設構成とシミュレーターで見える代表バース・機材の数は区別してください。
