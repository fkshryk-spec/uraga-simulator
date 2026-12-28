// Original exterior study, in metres. Bow faces −Z. Published dimensions
// 161 × 21, depth 12, draft 6.2. All stations, outlines and heights above
// the waterline are visual estimates. Fittings are static scenery only.
export function escort161({box,loft,hull,tri,quad,tube}){
  const sides=[-1,1], tau=2*Math.PI;
  const plate=0x828d95, paint=0x97a2aa, edge=0xb6c0c6, steel=0x6d7a84;
  const deck=0x525e69, inset=0x37434d, glass=0x182f3f, charcoal=0x212a32;
  const chalk=0xe1e3dc, light=0xd0d3cc, orange=0xd25b36;
  const rod=(a,b,r=.048,c=steel,n=4)=>tube(c,a,b,r,n);
  const drum=(x,y,z,r,h,c=paint,n=10)=>tube(c,[x,y,z],[x,y+h,z],r,n);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function rail(a,b,n,h=.93){
    const at=(u,v)=>{const p=mix(a,b,u);p[1]+=v*h;return p;};
    for(const k of [.47,1])rod(at(0,k),at(1,k),.029,edge);
    for(let i=0;i<=n;i++)rod(at(i/n,0),at(i/n,1),.038,paint);
  }
  function ring(c,point,n=24){
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n;
      quad(c,point(a,0),point(b,0),point(b,1),point(a,1));
    }
  }
  function dome(x,y,z,r,h,c=chalk){
    drum(x,y,z,r*1.07,.16,steel);
    drum(x,y+.15,z,r,h-r-.14,c,16);
    const p=(a,t)=>[x+r*Math.cos(a)*Math.cos(t),y+h-r+r*Math.sin(t),z+r*Math.sin(a)*Math.cos(t)];
    for(let k=0;k<4;k++)ring(c,(a,j)=>p(a,(k+j)*Math.PI/10),16);
    for(let i=0;i<16;i++)tri(c,p(i*tau/16,.4*Math.PI),p((i+1)*tau/16,.4*Math.PI),[x,y+h,z]);
  }
  // Perforated insets sit on canted deckhouse walls.
  function vents(x,y,z,w,h,d=.085){
    const p=(u,v,k)=>[x+Math.sign(x)*(k-v*d),y+v,z+u];
    const strip=(c,v,b,k)=>quad(c,p(-w/2,v,k),p(w/2,v,k),p(w/2,b,k),p(-w/2,b,k));
    strip(inset,-h/2,h/2,.025);
    const count=Math.ceil(h/.29);
    for(let i=0;i<count;i++){
      const v=h*((i+.15)/count-.5);
      strip(steel,v,v+h*.46/count,.06);
    }
  }

  // The keel and boot top follow the same waterline stations as the flare.
  // Depth is measured amidships, independently of the raised forecastle.
  const stations=[
    [-80.5,.08,10.65,9.6],[-78.7,.99,10.38,8.7],[-75.5,2.51,9.9,7.5],
    [-71.4,4.28,9.34,6.01],[-66.3,6.04,8.82,4.3],[-60.2,7.54,8.29,3.06],
    [-53,8.61,7.72,1.74],[-45,9.45,7.13,.96],[-38,9.96,6.76,.48],
    [-29,10.34,6.27,.21],[-19,10.5,5.95],[-5,10.5,5.8],
    [12,10.5,5.8],[26,10.46,5.8],[37,10.26,5.8],[49,10.03,5.8],
    [58,9.8,5.8,-.23],[70,9.46,5.8,-.81],[78.4,9.13,5.8,-1.76],[80.5,8.61,5.8,-2.3]
  ];
  hull(stations,[[0,.876],[.058,.9,charcoal],[.35,.947,0x79858d],
    [.74,.99,plate],[.945,1,plate],[.982,1,steel],[1,.999,plate]],deck);
  const belly=([z,w,,r=0],t,s)=>[s*w*[.876,.821,.627,.35][t],
    -[0,1.8,4.92,6.2][t]*Math.min(1,w/6.8,(84-z)/12),z+r*(1+.18*t)];
  for(const side of sides){
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i],P=k=>belly(a,k,side),Q=k=>belly(b,k,side);
      for(let k=0;k<3;k++)quad(k?0x653e39:0x733d36,P(k),Q(k),Q(k+1),P(k+1));
      if(side>0)quad(0x472e2b,P(3),Q(3),belly(b,3,-1),belly(a,3,-1));
      const near=([z,w,h])=>[side*(w-.07),h,Math.max(-80.42,Math.min(80.42,z))];
      const p=near(a),q=near(b);
      const lip=([x,y,z])=>[x-side*.33,y+.04,z];
      if(i>1)quad(steel,p,lip(p),lip(q),q);
      if(a[0]<49)rail(p,q,Math.ceil((b[0]-a[0])/2.35));
      else {
        const up=([x,y,z])=>[x+side*.48,y+.49,z];
        rod(up(p),up(q),.057,paint);
        rod(p,q,.06,steel);
        const count=Math.ceil((b[0]-a[0])/1.23);
        for(let j=0;j<=count;j++){
          const pt=mix(p,q,j/count);
          rod(pt,up(pt),.037,plate);
        }
      }
    }
  }
  for(const a of [stations[0],stations.at(-1)])for(let k=0;k<3;k++)
    quad(0x643936,belly(a,k,1),belly(a,k,-1),belly(a,k+1,-1),belly(a,k+1,1));

  // Windlass, chain leads, mooring bits and forward deck fittings.
  drum(0,10.38,-79.34,.062,3.13,paint,6);
  for(const s of sides){
    for(const [z,x,h] of [[-71,2.83,9.33],[-63,5.2,8.6],[-50,7.83,7.58],[-36,8.77,6.68],
      [-8,9.23,5.84],[17,9.19,5.8],[39,8.95,5.8],[47,8.8,5.8]]){
      box(inset,s*x,h+.035,z,.81,.16,1.71);
      for(const k of [-.41,.41]){
        drum(s*x,h+.08,z+k,.189,.5,steel);
        drum(s*x,h+.56,z+k,.251,.1,edge);
      }
    }
    rod([s*1.12,9.93,-74.1],[s*1.87,8.87,-66.7],.115,charcoal,6);
    drum(s*1.1,9.67,-74.2,.48,.21,paint);
    drum(s*1.1,9.86,-74.2,.34,.08,charcoal);
    box(steel,s*1.85,9,-66.3,2.08,.48,2.65);
    drum(s*1.85,9.12,-66.4,.77,.83,paint,12);
    drum(s*1.85,9.91,-66.4,.88,.12,edge,12);
    drum(s*1.85,10.01,-66.4,.47,.06,deck);
    for(const [z,x,y] of [[-61,6.28,8.32],[-54,7.71,7.8],[-41,8.82,6.94]])
      loft(s*x,[[y-.11,z,.69,1.8,.07,steel],[y+.45,z,.59,1.7,.07,paint]]);
  }
  drum(0,7.45,-54.8,3.58,.71,steel,24);
  drum(0,8.09,-54.8,3.15,.51,plate,24);
  loft(0,[[8.53,-54.8,6,6.5,1.21,steel],[11.12,-54.8,5.99,6.43,1.2,paint],
    [13.35,-54.28,5.31,5.13,1.1,paint],[13.74,-54.15,4.64,4.62,.94,edge]]);
  box(steel,0,13.9,-53.6,1.32,.38,1.12);
  rod([0,11.11,-57.39],[0,11.45,-59.11],.45,steel,12);
  rod([0,11.45,-59.11],[0,12.53,-64.63],.158,paint,10);
  rod([0,12.47,-64.31],[0,12.55,-64.71],.174,steel,10);
  for(const s of sides){
    box(steel,s*1.35,10.63,-51.53,1.01,1.85,.13);
    box(paint,s*1.35,10.63,-51.45,.86,1.69,.07);
  }
  function hatchBank(z,y,w,l,n,m){
    loft(0,[[y-1.58,z,w+.49,l+.42,.41,plate],[y-.1,z,w,l,.24,paint],[y,z,w,l,.22,inset]]);
    const dx=(w-.64)/n,dz=(l-.44)/m;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++)
      box((i+j)%2?0xa2adb3:0xabb4ba,(i+.5-n/2)*dx,y+.035,z+(j+.5-m/2)*dz,dx-.092,.11,dz-.087);
  }
  hatchBank(-44.2,8.22,8.09,8.25,4,8);
  loft(0,[[6.33,-36,9.32,8,.66,plate],[10.5,-35.6,8.53,7.62,.48,paint],
    [10.67,-35.6,8.64,7.72,.48,deck]]);
  function fairing(z,y,d){
    drum(0,y,z,1.23,.36,steel);
    drum(0,y+.35,z,.74,1.77,paint);
    box(inset,0,y+1.52,z,1.06,1.01,1.83);
    for(const s of sides)box(plate,s*.64,y+1.57,z,.24,1.61,1.59);
    dome(0,y+2.21,z,.65,2.14);
    rod([0,y+1.49,z],[0,y+1.63,z+d*2.49],.123,inset,6);
  }
  fairing(-36.7,10.68,-1);

  // Each bank sits flush with a bevel, including its vertical rake. The
  // recessed dark gasket and the thin bright rim follow the same plane.
  function facets(z,dir,y,w,l,b,h){
    const top=1.13;
    loft(0,[[y,z,w,l,b,plate],[y+h,z,w-top*2,l-top*2,b,paint],
      [y+h+.18,z,w-top*2+.21,l-top*2+.21,b,steel]]);
    for(const s of sides){
      const p=(u,v,k)=>{
        const taper=top*(.5+v/h);
        return [s*(w/2-b/2-taper+(u+k)*Math.SQRT1_2),y+h/2+v,
          z+dir*(l/2-b/2-taper+(k-u)*Math.SQRT1_2)];
      };
      for(const [r,c,bias] of [[2.29,steel,.045],[2.15,edge,.09],[2.03,0x707d87,.13],
        [1.94,0xbfc6c7,.17],[1.83,0xabb5ba,.2]]){
        const corner=a=>p(r*Math.cos(a),r*Math.sin(a),bias);
        for(let i=0;i<8;i++)tri(c,p(0,0,bias),corner((i+.5)*tau/8),corner((i+1.5)*tau/8));
      }
    }
  }
  loft(0,[[5.69,-19.1,18.85,29.2,5.44,plate],[10.26,-19.1,18.26,28.62,5.44,paint],
    [10.46,-19.1,18.34,28.74,5.44,steel]]);
  facets(-19.1,-1,10.45,18.21,28.52,5.44,6.69);
  // Bridge with angled return windows, sills and exposed wing stations.
  loft(0,[[17.29,-26.78,15.98,11.52,2.37,steel],[18.34,-26.78,15.72,11.29,2.38,paint],
    [18.5,-26.78,15.9,11.38,2.38,steel],[19.66,-26.91,16.32,11.62,2.43,glass],
    [20.02,-26.94,16.61,11.89,2.45,paint],[20.18,-26.94,16.75,11.94,2.5,deck]]);
  for(let i=-5;i<=5;i++){
    rod([1.11*i,18.42,-32.49],[1.144*i,19.76,-32.81],.082,paint);
    if(i%2===0)rod([1.11*i+.16,18.49,-32.54],[1.139*i+.59,19.34,-32.76],.026,steel);
  }
  rail([-5.78,20.15,-32.87],[5.78,20.15,-32.87],8);
  for(const s of sides){
    for(let j=1;j<=3;j++){
      const t=j/3;
      rod([s*(5.59+t*2.38),18.43,-32.5+t*2.38],[s*(5.77+t*2.45),19.73,-32.82+t*2.45],.083,edge);
    }
    for(let i=0;i<=5;i++)rod([s*7.98,18.41,-29.97+1.31*i],[s*8.19,19.73,-30.14+1.31*i],.086,paint);
    rail([s*5.78,20.15,-32.87],[s*8.31,20.15,-30.36],2);
    rail([s*8.31,20.15,-30.36],[s*8.31,20.15,-23.69],4);
    box(steel,s*8.42,17.26,-26.16,3.47,.29,6.94);
    box(plate,s*9.98,17.92,-26.16,.25,1.11,6.75);
    box(paint,s*8.93,17.92,-29.49,2.24,1.1,.26);
    box(inset,s*10.11,18.24,-28.74,.17,.57,1.49);
    box(s>0?0x269467:0xb63b39,s*10.21,18.24,-28.74,.09,.24,1.05);
    for(const z of [-28,-25,-23])rod([s*7.85,15.28,z],[s*9.91,17.29,z],.133,steel);
    for(const z of [-24,-18,-12])vents(s*9.33,8.65,z,2.37,1.41,.059);
    for(const z of [-21,-15])vents(s*8.76,12.77,z,2.56,1.44,.169);
    box(steel,s*8.55,11.02,-17.55,2.72,.22,13.29);
    rail([s*9.83,11.12,-24.14],[s*9.83,11.12,-10.96],7);
    for(const z of [-21.4,-18.64,-15.88,-13.12]){
      rod([s*8.91,9.37,z],[s*9.81,11.04,z],.085,steel);
      drum(s*9.18,11.16,z,.31,.67,paint);
    }
  }
  drum(0,20.18,-28.8,.61,1.69,plate);
  rod([0,21.9,-28.2],[0,22.18,-29.36],1.18,steel,16);
  rod([0,22.18,-29.36],[0,22.2,-29.52],1.06,light,16);

  // Open tapered tower, with alternating braces, platforms and yards.
  const leg=(s,d,i)=>[s*(3.73-.299*i),17.29+2.386*i,-15.83+.155*i+d*(4.01-.311*i)];
  for(const s of sides)for(const d of sides){
    rod(leg(s,d,0),leg(s,d,10),.214,plate,6);
    for(let i=0;i<10;i++){
      const a=leg(s,d,i);
      if(s>0)rod(a,leg(-s,d,i),.102,steel);
      if(d>0)rod(a,leg(s,-d,i),.102,steel);
      if((i%2?1:-1)===s)rod(a,leg(-s,d,i+1),.109,plate);
      if((i%2?1:-1)===d)rod(a,leg(s,-d,i+1),.109,plate);
    }
  }
  rod([0,17.2,-15.86],[0,41.19,-14.28],.36,inset,8);
  for(const [y,z,w,l] of [[22.03,-15.5,13.8,3.24],[23.81,-20.41,6.24,6.48],
    [30.51,-18.53,4.53,4.78],[36.19,-14.58,9.36,2.43],[40.98,-14.33,4.35,2.67]]){
    box(steel,0,y,z,w,.22,l);
    for(const s of sides){
      rod([s*1.16,y-2.6,-15.7],[s*w*.43,y,z-l*.42],.101,plate);
      rail([s*w/2,y,z-l*.5],[s*w/2,y,z+l*.5],2,.81);
    }
    rail([-w*.5,y,z-l*.5],[w*.5,y,z-l*.5],Math.ceil(w/2),.81);
  }
  for(const [y,z,w] of [[26.95,-15.18,16.44],[32.61,-14.84,14.31],[38.76,-14.42,9.18]]){
    box(plate,0,y,z,w,.19,.59);
    for(const s of sides){
      rod([s*w*.46,y,z],[s*1.7,y-2.38,z],.1,steel);
      for(let i=0;i<4;i++){
        const x=s*(w*.474-.84*i);
        drum(x,y,z,.061,1.42-i*.19,plate,4);
        drum(x,y+1.27-i*.19,z,.114,.18,light,6);
      }
      if(y<33)rod([s*w*.46,y,z],[s*7.71,17.29,-20.18],.017,inset);
    }
  }
  drum(0,23.9,-22.03,.79,1.42,plate);
  loft(0,[[25.22,-22.13,3.86,1.63,.27,steel],[25.61,-22.09,4.77,1.7,.3,plate],
    [27.41,-21.91,4.77,1.67,.29,plate],[27.86,-21.86,4.09,1.53,.27,steel]]);
  box(inset,0,26.58,-22.89,4.11,1.81,.24);
  dome(0,30.62,-19.66,.94,2.35);
  for(const s of sides){
    dome(s*5.77,22.14,-15.61,.86,1.67);
    box(plate,s*3.75,36.86,-14.59,1.42,1.23,1.55);
    drum(s*1.31,41.06,-14.33,.45,1.2,light);
  }
  drum(0,41.07,-14.26,.148,7.4,plate);
  for(let i=0;i<4;i++){
    drum(0,42.23+1.31*i,-14.26,.39,.17,steel);
    box(chalk,0,42.65+1.31*i,-14.5,.29,.41,.32);
  }
  drum(0,48.43,-14.26,.48,.17,charcoal,12);

  // The two separate uptakes have louvred shoulders and recessed caps.
  for(const z of [-.65,20.8]){
    loft(0,[[5.78,z,13.42,11.49,1.43,plate],[11.95,z+.3,12.03,10.66,1.27,paint],
      [12.11,z+.31,12.14,10.81,1.31,steel],[17.8,z+.88,10.24,9.47,1.17,paint],
      [19.63,z+1.08,9.49,8.88,1.09,0x2a323b]]);
    for(const s of sides){
      for(const dz of [-1.84,1.84]){
        drum(s*2.03,19.54,z+1.1+dz,1.68,.89,inset,14);
        drum(s*2.03,20.4,z+1.1+dz,1.44,.06,charcoal,14);
      }
      for(const dz of [-2.14,2.14]){
        vents(s*6.31,9.51,z+.24+dz,3.41,2.26,.112);
        vents(s*5.67,14.54,z+.67+dz,3.13,2.64,.166);
      }
      box(steel,s*4.23,18.5,z+4.93,.85,.52,1.57);
      rod([s*4.23,18.65,z+5.23],[s*4.62,30.4,z+7.54],.071,steel);
    }
  }
  for(const s of sides){
    // Recessed boat stations, davits, light launches and raft cradles.
    const x=s*7.71;
    for(const z of [-4.47,.86]){
      rod([s*6.13,6,z],[x,11.87,z],.152,paint,6);
      rod([s*8.16,6,z],[x,10.41,z],.094,steel);
      rod([x,11.87,z],[s*9.47,11.87,z],.14,plate);
      rod([s*9.47,11.87,z],[s*8.42,9.38,z],.038,inset);
    }
    loft(s*8.19,[[8.06,-1.78,1.4,6.81,.64,steel],[8.82,-1.78,2.43,8.33,.97,light],
      [9.17,-1.78,2.55,8.47,1.08,plate],[9.33,-1.78,2.56,8.48,1.08,deck]]);
    box(paint,s*8.19,9.88,-2.87,1.42,1.16,1.81);
    box(glass,s*8.19,10.04,-2.88,1.47,.44,1.87);
    for(const z of [6.48,8.22,11.19,12.93,26.84,41.41,43.06,44.71]){
      box(steel,x,6.57,z,1.9,1.59,1.26);
      rod([s*6.95,7.89,z],[s*9.14,7.89,z],.599,light,10);
      for(const i of [7.36,8.56])rod([s*i,7.89,z],[s*(i+.11),7.89,z],.63,steel,10);
    }
    for(const z of [-28,-13,6,26,45]){
      const xx=s*(z>40?9.99:10.36),y=z<-20?7.04:6.58;
      ring(orange,(a,k)=>[xx,y+(.27+.119*k)*Math.cos(a),z+(.27+.119*k)*Math.sin(a)],16);
      for(const d of sides)box(chalk,xx,y+d*.33,z,.06,.129,.141);
    }
  }
  // Short aft deckhouse with no enclosed hangar, followed by a low hatch field.
  loft(0,[[5.76,33.8,17.27,15.7,4.79,plate],[10.48,33.8,16.34,14.99,4.79,paint]]);
  facets(33.8,1,10.45,16.39,15.02,4.79,6.21);
  fairing(34.74,16.83,1);
  for(const s of sides){
    box(steel,s*6.22,16.81,33.55,2.53,.21,4.1);
    dome(s*6.31,16.92,33.73,.87,1.83);
    vents(s*8.4,8.62,34.01,3.29,1.67,.101);
    rod([s*2.3,16.74,30.55],[s*2.7,27.58,31.33],.055,plate);
    rail([s*7.06,16.84,31.46],[s*7.06,16.84,35.11],2);
    rail([s*6.07,7.21,42.2],[s*6.07,7.21,50.46],4);
  }
  hatchBank(46.21,7.26,11.68,8.83,8,8);

  // Flush landing deck, safety borders and approach marks.
  const landing=65.48;
  for(const s of sides){
    box(light,s*7.97,5.832,65.27,.16,.048,28.07);
    for(let i=0;i<10;i++)box(edge,s*8.62,5.856,52.53+i*2.73,.19,.08,.37);
    for(const d of sides){
      box(chalk,s*3.73,5.89,landing+3.73*d,.2,.034,1.81);
      box(chalk,s*3.73,5.89,landing+3.73*d,1.83,.034,.2);
      box(light,s*6.09,5.87,landing+10.83*d,3.89,.042,.19);
    }
    box(steel,s*.49,5.83,57.91,.23,.046,14.67);
    box(inset,s*.49,5.87,57.91,.086,.034,14.67);
  }
  ring(chalk,(a,k)=>[(6.37+k*.245)*Math.cos(a),5.919,landing+(6.37+k*.245)*Math.sin(a)],64);
  box(light,0,5.88,landing,16.06,.041,.23);
  box(chalk,0,5.887,65.56,.224,.047,29.11);
  drum(0,5.885,landing,1.29,.095,inset,24);
  drum(0,5.976,landing,1.19,.024,steel,24);
  for(let i=-3;i<=3;i++)box(inset,0,6.014,landing+i*.269,2.25*Math.sqrt(1-i*i*.059),.019,.087);

  const transom=(x,y)=>[x,y,80.5-2.3*(1-y/5.8)+.047];
  for(const s of sides){
    const x=s*5.24;
    for(const [w,h,y,c,b] of [[2.36,1.16,3.3,steel,.01],[2,.84,3.3,inset,.04]]){
      const p=(u,v)=>{const a=transom(x+u*w,y+v*h);a[2]+=b;return a;};
      quad(c,p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5));
    }
    rod(transom(x-1,3.32),transom(x+1,3.32),.086,plate);
    rod(transom(s*7.19,4.5),transom(s*7.19,4.78),.159,orange,8);
  }
  // Cloth on the stern staff. A low side breeze keeps the transom visible.
  rod([0,5.79,79.84],[0,10.49,79.84],.067,paint);
  const flag=(u,v)=>[-1.67*u,10.31-v*1.2-.2*u,79.84+.67*u+.15*u*Math.sin(8*u+.8*v)];
  for(let i=0;i<48;i++)for(let j=0;j<32;j++){
    const u=i/48,v=j/32,x=u+.5/48-7/18,y=(v+.5/32-.5)/1.5;
    const c=(x*x+y*y<1/36||Math.cos(16*Math.atan2(y,x))>0)?0xb3353a:chalk;
    quad(c,flag(u,v),flag(u+1/48,v),flag(u+1/48,v+1/32),flag(u,v+1/32));
  }
}
