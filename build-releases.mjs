const jstMinute=now=>new Date(now.getTime()+9*3600000).toISOString().slice(0,16);
export const version=at=>'α '+at.slice(5).replace('-','.').replace('T','.').replace(':','');
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

// Only an explicit release changes the clock. Normal builds reproduce the recorded edition.
export function prepareHistory(records,args,now=new Date()){
  if(args.length){
    if(args[0]!=='--release')throw Error('Unknown build option: '+args[0]);
    records=[{at:jstMinute(now),notes:args.slice(1).map(s=>s.trim())},...records];
  }
  if(!records.length||records[0].legacy)throw Error('新版の変更内容を指定してください。');
  for(const [i,{at,notes,legacy}] of records.entries()){
    if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at)||jstMinute(new Date(at+':00+09:00'))!==at)
      throw Error('更新日時は日本時間の YYYY-MM-DDTHH:mm で記録してください。');
    if(i&&(at>=records[i-1].at||(!legacy&&records[i-1].legacy)))
      throw Error('更新履歴は新しい順に並べ、同じ分に複数の版を作らないでください。');
    if(!Array.isArray(notes)||!notes.length||notes.some(s=>typeof s!=='string'||!s.trim()))
      throw Error('変更内容を1件以上指定してください。');
  }
  return records;
}
export function historyPage(template,records){
  const entries=records.map(({at,notes,legacy},i)=>{
    const [ymd,hm]=at.split('T');
    const heading=legacy&&!records[i-1]?.legacy?
      '<h2>版番号導入前の主な変更</h2><p>以下は開発記録に残る日時です。</p>':'';
    const stamp='<time datetime="'+at+':00+09:00">'+ymd.replaceAll('-','.')+'　'+hm+'</time>';
    const badge=legacy?'':'<strong>'+version(at)+'</strong>';
    return heading+'<article><header>'+badge+stamp+'</header><ul>'+
      notes.map(s=>'<li>'+escapeText(s)+'</li>').join('')+'</ul></article>';
  });
  return template.replace('<!-- HISTORY -->',()=>entries.join('\n'));
}
