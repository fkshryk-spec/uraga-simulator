// Run from bridge31 with the six KAN6 2026/2027 .txt tables in argv[2].
// https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/tidalc_forecast.html
// Each two-month sheet has four fixed-width columns in Japan standard time.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const catalog={};
for(const [key,name,positive] of [['bisan','備讃瀬戸','W'],['hayasui','速吸瀬戸','N'],['kurushima','来島海峡','S']]){
  const load=year=>readFileSync(join(process.argv[2],key+year+'.txt'),'utf8').split(/\r?\n/);
  const old=load(2026),current=load(2027);
  const values=[],days=new Set();
  const minutes=(h,m)=>60*Number(h)+Number(m);
  for(let page=-1;page<6;page++){
    const start=(page<0?5:page)*108,rows=page<0?old:current;
    assert.match(rows[start+2],new RegExp((page<0?2026:2027)+'.+:  '+positive));
    assert.match(rows[start+107],/TIME ZONE :  9H/);
    for(let col=0;col<4;col++){
      const month=page*2+Math.floor(col/2),offset=20+col*24;
      let day;
      for(const row of rows.slice(start+10,start+106)){
        const data=row.slice(offset,offset+24).padEnd(24);
        if(!data.trim())continue;
        if(+data.slice(0,2))day=+data.slice(0,2);
        if(month===-2&&day!==30)continue;
        const t=(Date.UTC(2027,month,day)-Date.UTC(2027,0,1))/60000;
        days.add(t);
        const slack=data.slice(3,8),max=data.slice(11,22);
        if(slack.trim()){
          assert.match(slack,/^\d\d \d\d$/);
          values.push([t+minutes(...slack.split(' ')),0]);
        }
        if(max.trim()){
          assert.match(max,/^\d\d \d\d [+-] \d\.\d$/);
          const [h,m,sign,kn]=max.split(' ');
          values.push([t+minutes(h,m),Math.round(Number(sign+kn)*10)]);
        }
      }
    }
  }
  assert.equal(days.size,365+31+1);
  values.sort((a,b)=>a[0]-b[0]);
  // One point before December supplies the initial interpolation interval.
  values.splice(0,values.findLastIndex(([t])=>t< -31*1440));
  for(let i=1;i<values.length;i++)assert(values[i][0]>values[i-1][0]);
  console.log(name,values.length,values[0],values.at(-1));
  catalog[name]=values.flat();
}
writeFileSync('data/extra-strait.json',JSON.stringify(catalog)+'\n');
