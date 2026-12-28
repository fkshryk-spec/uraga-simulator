import test from 'node:test';
import assert from 'node:assert/strict';
import {celestial,horizontal} from '../src/celestial.js';

const tokyo={lat:35.65,lon:139.75},deg=180/Math.PI;
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≉ '+b);
const alt=v=>Math.asin(v[1])*deg;
const az=v=>(360+Math.atan2(v[0],-v[2])*deg)%360;

test('月の地心視差を含めた東京の高度・方位が国立天文台の1993年1月31日の例に合う',()=>{
  // https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics1993.html
  // Independent azimuth and altitude samples from meridian passage to setting.
  for(const [h,min,bearing,height] of [
    [17,49,179.70,73.47],[18,0,188.61,73.33],[20,0,248.45,57.49],
    [22,0,270.46,34.24],[24,0,286.30,10.97],[25,3,294.82,-.55]
  ]){
    const {moon}=celestial(Date.UTC(1993,0,31,h-9,min),tokyo);
    near(az(moon),bearing,.15);
    near(alt(moon),height,.15);
  }
});
test('米海軍天文台の2026年12月の朔・上弦・望・下弦で月面の照明割合を検証',()=>{
  // https://aa.usno.navy.mil/calculated/moon/phases?year=2026 (UTC)
  for(const [day,h,min,fraction] of [[9,0,52,0],[17,5,42,.5],[24,1,28,1],[30,18,59,.5]]){
    const t=Date.UTC(2026,11,day,h,min),sky=celestial(t,tokyo);
    near(sky.phase,fraction,.004);
    near(celestial(t,{lat:-33,lon:151}).phase,sky.phase);
    assert.ok(sky.moonRadius*deg>.23&&sky.moonRadius*deg<.30);
  }
});
test('恒星の赤経は度で指定、現地恒星時で東から西へ回転し、天の北極の高度は緯度に従う',()=>{
  const t=Date.UTC(2000,0,1,12),greenwich={lat:0,lon:0};
  const sky=celestial(t,greenwich);
  near(sky.sidereal*deg,280.460625,.001);
  near(horizontal(sky.sidereal*deg+90,0,sky)[0],1);
  near(horizontal(sky.sidereal*deg,0,sky)[1],1);
  near(horizontal(sky.sidereal*deg-90,0,sky)[0],-1);
  near(horizontal(sky.sidereal*deg,0,celestial(t+86164091,greenwich))[1],1,1e-8);
  assert.ok(horizontal(sky.sidereal*deg,0,celestial(t+86400000,greenwich))[0]<-.017);
  for(const lat of [-70,-33,0,35.2,75]){
    const local=celestial(t,{lat,lon:90}),pole=horizontal(0,90,local);
    near((local.sidereal-sky.sidereal+2*Math.PI)%(2*Math.PI),Math.PI/2);
    near(alt(pole),lat);
    assert.ok(pole[2]<0);
  }
});
test('太陽・月の方位はUTC起算で日付変更線を連続通過し、昼夜・季節で変化する',()=>{
  for(const month of [5,11]){
    const t=Date.UTC(2026,month,21,3);
    const sky=celestial(t,tokyo);
    assert.ok(alt(sky.sun)>(month===5?75:29));
    assert.ok(alt(sky.sun)<(month===5?80:33));
    assert.ok(alt(celestial(t+43200000,tokyo).sun)<-20);
    for(const lat of [-90,0,90]){
      const a=celestial(t,{lat,lon:180}),b=celestial(t,{lat,lon:-180});
      for(const key of ['sun','moon']){
        near(Math.hypot(...a[key]),1);
        a[key].forEach((v,i)=>near(v,b[key][i]));
      }
    }
  }
});
