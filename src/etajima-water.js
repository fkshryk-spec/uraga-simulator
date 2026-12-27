// Simulation tracks between ports, not surveyed ferry tracks or a depth chart.
// Port pairs: https://www.city.etajima.hiroshima.jp/cms/s/articles/show/937
// Placement follows the bundled western coastline. Ends are offshore.
import {project,unproject} from './coordinates.js';
import {inside} from './zones.js';
import {ujina,koyo} from './etajima.js';

const bay=[
  [132.419,34.291],[132.423,34.274],[132.427,34.261],
  [132.4296,34.254],[132.4302,34.250],[132.4315,34.2464],
  [132.4355,34.2424],[132.442,34.239],[132.451,34.2375],
  [132.461,34.237],[132.467,34.2345],[132.471,34.229],
  [132.473,34.223],[132.4734,34.219]
];
// Ferry traffic uses the central line. Keep the player's approach to its
// starboard side, narrowing the offset near the landings.
function ferryLeg(points){
  const track=points.map(p=>project(...p));
  return track.map(({x,z},i)=>{
    const a=track[Math.max(i-1,0)],b=track[Math.min(i+1,track.length-1)];
    const dx=b.x-a.x,dz=b.z-a.z;
    // The Ujina breakwater narrows the southbound opening.
    const offset=Math.min(points[i][1]>34.335?62:98,48+Math.min(i,track.length-1-i)*25)/Math.hypot(dx,dz);
    const pos=unproject({x:x-dz*offset,z:z+dx*offset});
    return [pos.lon,pos.lat];
  });
}
const reverse=arr=>arr.slice().reverse();
// Clear the landing with the stern of the longest playable hull still afloat.
const cross=[[132.47328,34.28955],...ujina.slice(3)];
const kure=koyo.slice(0,-1);
export const etajimaRoutes={
  etajimaIn:{name:'広島湾 → 江田島湾奥',en:'Hiroshima Bay to inner Etajima Bay',points:bay},
  etajimaOut:{name:'江田島湾奥 → 広島湾',en:'Inner Etajima Bay to Hiroshima Bay',points:reverse(bay)},
  kirikushiUjina:{name:'江田島・切串 → 宇品',en:'Kirikushi to Ujina',points:ferryLeg(cross)},
  ujinaKirikushi:{name:'宇品 → 江田島・切串',en:'Ujina to Kirikushi',points:ferryLeg(reverse(cross))},
  koyoKure:{name:'江田島・小用 → 呉',en:'Koyo to Kure',points:ferryLeg(kure)},
  kureKoyo:{name:'呉 → 江田島・小用',en:'Kure to Koyo',points:ferryLeg(reverse(kure))}
};

// Continuous depth-assist area up to the actual coastline. The polygon's
// dry sections are masked out by isDry() and by the chart land fill.
export const etajimaBoundary=[
  [132.408,34.300],[132.436,34.298],[132.451,34.269],[132.465,34.280],
  [132.463,34.297],[132.446,34.310],[132.447,34.354],[132.462,34.353],
  [132.463,34.313],[132.477,34.306],[132.516,34.296],[132.508,34.281],
  [132.514,34.265],[132.517,34.254],[132.520,34.248],
  [132.522,34.243],[132.540,34.244],[132.563,34.247],[132.561,34.229],
  [132.531,34.230],[132.509,34.232],[132.499,34.236],[132.489,34.223],
  [132.480,34.209],[132.454,34.209],[132.423,34.226],[132.414,34.249]
].map(p=>project(...p));
export function inEtajimaWater(x,z){
  return inside({x,z},etajimaBoundary);
}
