// adsb.lol community ADS-B, ODbL 1.0. One point request per Tokyo job
// or once per departure for a chart outside Tokyo Bay.
// https://www.adsb.lol/docs/open-data/api
// Keep only airborne ADS-B fixes identifying a scheduled civil operator AND
// an airliner type. No tail number, hex address, flight number or raw payload
// is forwarded by the local server, stored or included in a log.
const carriers=new Set(('ANA JAL JTA JAC JAR JJP SFJ SNJ ADO SKY APJ FDA IBX AKX HAC RAC ORC NCA AJX JAA TZP JSA SJO '+
  'AAL DAL UAL ASA SWA JBU FFT HAL SKW ACA WJA TSC AMX CMP LAN TAM '+
  'BAW AFR KLM DLH GEC EWZ EWY SWR AUA TAP IBE ITY RYR EZY FIN SAS EIN THY PGT BEL VLG WZZ VIR '+
  'UAE ETD QTR SVA ETH MSR CPA HKE CAL EVA SJX PAL CEB AAR KAL JJA TWA ABL '+
  'CCA CES CSN CHH CQH CSH CXA CDG SIA TGW MAS AXM THA HVN VJC GIA BTK LNI ANZ QFA JST VOZ '+
  'AIC IGO AXB UPS FDX GTI CKS CLX PAC DHL BCS BOX').split(' '));
export function civilType(t){
  if(/^(AT4[235]|AT7[236]|DH8[A-D]|SF34|SB20|D328|F50|DHC6)$/.test(t))return 'turbo';
  if(/^(B74[1-8S]|A38[08]|A34[2356])$/.test(t))return 'quad';
  if(/^(B76[234]|B77[2378LWF]|B78[89X]|A30[B]|A31[0]|A33[02389]|A35[9K]|MD11)$/.test(t))return 'wide';
  if(/^(B73[3456789]|B3[89]M|B3XM|B75[23]|A31[89]|A32[01]|A19N|A20N|A21N|BCS[13]|E1[79][05]|E[79]5[LWS]|E29[05]|CRJ[1279X]|MD[89][0-9])$/.test(t))return 'narrow';
  return null;
}
export function airUrl(lat,lon){
  return 'https://api.adsb.lol/v2/point/'+lat.toFixed(2)+'/'+lon.toFixed(2)+'/45';
}
export function civilFixes(data,withAge=false){
  const positions=[];
  if(!Array.isArray(data?.ac))return positions;
  for(const a of data.ac){
    if(a?.type!=='adsb_icao'||a.dbFlags||a.alt_baro==='ground'||!Number.isFinite(a.seen_pos)||a.seen_pos<0||a.seen_pos>20)continue;
    const type=civilType(a.t),id=String(a.flight??'').trim();
    if(!type||!/^([A-Z]{3})[0-9][A-Z0-9]{0,4}$/.test(id)||!carriers.has(id.slice(0,3)))continue;
    const feet=Number.isFinite(a.alt_geom)?a.alt_geom:a.alt_baro;
    if(![a.lat,a.lon,feet,a.gs,a.track].every(Number.isFinite)||Math.abs(a.lat)>90||Math.abs(a.lon)>180||
       feet<=0||feet>55000||a.gs<30||a.gs>800||a.track<0||a.track>360)continue;
    const rate=Number.isFinite(a.geom_rate)?a.geom_rate:a.baro_rate;
    positions.push({lon:a.lon,lat:a.lat,type,code:a.t,feet,knots:a.gs,track:a.track,
      heading:Number.isFinite(a.true_heading)&&a.true_heading>=0&&a.true_heading<=360?a.true_heading:a.track,
      fpm:Number.isFinite(rate)&&Math.abs(rate)<=12000?rate:0,
      ...(withAge?{age:Math.round(a.seen_pos)}:{})});
  }
  return positions;
}

