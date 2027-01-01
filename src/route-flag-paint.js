// 国際信号旗, schematically drawn, not scanned images.
// https://www6.kaiho.mlit.go.jp/osakawan/info/tab/intro/08_j.pdf#page=39
export function paintFlag(ctx,code,x=0,y=0,w=1,h=1){
  const blue='#07379e',yellow='#ffde19',white='#fff',red='#ed1935';
  function rect(color,x=0,y=0,w=1,h=1){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
  function poly(color,...p){
    ctx.beginPath();ctx.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  // Substitute pennants are encoded as 1..3. Digits elsewhere in a
  // hoist are numeric pennants and must never be drawn as substitutes.
  if(code.startsWith('n')){
    const black='#101010';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1,.31);ctx.lineTo(1,.69);ctx.lineTo(0,1);ctx.closePath();ctx.clip();
    switch(code[1]){
      case '0':rect(yellow);rect(red,.33,0,.34);break;
      case '1':case '2':
        rect(code==='n1'?white:blue);
        ctx.beginPath();ctx.ellipse(.29,.5,.124,.23,0,0,2*Math.PI);
        ctx.fillStyle=code==='n1'?red:white;ctx.fill();break;
      case '3':rect(white);rect(red,0,0,.33);rect(blue,.66,0,.34);break;
      case '4':case '8':
        rect(code==='n4'?red:white);
        {const ink=code==='n4'?white:red;rect(ink,.24,0,.095);rect(ink,0,.415,1,.17);}break;
      case '5':rect(yellow);rect(blue,.5,0,.5);break;
      case '6':rect(black);rect(white,0,.5);break;
      case '7':rect(yellow);rect(red,0,.5);break;
      case '9':rect(white);rect(black,.5,0,.5,.5);rect(red,0,.5,.5);rect(yellow,.5,.5,.5);break;
      default:ctx.restore();throw new Error('Invalid numeral');
    }
    ctx.restore();return;
  }
  switch(code){
    case 'answer':
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1,.31);ctx.lineTo(1,.69);ctx.lineTo(0,1);ctx.closePath();ctx.clip();
      rect(blue);rect(white,.2,0,.2);rect(white,.6,0,.2);break;
    case 'red':rect(red);break;
    case '3':poly(white,0,0,1,.5,0,1);poly('#101010',0,.35,.7,.35,1,.5,.7,.65,0,.65);break;
    case 'Q':rect(yellow);break;
    case '1':poly(blue,0,0,1,.5,0,1);poly(yellow,0,.21,.58,.5,0,.79);break;
    case '2':poly(blue,0,0,1,.5,0,1);poly(white,.5,.25,1,.5,.5,.75);break;
    case 'A':rect(white,0,0,.5,1);poly(blue,.5,0,1,0,.75,.5,1,1,.5,1);break;
    case 'B':poly(red,0,0,1,0,.75,.5,1,1,0,1);break;
    case 'C':rect(blue);rect(white,0,.2,1,.6);rect(red,0,.4,1,.2);break;
    case 'D':rect(yellow);rect(blue,0,.25,1,.5);break;
    case 'E':rect(blue);rect(red,0,.5,1,.5);break;
    case 'F':rect(white);poly(red,0,.5,.5,0,1,.5,.5,1);break;
    case 'G':rect(yellow);for(let i=1;i<6;i+=2)rect(blue,i/6,0,1/6,1);break;
    case 'I':
      rect(yellow);ctx.beginPath();ctx.arc(.5,.5,.29,0,2*Math.PI);ctx.fillStyle='#101010';ctx.fill();break;
    case 'L':rect(yellow);rect('#101010',0,.5,.5,.5);rect('#101010',.5,0,.5,.5);break;
    case 'V':
      rect(white);poly(red,0,0,.15,0,1,.85,1,1,.85,1,0,.15);
      poly(red,0,1,0,.85,.85,0,1,0,1,.15,.15,1);break;
    case 'H':rect(white);rect(red,.5,0,.5,1);break;
    case 'J':rect(blue);rect(white,0,1/3,1,1/3);break;
    case 'K':rect(yellow);rect(blue,.5,0,.5,1);break;
    case 'M':
      rect(blue);poly(white,0,0,.15,0,1,.85,1,1,.85,1,0,.15);
      poly(white,0,1,0,.85,.85,0,1,0,1,.15,.15,1);break;
    case 'N':
      rect(white);
      for(let i=0;i<4;i++)for(let j=i%2;j<4;j+=2)rect(blue,i/4,j/4,.25,.25);
      break;
    case 'O':rect(yellow);poly(red,0,0,1,0,1,1);break;
    case 'P':rect(blue);rect(white,.25,.25,.5,.5);break;
    case 'R':rect(red);rect(yellow,0,.4,1,.2);rect(yellow,.4,0,.2,1);break;
    case 'S':rect(white);rect(blue,.25,.25,.5,.5);break;
    case 'T':rect(white);rect(red,0,0,1/3,1);rect(blue,2/3,0,1/3,1);break;
    case 'U':rect(white);rect(red,0,0,.5,.5);rect(red,.5,.5,.5,.5);break;
    case 'W':rect(blue);rect(white,1/6,1/6,2/3,2/3);rect(red,1/3,1/3,1/3,1/3);break;
    case 'X':rect(white);rect(blue,0,.4,1,.2);rect(blue,.4,0,.2,1);break;
    case 'Y':
      ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();rect(yellow);
      for(let n=.2;n<2;n+=.4)poly(red,n,0,n+.2,0,n-.8,1,n-1,1);
      break;
    case 'Z':
      poly(yellow,0,0,1,0,.5,.5);poly(blue,1,0,1,1,.5,.5);
      poly(red,0,1,1,1,.5,.5);poly('#101010',0,0,0,1,.5,.5);break;
    default:ctx.restore();throw new Error('Undefined hoist symbol: '+code);
  }
  ctx.restore();
}

export function paintHoist(canvas,flags){
  canvas.width=128;canvas.height=flags.length*96;
  const c=canvas.getContext('2d');
  if(!c)return;
  for(let i=0;i<flags.length;i++){
    const digit=i>0&&/[0-9]/.test(flags[i]);
    paintFlag(c,digit?'n'+flags[i]:flags[i],1,96*i+(digit?17:3),i?110:126,digit?58:86);
  }
}

