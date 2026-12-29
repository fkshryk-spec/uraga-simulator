// Four illustrative Japanese coasters, in metres. The hold geometry,
// colours, working equipment and light positions are model estimates.
// Single-hold steel coaster reference: JMU Technical Review Vol. 6, b3.
// See the 499 GT source ledger for the differences between the examples.
export const coasterLayouts={
  coastal499:{length:75,beam:12,deck:2.15,bridge:20.9,eye:11.4,fore:12.8,draft:4.2,side:0x16565e,top:0x496c68,stack:0xb85436},
  box499:{length:77.5,beam:12.5,deck:2.35,bridge:21.65,eye:14,fore:14.4,draft:3.8,side:0x213d66,top:0x766051,stack:0x397a86},
  oil499:{length:63,beam:10,deck:1.83,bridge:17.2,eye:10.9,fore:12.1,draft:4.2,side:0xa74230,top:0x347264,stack:0xc7953a},
  cement499:{length:75,beam:12,deck:2.25,bridge:20.9,eye:12.1,fore:13.15,draft:4.2,side:0x697981,top:0x78786f,stack:0x294c58}
};

const cream=0xeee9da,grey=0x97a8ab,ink=0x1d303a,glass=0x193848;
const mint=0x477775,steel=0x66757a,rust=0x823b2c,safety=0xdfa848,orange=0xe26827;
const sides=[-1,1];

