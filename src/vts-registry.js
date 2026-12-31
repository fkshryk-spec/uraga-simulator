// Only verified reports are offered as cues. A missing rule is not treated
// as proof that a port has no requirement. No AIS or VHF message is sent.
import {nzSources} from './new-zealand.js';
export const reportSources={
  ...nzSources,
  "sing": "https://www.mpa.gov.sg/port-marine-ops/operations/vessel-traffic-information-system",
  "Schem": "https://www.mpa.gov.sg/port-marine-ops/operations/vessel-traffic-information-system/operational-areas",
  "Gib": "https://wwwcdn.imo.org/localresources/en/KnowledgeCentre/IndexofIMOResolutions/MSCResolutions/MSC.300%2887%29.pdf#page=5",
  "Dover": "https://www.gov.uk/government/publications/dover-strait-crossings-channel-navigation-information-service/dover-strait-crossings-channel-navigation-information-service-cnis",
  "Tur": "https://www.kiyiemniyeti.gov.tr/vessel_traffic_and_pilotage_services",
  "Mag": "https://www.directemar.cl/directemar/site/edic/base/port/estrechodemagallanes_es.html",
  "suez": "https://www.suezcanal.gov.eg/FlipPDFDocuments/Rules%20of%20Navigation.pdf#page=180",
  "panama": "https://pancanal.com/wp-content/uploads/2021/08/4352-ING-Rev-March-17-2025.pdf#page=6",
  "Hph2": "https://cangvuhaiphong.gov.vn/noi-quy-cang-bien-hai-phong/",
  "black": "https://portal.rna.ro/centrul-maritim-coordonare/vtmis-constanta/",
  "Antwerp": "https://www.portofantwerpbruges.com/en/news/air-traffic-controllers-water",
  "Hamburg": "https://www.hamburg-port-authority.de/fileadmin/user_upload/HPA_PIG_2023.pdf#page=46",
  "Lehavre": "https://www.haropaport.com/sites/default/files/media/downloads/guide_du_port_du_havre.pdf#page=52",
  "felix": "https://hha.co.uk/operations/vts/",
  "Rot": "https://www.portofrotterdam.com/sites/default/files/2023-07/procedure-VHF-communication-VTS-HCC-2023-English.pdf#page=4",
  "Barc": "https://contentv5.portdebarcelona.cat/cntmng/guestDownload/direct/workspace/SpacesStore/e7563fb0-832c-4035-90fe-894229550210/ORDOrdCoordTMP_20180926_EN.pdf#page=23",
  "pir": "https://www.hcg.gr/el/epikoinwnia/kentra-diaxeirishs-8alassias-kykloforias-vts/",
  "Kao": "https://kh.twport.com.tw/fapi/AttFile?id=3884&l=1&type=AttFile#page=1",
  "Tai": "https://tc.twport.com.tw/fapi/AttFile?id=3867&l=2&type=AttFile#page=9",
  "Shanghai": "https://en.msa.gov.cn/public/enmsa/aaf/202408/91b8e7ebbc6646a18f0c505c0eaef1d6_Yangshan%20VTS%20Center.pdf#page=9",
  "China": "https://en.msa.gov.cn/public/enmsa/aaf/202408/5cd54c6146e945c3b6436534158457a3_Shenzhen%20VTS%20Center.pdf#page=1",
  "Guangzhou": "https://en.msa.gov.cn/public/enmsa/aaf/202408/b17a5c9e0310424a9050351bbab84bda_Pearl%20River%20Estuary.pdf#page=3",
  "Ningbo": "https://en.msa.gov.cn/public/enmsa/aaf/202408/c2f21b4e71614666bfb4a377aa568dee_Ningbo%20VTS%20Center.pdf#page=1",
  "Qd": "https://pnp.chart.msa.gov.cn/CorrectionPdf/Download/b6f7c175-1e55-4b4d-96ad-c9639399afd6?y=2025#page=12",
  "KBusan": "https://www.kcg.go.kr/kcg/si/sub/info.do?mi=2836&num=09&page=2836",
  "Korea": "https://kcg.go.kr/kcg/si/sub/info.do?mi=2836&num=13&page=2836",
  "KIncheon": "https://www.kcg.go.kr/kcg/si/sub/info.do?mi=2836&num=14&page=2836",
  "Indonesia": "https://hubla.dephub.go.id/storage/ppid-informasi/7524/Gk2QW7kWudv18Fkptvg0mBy5EtoSxvThEYTefF7N.pdf#page=1",
  "mumbai": "https://mumbaiport.gov.in/WriteReadData/RTF1984/1693803281.pdf#page=1",
  "kolkata": "https://smportkolkata.shipping.gov.in/smpk/wp-content/uploads/2026/04/KOLKATA-June-2026-2.pdf#page=1",
  "chennai": "https://www.chennaiport.gov.in/contact-us",
  "Indian": "https://www.dgll.nic.in/about-DGLL/Service-reminders/vts",
  "aus": "https://www.amsa.gov.au/safety-navigation/navigating-coastal-waters/vts-areas-australia",
  "KL": "https://www.portauthoritynsw.com.au/sites/default/files/2025-07/Harbour%20Masters%20Directions%20in%20force%20July%202025.pdf#page=10",
  "Dar": "https://darwinport.com.au/sites/default/files/uploads/2026/Darwin%20Port%20Handbook%202026_3.pdf#page=15",
  "ausc": "https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/12bba9da-2bc0-4827-8b8b-248f0f58a78c/cairns_ppm_master_march_2026.pdf?ETag=7dd387efcc44edfc57d0ccd75d15c2e3#page=26",
  "Malay": "https://www.pka.gov.my/phocadownload/Publication/MARINE%20HANDBOOK%20LPK.pdf#page=19",
  "Arabian": "https://www.ukmto.org/about-ukmto",
  "GenoaPort": "https://www.marina.difesa.it/noi-siamo-la-marina/pilastro-logistico/scientifici/idrografico/Documents/idrografico/2026/riepilogativi/Riepilogativo%20RDS%20I%2023-2026.pdf#page=119",
  "TianjinNotice": "https://www.msa.gov.cn/public/documents/document/mdg0/njm4/~edisp/20250217084638550.pdf#page=11",
  "Bangka": "https://infocenter.oic.go.th/upload/cms/1741059862_6789.pdf#page=2",
  "ManilaBay": "https://www.namria.gov.ph/jdownloads/Notice%20to%20Mariners/04_April_2026_Edition.pdf#page=18",
  "US": "https://www.ecfr.gov/current/title-33/chapter-I/subchapter-P/part-161",
  "Keelung": "https://kl.twport.com.tw/Upload/C/RelFile/CustomPage/306/f563929f-d3af-4a98-bb43-2fcfe995ff6b.pdf#page=4",
  "VN": "https://cangvuhanghaivungtau.gov.vn/DownLoad/Law/Quy%20che%20hoat%20dong%20cua%20VTS%20%28ban%20hanh%20chinh%20thuc%29.pdf#page=2",
  "DoverL": "https://www.gov.uk/government/publications/mgn-364-mf-amendment-2-navigation-safety-traffic-separation-schemes-application-of-rule-10-and-navigation-in-the-dover-strait/mgn-364-mf-amendment-2-navigation-safety-traffic-separation-schemes-application-of-rule-10-and-navigation-in-the-dover-strait",
  "sunda": "https://hubla.dephub.go.id/home/post/read/7657/berlaku-1-juli-2020-kemenhub-jelaskan-sistem-pelaporan-kapal-di-tss-selat-sunda-dan-selat-lombok",
  "sundaLaw": "https://ppid.dephub.go.id/fileupload/informasi-berkala/20250223013910.20200729115305.KM_130_TAHUN_2020_TENTANG_PENETAPAN_SISTEM_RUTE_DI_SELAT_SUNDA.pdf#page=21",
  "sundaTss": "https://wwwcdn.imo.org/localresources/en/publications/Documents/Supplements/English/QH927E_032020.pdf#page=1",
  "motukea": "https://www.pngports.com.pg/index.php/port-information/ports-of-png/motukea-port",
  "honiara": "https://www.sipa.com.sb/sipa-customers/pilotage-navigation/",
  "honiaraInfo": "https://www.sipa.com.sb/media/1144/honiara-fact-sheet.pdf#page=1",
  "suva": "https://fijiports.com.fj/wp-content/uploads/2024/04/FIJI-PORTS-MARINE-FACT-SHEET_24-01-13.pdf#page=1",
  "sgGate": "https://www.mpa.gov.sg/port-marine-ops/arrivals-and-departures/vessels-arriving-in-singapore"
};
export const internationalVTS={};
const add=(id,station,source,ja,en,report=false)=>{
  for(const key of id.split(' '))internationalVTS[key]={station,ja,en,report,
    sources:source.split(' ').filter(Boolean).map(k=>reportSources[k])};
};
add('suez','Suez Canal Authority','suez','港務所へVHFで水先要請。船団の指示を確認','Contact port office for pilotage. Check convoy orders.',true);
add('gibraltar','GIBREP','Gib','300 GT以上・危険物船等。西航はTarifa、東航はTangierへ入口で通報','From 300 GT, hazardous cargo etc. Westbound to Tarifa, eastbound to Tangier at entry.',true);
add('malacca singaporeStrait singapore','STRAITREP','sing Schem sgGate','300 GT以上・長さ50 m以上等。通航帯加入前・指定線で位置通報','From 300 GT or 50 m, etc. Report before joining lanes and at designated lines.',true);
add('sunda','Merak VTS · 22 / 68','sunda sundaLaw sundaTss','SUNDAREP・インドネシア籍は通報義務、外国船は強く推奨。分離通航帯では聴守','SUNDAREP required for Indonesian vessels, strongly encouraged for foreign vessels. Keep a listening watch.');
add('portmoresby','Motukea Port Control · 12 / 16','motukea','モツケア港務通信。通報線は未確認','Port radio. Reporting lines unverified.');
add('honiara','Solomon Ports Pilots · 09 / 16','honiara honiaraInfo','水先人との連絡。VTSの指定は未確認','Pilot radio. VTS unverified.');
add('suva','—','suva','港内の通報要件は未確認','Port reporting requirements unverified.');
add('auckland','Auckland Harbour Control · 12','nzAKL nzFX','入港前の港務連絡。個別の通報要件は一部未確認','Pre-arrival radio. Individual reporting requirements partially verified.');
add('wellington','—','nzWLG','港内の通報要件は未確認','Port reporting requirements unverified.');
add('lyttelton','Lyttelton · 12 / 16','nzLYT','港務通信。VTSの指定は未確認','Port radio. VTS unverified.');
add('tauranga','Tauranga Port Radio · 12 / 16','nzTRG','港務通信。VTSの指定は未確認','Port radio. VTS unverified.');
add('dover','CALDOVREP','Dover DoverL','300 GT超。北東航は西境界の2 NM手前でGris Nez、南西航は東境界の手前でDoverへ','Over 300 GT. NE to Gris Nez 2 NM before W boundary. SW to Dover before E boundary.',true);
add('panama','Canal signal station','panama','航路進入前に信号所の許可を確認。VHF 12','Check signal station clearance before entering channel. VHF 12.');
add('bosporus dardanelles','TSVTS','Tur','トルコ海峡のSP1・SP2通報。セクター交信は簡略化','Turkish Straits SP1 / SP2 reports. Sector traffic simplified.',true);
add('blacksea','VTMIS Constanța','black','コンスタンツァの12 NM圏。VTS出入域、通航帯進入、錨地移動の通報。VHF 67','Constanța 12 NM. Report entry, exit, TSS entry and anchorage movements. VHF 67.',true);
add('magellan','DIRECTEMAR','Mag','国際安全通信VHF 16・70の聴守。個別通報線は未確認','Safety watch on VHF 16 / 70. Reporting gates unverified.');
add('chaophraya','Bangkok VTS','Bangka','管制局の名称を確認。個別通報線は未確認','Station identified. Reporting gates unverified.');
add('aden','UKMTO','Arabian','アデン湾の任意通報制度。演習のみ','Gulf of Aden voluntary reporting scheme. Exercise only.');
add('hormuz miami djibouti cebu cuba havana mariel cubaLoop','—','','通報基準・港内信号は資料未確認','Reporting requirements and port signals unverified.');

