// Search and zoom tiers for the JCG atlas. These are display priorities,
// not harbour boundaries, administrative classifications or ship limits.
// Consulted 2027-01-01:
// https://www.mlit.go.jp/kowan/kowan_tk3_000002.html (みなと一覧)
// https://www.mlit.go.jp/statistics/details/content/001997622.pdf (2026-04-01)
// https://www.mlit.go.jp/statistics/details/content/001997625.pdf (totals, p.1)
// https://www.pa.qsr.mlit.go.jp/qa/index.html (Kyushu, 2026-04)
//
// A JCG code can denote a district of one port (Chiba, Ishinomaki,
// Hanshin) or an aggregate (Kanmon). Use the original three-letter codes
// so homonyms such as 清水 and 福江 cannot pick up another port's rank.
// The 27 first-zoom entries refer to the areas of the 5 international
// strategic and 18 hub ports. Do not count entries as distinct MLIT ports.
const major=new Set('MUR TMK SGM ISM CHB FNB ANE TYO KWS YOK KIJ FTX SMZ NGO YKK OSA SBK UKB HIM WAK MIZ HIJ KNM SMJ HBK TXD HKT'.split(' '));
// Second zoom includes MLIT important ports and corresponding districts
// (e.g. Ibaraki, Tsu-Matsusaka). There is no one-to-one correspondence.
const regional=new Set([
  'HKP OTR KUH RMI WKJ TOK ISW MBE ABA NEM',
  'AOM MUT HHE KJI MYK KIS OFT NSR AFG SKT SMA ONA',
  'KSM HIC HTC OAR KZU YOS NAO RYO OGI KNZ NNO TRG',
  'TGO OMZ MKW KNU TSU MSA OWA MAI HAN AMX HHR HDK',
  'TTJ SMN SAI HMD MMI OKP UNO FKY ONX KRE IWK MNX UBJ OND',
  'TKX TBN TAP SKD MYJ MKX UWA IMB IHA KCZ SUZ SUK',
  'KND MII KAR IMI NMX SSB IZH GON FKN KMP YAT MIS BPU OIP SAE NAT TMI',
  'KMI HSM NIC KOJ SBS SEN IIN NAZ NAH KNX HRR ISG UNT'
].join(' ').split(' '));