export function coaster499(g,type,near){
  const {hull,box,tube,loft}=g;
  const {length:L,beam,deck:d,bridge:b,eye,fore,draft,side,top,stack}=coasterLayouts[type];
  const r=beam/2,F=d+1.58;
  const bow=-L*.423,stern=L*.5;
  const stations=[[-stern,.095,F+.45,2.17],[-.483*L,.29*r,F+.28,1.25],[-.45*L,.55*r,F+.15,.56],
    [-.407*L,.76*r,F,.25],[-.359*L,.913*r,F],[-.357*L,.914*r,d],[-.312*L,r,d],
    [.349*L,r,d],[.407*L,.977*r,d,-.26],[.466*L,.89*r,d,-.84],[stern,.706*r,d,-1.38]];
  hull(stations,[[-draft/d,.55],[.03,.961,rust],[.18,.982,0x222b2d],[.945,1,side],[1,1,ink]],top,-draft);
  const post=(x,y,z,h,w=.09,c=cream)=>box(c,x,y+h/2,z,w,h,w);
  // Raked forecastle and a narrow black rubbing strake.
  for(const s of sides){
    if(near){
      for(let i=1;i<=4;i++){
        const [z0,x0,y0]=stations[i-1],[z1,x1,y1]=stations[i];
        g.quad(side,[s*x0,y0,z0],[s*x1,y1,z1],[s*x1,y1+.69,z1],[s*x0,y0+.69,z0]);
        tube(cream,[s*x0*.988,y0+.69,z0+.055],[s*x1*.988,y1+.69,z1],.05,4);
      }
      box(ink,s*(r-.04),d*.66,0,.08,.17,.62*L);
      for(const z of [bow+1.3,stern-3]){
        const y=z<0?F:d;
        box(steel,s*1.67,y+.12,z,1.71,.24,1.38);
        tube(ink,[s*1.01,y+.62,z],[s*2.31,y+.62,z],.36,8);
        for(const x of [1.13,1.66,2.24])tube(grey,[s*x,y+.62,z],[s*(x+.09),y+.62,z],.46,8);
      }
      for(const z of [-.3*L,-.24*L,-.05*L,.12*L,.255*L,.318*L]){
        const x=s*(r-.57);
        box(ink,x,d+.085,z,.57,.17,1.24);
        for(const dz of [-.35,.35]){
          tube(steel,[x,d+.15,z+dz],[x,d+.58,z+dz],.136,9);
          tube(ink,[x,d+.57,z+dz],[x,d+.625,z+dz],.169,9);
        }
      }
      // Continuous scuppers, walkway edges, nonslip steel and access covers.
      // No decals on coplanar surfaces. These are only on the near hull.
      const rim=s*(r-.106);
      box(ink,rim,d+.035,0,.124,.067,L*.68);
      box(grey,rim,d+.093,0,.109,.057,L*.68);
      box(0xd1ac58,s*(r-.24),d+.011,0,.061,.021,L*.662);
      for(let k=-4;k<=4;k++){
        const z=k*.073*L;
        box(0x36595a,s*(r-.52),d+.016,z,.79,.031,.063);
        box(ink,s*(r-.135),d+.051,z-.68,.135,.09,.282);
      }
      for(const z of [.275*L,.344*L]){
        const x=s*(r-.87);
        box(0x1e4143,x,d+.021,z,.55,.04,.76);
        box(0x4b726e,x,d+.053,z,.5,.044,.69);
        for(const dz of [-.245,.245])box(grey,x,d+.085,z+dz,.13,.037,.045);
      }
      for(const z of [-.325*L,.29*L,.4*L]){
        const x=s*(z>.35*L?r*.94:r*.975);
        box(ink,x,d-.25,z,.24,.51,1.42);
        box(steel,x,d+.05,z,.19,.11,1.46);
      }
      for(const y of [.58,1.02])box(cream,s*(r-.15),d+y,0,.065,.063,L*.62);
      for(let j=-9;j<=9;j++)post(s*(r-.15),d,j*.034*L,1.02,.067);
      tube(cream,[s*1.17,F,bow+.4],[0,fore-1.8,bow],.05,4);
    }
  }
  post(0,F,bow,fore-F,.19);
  box(cream,0,fore-1.84,bow,2.66,.13,.17);
  // Enclosed aft accommodation, forward bridge windows just behind
  // bridgeView, open bridge wings and narrow exterior walking decks.
  const width=beam*.62,back=b+9,base=eye-1.66;
  const floors=type==='box499'?4:3;
  const rise=(base-d)/floors;
  box(cream,0,(base+d)*.5,b+5.65,width,base-d,8.08);
  for(let k=0;k<floors;k++){
    const y=d+k*rise;
    box(mint,0,y+.12,b+5.7,width+1.15,.23,8.8);
    if(!near)continue;
    for(let j=-2;j<=2;j++)box(glass,j*1.13,y+1.47,b+1.57,.64,.76,.12);
    for(let j=-2;j<=2;j++)box(glass,j*1.07,y+1.48,b+9.73,.7,.71,.13);
    for(const s of sides){
      const x=s*width*.5;
      for(const z of [2.67,4.27,6.09,8.35])box(glass,x,y+1.46,b+z,.14,.86,.68);
      box(grey,x,y+1.07,b+7.16,.16,1.96,.91);
      box(cream,x+s*.5,y+1.09,b+5.7,.08,.069,8.28);
      for(let j=0;j<6;j++)post(x+s*.5,y+.15,b+1.64+1.63*j,.94,.065);
    }
  }
  box(mint,0,base,b+2.94,beam-.4,.24,5.36);
  box(cream,0,base+.47,b+.37,beam-.42,.97,.19);
  box(cream,0,base+.56,b+2.99,width+1,1.18,4.58);
  box(glass,0,eye,b+2.92,width+1.15,1.27,4.79);
  box(cream,0,eye+.83,b+2.84,width+1.5,.4,5.06);
  box(mint,0,eye+1.07,b+2.84,width+1.55,.11,5.11);
  if(near){
    for(const s of sides){
      const x=s*(r-.26);
      box(cream,x,base+.5,b+2,.14,1,3.48);
      box(s>0?0x25705c:0xde3826,x,base+1.1,b+2,.19,.24,.76);
      for(let j=0;j<4;j++)post(s*(width/2+.58),eye-.73,b+.54+j*1.54,1.51,.1);
      for(let j=-4;j<=4;j++)post(j*(width+1.12)/8,eye-.7,b+2.92+s*2.402,1.53,.091);
      tube(cream,[x,base-.18,b+1.4],[s*width*.5,base-1.76,b+2.3],.099,5);
      tube(cream,[x,base-.18,b+4.05],[s*width*.5,base-1.76,b+4.65],.099,5);
      post(s*2.9,eye+1,b+3.45,1.45,.14);
      tube(cream,[s*2.9,eye+2.21,b+3.45],[s*2.9,eye+2.8,b+3.45],.37,9);
      // Life rafts and their orange cradles, no painted lettering.
      for(const z of [b+6.8,b+8.28]){
        box(orange,s*(width/2+.63),base-.65,z,.78,.25,1.12);
        tube(cream,[s*(width/2+.62),base-.3,z-.59],[s*(width/2+.62),base-.3,z+.59],.41,8);
      }
    }
  }
  const xStack=type==='oil499'?-1.54:1.67;
  const funnelZ=back-.97;
  loft(xStack,[[base-.22,funnelZ,2.34,3.36,.35,stack],[eye+1.78,funnelZ+.47,1.99,2.97,.32,stack],
                [eye+2.66,funnelZ+.57,1.99,2.96,.31,ink]]);
  post(0,eye+1,b+4,6.4,.22);
  box(cream,0,eye+5.16,b+4,3.94,.17,.21);
  box(cream,0,eye+3.78,b+3.32,3.34,.22,.46);
  if(near){
    for(const s of sides){
      post(xStack+s*.41,eye+2.64,funnelZ+.5,.52,.47,ink);
      tube(cream,[s*1.17,eye+1.1,b+4.78],[0,eye+5.3,b+4],.086,4);
      post(s*1.54,eye+5.22,b+4,1.73,.052);
      post(s*(r*.54),d,stern-1.4,1.02,.11,ink);
      tube(cream,[s*width*.52,d+.1,back+.87],[s*width*.52,base-.15,back+2.75],.063,4);
    }
    box(steel,0,eye+3.57,b+3.66,.39,.51,1.15);
    for(const y of [.52,1.04])box(cream,0,d+y,stern-.32,beam*.69,.08,.078);
    for(let i=-4;i<=4;i++)post(.78*i,d,stern-.32,1.07);
    post(0,d,stern-.32,1.23,.19,grey);
    // Small rigid workboat on the after deck.
    loft(-1.35,[[d+.22,stern-4,1.07,3.37,.28,ink],[d+.93,stern-4,1.67,4.17,.42,orange]]);
    box(steel,-1.35,d+.96,stern-4,1.22,.09,3.6);
  }
  const layout={...coasterLayouts[type],near};
  if(type==='box499')containers(g,layout);
  else if(type==='oil499')piping(g,layout);
  else if(type==='cement499')cement(g,layout);
  else hatches(g,layout);
}

