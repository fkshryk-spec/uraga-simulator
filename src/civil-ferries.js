// Two unbranded passenger/vehicle ferries. Geometry and paint are illustrative.
// The narrow upper decks step down aft, clear of the working vehicle ramp.
export function civilFerry({hull,loft,box,tube},long){
  const L=long?224.5:144,B=long?26:23,H=long?12.2:9.9,D=long?4:3,roof=H+3*D;
  const chalk=0xf3f3eb,rim=0xc5d1d3,glass=0x234253,shadow=0x2b3942,deck=0x758887;
  const paint=long?0x24415c:0x126260,accent=long?0xd1a156:0x98cabe;
  const shape=[[-.5,.004,1.12,6],[-.455,.248,1.07,2.5],[-.40,.395,1.02,1],
    [-.32,.49,1],[-.24,.5,1],[.37,.5,1],[.475,.48,1],[.5,.43,1]];
  hull(shape.map(([z,w,y,r=0])=>[z*L,w*B,y*H,r]),
    [[-.63,.67],[.08,.89,0x773e33],[.2,.94,shadow],[.57,.98,paint],
      [.605,.99,accent],[.89,1,chalk],[.94,1,paint],[1,1,chalk]],deck);
  for(let i=0;i<D;i++){
    const y=H+i*3,a=(-.333+.007*i)*L,b=(.411-.048*i)*L,w=B-1-i*.23;
    const z=(a+b)/2,d=b-a;
    loft(0,[[y,z,w,d,3,chalk],[y+.94,z,w,d,3,chalk],
      [y+2.23,z,w,d,3,glass],[y+2.79,z,w,d,3,chalk],[y+3,z,w+.2,d+.35,3,rim]]);
    for(const s of [-1,1]){
      for(let j=0;j<=(d-7)/2.45;j++){
        const closed=j%12===4||j%12===5;
        box(chalk,s*w/2,y+1.58,a+3.5+j*2.45,.08,1.39,closed?2.48:.38);
      }
      box(chalk,s*(w*.5-1.4),y+1.56,b-1.65,2.91,2.78,3.38);
      box(chalk,s*(w*.5-1.5),y+1.56,a+1.65,3.11,2.78,3.39);
      if(i===D-1)box(paint,s*w/2,y+.46,z,.1,.36,d-7);
    }
  }
  const fore=-.306*L;
  loft(0,[[roof,fore,B-2,10,2,chalk],[roof+.53,fore,B-1,11,1.6,chalk],
    [roof+2.08,fore-.62,B-.5,12.3,1.4,glass],[roof+2.54,fore-.62,B,12.5,1.5,chalk]]);
  for(let i=-5;i<=5;i++)tube(rim,[i*1.6,roof+.5,fore-5.55],[i*1.6,roof+2.1,fore-6.87],.085,4);
  const stern=L/2;
  box(shadow,0,H*.57,stern,13.1,H*.8,.09);
  box(deck,0,H*.56,stern,12,H*.74,.17);
  for(let j=-5;j<=5;j++)box(rim,j,H*.56,stern,.13,H*.73,.26);
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)box(glass,s*B*.5,H*.776,L*(i-3)*.071,.11,H*.096,2.28);
    const x=long?0:s*5.64,z=.154*L;
    if(!long||s>0){
      const w=long?8:4.25,l=long?13:7,h=long?10:6.75;
      loft(x,[[roof,z,w,l,1,rim],[roof+h*.17,z,w,l,1,rim],
        [roof+h*.74,z+2,w-.5,l-1,.9,paint],[roof+h*.82,z+2,w-.5,l-1,.9,accent],
        [roof+h,z+2.46,w-.7,l-2,.9,shadow]]);
    }
    for(let j=0;j<(long?4:2);j++){
      const z=-.112*L+j*9.4,x=s*(B*.5-2.36);
      loft(x,[[roof+.41,z,1.44,6.2,.52,shadow],[roof+1.45,z,3,8.5,1,0xdc6529],
        [roof+2.32,z,2.33,6.45,.91,0xf2933c],[roof+2.52,z,2,6.13,.85,chalk]]);
      for(const end of [-1,1])box(rim,x,roof+.63,z+end*3.1,3.2,1.05,.18);
    }
    for(let j=0;j<6;j++)box(glass,s*6.83,H*.77,L*.5-.33-j*.51,.16,.6,.32);
    box(shadow,s*B*.365,H*.71,L*.499,2,1.15,.36);
  }
  for(const [z,y,top] of [[-.43*L,H*1.04,long?20:16],[.19*L,roof,long?41:32],[fore+2,roof+2.54,roof+8.1]]){
    tube(chalk,[0,y,z],[0,top,z],.18,6);
    for(const h of [top-2,top-1])box(rim,0,h,z,4.1,.19,.23);
  }
}
