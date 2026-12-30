// Low-speed drive readouts. Thrust is the signed fraction of THIS propeller's
// rated thrust along its axis, before resolving pod or helm angles. It follows
// the same lagged motor and signed-square curve as dockingStep, never the order.
export function shaftReadout(boat,key){
  const d=boat.docking,cpp=d.pitch==='CPP',locked=!!boat[key+'Locked'];
  const actual=locked?0:d.actual[key];
  const rated=key==='pod'?d.podRpm:d.rpm;
  // Use the flow model if it supplies RPM. Simpler CPP fits are estimated
  // constant-speed drives. A reverse CPP order does not reverse shaft RPM.
  const rpm=locked?0:cpp?(boat[key+'RPM']??rated):rated*actual;
  return {order:d.order[key],pitch:cpp?actual:null,rpm,thrust:actual*Math.abs(actual),locked};
}
