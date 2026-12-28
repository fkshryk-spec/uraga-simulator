// Estimated offshore simulation waypoints [longitude, latitude]. Section
// limits and the Uraga/Nakanose axes are kept separately in zones.js.
// Port endpoints stop short of breakwaters. No actual berth or clearance.
// https://www.kaiho.mlit.go.jp/03kanku/yokosuka/04_info/Tokewan_kouhou/tokewan_kouhou.pdf#page=2
// Tokyo West: the outer leg runs between points 2–3 and 5–6 of
// 港則法施行規則 別表第二 (see bay-rules.js). For meeting traffic use
// exercise lines one quarter of the width in from each starboard edge.
// The offsets and 35.565° endpoints are estimates, not charted tracks.
const nodes={
  ocean:[139.727,35.037],split:[139.743,35.3028],join:[139.7301,35.3172],
  north:[139.778,35.418],inner:[139.84,35.45],south:[139.700,35.410],
  westN:[139.715,35.378],westS:[139.699,35.372],out:[139.709,35.3296],
  yokosuka:[139.6805,35.3077],yokohama:[139.7035,35.439],
  kawasaki:[139.785,35.478],tokyo:[139.823086,35.565],
  chiba:[139.982,35.55],anesaki:[139.934,35.493],funabashi:[139.938,35.615],
  kisarazu:[139.866,35.402],nakaanchor:[139.750,35.422],
  tokyoS:[139.816907,35.565],tateyama:[139.809,35.005],
  eastS:[139.833,35.433],goi:[139.951,35.498],
  negishi:[139.679,35.393],kurihama:[139.729,35.2125]
};
function lane(id,from,to,name,points=[],route){
  return {id,from,to,name,points:[nodes[from],...points,nodes[to]],route};
}
export const tokyoLanes=[
  lane('uragaN','ocean','split','浦賀水道北航',[[139.746,35.097],[139.781,35.212],[139.7808,35.255],[139.766,35.274]],'uraga'),
  lane('northGate','split','join','北口',[],'uraga'),
  lane('yos','split','yokosuka','235°線以北・横須賀沖',[[139.736,35.3094],[139.723,35.3045],[139.708,35.302]]),
  lane('nakanose','join','north','中ノ瀬北航',[[139.731,35.321],[139.745,35.3468],[139.7734,35.4074]],'nakanose'),
  lane('westN','join','westN','中ノ瀬西方北航',[[139.7176,35.332],[139.7165,35.351]]),
  lane('yok','westN','yokohama','横浜沖',[[139.718,35.410],[139.718,35.426]]),
  lane('ngi','westN','negishi','根岸沖',[[139.713,35.39]]),
  lane('fromNegishi','negishi','kawasaki','根岸沖・川崎方面',[[139.706,35.387],[139.731,35.402],[139.754,35.444]]),
  lane('nnx','westN','nakaanchor','中ノ瀬周辺',[[139.719,35.402]]),
  lane('kw','north','kawasaki','川崎沖',[[139.784,35.442]]),
  lane('ty','north','tokyo','東京沖',[[139.842,35.464],[139.8692,35.491],[139.867,35.539],[139.8525,35.5475],[139.841878,35.553484]]),
  lane('kz','north','kisarazu','木更津沖',[[139.808,35.417],[139.844,35.408]]),
  lane('inner','north','inner','湾奥へ'),
  lane('chb','inner','chiba','千葉沖',[[139.890,35.493],[139.929,35.541]]),
  lane('goi','inner','goi','五井沖',[[139.891,35.486]]),
  lane('ane','inner','anesaki','姉崎沖',[[139.894,35.484]]),
  lane('fnb','inner','funabashi','葛南沖',[[139.89,35.50],[139.914,35.567]]),
  lane('westS','south','westS','中ノ瀬西方南航'),
  lane('yokOut','yokohama','south','横浜沖南航'),
  lane('ngiOut','negishi','westS','根岸沖南航',[[139.691,35.386]]),
  lane('kwOut','kawasaki','south','川崎沖南航',[[139.754,35.445]]),
  lane('tyOut','tokyoS','south','東京沖南航',[[139.839677,35.551066],[139.835,35.530],[139.821,35.514],[139.777,35.456]]),
  lane('eastOut','eastS','south','湾央を西航',[[139.778,35.430],[139.737,35.426]]),
  lane('chbOut','chiba','eastS','千葉沖南航',[[139.935,35.532],[139.883,35.491]]),
  lane('goiOut','goi','eastS','五井沖出航',[[139.89,35.489],[139.855,35.468]]),
  lane('aneOut','anesaki','eastS','姉崎沖出航',[[139.889,35.485],[139.857,35.465]]),
  lane('fnbOut','funabashi','eastS','葛南沖南航',[[139.903,35.57],[139.874,35.5]]),
  lane('kzOut','kisarazu','eastS','木更津沖出航',[[139.834,35.416]]),
  lane('out','westS','out','浦賀北口へ',[[139.701,35.345]]),
  lane('yosOut','yokosuka','out','横須賀沖・浦賀北口へ',[[139.695,35.327],[139.7,35.332],[139.705,35.3325]]),
  lane('uragaS','out','ocean','浦賀水道南航・E線',[[139.743,35.289],[139.7717,35.254],[139.772,35.212],[139.736,35.098]],'uraga'),
  lane('tate','ocean','tateyama','館山方面',[[139.77,35.015]]),
  lane('kurihama','ocean','kurihama','久里浜沖',[[139.744,35.098],[139.749,35.159],[139.742,35.190]]),
  lane('kuriOut','kurihama','ocean','久里浜沖南航',[[139.737,35.186],[139.743,35.155],[139.735,35.096]]),
  lane('tateOut','tateyama','ocean','館山沖西航',[[139.772,35.019]])
];
