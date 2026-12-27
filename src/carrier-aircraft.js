// Original, unmarked silhouettes for the static flight deck. All dimensions
// and parking positions are illustrative. Local nose points toward -Z.
const sides=[-1,1],skin=0xaab4ba,top=0xc5cdd0,mid=0x8b999f,dark=0x5a6973,
  rubber=0x1a2024,glass=0x23404f,glint=0x598194,metal=0xd8dad6;

export function parkAircraft(deck){
  // Transform into the carrier buffer at construction time. Nothing added
  // to the scene graph, material count or per-frame update loop.
  function park(model,x,z,angle,y=20){
    const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
    const p=([a,b,d])=>[x+a*c+d*s,y+b,z+d*c-a*s];
    const quad=(color,...v)=>deck.quad(color,...v.map(p));
    const rod=(color,a,b,r,n=4,t=r)=>deck.rod(color,p(a),p(b),r,n,t);
    function loft(color,profiles,offset=0,n=8){
      let prev;
      for(const [d,h,w,r,paint=color] of profiles){
        const ring=Array.from({length:n},(_,i)=>{
          const u=2*Math.PI*i/n;
          return p([offset+w*Math.cos(u),h+r*Math.sin(u),d]);
        });
        if(prev)deck.band(paint,prev,ring);
        else deck.cap(paint,ring);
        prev=ring;
      }
      deck.cap(color,prev);
    }
    function gear(a,d,r,base,h){
      rod(metal,[base,h,d-.2],[a,r,d],.086);
      rod(rubber,[a-.12,r,d],[a+.12,r,d],r,8);
    }
    // Contact shade under the fuselage.
    deck.cap(0x292f34,Array.from({length:10},(_,i)=>p([
      1.88*Math.cos(i*Math.PI/5),.024,6.65*Math.sin(i*Math.PI/5)
    ])));
    model({loft,quad,gear,rod});
  }
  // Two rows ahead of the island and small groups along the edges of
  // the angled deck. Allow for the raised wing tips and the lift surfaces.
  for(const site of [
    [19.6,-103,1],[20.6,-82,1],
    [21,-61,46],[21,-45,46,20.08],[21,-29,46],[21,-13,46,20.08],
    [-35.9,-12,-6],[-34.6,9,-10],[-31.8,30,-12],[-25.5,57,-6],
    [21.4,82,8,20.08],[-20.1,110,-46,20.08],[-18.4,129,-21],[-15,150,-9]
  ])park(jet,...site);
  park(helicopter,21.6,103,18);
  park(helicopter,22.7,123,8);
}

