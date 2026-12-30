const names={
  '浦賀水道 3D':'Uraga Channel 3D','2D 海域図':'2D chart','港の情報':'Port details','環境音':'Ambient audio','出典・ライセンス':'Sources and licences',
  '自船と航行区間を選択':'Choose ship and route','自船':'Own ship','開始地点':'Start point','緯度・経度':'Latitude and longitude',
  '短音 約1秒（B）':'Short blast · about 1 second (B)','長音 4.2秒（Shift+B）':'Prolonged blast · 4.2 seconds (Shift+B)',
  '汽笛の到達範囲':'Whistle range','双眼鏡':'Binoculars','測り方':'Measuring distance','海域図':'Chart','航海図を開く (G)':'Open chart (G)',
  '舵角指示器':'Rudder angle indicator','ROT · 回頭角速度':'Rate of turn','自動変針角度':'Course change','手動舵角':'Manual rudder angle',
  'その場回頭':'Pivot turn','赤黒':'Trim','双眼鏡 (Z)':'Binoculars (Z)','時間倍率':'Time scale','閉じる':'Close'
};
const originals=new WeakMap();
export function helmLanguage(en){
  for(const el of document.querySelectorAll('[aria-label],[title]')){
    for(const attr of ['aria-label','title']){
      const value=el.getAttribute(attr);
      if(!value)continue;
      if(!en){
        const row=originals.get(el)?.[attr];
        if(row&&row.english===value)el.setAttribute(attr,row.ja);
        continue;
      }
      if(!/[ぁ-龠]/.test(value))continue;
      const english=names[value]||value.split(' / ').slice(1).join(' / ');
      if(!english||/[ぁ-龠]/.test(english))continue;
      if(!originals.has(el))originals.set(el,{});
      originals.get(el)[attr]={ja:value,english};
      el.setAttribute(attr,english);
    }
  }
}
const stations={
 布良:'Mera',館山:'Tateyama',木更津:'Kisarazu',千葉:'Chiba',東京:'Tokyo',川崎:'Kawasaki',横浜:'Yokohama',横須賀:'Yokosuka',
 御坊:'Gobo',下津:'Shimotsu',和歌山:'Wakayama',淡輪:'Tannowa',関空島:'Kansai Airport Island',堺:'Sakai',大阪:'Osaka',神戸:'Kobe',
 明石:'Akashi',洲本:'Sumoto',江井:'Ei','姫路（飾磨）':'Himeji (Shikama)',宇野:'Uno',水島:'Mizushima',糸崎:'Itozaki',竹原:'Takehara',呉:'Kure',
 広島:'Hiroshima',徳山:'Tokuyama',三田尻:'Mitajiri',宇部:'Ube',長府:'Chofu',弟子待:'Deshimatsu',田ノ首:'Tanokubi',大山の鼻:'Oyama-no-Hana',
 南風泊:'Haedomari',松山:'Matsuyama',波止浜:'Hashihama',今治市小島:'Kojima, Imabari',来島航路:'Kurushima Channel',今治:'Imabari',新居浜:'Niihama',
 伊予三島:'Iyo-Mishima',多度津:'Tadotsu',青木:'Aoki',与島:'Yoshima',高松:'Takamatsu',小松島:'Komatsushima',橘:'Tachibana',阿波由岐:'Awa-Yuki',
 日明:'Hiagari',砂津:'Sunatsu',門司:'Moji',青浜:'Aohama',苅田:'Kanda',ダーウィン:'Darwin',ケアンズ:'Cairns'
};
export const englishStation=name=>stations[name]||name;
