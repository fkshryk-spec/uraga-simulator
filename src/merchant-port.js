// Port-specific screening. Retain positively identified cargo/tanker classes
// only. Neither AIS class 35 nor unclassified or official vessels qualify.
export function merchantReport(p){
  const code=Number(p?.type??p?.ship_type);
  if(!Number.isInteger(code)||code<70||code>89)return false;
  if([p.type,p.ship_type,p.aisType].some(v=>v!=null&&Number(v)!==code))return false;
  const text=[p.name,p.type_name,p.subtype,p.ship_type_name,p.operator].join(' ');
  return !p.military&&!p.is_military&&!/\b(?:military|naval|navy|warship|coast[ -]?guard|patrol|frigate|destroyer|aircraft carrier|USS|USNS|USCGC|HMS|INS|FS|JS|JCGS?|PLAN|HMAS|RFA|HNLMS)\b|海軍|軍艦|護衛艦|巡視船/i.test(text);
}

export function merchantAppearance(p,spec){
  if(spec.model!=='cargo')return;
  const subtype=[p.type_name,p.subtype,p.ship_type_name].join(' ');
  if(/vehicle|car carrier|PCTC|PCC\b|自動車/i.test(subtype))spec.appearance='vehicleCarrier';
  else if(/bulk|ばら積|バラ積/i.test(subtype))spec.appearance='bulk190';
}