function hatches({box,tube,quad},{deck:y,near}){
  // One long hold with stackable transverse panels and a travelling hatch gantry.
  box(steel,0,y+.79,-3.5,9.12,1.58,43.2);
  box(rust,0,y+1.75,-3.5,9.41,.42,43.42);
  for(let j=0;j<12;j++){
    const z=-23.3+j*3.6;
    box(j%3?0xb56349:0xc47554,0,y+2,z,9.36,.14,3.51);
    if(!near)continue;
    // Raised transverse beams, recessed panel joints, darker channels and
    // lifting eyes instead of a continuous orange plane across the hold.
    const panel=[0xbe684e,0xb56146,0xbc6d52,0xaa563d][j%4];
    for(const dz of [-1.66,-.5,.5,1.66]){
      box(0x864533,0,y+2.098,z+dz,9.24,.115,.136);
      box(0xd8875e,0,y+2.157,z+dz,9.284,.064,.173);
    }
    for(const x of [-3.54,-1.18,1.18,3.54]){
      box(panel,x,y+2.077,z,2.285,.014,3.16);
      box(0x94503b,x-.98,y+2.089,z,.063,.026,3.15);
    }
    for(const s of sides){
      const x=s*4.57;
      quad(grey,[x,y,z],[x+s*.48,y,z],[x+s*.12,y+1.47,z],[x,y+1.47,z]);
      box(ink,s*4.73,y+1.86,z,.13,.21,.37);
      for(const dz of [-1.17,1.17]){
        box(0x683c30,s*3.99,y+2.104,z+dz,.56,.08,.28);
        box(0xe6a578,s*3.99,y+2.149,z+dz,.38,.069,.106);
        box(steel,s*4.55,y+2.104,z+dz,.24,.115,.38);
      }
    }
  }
  for(const s of sides){
    const x=s*4.96;
    box(grey,x,y+.29,-3.5,.16,.44,43.7);
    box(safety,x,y+2.23,16,.42,4.1,.58);
    if(!near)continue;
    box(0x5e3028,s*4.673,y+2.135,-3.5,.129,.182,43.42);
    box(0xe4a25c,s*4.68,y+2.249,-3.5,.136,.052,43.43);
    box(0x2e4549,s*4.89,y+.508,-3.5,.292,.099,43.58);
    for(const dz of [-1.43,1.43]){
      tube(ink,[x-.235,y+.61,16+dz],[x+.235,y+.61,16+dz],.254,10);
      tube(grey,[x-.257,y+.61,16+dz],[x+.257,y+.61,16+dz],.132,8);
    }
    box(ink,x,y+.57,16,.54,.27,3.52);
    tube(safety,[x,y+.73,14.4],[x,y+3.38,16],.13,4);
    tube(safety,[x,y+.73,17.6],[x,y+3.38,16],.13,4);
  }
  box(safety,0,y+4.21,16,10.44,.63,.63);
  if(near){
    box(steel,0,y+4.56,16,2.13,.56,.91);
    for(const s of sides)tube(ink,[s*3.5,y+4,16],[s*3.5,y+2,16],.043,4);
  }
}

