import {reportSources as refs} from './vts-registry.js';
// Evidence for individual waterways. A rule documented for one leg of a
// passage is never inherited as an area-wide restriction by its neighbours.
const item=(url,note)=>({url,note});
const sca='https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=75';
const lights='https://www.mpa.gov.sg/api/media/fd69bf7a-9bbc-4b10-b843-5af6e68097e6/-pc06-20.pdf#page=2';
const tr='https://www.mevzuat.gov.tr/anasayfa/MevzuatFihristDetayIframe?MevzuatNo=1426&MevzuatTertip=5&MevzuatTur=21';
const trRules='https://denizcilik.uab.gov.tr/media/denizcilik/rf0f5d1u/antetli-tbdtyuy-ve-tum-ekleri-07-10-2025.pdf#page=8';
const straits={
  speed:item(lights,'規則7。VLCC・深喫水船は指定区間で安全かつ実行可能な限り対地12 kt以下。海峡全域への一律適用なし。'),
  vts:item(lights,'指定された分離通航方式・深水航路。船種と進行方向で適用区間が異なる。'),
  size:item(lights,'規則1。喫水15 m以上の船と15万 DWT以上の油槽船は航行中のUKC 3.5 m以上。')
};
const turkey={
  vts:item('https://kiyiemniyeti.gov.tr/vessel_traffic_and_pilotage_services','トルコ海峡の船舶交通管制。外洋では適用しない。'),
  speed:item(tr,'海峡内は対地10 kt。保針上の例外あり。')
};
const suez={
  size:item(sca,'通常枠の長さ400 m、幅254 ft 3 in。特別取扱いあり。喫水は船幅・積荷等による。'),
  speed:item(sca,'一般船16 km/h。指定された積載状態・喫水の油槽船等は14 km/h。'),
  vts:item('https://www.suezcanal.gov.eg/English/Navigation/Pages/NavigationSystem.aspx','運河庁の南北船団方式。')
};
export const passageAudit={
  suez,
  gibraltar:{vts:item('https://www.salvamentomaritimo.es/mejora-tu-seguridad/control-y-servicios-en-la-mar/dispositivos-de-separacion-de-trafico','海峡の分離通航方式とタリファの管制。')},
  sunda:{
    vts:{...item(refs.sundaLaw,'インドネシア運輸省 KM 130/2020 §§10–12。分離通航方式。SUNDAREPはインドネシア籍に義務、外国船に強く推奨。Merak VTS、VHF 22・68。南北からの通報線のみ表示。'),sources:[refs.sunda,refs.sundaTss]},
    pilot:item(refs.sundaLaw.split('#')[0]+'#page=20','§10。通峡に水先を必要とする船舶は要請可。'),
    boarding:{...item(refs.sundaLaw.split('#')[0]+'#page=20','§10 c。北東航の「西側水先人乗船地点から」で利用。全区間の始点はインド洋側。'),lon:105+41/60,lat:-(6+9/60),
      alternatives:[{note:'東側（水先区域の反対側）。',lon:105+55/60,lat:-(5+41/60)}]},
    extra:'クラカタウの地形は標高データ収録時点。噴火による変化を反映していません。'
  },
  malacca:{...straits,extra:'12 ktはワンファゾムバンク分離通航方式、対象深水経路と西航帯の指定区間のみ。西航の端線・浅瀬の代表位置と深水経路の中心線は推定。浅所の概略水深は測深値ではありません。'},singaporeStrait:straits,
  dover:{vts:item('https://www.gov.uk/government/publications/dover-strait-crossings-channel-navigation-information-service/dover-strait-crossings-channel-navigation-information-service-cnis','Channel VTSと通報制度。横断時は分離通航に注意。')},
  panama:{size:item('https://pancanal.com/wp-content/uploads/2021/08/N01-2026-Vessel-Requirements_BMV.pdf','運河庁 N-1-2026。旧閘門の幅、船種別全長と熱帯淡水喫水の条件。通常は全長289.6 m（旅客船・コンテナ船294.43 m）、幅32.31 m、熱帯淡水喫水12.04 m。新閘門には適用しない。')},
  bosporus:{...turkey,size:item(trRules,'ボスポラスの水面上高に関する事前手続き。推定船高で出航可否は判定しない。')},
  dardanelles:{...turkey,size:item(trRules,'ダーダネルスの水面上高に関する事前手続き。推定船高で出航可否は判定しない。')},
  blacksea:{...turkey,extra:'確認範囲はボスポラス区間のみ。黒海の現況は反映していません。'},
  redSea:{links:['suez','dardanelles','bosporus'],extra:'各海峡と運河の規則は当該区間に限ります。'},
  magellan:{pilot:item('https://www.directemar.cl/directemar/site/edic/base/port/estrechodemagallanes_en.html','チリ当局の内水航行時の水先要件。適用区間・例外に注意。')},
  chaophraya:{},hormuz:{},aden:{},blackFree:{}
};
export const boardingFlagSource='https://www.govinfo.gov/content/pkg/GOVPUB-D5_300-PURL-LPS73101/pdf/GOVPUB-D5_300-PURL-LPS73101.pdf#page=90';

