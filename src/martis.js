// Exterior scenery only. No new chart marks, transmissions or radar logic.
// See MARTIS-SCENERY.md. Roof centres use the local Tokyo Bay metre grid.
export const martisSites=[
  {name:'Kannon radar',x:-598,z:-861,range:9000,
    sample:[[0,0],[-17,5],[1,-15],[19,1],[6,8],[-6,15]]},
  {name:'Kitanaka civic',x:-10261.0781,z:-22270.1742,range:10000,
    sample:[[0,0],[58,-8],[18,-57],[-58,8],[-18,57]]}
];
export function martisRoof(x,z){
  // Mask original outlines and the newer PLATEAU roof. Its stored origin
  // differs by 7 m from the centre of the rotated footprint.
  return (x===-604&&z===-874)||(x===-598&&z===-861)||
    (x===-10255&&z===-22268)||(x===-10249&&z===-22267)||
    (x===-10268&&z===-22271);
}