function jet({loft,quad,gear,rod}){
  // Nose cone, raised spine, tandem glazing and twin engine bays.
  loft(mid,[[-9.5,2.03,.04,.06],[-7.2,2.12,.52,.48,top],[-5.3,2.2,.69,.63,skin],
    [-2,2.12,.96,.78,skin],[1.3,2.05,1.69,.84],[4.5,2.1,1.62,.74],[7,2.01,1.37,.59]]);
  loft(glass,[[-6.19,2.59,.18,.09],[-5.12,2.79,.52,.51,glint],[-4.87,2.8,.53,.53,dark],
    [-3.69,2.8,.51,.45],[-2.62,2.73,.36,.21,mid]]);
  gear(0,-4.84,.28,0,1.65);
  for(const s of sides){
    const panel=(paint,...v)=>quad(paint,...v.map(([x,y,z])=>[s*x,y,z]));
    // Leading edge root extension over the dark intake lip.
    panel(skin,[.46,2.28,-5.9],[1.59,2.35,-1.96],[1.99,2.33,.64],[.76,2.58,.91]);
    panel(rubber,[.65,2.26,-2.15],[1.54,2.26,-2.15],[1.38,1.38,-2.44],[.65,1.43,-2.44]);
    panel(mid,[1.54,2.26,-2.15],[1.85,2.17,2.7],[1.46,1.38,2.6],[1.38,1.38,-2.44]);
    // Swept wing, separate flap and upright folded outer panel.
    panel(skin,[1.02,2.41,-1.24],[4.49,2.32,.73],[4.49,2.27,3.58],[1.13,2.42,4.05]);
    panel(mid,[1.13,2.42,4.05],[4.49,2.27,3.58],[4.49,2.2,4.04],[1.12,2.26,4.67]);
    panel(top,[4.49,2.32,.73],[4.72,4.55,2.08],[4.72,4.55,4.07],[4.49,2.2,4.04]);
    panel(mid,[4.49,2.32,.73],[4.72,4.55,2.08],[4.72,4.55,2.36],[4.49,2.31,1.07]);
    rod(dark,[s*4.49,2.31,.74],[s*4.49,2.21,4.12],.091);
    rod(skin,[s*4.72,4.55,1.89],[s*4.72,4.55,4.23],.092);
    // Canted twin fins with a contrasting cap, stabilators and exhausts.
    panel(skin,[1,2.39,3.31],[2.1,5.05,5.58],[2.1,5.05,7.19],[1.04,2.31,6.64]);
    panel(dark,[2.1,5.05,5.58],[2.2,5.35,5.84],[2.2,5.35,7.22],[2.1,5.05,7.19]);
    panel(mid,[1.09,2.19,5.06],[3.43,1.99,7.39],[3.43,1.96,8.67],[1.13,2.14,8.09]);
    loft(rubber,[[6.47,2.04,.78,.7,mid],[7.34,2,.66,.64,dark],[7.94,2,.51,.5,0x3b4449]],s*.74);
    gear(s*1.61,1.74,.38,s*.95,1.77);
  }
}

function helicopter({loft,quad,gear,rod}){
  loft(mid,[[-5.51,1.93,.61,.56],[-4.66,2.12,1.29,1.19,skin],[-3.18,2.18,1.49,1.55],
    [.91,2.2,1.39,1.44],[2.92,2.51,.82,.7],[9.4,2.93,.22,.29,skin]]);
  for(const s of sides){
    quad(glass,[.045*s,2.22,-5.61],[1.14*s,2.22,-4.98],[1.03*s,3.24,-3.91],[.04*s,3.49,-4.3]);
    quad(glint,[1.14*s,2.22,-4.98],[1.53*s,2.22,-3.12],[1.41*s,3.13,-3.04],[1.03*s,3.24,-3.91]);
    for(const z of [-2.84,-1.48,-.12])
      quad(glass,[1.51*s,2,z],[1.5*s,2,z+1.03],[1.38*s,2.93,z+1.03],[1.41*s,2.93,z]);
    loft(dark,[[-2.03,3.38,.38,.29],[.32,3.55,.49,.43,skin],[1.49,3.54,.32,.29,dark]],s*.71,6);
    gear(s*1.65,-2.23,.33,s*.77,1.43);
    quad(mid,[0,2.87,7.61],[s*2.02,2.85,8.09],[s*2.02,2.85,8.73],[0,2.87,8.65]);
  }
  gear(0,5.83,.25,0,2.64);
  quad(skin,[0,2.88,8.72],[0,5.06,9.76],[0,5.06,10.4],[0,2.88,9.5]);
  rod(dark,[0,4.7,9.88],[.43,4.7,9.88],.12);
  for(const s of sides)
    quad(rubber,[.42,3.28,9.91+s*1.42],[.42,3.28,9.71+s*1.42],
      [.42,6.01,9.71-s*1.39],[.42,6.01,9.91-s*1.39]);
  rod(dark,[0,3.49,-1.01],[0,4.73,-1.01],.21,6);
  // Four blades stowed aft with a slight fan and droop.
  for(const s of [-2,-1,1,2]){
    const tip=s*1.24;
    quad(rubber,[0,4.64,-1.4],[s*.35,4.55,-1.08],[tip,3.94,6.79],[tip-Math.sign(s)*.36,3.94,6.79]);
  }
}
