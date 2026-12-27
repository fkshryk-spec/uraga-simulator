// Low-profile escort. Deck and island stations are visual estimates.
// The origin is amidships on the waterline, with negative Z forward.
export function escort133({box,loft,hull,tri,quad,tube}){
  const grey=0x8b959d,skin=0x808b94,light=0xa4aeb5,steel=0x65737d;
  const shade=0x394851,glass=0x192d3a,black=0x1f2930,white=0xdfe3df;
  const deck=0x525e66,mark=0xc6cdcf,both=[-1,1];
  const rod=(a,b,r=.04,c=light,n=4)=>tube(c,a,b,r,n);
  const post=(x,y,z,h,r,c=light,n=8)=>rod([x,y,z],[x,y+h,z],r,c,n);
  function rail(a,b,n){
    const p=(k,h)=>a.map((q,i)=>q+k*(b[i]-q)+(i===1?h:0));
    for(const h of [.46,.93])rod(p(0,h),p(1,h),.027);
    for(let j=0;j<=n;j++)rod(p(j/n,0),p(j/n,.93),.034);
  }
  const st=[[-66.5,.09,9.28,6.5],[-63.2,1.81,8.91,5.4],[-58,3.72,8.25,3.72],
    [-51,5.45,7.51,2.16],[-44,6.71,6.93,.92],[-34,7.67,6.37,.44],
    [-26,7.98,6.1],[-16,8.15,5.86],[19,8.15,5.49],[35,8.03,5.35],
    [48,7.91,5.35],[59,7.73,5.35],[65,7.6,5.35],[66.375,7.02,5.35]];
  hull(st,[[-.047,.88],[.087,.925,black],
    [.276,.95,0x74818a],[.74,1,skin],[.975,.986,grey],[1,.986,steel]],deck);
  // The bottom follows the design draft independently of the sheer line.
  const lower=([z,x,h,r=0],s,keel)=>keel?[s*x*.6,-4.7,z+1.46*r]:[s*x*.88,-h*.047,z+1.047*r];
  for(let i=1;i<st.length;i++){
    const a=st[i-1],b=st[i];
    for(const s of both)quad(0x673638,lower(a,s,0),lower(a,s,1),lower(b,s,1),lower(b,s,0));
    quad(shade,lower(a,-1,1),lower(a,1,1),lower(b,1,1),lower(b,-1,1));
  }
  for(const a of [st[0],st.at(-1)])quad(0x673638,lower(a,-1,0),lower(a,-1,1),lower(a,1,1),lower(a,1,0));
  // Faceted shoulders continue the hull directly up to the bridge and hangar.
  // Each transverse section gives base, shoulder and roof points on one side.
  const blocks=[
    [-39,6.93,6.37,6.36,7.13,5.96,7.18],[-34,7.5,6.16,6.73,8.49,5.21,10.09],
    [-26,7.85,5.92,6.45,10.87,5.08,12.55],[-20,8.01,5.78,6.68,11.82,5.18,13.18],
    [-8,8.02,5.62,6.83,11.75,5.32,12.55],[6,8.02,5.46,6.81,10.91,5.66,11.85],
    [17,8.02,5.33,6.81,10.83,5.81,12.16],[31.1,7.91,5.24,6.68,10.75,5.67,12.16],
    [34.4,7.88,5.24,6.6,10.68,5.58,11.92]
  ];
  const pt=(b,s,k)=>[s*b[2*k+1],b[2*k+2],b[0]];
  for(let j=1;j<blocks.length;j++){
    const a=blocks[j-1],b=blocks[j];
    for(const s of both)for(const k of [0,1])
      quad(k?light:grey,pt(a,s,k),pt(b,s,k),pt(b,s,k+1),pt(a,s,k+1));
    quad(steel,pt(a,-1,2),pt(a,1,2),pt(b,1,2),pt(b,-1,2));
  }
  for(const b of [blocks[0],blocks.at(-1)])for(const k of [0,1])
    quad(skin,pt(b,-1,k),pt(b,1,k),pt(b,1,k+1),pt(b,-1,k+1));
  for(const s of both){
    for(let i=1;i<st.length;i++){
      const [z,x,y]=st[i-1],[u,w,h]=st[i];
      if(u<=-44)rail([s*.964*x,y,Math.max(-66.46,z)],[s*.964*w,h,u],Math.ceil((u-z)/2.2));
      if(z>=35){
        const a=[s*.95*x,y,z],b=[s*.95*w,h,u];
        rod(a,b,.086,steel);
        rod([s*x,y+.41,z],[s*w,h+.41,u],.043,grey);
        const n=Math.ceil((u-z)/1.7);
        for(let j=0;j<n;j++){
          const t=j/n,k=s*(x+(w-x)*t),q=z+(u-z)*t;
          rod([k*.95,y,q],[k,y+.41,q],.038);
        }
      }
    }
    for(const [x,y,z] of [[2.74,8.27,-58],[4.37,7.51,-51],[5.62,6.96,-44]]){
      box(steel,s*x,y,z,.7,.21,1.44);
      for(const k of [-.31,.31])post(s*x,y,z+k,.56,.153,grey);
    }
    // Flush panels follow the inclined hull faces.
    for(const [z,w] of [[-13,4.8],[-6.7,3.4],[2,8.4],[12,5.2],[23,6.1]]){
      const b=blocks.findIndex(v=>v[0]>z),a=blocks[b-1],d=blocks[b];
      const point=(u,t,bias)=>{
        const q=(u-a[0])/(d[0]-a[0]),v=k=>a[k]+(d[k]-a[k])*q;
        return [s*(v(1)*(1-t)+v(3)*t+bias),v(2)*(1-t)+v(4)*t,u];
      };
      function inset(color,l,h,margin,offset){
        const k=w/2-margin;
        quad(color,point(z-k,l,offset),point(z+k,l,offset),point(z+k,h,offset),point(z-k,h,offset));
      }
      inset(steel,.19,.79,0,.046);
      inset(grey,.22,.76,.12,.077);
      if(z<0)for(let i=0;i<6;i++)inset(shade,.31+i*.067,.34+i*.067,.29,.11);
    }
    for(const z of [42,56,61]){
      const x=s*(z<50?8:7.79);
      box(shade,x,4.16,z,.094,.68,1.47);
      box(black,x+s*.062,4.16,z,.053,.45,1.17);
    }
  }
  // Forward weather deck and low, enclosed turret silhouette.
  post(0,9.22,-66.21,2.03,.054,light);
  post(0,7.03,-47.6,.62,2.44,steel,16);
  loft(0,[[7.58,-47.6,4.74,4.62,.8,skin],[8.55,-47.58,4.89,4.87,.87,grey],
    [10.34,-46.94,3.03,3.09,.57,light],[10.43,-46.94,2.97,3.04,.56,grey]]);
  rod([0,9.02,-49],[0,9.47,-51.6],.29,steel,8);
  rod([0,9.47,-51.6],[0,10.13,-56.62],.119,grey,8);
  // Glazed bridge with swept-back corner windows and a shallow roof visor.
  loft(0,[[10,-19.15,12.49,16.29,2.86,grey],[14.89,-19.06,10.74,13.05,2.04,grey],
    [15.52,-19,11.15,13.44,2.15,light],[15.71,-19,11.24,13.48,2.16,steel],
    [17.08,-19.16,11.8,13.96,2.25,grey],[17.31,-19.16,12.16,14.33,2.33,light],
    [17.44,-19.16,12.1,14.28,2.27,steel]]);
  for(let i=-4;i<=4;i++){
    const x=i*.751;
    quad(glass,[x-.335,15.8,-25.86],[x+.335,15.8,-25.86],
      [x+.341,16.99,-26.21],[x-.341,16.99,-26.21]);
  }
  for(const s of both){
    for(let i=0;i<3;i++){
      const point=(t,h)=>[s*(3.46+2.25*t+.18*h),15.8+h*1.19,-25.88+2.21*t-.31*h];
      const a=i/3+.018,b=(i+1)/3-.018;
      quad(glass,point(a,0),point(b,0),point(b,1),point(a,1));
    }
    for(let i=0;i<6;i++){
      const z=-23.54+i*1.14;
      quad(glass,[s*5.72,15.8,z],[s*5.72,15.8,z+1.03],
        [s*5.98,16.99,z+1.03],[s*5.98,16.99,z]);
    }
    box(grey,s*5.93,15.46,-20.1,1.46,.23,6.28);
    rail([s*6.51,15.57,-23.22],[s*6.51,15.57,-17],3);
    box(steel,s*5.52,14.94,-19.65,.6,.91,3.67);
    for(const z of [-19.81,-17.1])post(s*4.83,17.35,z,2.95,.043);
    post(s*4,17.42,-22.75,.36,.56,skin);
    post(s*4,17.78,-22.75,.81,.47,white,12);
  }
  // Integrated pyramidal mast with continuous inclined faces and crown.
  loft(0,[[12.17,-12.77,9.6,10.2,1.96,grey],[17.59,-13.18,7.82,8.51,1.62,grey],
    [20.63,-13.39,6.59,7.05,1.43,light],[22.84,-13.4,5.17,5.58,1.08,skin],
    [23.36,-13.4,4.69,5.04,.99,steel],[23.56,-13.4,5.76,5.65,1.23,grey],
    [24.1,-13.4,5.7,5.59,1.23,shade],[24.37,-13.4,4.1,4.23,.94,light],
    [25.71,-13.4,2.47,2.6,.65,grey]]);
  for(const s of both){
    quad(steel,[s*3.89,17.96,-15.18],[s*3.89,17.96,-11.31],
      [s*3.35,20.28,-11.6],[s*3.35,20.28,-15.02]);
    box(grey,s*3.46,23.58,-13.4,2.48,.25,1.19);
    rod([s*2.53,21.86,-13.4],[s*4.52,23.56,-13.4],.083,skin);
    post(s*4.42,23.68,-13.4,.84,.23,white);
  }
  post(0,25.59,-13.4,4.76,.71,black,12);
  for(let k=0;k<5;k++)post(0,25.92+.91*k,-13.4,.14,.77,shade,12);
  post(0,30.3,-13.4,1.03,.53,steel);
  post(0,31.32,-13.4,1.18,.083,light);
  loft(0,[[11.52,.43,10.89,11.74,1.6,grey],[14.6,1.21,8.29,9.48,1.49,grey],
    [16.66,1.8,6.17,7.23,1.17,skin],[17.14,2,6.08,7.05,1.1,shade]]);
  for(const s of both){
    post(s*1.39,17.1,2.06,.27,1.12,black,12);
    box(shade,s*4.72,13.34,.7,.24,1.74,5.54);
    for(let k=0;k<5;k++)box(steel,s*4.86,12.6+k*.34,.7,.12,.125,5.49);
    post(s*4.12,12.14,19,2.51,.41,grey);
    post(s*4.12,14.61,19,1.27,.71,white,12);
    post(s*5.37,12,29,4.27,.05);
  }
  // Recessed hangar door and approach lights.
  box(shade,0,8.19,34.47,9.31,5.76,.15);
  box(skin,0,8.12,34.57,8.84,5.46,.09);
  for(let i=0;i<13;i++)box(steel,0,5.65+.407*i,34.65,8.83,.057,.048);
  for(const s of both){
    box(shade,s*5.56,6.32,34.57,1.14,2.02,.28);
    box(light,s*5.56,6.31,34.74,1,1.82,.14);
    box(glass,s*5.48,10.13,34.55,1.52,.76,.23);
  }
  for(let i=-3;i<=3;i++)box(white,i*.49,11.53,34.53,.29,.17,.41);
  const slab=(x,z,w,d,y=5.42)=>quad(mark,[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]);
  for(let i=0;i<48;i++){
    const p=(k,r)=>[r*Math.sin(k*Math.PI/24),5.43,51.24+r*Math.cos(k*Math.PI/24)];
    quad(mark,p(i,5.67),p(i,5.91),p(i+1,5.91),p(i+1,5.67));
  }
  slab(0,51.24,13.88,.25,5.45);
  for(const s of both){slab(s*1.68,51.24,.35,3.2);slab(s*6.9,50.37,.17,26.62);}
  for(let i=0;i<10;i++)slab(0,37.11+i*2.98,.22,1.66);
  slab(0,63.65,13.81,.17);
  // Fine seams frame the name on the upper part of the centre panel.
  // Their dimensions, like the lettering, are estimated from the exterior.
  for(const [x0,x1,base,top] of [[-6.15,-2.89,1.85,4.92],[-2.55,2.55,.43,4.97]]){
    const seam=(x,y,u,v)=>quad(steel,[x,y,66.401],[u,y,66.401],[u,v,66.401],[x,v,66.401]);
    for(const x of [x0,x1])seam(x-.014,base,x+.014,top);
    for(const y of [base,top])seam(x0,y-.014,x1,y+.014);
    for(let i=0;i<5;i++)box(steel,x0+(i+.5)*(x1-x0)/5,top-.09,66.417,.087,.14,.04);
  }
  for(let i=0;i<20;i++){
    const rim=(j,r,z)=>[4.77+r*Math.cos(j*Math.PI/10),3.64+r*Math.sin(j*Math.PI/10),z];
    quad(steel,rim(i,.30,66.40),rim(i+1,.30,66.40),rim(i+1,.22,66.45),rim(i,.22,66.45));
    tri(shade,rim(i,.22,66.45),rim(i+1,.22,66.45),rim(i,0,66.4));
  }
}
