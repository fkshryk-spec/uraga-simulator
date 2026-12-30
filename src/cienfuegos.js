import blocks from './cienfuegos-plots.json' with {type:'json'};

// OSM ways 567054104 and 374737253, © OpenStreetMap contributors, ODbL.
// Quay reference at the midpoint of the seaward edge. The second pier
// is projected from the same origin. Equipment and finishes are estimates.
export const cienFront={lon:-80.4564616,lat:22.1402067,bearing:275.3005};
export function cienCity({deck,apron,box,barrel,ground,shoreBase,fixtures,plot,roofs,hash}){
  // The city terminal has two narrow return faces and an open central apron.
  const palms=[];
  for(const side of [-1,1]){
    const x=side*86.2;
    box(0xc7c7bf,x,-1.65,90,9.2,3.26,180);
    for(let z=10;z<170;z+=12){
      box(0x25373e,x+4.75*side,-1.22,z,.63,2.3,1.13);
      box(0xe4ab42,x+3.82*side,.32,z,.47,.68,.47,barrel);
    }
    box(0x797d78,x-side*13,.01,87,8,.02,155);
    for(let z=13;z<161;z+=8)box(0xe4dec6,x-side*13,.04,z,.13,.04,3.75);
    for(let z=46;z<154;z+=9){
      box(0xb8bfac,side*51,.08,z,21,.15,.2);
      box(0xd5d4c6,side*34,.08,z,6,.15,.2);
    }
    for(let z=35;z<151;z+=13)palms.push([side*80,0,z,.8+hash(z+side)*.36,z]);
  }
  for(let x=-72;x<86;x+=9)box(0xaeafa8,x,.036,83,.034,.056,165);
  for(let z=27;z<165;z+=20)box(0x999f98,0,.038,z,173,.054,.055);
  fixtures(apron,'FreightTruck',[[-46,0,25],[51,0,38,1,Math.PI],[31,0,116,1,Math.PI/2]]);
  fixtures(apron,'PassengerGallery',[[12,0,28],[-10,0,126,1,Math.PI/2]]);
  // Muelle Real, nominal 10 m wide and 91 m long.
  if(deck)fixtures(apron,'QuayDeck',[[-389.55,0,107.25,[10.34/24,1,91.5/68]]]);
  else{
    box(0x887664,-389.55,-2,153,10,3.78,91.5);
    box(0xc5beb0,-389.55,-.1,153,10.34,.2,91.7);
  }
  for(const side of [-1,1]){
    box(0xebe7cf,-389.55+4.8*side,1.04,153,.13,.11,91);
    for(let z=108;z<199;z+=5)box(0xeee6d4,-389.55+4.8*side,.5,z,.12,1.1,.12);
  }
  for(let j=0;j<blocks.length;j++){
    const [x,z,w,d,h,degrees]=blocks[j];
    const a=degrees*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
    const y=shoreBase(x,z,w*c+d*s,d*c+w*s);
    if(y==null)continue;
    const style=w>42?'WarehouseGable':h>=16?'PortOffice':'HabanaCasa';
    plot(style,x,z,w,d,h,roofs[j%roofs.length],y,a);
  }
  fixtures(apron,'QuayPalm',palms);
}