const vmrs=['動力船40 m以上等。進入時に位置通報。対象局ではAIS代替あり','Power-driven vessels from 40 m, etc. Entry position report. AIS substitution at specified centers.'];
for(const [id,station] of [
  ['newyork','New York Traffic'],['losangeles longbeach','San Pedro Traffic · 14'],
  ['houston','Houston Traffic · 11/12'],['neworleans','New Orleans Traffic'],
  ['seattle','Seattle Traffic · 14'],['sanfrancisco','San Francisco Traffic · 14/12']
])add(id,station,'US',...vmrs,true);

add('rotterdam','Maas Approach · 01','Rot','海側から進入時に船名・喫水・位置・行先などを通報','Report name, draught, position and destination on entry from sea.',true);
add('hamburg','Hamburg Port Traffic · 14','Hamburg','ハンブルク港内の管制通信','Port sector traffic communications.');
add('antwerp','Antwerp VTS','Antwerp','アントワープ港内の船舶交通管制','Traffic service within Antwerp port.');
add('lehavre','Havre Port · 12','Lehavre','入港・錨泊の指示を確認','Check port entry and anchoring instructions.');
add('felixstowe','Harwich VTS · 71','felix','ハリッジ・ヘイブンの通報窓口','Reporting service in Harwich Haven.');
add('genoa','Genova VTS','GenoaPort','ジェノヴァ港長令222/2016ほか。適用範囲は原典参照','Harbour ordinance 222/2016 as amended. See source for scope.');
add('barcelona','Barcelona Port Control · 14','Barc','港内交通の情報を確認。入口別の条件は原典参照','Request local traffic information. Entry conditions vary by gate.');
add('piraeus','Piraeus VTS · 13/14/15','pir','ピレウス港の交通管制局','Piraeus port traffic service.');

