// [east longitude, north latitude]. The user's sketch sets the connections.
// Interpolated demonstration routes only. No bathymetry or berth clearance.
import {westRoutes} from './west-routes.js';
const kii=[[134.93,33.445],[134.901,33.66],[134.90,33.88]];
const eastern=[[134.956,34.063],[134.981,34.202],[134.981,34.271],[134.974,34.307],[134.964,34.352],[135.013,34.425],[135.095,34.493]];
const osaka=[[135.187,34.533],[135.28,34.59],[135.347,34.615]];
const naruto=[[134.838,33.964],[134.777,34.096],[134.697,34.185],[134.672,34.222],[134.652,34.2358],[134.6475,34.247],[134.646,34.261],[134.633,34.283],[134.602,34.328]];
const himeji=[[134.636,34.422],[134.693,34.604],[134.68,34.704],[134.675,34.735]];
const west=[[134.531,34.394],[134.431,34.476],[134.38,34.566],[134.34,34.581],[134.27,34.585],[134.179,34.582]];
const shodo=[[134.497,34.361],[134.375,34.353],[134.291,34.357]];
const route=(name,en,points)=>({name,en,points});
export const awajiRoutes={
  kiiOsaka:route('紀伊水道 → 友ヶ島水道 → 大阪湾','Kii to Osaka Bay via Tomogashima',[...kii,...eastern,...osaka]),
  kiiNaruto:route('紀伊水道 → 鳴門海峡 → 姫路沖','Kii to Himeji via Naruto',[...kii,...naruto,...himeji]),
  naruto:route('鳴門海峡 → 播磨灘 → 小豆島沖','Naruto to Shodoshima via Harima Nada',[...naruto.slice(2),...shodo]),
  harima:route('播磨灘を西へ → 小豆島北方','Across Harima Nada · west',[naruto.at(-1),...west]),
  himeji:route('播磨灘を北へ → 姫路沖','Harima Nada to Himeji',[naruto.at(-1),...himeji]),
  awaji:route('淡路島周回　明石 → 鳴門 → 友ヶ島','Around Awaji · Akashi–Naruto–Kitan',
    [...westRoutes.akashi.points,[134.825,34.547],[134.746,34.441],[134.665,34.342],
      ...[...naruto].reverse(),kii.at(-1),...eastern,westRoutes.akashi.points[0]])
};
