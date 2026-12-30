import {writeFileSync} from 'node:fs';
import {harbours,harbourKeys,harbourFacts,coordinates} from '../src/harbour-directory.js';

const wpi='https://msi.nga.mil/Publications/WPI';
const groups=[
  ['東京湾',p=>['yokohama','kawasaki','tokyo','tatsumi','chiba','yokosuka','kisarazu','kimitsu','futtsu','kurihama','kanaya','tateyama'].includes(p.id)],
  ['日本の各港・島・海峡',p=>p.id==='miyako'||p.lon>=128&&p.lon<146&&p.lat>25&&p.lat<46&&p.id!=='ulsan'&&p.id!=='busan'],
  ['キューバ・米国',p=>p.lon< -70&&p.lat>20||p.source?.includes('cuba')],
  ['黒海・アゾフ海と周辺',p=>p.source?.includes('black')||p.source?.includes('bosporus')||p.source?.includes('dardanelles')],
  ['オーストラリア・南太平洋',p=>p.lat<0&&p.lon>110&&!['surabaya','makassar'].includes(p.id)],
  ['各地の港と海峡',()=>true]
];
const pages=groups.map(()=>[]);
for(const p of harbours)pages[groups.findIndex(([,test])=>test(p))].push(p);
const unknown=harbours.filter(p=>harbourFacts(p).status==='未確認').length;
const text=[`# 港名と港の基本情報・出典一覧

3D画面で港名を押すと港の基本情報が開きます。「＋数字」は周囲の港をまとめたものです。ミニマップの「港名」で表示を切り替え、「港一覧」から視界外の港を探せます。

**実航海には使用できません。** 港区・桟橋を含む${harbours.length}地点を収録。個別の岸壁や港の資料を照合した${harbours.filter(p=>p.doc).length}地点を含みます。仕様の出典を紐付けられなかった${unknown}地点は「未確認」です。港名を検索して、各項目の原資料を確認できます。

- [東京湾西岸](harbour-west.md) ／ [東京湾東岸・横須賀・ハバナ](harbour-east.md) ／ [辰巳・名古屋・北海道・東北・新潟・舞鶴・大洗](harbour-japan.md) ／ [フロリダ・マリエル・豪州](harbour-overseas.md)
- [海域別の景観と利用条件](scenery-sources.md) ／ [地形の照合](harbour-terrain-check.md) ／ [建物の位置の照合](harbour-footprints.md)
- [海上保安庁等の法規資料と対応項目](../src/regulatory-audit.js) ／ [海外港の資料](../src/foreign-audit.js) ／ [座標の対応表](../data/harbour-index.json)

## 位置・仕様の読み方

「確認済み」は資料中の対象施設・条件に限ります。「一部確認」は対象、時点、条件に未確認部分があります。「未確認」は制限なしを意味しません。港全体の表示は、全項目の確認がそろった場合だけ「確認済み」です。この案内で船を制限したり、入港を許可したりしません。

座標は緯度、経度の順で地区の目印を示します。水先人の乗船点や着船点と区別してください。東京湾の[収録ふ頭](../src/bay-landmarks-data.js)とダーウィンのイーストアームふ頭では、見える位置を優先して同じ港名を表示します。パネルには対象岸壁と基準にした地点を明記しています。収録地図の出典・利用条件は[海域一覧](scenery-sources.md)と[クレジット](../CREDITS.md)を参照してください。名称・座標から特定できない建物の新設は行っていません。近景の屋根、窓、塗装、樹木、係船柱や防舷材などの間隔・外観は模擬用の推定です。

## 世界港湾索引と利用条件

[米国NGA World Port Index（WPI）](${wpi})の[項目の定義](https://msi.nga.mil/api/publications/download?key=16920959%2FSFH00000%2FWPI_Explanation_of_Data_Fields.pdf&type=view)を参照。公式配布元に接続できなかったため、[2026年10月28日保存のCSV写し](https://data.spatialworkflow.io/nga-world-port-index-2026-10-28.zip)を使用しました。保存日は現地の調査日を表しません。[抽出コード](../scripts/harbour-index.py)にファイルの検証値、名称を照合した港番号と使用列を収録しています。距離だけで隣接港の数値を割り当てることはありません。

港全体の貨物岸壁の最深値と船の最大寸法は別の記載項目です。同じふ頭で同時に成立する保証はありません。水先・VTS・荷役設備は有りの記載だけを参考とし、空欄や欠測のゼロから数値や利用可否を補っていません。個別の施設データを港全体の数値で補完することもありません。

[WPIの公開条件と免責](https://www.arcgis.com/sharing/rest/content/items/b04b76b94059436e93757c301c10026c/info/metadata/metadata.xml?format=default&output=html)に従いパブリックドメインの事実データを抜粋・加工しました。米国政府・国防長官・国家情報長官・NGAおよび同局長による許可、承認、推奨を受けたものではありません。米国政府・NGAは複製の品質、正確性や利用に責任を負いません。港別の当局資料は公開された事実の要約とリンクのみで、原資料・図版等の利用には各リンク先の条件が適用されます。`];
for(const [i,ports] of pages.entries()){
  text.push('## '+groups[i][0]);
  for(const p of ports){
    const a=p.id.toLowerCase(),{fields,sources,status}=harbourFacts(p);
    const origin=p.doc?'[個別資料・位置](harbour-'+p.doc+'.md#'+a+')':
      p.source==='WPI'?'WPIの代表点':'[収録地点](../'+p.source+')';
    const tag=p.wpi?' ／ [WPI '+p.wpi[0]+' · '+p.wpi[1]+']('+wpi+')':'';
    const refs=sources.map((s,j)=>{
      const use=Object.entries(fields).filter(([,v])=>v[2].includes(j+1)).map(([k])=>harbourKeys[k]);
      return !use.length||s[1]===wpi?'':'- ['+s[0]+']('+s[1]+')　'+use.join('・');
    }).filter(Boolean);
    text.push('<a id="'+a+'"></a>\n\n### '+p.name+'\n\n'+coordinates(p)+'　'+status+' ／ '+origin+tag+(refs.length?'\n\n'+refs.join('\n'):''));
  }
}
writeFileSync(new URL('../docs/harbour-guide.md',import.meta.url),text.join('\n\n')+'\n');
