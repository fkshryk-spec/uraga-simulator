// JCG AIS destination codes. Prefer exact codes over partial name matches.
// https://www.kaiho.mlit.go.jp/safety/safety-navigation/items/260601_port-law_11-1.pdf
export const ports={
  tokyo:['東京沖','TYO','TOKYO','東京'],kawasaki:['川崎沖','KWS','KAWASAKI','川崎'],
  yokohama:['横浜沖','YOK','YOKOHAMA','横浜'],negishi:['根岸沖','','NEGISHI','根岸'],
  yokosuka:['横須賀沖','YOS','YOKOSUKA','横須賀'],kurihama:['久里浜沖','','KURIHAMA','久里浜'],
  kisarazu:['木更津沖','KZU','KISARAZU','木更津'],chiba:['千葉沖','CHB','CHIBA','千葉'],
  goi:['五井沖','','GOI','五井'],anesaki:['姉崎沖','ANE','ANESAKI','姉崎'],
  funabashi:['葛南沖','FNB','FUNABASHI','船橋'],nakaanchor:['中ノ瀬沖（錨泊予定）','NNX','NAKANOSE','中ノ瀬'],
  tateyama:['館山方面','TTY','TATEYAMA','館山'],ocean:['東京湾外','','Pacific'],
  osaka:['大阪沖','OSA','OSAKA','大阪'],kobe:['神戸沖','UKB','KOBE','神戸'],
  sakai:['堺泉北沖','SBK','SAKAISENBOKU','堺泉北'],wakayama:['和歌山沖','WAK','WAKAYAMA','和歌山'],
  himeji:['姫路沖','HIM','HIMEJI','姫路'],takamatsu:['高松沖','TAP','TAKAMATSU','高松'],
  okayama:['岡山港沖','OKP','OKAYAMA','岡山'],uno:['宇野港沖','UNO','UNO','宇野'],
  tamashima:['水島港・玉島地区沖','','TAMASHIMA','玉島'],
  mizushima:['水島沖','MIZ','MIZUSHIMA','水島'],fukuyama:['福山沖','FKY','FUKUYAMA','福山'],
  niihama:['新居浜沖','IHA','NIIHAMA','新居浜'],imabari:['今治沖','IMB','IMABARI','今治'],
  hiroshima:['広島沖','HIJ','HIROSHIMA','広島'],kure:['呉港沖','KRE','KURE','呉'],
  matsuyama:['松山沖','MYJ','MATSUYAMA','松山'],tokuyama:['徳山沖','TXD','TOKUYAMA','徳山'],
  ube:['宇部沖','UBJ','UBE','宇部'],moji:['門司沖','SMJ','MOJI','門司'],
  shimonoseki:['下関沖','','SHIMONOSEKI','下関'],kanmon:['関門西口','KNM','KANMON','関門'],
  kii:['紀伊水道南方','','KII','紀伊水道']
};
const table=Object.entries(ports);
export function destinationOf(value,western=false){
  const text=String(value??'').normalize('NFKC').toUpperCase().replace(/[_@]/g,' ').split(/>|\bTO\s+|→/).at(-1).trim();
  if(!text)return null;
  const chunks=text.replace(/^=+/,'').replace(/^JP[ /]*/,'').trim().split(/[ /,.-]+/);
  if(!western&&chunks.includes('NNX'))return 'nakaanchor';
  if(!western&&chunks.includes('KURIHAMA'))return 'kurihama';
  if(!western&&chunks[0]==='YOK'&&(chunks.includes('NGI')||chunks.includes('NEGISHI')))return 'negishi';
  if(!western&&chunks[0]==='CHB'&&chunks.includes('GOI'))return 'goi';
  if(western&&/\/(?:WM)\b/.test(text))return 'kanmon';
  if(western&&/\/(?:WA|WS)\b/.test(text))return null;
  if(western&&(/^(?:水島港?)?玉島/.test(text)||['MIZ','MIZUSHIMA'].includes(chunks[0])&&chunks.includes('TAMASHIMA')))return 'tamashima';
  const id=table.find(([,p])=>(p[1]&&chunks[0]===p[1])||chunks[0]===p[2]||(p[3]&&text.startsWith(p[3])))?.[0];
  if(!western&&(id&&table.findIndex(([k])=>k===id)>=table.findIndex(([k])=>k==='osaka')||
    /^(?:CN|KR|TW|HK|SG|PH|VN|AU|US|MY|ID|TH|IN|OM|RU|CA|NZ)\s*[A-Z0-9]{3}\b/.test(text)||
    /^(?:JP\s*)?(?:ONA|SRO|NGO|KSM|SMZ|OIT|YKK|UKB|IWK)\b/.test(text)))return 'ocean';
  return id||null;
}
