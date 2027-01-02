// Shared local frame of assets/ogata/ogata.glb. Its X axis follows
// the apron and positive Z points towards the harbour.
export const ogataCentre=[132.2244394,34.2364371];
export const ogataAxis=Math.atan2(27,290);

// These bounds are only for spawning. Keep the floating pier and the
// skiffs clear as well as the holiday ferry just before she appears.
// Do not add the ferry or the skiffs to the terrain or collision chart.
export function ogataFootprints(project){
  const {x,z}=project(...ogataCentre),c=Math.cos(ogataAxis),s=Math.sin(ogataAxis);
  const corner=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  return [[-10,-1,10,76],[-86,0,-20,11],[37,2,49,97],[-105,80,-65,101]]
    .map(([x1,z1,x2,z2])=>[corner(x1,z1),corner(x2,z1),corner(x2,z2),corner(x1,z2)]);
}