// Broad coastline groupings for filtering. Use the locality of the named
// port, never the offshore routing node: a snapped or regionally estimated
// point can be on the far side of a headland or a cross-prefecture border.
const coasts=[
  ['オホーツク海・宗谷','Sea of Okhotsk & Soya',
    'ABA ESS MBE OUM RAU WKJ'],
  ['北海道太平洋側','Hokkaido Pacific coast',
    'DAT EMM AKE HNK KRT KUH MOR MUR NEM SAM TOK TMK URK USJ'],
  ['津軽海峡・陸奥湾','Tsugaru Strait & Mutsu Bay',
    'AOM FKU HKP KMN KAW MTM MNY NHJ OHT OAX OMT SJA TDT SYZ WKW'],
  ['日本海北部','Northern Sea of Japan',
    'AJK AFG ESI HBO AON FKK FND HMC HMK HSW ISW IWH HON KBK IWN KWZ KJT KOD KNO KTG KMO KST MSK NAO NEZ KIJ NSR NOU OGI OTR RMI RYO ONW OSD SKT STN STU TOJ TJJ TRD TSO TER YGR YIC YUJ'],
  ['日本海西部','Western Sea of Japan',
    'AZJ ASK ESK ETM GOT ANM AMG YYA FKJ FRJ FTX HKJ HAG HMD HMJ INE HNJ IDA KJG KNZ KXS KGS MAI KTO KMH KUT MIH MSD MTE MIY NKJ NNO MMI NIM NOH OBM OII SZK SAI SMN SBY SCR SUS TAZ TIA TZA TJR TKI TTJ TYN TNS TRG UCU UOZ UAO YSG UST WDA WJM YNG'],
  ['三陸・常磐','Sanriku & Joban',
    'AYU CHO ENA HHE HRK HTA HTC ISM HIC KIS KSM KSN KJI MYK NMT NKX MUT OAR OFT OGH OSJ OTJ OUS SGM ONG ONA SZG SMA WAT YGI YAD YOT'],
  ['東京湾','Tokyo Bay',
    'ANE FNB CHB KZU KWS TYO YOK TTY YOS'],
  ['房総・伊豆・駿河湾','Boso, Izu & Suruga Bay',
    'AJR AMI HMN HAU HBA INR ITJ HAD KMM KUR MNA MTZ MIK MOT NIJ OIG OAA NUM OKB OMZ SGR SMZ SMD TGO TOI SRX SZU TIS UGU YNE YZU'],
  ['伊勢湾・三河湾','Ise & Mikawa Bays',
    'CYZ FKE IRK IKJ HGH IZM KNA KNU MSA MRZ MKW NGO TOB TXN SNJ TYJ TSU UJY UTM YKK YDA'],
  ['大阪湾・紀伊半島','Osaka Bay & Kii Peninsula',
    'FUE FRA GKS HAN HJM HIK HMT AMX UKB OSA SBK HDK IGR IWY KAT KNT KOB KUJ NKR MYA NSA OWA SSU SUH TBN TKX TOM SHN TAE TNA UKI URM WAK YSH YRA YUR'],
  ['瀬戸内海','Seto Inland Sea',
    'AGN AII AIO AJN AKA AKT BPU GNG IYO AKO ASA FKY HAB HKS HIM HIN HRA HIJ ITS HIB HHR HEA HJO IKA IMB KGR IWK KJN KND KSA KKM KOG KMX JKT KOX KIK KNE KZJ KGB KNS KRE MBR MAR MRU MYJ MTI MTK MYU MIZ MNT MOO NAT NAS MKX MNX MRT MZM NGH NSU IHA NIO OIP OMR OKP OTK SAG NWA ONS OND ONX SGJ SDZ SAJ SKD SAT SAN SAW STI STD SID SIG TDN TAD TXD TNO TKD TAP TDJ THR TKM TJO TYH TUD TRU TSH UBJ UCN UNO UNS YAG YMG YAN USH YHI'],
  ['四国南岸・豊後水道','Southern Shikoku & Bungo Channel',
    'ASW FKR HWS KME KMW KRA KCZ KMK KWI KUE NHI MKM MSX MUG MRJ MUX SAE SGA TSZ SMO SUZ SIS SUK TMI YWH USA USK UWA YSD YUK'],
  ['関門・玄界灘・対馬','Kanmon, Genkai & Tsushima',
    'GON ASB ASZ HKT IMI HTK IZH KAF HBK SMJ KNM KAR KSU OSS SSN TST YBK'],
  ['九州西岸・有明海','Western Kyushu & Ariake Sea',
    'AIN AIZ EMU AKN AOK ARK FKN HDO HRD HOD HKK IKK IMA KSH KKO KUC KMP KSO MSI MII MAT MTS MOG MOM NKK NRO NRS MIN MIS NMX NGU NMK OBB OJI OSM SSI SEN OMJ OMU ONJ STO SSB SET SMB SUM TBR TME TMO TMN TEU TYP YAT UBK USU WKT WKI'],
  ['九州東岸・鹿児島湾','Eastern Kyushu & Kagoshima Bay',
    'NIC FMS FYM HSM KOJ KJK KIT KYA MKK KII KMI NOB ODM ONE SBS TMZ TOT TON UUR UCH YAM'],
  ['南西諸島','Nansei Islands',
    'HRR ISG KYR KNY KNX MNO NAH IIN NAZ SIM TCC UNT']
];
const byCode=new Map();
for(const [ja,en,codes] of coasts){
  const label=Object.freeze([ja,en]);
  for(const id of codes.split(' '))byCode.set(id,label);
}
const unassigned=Object.freeze(['海域未確認','Unverified area']);
export function portGroup(row,xy){
  const code=row?.[0],sea=byCode.get(code)??unassigned;
  if(sea===unassigned||!Number.isFinite(xy?.[0])||!Number.isFinite(xy?.[1]))
    return {sea,size:'unknown'};
  // 'local' means remaining chart entries, not the legal category 地方港湾.
  // An estimated site without any named-port match has no size inference.
  const size=major.has(code)?'major':regional.has(code)?'regional':
    row[6]==='est'||!row[5]?'unknown':'local';
  return {sea,size};
}
