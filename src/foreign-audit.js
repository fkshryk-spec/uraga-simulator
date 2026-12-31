// 2026-12-28 港法規監査の港単位の判定と、項目別の一次資料を分ける。
// null は「未確認」。義務や制限が存在しない、という意味ではない。
// note は確認対象の範囲。条件付きの公示値や個別例を全港の制限に転用しない。
import {portAreas} from './ports.js';
import {reportSources as refs} from './vts-registry.js';

const fact = (url,note) => ({url,note});
const page = (doc,n) => doc.split('#')[0]+'#page='+n;
function port(id,items,status='部分確認'){
  return [id,{name:portAreas[id].label[0],status,
    speed:null,pilot:null,vts:null,size:null,boarding:null,...items}];
}

const vmrs = station => fact(refs.US,'33 CFR Part 161・指定区域と通報制度。'+station);
const chinaPilot = fact('https://www.mfa.gov.cn/web//wjb_673085/zzjg_673183/bjhysws_674671/bhflfg/hyfxzhxfl/202303/P020230313589856410683.pdf#page=5','海上交通安全法30条。指定水先区で外国籍船は原則要請、免除規定あり');
const jakartaList = name => fact(refs.Indonesia,'インドネシア運輸省のVTSサービス区域・局一覧。'+name);
const amsa = name => fact(refs.aus,'豪州海事安全局の指定VTS水域。'+name);
const mel = 'https://ports.vic.gov.au/wp-content/uploads/mel-harbour-masters-directions-13.1.pdf';
const vic = 'https://ports.vic.gov.au/wp-content/uploads/mel-port-info-guide-6.pdf#page=60';
const darwin = n => page(refs.Dar,n);
const outerDarwin = {label:'OPBG',lat:-(12+19/60),lon:130+42/60};
const cairns3 = 'https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/27242687-977a-4f1e-b302-4ae4bfeb0132/download/pages-from-cairns_ppm_master_december_2026_sec-3.pdf';
const cairns7 = 'https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/8f058165-9ae7-44ca-9183-6044f92c4623/download/pages-from-cairns_ppm_master_december_2026_sec-7.pdf';
const cairns8 = 'https://www.publications.qld.gov.au/dataset/8fd1949a-81af-4013-ac1c-2ef3839274a6/resource/3739025c-dfcd-453c-8d4e-0fda92d0a03b/download/pages-from-cairns_ppm_master_november_2026_sec-8.pdf';
const frem = 'https://www.fremantleports.com.au/docs/default-source/shipping-docs/fpa-port-information-guide-2025.pdf#page=63';

