// Training envelopes in metres. These approximate map gates do not represent
// reporting lines. No tide allowance, special authorisation or towing is simulated.
// Izmail: USPA, Mandatory Regulations, port cargo/passenger capacities, p. 93.
// https://www.uspa.gov.ua/wp-content/uploads/2022/09/izmail-postanovy.pdf#page=93
// БДЛК and ХМК: Ministry of Infrastructure, navigation rules §2, p. 11.
// https://mtu.gov.ua/files/правила%2009.08.22.pdf#page=11
// БДЛК 10.3 m: USPA 2022 financial plan explanatory note, part 2, p. 41.
// https://mtu.gov.ua/files/Пояснювальна%20записка%20ДП%20АМПУ%20до%20ФП%202022%20частина%202.pdf#page=41
// Kherson 7.6 m: Regional Development Strategy 2021–27, p. 52.
// https://khoda.gov.ua/storage/app/sites/49/diialnist/ekonomichnyi-rozvytok/stratehiia-rozvytku-oblasti/stratehiia-rozvytku-khersonskoi-oblasti-na-period-2021-2027-rokiv.pdf#page=52
export const riverLimits={
  danube:{name:'ドナウ川デルタ・イズマイール',en:'Danube Delta / Izmail',length:150,beam:30,draft:7},
  bug:{name:'南ブーフ川・ムィコラーイウ',en:'Southern Bug / Mykolaiv',length:230,beam:32.5,draft:10.3},
  dnipro:{name:'ドニプロ川・ヘルソン',en:'Dnipro / Kherson',length:200,beam:32.5,draft:7.6}
};

export function riverId({lon,lat}){
  // Use only the populated river reaches. Leave open coastal waters unrestricted.
  if(lat>=45.218&&lat<=45.492&&lon>=28.79&&lon<=(lat<45.31?29.696:29.74))return 'danube';
  if(lat>=46.624&&lat<=47.03&&lon>=31.79&&lon<=32.08)return 'bug';
  if(lat>=46.47&&lat<=46.68&&lon>=32.27&&lon<=32.68)return 'dnipro';
  return '';
}

export function riverCheck(own,position,en=false,draft=own.draft){
  const limit=riverLimits[riverId(position)];
  if(!limit)return '';
  const spec=own.spec??own;
  const reasons=[];
  for(const [key,ja,label] of [['length','全長','length'],['beam','幅','beam'],['draft','喫水','draft']]){
    const value=key==='draft'?(draft??spec.draft):spec[key];
    if(value>limit[key])reasons.push((en?label:ja)+' '+value+' m > '+limit[key]+' m');
  }
  if(!reasons.length)return '';
  return (en?'Estimate: entry difficult for this ship · '+limit.en:'推定：この船型は入港困難 · '+limit.name)+' · '+reasons.join(' / ');
}