function containers({box},{deck:y,near}){
  const palette=[0xd75c40,0x369ba4,0x477fb3,0xe4a03a,0xc45540,0x38957e,0xe2ded1];
  box(ink,0,y+.41,-3,10.36,.82,42.95);
  for(let j=0;j<7;j++){
    const z=-21.6+6.18*j;
    for(let i=0;i<4;i++){
      const n=2+(j>0&&j!==4&&!(j===2&&i===0)?1:0),x=(i-1.5)*2.51;
      if(!near){
        box(palette[(i*2+3*j)%7],x,y+.85+1.277*n,z,2.43,2.55*n,6.02);
        continue;
      }
      for(let k=0;k<n;k++){
        const h=y+2.12+2.56*k,c=palette[(i*2+3*j+2*k+j*k)%7];
        box(c,x,h,z,2.415,2.49,6.03);
        if(i===0||i===3||i===1&&j===2&&k===2){
          const side=x+(i===0||i===1?-1:1)*1.21;
          for(let m=-6;m<=6;m++)box(c,side,h,z+m*.43,.093,2.32,.12);
        }
        if(!j||j===6||k===2){
          const edge=z+(j?3.026:-3.026);
          box(ink,x,h,edge,.049,2.44,.046);
          for(const s of sides)box(grey,x+s*.77,h,edge,.055,2.4,.046);
        }
      }
    }
  }
}