// 乗船位置は各資料の度分・度分秒から変換。指定区域の場合は中心点。
// 同じ位置の alternatives は対象条件のいずれかに該当する場合を表す。
export const foreignAudit = Object.fromEntries([
  port('melbourne',{
    speed:fact(page(mel,82),'港長指示5.4。全長35 m以上は表5(a)の区間別、35 m未満は5.4.2'),
    pilot:fact(vic,'港湾案内。全長35 m以上が原則対象。船長資格による免除等あり'),
    vts:fact(page(mel,74),'Lonsdale VTS。例として全長35 m以上50 m未満は海から乗船点到着の2時間以上前に通報'),
    size:fact(page(mel,38),'港長指示3.7。区間別UKCと深喫水船の動的UKCによる通航時間帯'),
    boarding:{...fact('https://www.ppsp.com.au/ports','Port Phillip Sea Pilots。ロンズデール岬沖の乗船点'),
      label:'Port Phillip',lat:-(38+21.2/60),lon:144+32.6/60,minLength:35}
  },'確認済み'),
  port('cairns',{
    speed:fact(cairns7,'MSQ 7.2 表13。喫水3 m超は第15標識の沖側水路12 kt、内側の入江8 kt。岸壁等には別規定'),
    pilot:fact(cairns8,'MSQ 8.1。原則全長50 m以上。免除・曳航・Smiths Creek等の別規定あり'),
    vts:fact(cairns3,'MSQ 第3章。入出港・移動通報、VHF 16と装備時は12を聴守'),
    size:fact(cairns7,'MSQ 7.1・7.3 表14。水路設計水深9 m、必要UKCは区間・船種・総トン数別'),
    boarding:{...fact(page(cairns8,2),'MSQ 表15。120 m未満はBravo、120 m超はAlphaを採用。ほかに条件付きCharlieとDeltaあり。120 mちょうどは未判定'),
      label:'Bravo',lat:-(16+48.60/60),lon:145+50.60/60,minLength:50,maxExclusive:120,
      alternatives:[{label:'Alpha',lat:-(16+47.50/60),lon:145+53.50/60,minExclusive:120}]}
  },'確認済み'),
  port('darwin',{
    speed:fact('https://darwinport.com.au/sites/default/files/uploads/2026/PN013%20-%20Vessel%20Speed%20Limits%20in%20Port%20of%20Darwin.pdf','PN013。全長35 m超の対象船は水先区のゾーン別に速力を指定'),
    pilot:fact(darwin(13),'全長50 m以上、免除資格保有時を除く'),
    vts:fact(darwin(12),'Darwin Harbour Control。入域2時間前、A点・B点ほかで通報'),
    size:fact(darwin(14),'全長25 m超の航行中の静的UKCは外港Aが2 m、内港B・C・Dが1.5 m等'),
    boarding:{...fact(darwin(13),'全長200 m以上または喫水10.7 m以上は外側OPBG。その他の要水先船は内側IPBG'),
      label:'IPBG',lat:-(12+24/60),lon:130+46/60,minLength:50,maxExclusive:200,maxDraftExclusive:10.7,
      alternatives:[{...outerDarwin,minLength:200},{...outerDarwin,minDraft:10.7}]}
  }),
  port('sydney',{
    pilot:fact(page(refs.KL,13),'ボタニー湾。全長35 m未満・資格保有者等を除き原則強制'),
    vts:fact(refs.KL,'ボタニー湾でのSydney VTSはVHF 12'),
    size:fact(page(refs.KL,25),'Cape Banks〜回頭水域は静的UKCが最大喫水の10%。喫水10.5 m超は動的UKC'),
    boarding:{...fact('https://www.portauthoritynsw.com.au/sites/default/files/2025-10/Local%20Marine%20Notice%20023-2025%20Sydney%20%26%20Port%20Botany%20-%20Relocation%20of%20Pilot%20Boarding%20Ground%20for%20Port%20Jackson%20%28Sydney%29%20and%20Port%20Botany.pdf#page=1','港湾局通報023-2025。2025年10月31日からのボタニー湾乗船点'),
      label:'Port Botany',lat:-(34+1/60),lon:151+20.147/60,minLength:35}
  }),
  port('fremantle',{
    pilot:fact(frem,'港湾案内5.1。全長24 m超の商船には水先人または指定の資格証明が必要'),
    vts:amsa('Fremantle VTS'),
    size:fact(page(frem,19),'内港入口水路の表。全長350 m、幅48 m、喫水14.7 m以下。ほかの水路は別条件'),
    boarding:{...fact(frem,'5.1.1。喫水11 m未満は内側、11 m以上は外側'),
      label:'IPBG',lat:-(32+1.4/60),lon:115+41.3/60,minExclusive:24,maxDraftExclusive:11,
      alternatives:[{label:'OPBG',lat:-(31+55.5/60),lon:115+36/60,minDraft:11,minExclusive:24}]}
  }),
  port('brisbane',{
    pilot:fact('https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/c37ef504-92a5-4def-825b-345037e9a7d8/pages-from-brisbane_ppm_december_2026_sec-7.pdf?ETag=8f5f18846f81cff6c95cbaba6c25616e#page=1','MSQ 第7章。全長50 m以上等。船長資格により例外あり'),
    vts:amsa('Brisbane VTS')
  }),
  port('porthedland',{
    pilot:fact('https://www.pilbaraports.com.au/about-pilbara-ports/publications/forms-and-publications/forms-and-publications/handbook/2026/february/port-of-port-hedland-port-handbook#page=49','港内南緯20度10分以南の主航路を使う全長35 m以上の船。免除あり'),
    vts:amsa('Port Hedland VTS')
  }),
  port('newyork',{
    vts:vmrs('New York Traffic'),
    pilot:fact('https://www.nysenate.gov/legislation/laws/NAV/88','州航法88条。Sandy Hook経由の外国船など。指定水先人の要件')
  }),
  port('losangeles',{
    vts:vmrs('San Pedro Traffic、VHF 14'),
    pilot:fact('https://portoflosangeles.org/kmedia/getmedia/e8422394-263f-4972-8944-666ede90ed0b/SEC03#page=7','Tariff 4 §3。対象船は指定の港内水域で認定水先人が必要')
  }),
  port('longbeach',{vts:vmrs('San Pedro Traffic、VHF 14')}),
  port('houston',{vts:vmrs('Houston Traffic、VHF 11・12')}),
  port('neworleans',{
    vts:vmrs('New Orleans Traffic'),
    pilot:fact('https://legis.la.gov/Legis/Law.aspx?d=92564','州法§953。ミシシッピ河口などから港に出入りする船。沿岸航行等に例外あり')
  }),
  port('seattle',{
    vts:vmrs('Seattle Traffic'),
    pilot:fact('https://app.leg.wa.gov/rcw/default.aspx?cite=88.16&full=true','RCW 88.16.070。Puget Sound水先区は免除船を除き強制')
  }),
  port('sanfrancisco',{
    vts:vmrs('San Francisco Traffic、VHF 14・12'),
    pilot:fact('https://bopc.ca.gov/wp-content/uploads/sites/41/2016/08/NTSB-June-2015-in-FINAL-4-08-16.pdf#page=5','州水先委員会。外国籍船・外国港との往来船等に強制。例外あり')
  }),
  port('miami',{pilot:fact('https://www.flsenate.gov/Laws/Statutes/2026/310.141','Florida Statutes 310.141。州内港湾で水先人等が必要。適用除外あり')}),
  port('rotterdam',{
    vts:fact(refs.Rot,'海からの入港はMaas Approach、VHF 01'),
    size:fact('https://www.portofrotterdam.com/en/news-and-press-releases/record-draught-rotterdam-container-shipping','喫水17.4 m以上はEurogeul使用。港の上限値ではない')
  }),
  port('hamburg',{
    vts:fact(page(refs.Hamburg,42),'Hamburg Port Traffic。事故等の連絡はVHF 14'),
    pilot:fact(page(refs.Hamburg,50),'港湾案内2023。タンカー・全長90 m以上または幅13 m以上の外航船等')
  }),
  port('antwerp',{
    vts:fact(refs.Antwerp,'港湾当局の港内VTS。個々の通報線は未確認'),
    size:fact('https://www.portofantwerpbruges.com/nl/scheepvaart/maritieme-dienstverlening/nautische-diepgang-en-getijden','スヘルデ川で潮に依存しない喫水13.10 m。潮汐利用の上限は上り16 m・下り15.20 m')
  }),
  port('lehavre',{
    vts:fact(page(refs.Lehavre,11),'港湾案内。STMが港内と進入水域の交通を管制'),
    pilot:fact('https://www.haropaport.com/fr/pilotage','Le Havre・Antifer。全長70 m以上および危険物運搬船')
  }),
  port('felixstowe',{
    vts:fact(refs.felix,'Harwich Havenの港内交通を24時間管制'),
    pilot:fact('https://hha.co.uk/wp-content/uploads/2023/01/Haven-Ports-Pilotage-Directions-2025.pdf#page=4','Haven Ports Pilotage Directions 2025。指定水域内が対象、全長50 m未満等に例外')
  }),
  port('genoa',{vts:fact('https://www.marina.difesa.it/noi-siamo-la-marina/pilastro-logistico/scientifici/idrografico/Documents/idrografico/2026/riepilogativi/Riepilogativo%20RDS%20I%2022-2026.pdf#page=118','イタリア水路部の通報。Genova VTSの参加規則・港長令222/2016等')}),
  port('barcelona',{vts:fact(refs.Barc,'Barcelona Port Control、VHF 14。港口等で手順が異なる')}),
  port('djibouti',{pilot:fact('https://www.journalofficiel.dj/texte-juridique/loi-n212-an-82-portant-code-des-affaires-maritimes/','海事法典70〜72条。国籍を問わず水先強制、船種別免除は別令')}),
  port('kaohsiung',{
    pilot:fact('https://www.twport.com.tw/fapi/AttFile?id=14218&l=1&type=AttFile#page=89','港務会社の船舶交通案内。第一・第二港口と洲際埠頭の強制水先区域。区域内の乗船点は未指定'),
    vts:fact(refs.Kao,'Kaohsiung VTS。20海里線手前と12海里線等で入域通報'),
    size:fact('https://www.twport.com.tw/zh-tw/business/PortInfo?a=512','第二港口の206,000 DWTばら積み船の例。高潮時・喫水15.3 m。全船一律ではない')
  }),
  port('keelung',{
    pilot:fact('https://kl.twport.com.tw/zh-TW/port/Articles?a=651','基隆港務分公司。強制水先の対象船と申請窓口。免除条件は未照合'),
    vts:fact(page(refs.Keelung,5),'Keelung VTS。20海里と5海里の通報点等'),
    size:fact('https://www.twport.com.tw/zh-tw/business/PortInfo?a=311','1万TEU級の例。喫水14 m、曳船・気象条件付き')
  }),
  port('taichung',{
    pilot:fact('https://www.twport.com.tw/fapi/AttFile?id=14218&l=1&type=AttFile#page=69','港務会社の船舶交通案内。原則台湾籍1,000総トン以上・外国籍500総トン以上'),
    vts:fact(refs.Tai,'Taichung VTS。港外20海里または到着2時間前にVHF 14で通報')
  }),
  port('incheon',{
    pilot:fact('https://www.law.go.kr/LSW/flDownload.do?bylClsCd=110201&flSeq=44482253&gubun=#page=1','韓国水先法施行規則 別表4。仁川港水先区の指定範囲。対象船の判定は別条件'),
    vts:fact(refs.KIncheon,'Incheon VTS、VHF 14・68。区域進入時等の申告'),
    boarding:{...fact(refs.KIncheon,'八尾島側・平常時の乗下船水域中心（半径2海里）。新港・荒天時は別区域'),
      label:'Palmi',lat:37+20/60+22/3600,lon:126+28/60+18/3600}
  }),
  port('ulsan',{
    pilot:fact('https://www.law.go.kr/LSW/flDownload.do?bylClsCd=110201&flSeq=44482253&gubun=#page=1','韓国水先法施行規則 別表4。蔚山港水先区。対象船の判定は別条件'),
    vts:fact(refs.Korea,'Ulsan VTS、VHF 14聴守。航行開始10分前に申告'),
    boarding:{...fact(refs.Korea,'第1乗船水域中心（半径1.3海里）。大型船等は第2・第3の別区域'),
      label:'Ulsan 1',lat:35+21/60+10/3600,lon:129+25/60+28/3600,maxExclusive:200}
  }),
  port('shanghai',{pilot:chinaPilot,vts:fact(refs.Shanghai,'Yang Shan VTS。洋山側の指定水域での通報手続')}),
  port('ningbo',{pilot:chinaPilot,vts:fact(refs.Ningbo,'Ningbo VTS。区域別の交通管理と通報')}),
  port('shenzhen',{pilot:chinaPilot,vts:fact(refs.China,'Shenzhen VTS。区域別の交通管理と通報')}),
  port('guangzhou',{pilot:chinaPilot,vts:fact(refs.Guangzhou,'珠江口の船舶通報制度。通報線と通報事項')}),
  port('qingdao',{pilot:chinaPilot,vts:fact('https://www.sd.msa.gov.cn/attach/0/d4394e7e77894322a4e385b892489d9a.pdf#page=6','青島VTS区域の航行・錨泊等はVHF 08を聴守')}),
  port('tianjin',{pilot:chinaPilot,vts:fact(refs.TianjinNotice,'天津VTS。対象船は航行計画・変更を通報')}),
  port('haiphong',{vts:fact(refs.Hph2,'ハイフォン港則。VTSと連絡維持、聴守チャンネル指定')}),
  port('hcmc',{vts:fact(refs.VN,'Sài Gòn – Vũng Tàu VTSの暫定運用規則。市内の港湾水域を含む')}),
  port('klang',{
    vts:fact(refs.Malay,'Port Klang Traffic。出港15分前にVHF 12で呼出し'),
    pilot:fact(page(refs.Malay,9),'港域内は水先強制。全長28 m未満等は免除'),
    boarding:{...fact(page(refs.Malay,9),'南水路からの入港。北側は別の乗船点'),
      label:'South Channel',lat:2+50/60,lon:101+15.1/60,minLength:28}
  }),
  port('singapore',{vts:fact(refs.sing,'周辺海峡のSTRAITREP。300 GT以上・長さ50 m以上等。港内全域への一律適用なし')}),
  port('jakarta',{vts:jakartaList('Tg. Priok、ジャカルタ湾')}),
  port('surabaya',{vts:jakartaList('Surabaya、西・東航路')}),
  port('makassar',{vts:jakartaList('Makassar、VHF 67')}),
  port('mumbai',{
    vts:fact('https://www.mumbaiport.gov.in/WriteReadData/RTF1984/1693803281.pdf#page=6','Mumbai VTSマニュアル。300 GRT以上の対象船はVHF 12で連絡'),
    pilot:fact('https://mumbaiport.gov.in/WriteReadData/RTF1984/1693896108.pdf#page=1','港湾当局通知。100 GT未満は原則任意。ほかの条件未照合')
  }),
  port('chennai',{pilot:fact('https://chennaiport.gov.in/api/static/default/inner_content/Indexed%20SOR%20270625.pdf#page=12','港湾当局の料金表。200 GRT以下や認可された港内作業船等は水先強制の例外')}),
  port('kolkata',{vts:fact(refs.kolkata,'港湾当局の入港案内。Sagar VTSに喫水条件の変更等を照会。港内の通報線は未確認')}),
  port('mundra',{
    pilot:fact('https://www.adaniports.com/-/media/Project/Ports/PortsAndTerminals/Mundra-Documents/Marine-Documents/port-information-booklet.pdf#page=32','港湾運営者の港湾案内。水先は全船対象。複数の乗船点から管制が指定'),
    vts:fact(refs.Indian,'インド灯台局。VTS-GOKはカッチ湾全域。港別通報線は未確認')
  }),
  // New charts are outside the original December review.
  port('portmoresby',{
    size:fact(refs.motukea,'PNG Ports・WHARF TECHNICAL INFORMATION。モツケアのMIT 4で最大喫水13.5 m。港内全体の上限ではない。'),
    extra:'同じ資料の水先強制の記載が矛盾し、乗船経度も収録海域外のため両項目とも未確認。'
  }),
  port('honiara',{
    pilot:fact(refs.honiara,'Solomon Ports。長さ40 mを超える船舶が対象。'),
    size:fact(refs.honiaraInfo,'回頭水域は最小水深11 m、直径300 m。第1・第2岸壁の最大喫水はそれぞれ9.5 m・10.5 m。'),
    boarding:{...fact(refs.honiaraInfo,'Solomon Ports・ポイントクルーズ沖の水先人乗船位置。'),lat:-(9+25/60),lon:159+58/60}
  }),
  port('auckland',{
    pilot:fact(page(refs.nzAKL,10),'2026年10月版。500 GRT超が対象。船長の免除証明等の条件あり。'),
    vts:fact(page(refs.nzAKL,6),'Auckland Harbour Controlへの入港前の連絡はVHF 12。全通報の再現は未対応。'),
    size:fact(page(refs.nzAKL,7),'ランギトト水道の最低浚渫水深12.5 m。喫水の10%の余裕が必要。実際の潮位・余裕判定は未対応。'),
    boarding:{...fact(page(refs.nzAKL,10),'Bravo。喫水11 m超または全長240 m超。両方以下はAlpha。'),
      lat:-36-43.2/60,lon:174+51.5/60,minExclusive:240,
      alternatives:[{lat:-36-43.2/60,lon:174+51.5/60,minDraft:11.000001},
        {lat:-36-44.2/60,lon:174+50.5/60,note:'Alpha。喫水11 m以下かつ全長240 m以下。'}]}
  }),
  port('wellington',{
    size:fact(refs.nzWLG2018,'入口の参考水深11 m。2018年の資料。砂の移動があり現況は未確認。'),
    boarding:{...fact(refs.nzWLG,'CentrePort · Pilot Stations の Alpha 概位。標準入港経由点とは経度0.02分差。'),lat:-41.4,lon:174+49.43/60}
  }),
  port('lyttelton',{
    pilot:fact(refs.nzLYT,'500 GT超または全長40 m超。免除条件あり。'),
    size:fact(refs.nzLYT,'主航路の維持水深13.3 m。外側回頭水域の幅615 m。'),
    boarding:{...fact(refs.nzLYT,'ゴドリー岬東北東のBravo地点。'),lat:-43-34.91/60,lon:172+51.22/60}
  }),
  port('tauranga',{
    pilot:fact(page(refs.nzTRG,17),'500 GT超の商船を対象とする水先区域の説明。'),
    size:fact(page(refs.nzTRG,20),'外側の進入部15.8 m、内港航路14.5 m。'),
    boarding:{...fact(refs.nzTRG,'Foxtrot地点を選択。別地点Zuluへの切替条件は未確認。'),lat:-37-33.52/60,lon:176+12.62/60}
  }),
  port('suva',{
    size:fact(refs.suva,'Fiji Ports・Suva Harbour。回頭水域の最小水深20 m、直径300 m。岸壁別の制限は別途。'),
    boarding:{...fact(refs.suva,'Fiji Ports・スバ港の水先人乗船位置。'),lat:-(18+11.34/60),lon:178+23.31/60}
  }),
  ...['piraeus','busan','manila','cebu'].map(id=>port(id,{},'未確認'))
]);
