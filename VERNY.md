# 横須賀の海辺の庭園

> **対象**　浦賀水道・横須賀・東京湾 ／ 横須賀の海辺の庭園
>
> **状態**　調査中　沿岸の位置・形状・外観の資料。現行版との全面照合は未実施
>
> **対応バージョン**　個別の版は未確認　／　**最終更新日**　2026-12-31（整理前の本文 2026-12-30）
>
> **推定・未確認の範囲**　沿岸の位置・形状・外観。本文で推定・未確認とした箇所や記載のない条件は確定扱いしない

[横須賀市の公園案内](https://www.city.yokosuka.kanagawa.jp/5560/sisetu/fc00000056.html)と[指定管理者の園内マップ・施設案内](https://www.kanagawaparks.com/verny/facility.html)で、水際のボードウォークと園路、フランス式花壇、バラ約1,300株、洋風あずまや、噴水、胸像、石壁に急勾配の屋根を載せた記念館、洋館の位置関係を確認した。現在の[公園公式サイト](https://www.kanagawaparks.com/verny/)ではヴェルニー・小栗公園と表記。洋館は[ティボディエ邸](https://thibaudier-yokosuka.com/)の現展示施設を描いた。施設名や看板、彫刻の細部はモデルに転写していない。

## 座標と推定の範囲

[地理院地図の写真](https://maps.gsi.go.jp/#17/35.2842/139.6577/&base=seamlessphoto&ls=seamlessphoto&disp=1)を位置照合に使用。出典は国土地理院。[地理院タイル一覧](https://maps.gsi.go.jp/development/ichiran.html)と[利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)を参照。地図・写真・園内図の画像は同梱せず、Blenderで独自に作図した立体を使用する。

- 水際は本編の海岸形状に合わせた。基準点は西側のゲーム座標 (−8626, −3859) m。GLBは東へ+X、南へ+Z、高さは園路をY=0としたメートル単位。
- 船から見た並びは西の駅側から記念館、噴水、小栗広場、あずまや、ティボディエ邸の順。中央噴水の位置はゲーム座標 (−8390, −3788) m、ティボディエ邸は (−8224, −3677) m 前後と読んだ。海側から見える芝生や木立、街灯・ベンチ、花壇の細部、建物の軒高・寸法・色、舗装や広場の範囲は推定。実測図や航行用資料としては使用不可。
- [公園だよりの春の開花状況](https://www.kanagawaparks.com/verny/blog/2024/04/)と[秋の開花案内](https://www.kanagawaparks.com/old_blog/verny/page/19/)を参考に、少量の花、春の淡い花、秋の暖色の花を分離した。季節ごとの数・色の組み合わせは演出上の推定。開花記録の配信機能はなく、株・品種単位の再現はしていない。

## モデル

Blender 4.5 で `blender --background --factory-startup --python scripts/verny.py` を実行すると `assets/harbor/verny.glb` を生成する。園地 Park、遊歩道 Boardwalk、街灯の発光部 Lanterns、洋館や記念館 Heritage、花壇・噴水 Garden、樹木 Trees、バラ RosesCore / RosesSpring / RosesAutumn の9メッシュ。