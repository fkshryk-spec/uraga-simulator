import records from '../data/nansei-ports.json' with {type:'json'};

export const NANSEI_HARBOURS=records.map(p=>({
  id:'nansei-'+p.id,name:p.name,en:p.en,lon:p.lon,lat:p.lat,
  point:'試作の岸壁前の海上代表点（推定）',
  sources:[
    [p.name+'｜岸壁の資料',p.source],
    ['港則法施行令・適用港一覧','https://laws.e-gov.go.jp/law/340CO0000000219'],
    ['港則法施行規則・航路と信号','https://laws.e-gov.go.jp/law/323M40000800029/']
  ],
  fields:{
    berth:[p.berth,'一部確認',[1]],
    length:[p.length+' m','確認済み',[1]],
    depth:[p.depth+' m','確認済み',[1]],
    vts:[p.law+'。'+p.caution,'一部確認',[2,3]]
  }
}));