function piping({box,tube},{deck:y,near}){
  const lengths=[32,35,32];
  for(const s of sides){
    for(let j=0;j<5;j++){
      const z=-17+j*6.97,x=s*2.73;
      if(near){
        tube(grey,[x,y,z],[x,y+.34,z],1.19,12);
        tube(mint,[x,y+.34,z],[x,y+.51,z],.97,12);
        tube(cream,[x,y+.51,z],[x,y+.61,z],.44,8);
        box(orange,x,y+.65,z,.72,.12,.13);
        box(steel,s*1.13,y+.74,z,.24,1.41,4);
        for(const h of [1.67,2.1])box(cream,s*1.27,y+h,z,.067,.064,7.02);
        box(cream,s*1.27,y+1.45,z,.06,1.44,.06);
      }else box(grey,x,y+.26,z,2,.52,2);
    }
    for(let j=0;j<3;j++){
      const x=s*(.2+.31*j),z=-3.4;
      if(near){
        tube(j===0?grey:cream,[x,y+.61,z-lengths[j]/2],[x,y+.61,z+lengths[j]/2],.135,7);
        for(let k=0;k<4;k++)tube(steel,[x,y+.61,-14+k*8],[x,y+.61,-13.86+k*8],.2,6);
        tube(cream,[x,y+.61,j-.8],[x,y+1.22,j-.8],.133,6);
        tube(cream,[x,y+1.22,j-.8],[s*4.18,y+1.22,j-.8],.147,7);
        tube(orange,[s*4.17,y+1.22,j-.8],[s*4.3,y+1.22,j-.8],.24,7);
      }
    }
    box(steel,s*3.9,y+.39,.19,.98,.67,3.58);
    box(cream,s*2,y+2.4,-16,.28,4.63,.3);
    box(orange,s*2,y+4.8,-16,.52,.23,.5);
  }
  box(grey,0,y+1.21,-3.48,1.99,.24,35.17);
  // Folded hose handler on the starboard side.
  box(safety,3.27,y+1.68,3,.56,3.42,.59);
  tube(safety,[3.27,y+3.24,3],[3.27,y+4.05,10.74],.25,5);
  if(near){
    tube(ink,[3.27,y+2.41,3],[3.27,y+3.76,8.78],.095,5);
    box(steel,3.27,y+2,10.67,.22,4.03,.22);
    tube(ink,[3.27,y+4,10.74],[3.27,y+2.7,10.74],.059,4);
  }
}

function cement({box,tube,loft},{deck:y,near}){
  // Illustrative enclosed dry-bulk top, inspection hatches, vent housings
  // and covered transfer boom. No real plant or owner's details.
  const sand=0xe2cb95,accent=0xb49962;
  loft(0,[[y,-3.3,9.36,42.73,.74,grey],[y+1.5,-3.3,9.36,42.73,.74,sand],
    [y+2.6,-3.3,6.53,42,.59,sand]]);
  for(const z of [-18.7,-9.9,4,12.63]){
    if(near){
      tube(steel,[0,y+2.59,z],[0,y+2.89,z],1.91,16);
      tube(cream,[0,y+2.89,z],[0,y+3.48,z],1.62,16);
      tube(grey,[0,y+3.47,z],[0,y+3.64,z],1.48,16);
      for(const s of sides){
        box(accent,s*3.86,y+1.34,z,.31,2.61,.41);
        box(steel,s*2.36,y+2.87,z,1.08,1.27,1.11);
        box(grey,s*2.36,y+3.59,z,1.24,.18,1.29);
      }
    }else box(cream,0,y+3,z,3.18,1.06,3.18);
  }
  box(sand,0,y+4.39,-3,4.5,4.86,4.71);
  box(steel,0,y+6.89,-3,4.97,.33,5.03);
  tube(cream,[0,y+6.9,-3],[0,y+8.52,-3],1.23,9);
  box(cream,-2.94,y+5.8,-12.53,1.28,1.21,18.94);
  box(accent,-2.94,y+5.16,-12.53,1.34,.22,19.13);
  box(sand,-2.94,y+4.41,-21.81,1.6,3.63,1.4);
  if(near)for(const s of sides){
    const x=s*2.97;
    box(cream,x,y+3.56,-3,.08,.073,41.2);
    for(let i=-23;i<18;i+=3.4)box(cream,x,y+3,i,.066,1.13,.067);
    tube(steel,[s*.41,y+8.41,-3],[-2.94+s*.45,y+6.38,-19],.048,4);
    for(let i=0;i<3;i++)box(ink,2.25*s,y+4.29+.42*i,-3,.094,.226,2.37);
  }
}
