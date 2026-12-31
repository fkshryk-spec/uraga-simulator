// References are attached to the inventory, never inferred from a bounding
// box. Old area packs include ranges and heights for drawing, not publication.
const nga='https://msi.nga.mil/Publications/NGALOL';
const pub112='https://msi.nga.mil/api/publications/download?key=16694312%2FSFH00000%2FUpdatedPub112bk.pdf&type=view';
const yokosukaNotices={
  2022:'200931#page=18',2030:'202041#page=15',2031:'202635#page=14',
  2032:'200335#page=9',2072.3:'200931#page=18',2087:'201144#page=8'
};
const uscg='https://navcen.uscg.gov/weekly-light-lists';
const jcg='https://www1.kaiho.mlit.go.jp/shoshi/toudai/';
const insert=n=>jcg+'%282024%291-'+n+'txt.pdf';
const malaysia={
  '02/2010':'b0613-ntm022010',
  '95/2022':'e0315-ntm-95-2022-kuala-linggi-no.-3-light-buoy-restored-to-normal-',
  '87/2020':'3dbd9-ntm872020',
  '69/1998':'2d3e4-ntmariners6998'
};
const bayTowers={'観音埼灯台':5076,'海獺島灯台':5056,'第二海堡灯台':5092,'剱埼灯台':5044};
// See MARKS.md for the notices of positions. Do not promote all the model's
// 5–8 NM cutoffs to nominal ranges, or assumed flash sequences to observations.
function notice(name){
  const id=name.match(/第(\d)号/)?.[1];
  if(name==='東京沖灯浮標')return '200729#page=11';
  if(/^中ノ瀬航路第\d号灯標$/.test(name))return '201830#page=12';
  if(/^浦賀水道航路中央第\d号灯浮標$/.test(name))
    return id==='6'?'201706#page=12':id<=2?'201806#page=4':'202143#page=12';
  if(/^浦賀水道航路第\d号灯浮標$/.test(name))
    return {1:'201948#page=15',3:'201948#page=15',5:'200729#page=5',7:'201730#page=13'}[id]??'201908#page=12';
}
function official(url){
  return typeof url==='string'&&/^https:\/\/(?:www[16]?\.kaiho\.mlit\.go\.jp|jtsb\.mlit\.go\.jp|vmsa\.vn|enc\.vinamarine\.gov\.vn)\//.test(url);
}
export function aidSources(m,en=false){
  const t=(ja,english)=>en?english:ja;
  const source=m.source||'',name=m.name??'',links=[];
  const add=(label,url)=>links.push([label,url]);
  const list=t('海保・灯台表','JCG Light List');
  const positionEstimate=m.derivedPosition===true||/位置推定|^MSQ |^Darwin Port | m from rear/.test(source);
  let label=source,range=false,focus=false,officialRecord=true,checked=false;
  if(m.ondoTower){
    label=t('海上交通安全法施行令・NGA 112','Japan vessel traffic order · NGA 112');
    add(t('施行令 別表第一','e-Gov · Table 1'),'https://laws.e-gov.go.jp/law/348CO0000000005/');
    add('NGA 112 · 9056 / M 5693',pub112+'#page=140');
    range=focus=true;
  }else if(m.ondoPoint){
    const point=m.ondoPoint;
    label=t('海保告示第92号 '+point+'地点','JCG Notice 92, point '+point);
    add(t('海保・音戸ノ瀬戸','JCG · Ondo Seto'),'https://www.kaiho.mlit.go.jp/07kanku/senzaki/07_keiziban/pdf/ondo_no_seto.pdf');
    add(t('告示の引用・第4節','Notice text · §4'),'https://www.jstage.jst.go.jp/article/jinnavi/202/0/202_13/_pdf#page=5');
    add(t('六管区水路通報 4年278項','JCG 6 · 2022/278'),'https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2022/2221.pdf#page=4');
    add(t('海保・安全水域標識','JCG · Safe water marks'),'https://www.kaiho.mlit.go.jp/04kanku/safety/guidepost/000051.html');
    if(point==='B')add(t('呉海保・南口の写真','JCG · South entrance photo'),'https://www.kaiho.mlit.go.jp/06kanku/kure/toudaisapo_pdf/toudai_pic.pdf#page=7');
  }else if(name==='東京木材投下泊地防波堤西灯台'&&source.includes('6427.8')){
    label=t('東京都港湾局「東京港港勢」','Tokyo Port statistics');
    add(t('海保 2189.5','JCG 2189.5'),'https://www1.kaiho.mlit.go.jp/KAN3/tuho/2021/pdffile/202143.pdf#page=7');
    add('NGA 112 · 5284 / M 6427.8',pub112+'#page=97');
    range=focus=checked=true;
  }else if(name==='モロ灯台'&&m.en==='El Morro'&&!source){
    // This hand-modelled tower has an OSM footprint, no verified lamp data.
    label='© OpenStreetMap contributors';
    add('OpenStreetMap','https://www.openstreetmap.org/way/242669481');
    officialRecord=false;
  }else if(m.bayAid&&source.startsWith('JCG Vol. 1 (2026) · 11/')){
    label=list+' 2026 / 11 · '+m.number;
    add(t('2026年追加表第11号 p.1','2026 supplement 11, p.1'),jcg+'%282026%291-11txt.pdf#page=1');
    range=focus=checked=true;
  }else if(/^NGA\b/.test(source)){
    add('NGA · List of Lights',/^NGA Pub\.\s*112\b/.test(source)?pub112:nga);
    // The survey's top-level estimated flag covers graphical pulse widths.
    // Its rangeEstimate and focusEstimated fields apply to individual values.
    range=/^NGA (·|Pub\. 112)/.test(source);
    focus=range||(/^NGA 2/.test(source)&&m.type!=='buoy');
  }else if(/^USCG /.test(source)){
    add('USCG · Light Lists',uscg);
    range=focus=true;
  }else if(/^東京都港湾局/.test(source)){
    if(m.tokyoProfile)add(t('東京港の港湾施設一覧','Port facilities'),'https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_9#page='+(name.includes('大井ふとう沖')?2:1));
    add(t('海保・灯台表追加表','JCG updates'),jcg+'j_toudai.html');
  }else if(/^海保・灯台表 2193/.test(source)){
    add(list,insert(16));range=focus=true;
  }else if(/^海保・灯台表 204/.test(source)){
    add(list+' 40',insert(40));add(list+' 41',insert(41));range=focus=true;
  }else if([2073,2087,2088].includes(m.number)&&/^横須賀港/.test(name)){
    label=list+' '+m.number;
    add(list,jcg+'j_toudai.html');range=focus=true;
  }else if(source==='https://laws.e-gov.go.jp/law/348CO0000000005/'){
    label=t('海上交通安全法施行令・別表第一','Japan vessel traffic order · Table 1');
    add(label,source);
  }else if(['https://laws.e-gov.go.jp/law/323M40000800029','https://laws.e-gov.go.jp/law/340CO0000000219'].includes(source)){
    label=t(source.endsWith('0029')?'港則法施行規則':'港則法施行令','e-Gov · Port regulations');
    add(label,source);
  }else if(official(source)){
    label=source.includes('jtsb.')?t('運輸安全委員会','JTSB'):t('海上保安庁','JCG');
    add(label,source);focus=true;range=!!m.rangeListed;
    if(official(m.lightSource))add(list,m.lightSource);
  }else if(official(m.sourceUrl)){
    add('VMSA',m.sourceUrl);
    if(official(m.lightSourceUrl))add('VINAMARINE',m.lightSourceUrl);
  }else if(/^青森県 /.test(source)){
    add(t('青森県','Aomori Pref.'),'https://www.pref.aomori.lg.jp/soshiki/kikikanri/shobohoan/R6siryouhen_zenpen.pdf#page=122');
  }else if(/^海上保安庁 灯台表.*17号/.test(source)){
    add(list,insert(17));
  }else if(source.includes('茨城海上保安部')){
    add(t('茨城海上保安部','JCG Ibaraki'),'https://www.kaiho.mlit.go.jp/03kanku/ibaraki/02_katudouhoukoku_pdf/180220_ooaraioki.pdf#page=2');
    range=focus=true;
  }else if(/^広報まいづる/.test(source)){
    add(t('舞鶴市','Maizuru City'),'https://www.city.maizuru.kyoto.jp/shisei/cmsfiles/contents/0000002/2285/20_21.pdf');focus=true;
  }else if(/^MPA /.test(source)){
    add('MPA Singapore','https://file.go.gov.sg/spi2025may1.pdf#page='+(Number(source.slice(4))+1));focus=m.type!=='buoy';
  }else if(/^PA /.test(source)){
    add('Port de Djibouti','https://www.portdedjibouti.com/wp-content/uploads/2015/07/Finale.pdf#page=7');
  }else if(/^Darwin Port /.test(source)){
    add('Darwin Port','https://darwinport.com.au/file/download/447#page=2');
  }else if(/^AHO NTM /.test(source)){
    add('AHO','https://www.hydro.gov.au/n2m/2023/edition_7_253-301_2023.pdf#page=11');
  }else if(/^OSM \/ NGA 2010 /.test(source)){
    add('NGA · List of Lights',nga);officialRecord=false;
  }else if(/^MSQ /.test(source)){
    add('MSQ','https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns');
  }else if(/^JLM NTM /.test(source)&&malaysia[source.slice(8)]){
    add('JLM','https://www.marine.gov.my/wp-content/uploads/2023/03/'+malaysia[source.slice(8)]+'.pdf');
  }else if(/^UKHO Wk 38\/2025/.test(source)){
    add('UKHO','https://msi.admiralty.co.uk/NoticesToMariners/DownloadFile?batchId=d843c835-be61-4a2b-9e95-8ce649872211&fileName=38wknm25.pdf&frequency=Weekly&mimeType=application%2Fpdf#page=100');
  }else if(m.llno&&m.lon>3&&m.lon<5&&m.lat>51&&m.lat<53){
    // LL numbers in the Rotterdam pack are Dutch, not USCG LLNRs.
    label='HP2A · '+m.llno;
    add('HP2A','https://english.defensie.nl/site/binaries/site-content/collections/documents/2022/07/27/download-hp2a/HP2A_lichtenlijst_2025_01.pdf#page=48');
    focus=true;
  }else if(m.llno&&m.lon<0){
    label='USCG · LLNR '+m.llno;
    add('USCG · Vol. 1','https://navcen.uscg.gov/sites/default/files/pdf/lightLists/LightList_V1_2025.pdf#page=234');
  }else if(!source&&Object.hasOwn(bayTowers,name)){
    label='NGA 112 · '+bayTowers[name];add(label,pub112+'#page=93');range=true;
  }else if(!source&&notice(name)){
    const [doc,anchor]=notice(name).split('#');
    label=t('三管区水路通報','JCG District 3');
    add(label,'https://www1.kaiho.mlit.go.jp/KAN3/tuho/'+doc.slice(0,4)+'/pdffile/'+doc+'.pdf#'+anchor);
    if(name==='浦賀水道航路中央第1号灯浮標'){
      add(t('横須賀海上保安部','JCG Yokosuka'),'https://www6.kaiho.mlit.go.jp/03kanku/yokosuka/info/pdf/urachu1hen.pdf');
      range=true;
    }
  }else{
    officialRecord=false;
    const osm=m.osmId??source.match(/(?:OSM |OpenStreetMap contributors · )(\d+)/)?.[1];
    if(osm){
      if(!label)label='© OpenStreetMap contributors';
      add('OpenStreetMap','https://www.openstreetmap.org/node/'+osm);
    }
    if(/^日本海海難防止協会/.test(source))add('日本海海難防止協会','https://nikkaikb.com/files/libs/2262/202604171356244225.pdf#page=58');
  }
  if(m.number===2030&&name==='観音埼灯台')focus=true;
  if(m.bayAid||name==='観音埼灯台'||name==='横須賀港東北防波堤東灯台'){
    const doc=yokosukaNotices[m.number];
    if(doc)add(t('三管区水路通報','JCG District 3')+' · '+m.number,
      'https://www1.kaiho.mlit.go.jp/KAN3/tuho/'+doc.slice(0,4)+'/pdffile/'+doc);
  }
  return {label,links,officialRecord,checked,positionEstimate,
    range:range&&!m.rangeEstimate&&!m.light?.estimated,focus:focus&&!m.focusEstimated};
}
