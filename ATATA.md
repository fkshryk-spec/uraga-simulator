# 阿多田島の景観

資料確認日 2026-12-31。島の景観を鑑賞するための加工モデルです。実航海や施設の利用判断には使えません。

- 地形は国土地理院の[地理院タイル](https://maps.gsi.go.jp/development/ichiran.html)（標高タイル dem z13、標準地図 z15、全国最新写真 seamlessphoto z15・17・18）を加工。[利用条件](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に従い、写真は位置関係の照合に使いました。標高タイル（x 7106–7107、y 3266–3267）の10 mデータを約32 m間隔で補間し、既存の west-coast の輪郭に合わせて島と猪子島を切り出し、港の地面を調整しました。海岸の当たり判定や水深値は景観で置き換えません。
- [阿多田港](https://atatajimakisen.sakura.ne.jp/atataport/)と空中写真を参考に、島側の桟橋、橋、車列、漁港、防波堤、街路と斜面の集落をBlenderで作成しました。建物の棟数、屋根・高さ、陸上施設、照明、岸壁と浮桟橋の高さ、植生、東側の観音山付近の形状は推定を含みます。長浦の砂浜は[広島県の資料](https://www.pref.hiroshima.lg.jp/site/hiroshima-shizenkaihin/kaihin3-1.html)を参照した概形です。
- [大竹市の紹介資料](https://www.city.otake.hiroshima.jp/material/files/group/3/2022120140.pdf)と[釣り堀の紹介](https://tairyoumaru.jp/about)を参照。港寄りに渡船で渡る釣り堀、沖に養殖生け簀と筏を配置しました。施設の種類・位置・数、魚種、漁船、釣り人、出荷用の箱と作業風景は推定です。実際の営業日・営業時間・出荷状況や船舶位置を表していません。
- 3Dモデルは assets/atata/atata.glb、昼夜照明や日本時間での季節・時間帯切り替えは src/atata.js で行います。
