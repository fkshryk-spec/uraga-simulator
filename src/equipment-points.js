// Sockets live in the frame of the physical feature, never in the ship's
// navigation state. Positive Y is up. The GLB fittings are view-only.
export function fittingAt(owner,name,x,y,z,yaw=0,sx=1,sy=1,sz=1){
  (owner.userData.portFittings??=[]).push({name,x,y,z,yaw,sx,sy,sz});
}

// Local +X follows the bridge deck. Keep access platforms on the outer
// pier faces, out of the opening used for clearance and approach checks.
export function pierLedges(group,x,y,depth,scale=1){
  for(const side of [-1,1])
    fittingAt(group,'PierLedge',x,y,side*depth*.5,side>0?Math.PI:0,scale,scale,scale);
}