add('kaohsiung','Kaohsiung VTS','Kao','情報提供区域は20 NM。管制区域とは別','Information area of 20 NM, distinct from VTS limits.');
add('keelung','Keelung VTS','Keelung','VTS区域内での移動を通報','Report movements within VTS waters.',true);
add('taichung','Taichung VTS · 14','Tai','港外20海里または到着2時間前に通報','Report 20 NM or 2 hours before arrival.',true);
for(const [key,station,src] of [['busan','Busan VTS · 12/09','KBusan'],['incheon','Incheon VTS · 14/68','KIncheon'],['ulsan','Ulsan VTS · 14','Korea']])
  add(key,station,src,'対象船は管制区域進入時に通報','Participating ships report on entry to the VTS area.',true);
add('shanghai','Yangshan VTS','Shanghai','洋山港の交通管制。通報点は原典参照','Yangshan port traffic service. See guide for reporting points.');
add('ningbo','Ningbo VTS','Ningbo','寧波港の交通管制。区域別の条件は原典参照','Ningbo traffic service. See guide for sector requirements.');
add('shenzhen','Shenzhen VTS','China','深圳の船舶交通管制。区域別の条件は原典参照','Shenzhen traffic service. See guide for sector requirements.');
add('guangzhou','Guangzhou VTS · 09','Guangzhou','珠江口の呼出・聴守。本船の区域別交信は簡略化','Pearl River Estuary calling and watch. Sector operation simplified.');
add('qingdao','Qingdao VTS · 08','Qd','青島VTS管制区域。対象船は通報・聴守','Qingdao VTS area. Participating vessels report and maintain watch.',true);
add('tianjin','Tianjin VTS','TianjinNotice','入港時は分区ごとのVHFで通報','Report arrivals on sector VHF.',true);
add('manila','Manila Bay VTMS','ManilaBay','施設情報のみ。運用可否・通報線は未確認','Facility notice only. Service status and reporting gates unverified.');
add('haiphong','Hải Phòng VTS','Hph2','ハイフォン港の交通監視。区域別運用は原典参照','Port traffic monitoring. See source for area rules.');
add('hcmc','Sài Gòn – Vũng Tàu VTS','VN','サイゴン川方面の通報点あり。個別位置は未確認','Reporting points on the Saigon approach. Positions unverified.');
add('klang','Port Klang Traffic · 12','Malay','出港15分前に呼出し','Call 15 minutes before departure.',true);
add('jakarta','Tanjung Priok VTS','Indonesia','ジャカルタ湾の情報提供','Jakarta Gulf information service.');
add('surabaya','Surabaya VTS','Indonesia','西航路と東航路の管制局','APBS and APTS vessel traffic service.');
add('makassar','Makassar VTS','Indonesia','マカッサル港水域の情報提供','Information service in Makassar port waters.');
add('mumbai','Mumbai VTS · 12','mumbai','航行・錨泊中の継続聴守','Maintain watch while navigating and at anchor.');
add('chennai','Chennai Port','chennai','港務連絡の資料のみ。通報線は未確認','Port operations contacts only. Reporting gates unverified.');
add('kolkata','Sagar VTS','kolkata','上流港への水先乗船前の案内。港内通報線は未確認','Guidance before pilot boarding. Inner reporting gates unverified.');
add('mundra','Gulf of Kutch VTS','Indian','カッチ湾を対象とするVTS','Vessel traffic service covering the Gulf of Kutch.');
add('sydney','Port Botany VTS · 12','KL','ボタニー湾の管制通信を聴守','Watch the working channel in Botany Bay.');
for(const [key,station] of [['melbourne','Melbourne VTS'],['brisbane','Brisbane VTS'],['fremantle','Fremantle VTS'],['porthedland','Port Hedland VTS']])
  add(key,station,'aus','AMSAのVTS指定水域。個別通報線は未確認','AMSA listed area. Local reporting gates unverified.');
add('syowa','—','','フリーマントル港外を含む全航程の通報基準・通報線は未確認','Route-wide reporting requirements and limits unverified.');
add('darwin','Darwin Harbour · 10','Dar','入港は2時間前、A点、B点、係留・錨泊時に通報。出港は逆順','Inbound reports at 2 h, A, B and anchoring / mooring. Reverse point order outbound.',true);
add('cairns','Cairns VTS · 12','ausc','航行前にVTSへ連絡し移動予定を伝える','Contact VTS before movement.',true);

