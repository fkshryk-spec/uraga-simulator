// The hull is an illustration, not proof of tonnage, cargo or equipment.
// Japanese maritime identification digits: https://www.itu.int/gladapp/Allocation/MIDs
// AIS code ranges: https://www.navcen.uscg.gov/sites/default/files/pdf/waterways/nsra/navcen_work_instruction_2022-01.pdf#page=6
export const coastalKeys=['coastal499','box499','oil499','cement499'];
export const domesticHull=s=>s?.domesticOnly===true||s?.coastal499===true||
  [s?.id,s?.model,s?.appearance].some(id=>coastalKeys.includes(id)||id==='cargoFerry121');
export const domesticNote=en=>en?'Japanese coastal ships are available in Japan only.':'内航船は国内海域のみ選択できます';

// Use only an explicit flag or a ship station MID. Exclude contradictory
// records, other station formats, missing lengths and unknown classes.
export function coastalAppearanceFor(p,id){
  if(!Number.isFinite(p.length)||p.length<60||p.length>85)return;
  const flag=String(p.flag??'').trim().toUpperCase();
  const identity=String(p.mmsi??id);
  const known=/^[2-7]\d{8}$/.test(identity);
  const jp=/^(JP|JPN|JAPAN|日本|日本国|🇯🇵)$/.test(flag);
  if((flag&&!jp)||(known?!/^43[12]/.test(identity):!jp))return;
  const code=Number(p.type);
  if(!Number.isInteger(code)||code<70||code>89)return;
  const kind=[p.subtype,p.type_name,p.ship_type_name,p.vessel_type_name].join(' ');
  if(code>=80)return /\b(?:LPG|LNG|gas)\b|ガス/i.test(kind)?undefined:'oil499';
  if(/container|コンテナ/i.test(kind))return 'box499';
  if(/cement|limestone|セメント|石灰石/i.test(kind))return 'cement499';
  return 'coastal499';
}

// Reuse existing simulated traffic slots. A 499 GT vessel replaces a
// generic merchant; the number of vessels does not increase.
export function simulatedCoaster(ships,index){
  const appearance=coastalKeys[index%coastalKeys.length];
  const {length,beam,draft,dangerousCargo}=ships[appearance];
  return {model:appearance==='oil499'?'tanker':'cargo',appearance,length,beam,draft,
    dangerousCargo:!!dangerousCargo,gt:499};
}
