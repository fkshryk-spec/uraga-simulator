// Sea and sky for the software renderer. Rays intersect the same y=seaY
// plane as the ships and route marks, including for a shifted bridge camera.
const unit=x=>x<0?0:x>1?1:x;
// Duplicate the first row and column. All four interpolation taps remain
// contiguous at the tile seam, including at negative world coordinates.
function padded(tile){
  const data=new Float32Array(257*257);
  for(let y=0;y<=256;y++)for(let x=0;x<=256;x++)
    data[y*257+x]=tile[(y&255)*256+(x&255)];
  return data;
}
function sample(tile,u,v){
  const x=Math.floor(u),y=Math.floor(v),i=(x&255)+(y&255)*257;
  const s=u-x,t=v-y,a=tile[i],b=tile[i+257];
  const first=a+(tile[i+1]-a)*s;
  return first+(b+(tile[i+258]-b)*s-first)*t;
}

function makeTiles(){
  let seed=4551;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const wave=new Float32Array(65536),noise=new Float32Array(65536);
  const sine=Float32Array.from({length:256},(_,i)=>Math.sin(i*Math.PI/128));
  // Integer wave vectors keep the narrow directional spectrum seamless.
  for(let n=0;n<40;n++){
    const a=(rand()+rand()-1)*1.35,k=6+rand()*9;
    const dx=Math.round(k*Math.sin(a)),dz=Math.round(k*Math.cos(a));
    const phase=rand()*256|0;
    for(let z=0,i=0;z<256;z++)
      for(let x=0,t=phase+z*dz;x<256;x++,i++,t+=dx)wave[i]+=sine[t&255]*.224;
  }
  // Fractal noise for cloud banks, wave groups and turbulent foam.
  for(let n=4;n<=128;n*=2){
    const grid=Float32Array.from({length:n*n},()=>rand()-.5);
    const cell=(x,y)=>grid[(x%n)+(y%n)*n];
    const gain=.86*Math.pow(4/n,.57);
    for(let z=0,i=0;z<256;z++){
      const v=z*n/256,j=v|0,b=(v-j)**2*(3-2*(v-j));
      for(let x=0;x<256;x++,i++){
        const u=x*n/256,k=u|0,a=(u-k)**2*(3-2*(u-k));
        noise[i]+=gain*((1-b)*((1-a)*cell(k,j)+a*cell(k+1,j))+b*((1-a)*cell(k,j+1)+a*cell(k+1,j+1)));
      }
    }
  }
  return {wave:padded(wave),noise:padded(noise)};
}

// Wakes use hull coordinates in metres so turning, reversing, orbit and zoom
// do not detach the foam from the waterline.
function wash(pixels,w,h,cam,style,b,noise,wave,dx,dy,dz,left,top){
  const m=cam.matrixWorld.elements,p=cam.projectionMatrix.elements;
  const {length:L,beam:B}=b.spec;
  const speed=b.speed*(b.giveWayFactor??1);
  const drive=unit((Math.abs(speed)-.2)/5);
  if(!(L>0&&B>0))return;
  const H=Math.max(.05,m[13]-(style.seaY??0)),X=m[12]-b.x,Z=m[14]-b.z;
  const range=Math.sqrt(H*H+X*X+Z*Z);
  if(range>Math.min(style.visibility*1.4,9000)||range*5>L*h*p[5])return;
  const s=Math.sin(b.heading)*(speed<0?-1:1),c=Math.cos(b.heading)*(speed<0?-1:1);
  const along=L*.5-X*s+Z*c,across=X*c+Z*s;
  const tail=drive*Math.min(650,Math.max(L*1.8,Math.abs(speed)*22));
  const end=L+tail,span=B*.85+tail*.21;
  // Bound the scan to the projected wake. If the wake extends behind the
  // eye, the ray tests below also handle clipping at the near plane.
  let x0=w,x1=0,y0=h,y1=0,behind=0,offscreen=15;
  for(let j=0;j<4;j++){
    const u=(j&1?span:-span)-across,v=(j&2?end:0)-along;
    const x=c*u-s*v,z=s*u+c*v;
    const depth=H*m[9]-x*m[8]-z*m[10];
    const clipX=p[0]*(x*m[0]-H*m[1]+z*m[2])-p[8]*depth;
    const clipY=p[5]*(x*m[4]-H*m[5]+z*m[6])-p[9]*depth;
    offscreen&=(clipX < -depth?1:0)|(clipX>depth?2:0)|(clipY < -depth?4:0)|(clipY>depth?8:0);
    if(depth<.01){behind++;continue;}
    const px=w*.5*(1+clipX/depth),py=h*.5*(1-clipY/depth);
    x0=Math.min(x0,Math.floor(px));x1=Math.max(x1,Math.ceil(px));
    y0=Math.min(y0,Math.floor(py));y1=Math.max(y1,Math.ceil(py));
  }
  if(offscreen||behind===4)return;
  if(behind){x0=y0=0;x1=w;y1=h;}
  x0=Math.max(0,x0);x1=Math.min(w,x1);y0=Math.max(0,y0);y1=Math.min(h,y1);
  if(x1<=x0||y1<=y0)return;
  const da=-s*dx+c*dz,du=c*dx+s*dz;
  const flow=style.time*Math.abs(speed),light=.21+.79*style.day;
  const haze=1-unit(range/style.visibility)**2;
  // Clip each row analytically against the hull and wake in the local water
  // plane. This matters behind the own ship, where an unbounded tail could
  // otherwise cost another pass over every pixel of the viewport.
  const flare=.21*(end-.93*L)/end,edge=B*.85;
  const delta=[-dy,H*da-dy*along,dy*(along-end)-H*da,
    H*(du+flare*da)-dy*(across+edge+flare*along),
    H*(flare*da-du)-dy*(edge+flare*along-across)];
  const starts=[0,0,0,0,0];
  const pixelStep=2/(h*p[5]*H);
  for(let y=y0;y<y1;y++){
    const v=top-2*y/(h*p[5]),u=left+2*x0/(w*p[0]);
    const rx=m[0]*u+m[4]*v-m[8],rz=m[2]*u+m[6]*v-m[10];
    let ry=m[1]*u+m[5]*v-m[9],ra=-s*rx+c*rz,ru=c*rx+s*rz;
    let lo=0,hi=x1-x0;
    starts[0]=-ry;
    starts[1]=H*ra-ry*along;
    starts[2]=ry*(along-end)-H*ra;
    starts[3]=H*ru-ry*(across+edge)+flare*starts[1];
    starts[4]=-H*ru-ry*(edge-across)+flare*starts[1];
    for(let j=0;j<5;j++){
      const a=delta[j],b=starts[j];
      if(a>0)lo=Math.max(lo,Math.ceil(-b/a));
      else if(a<0)hi=Math.min(hi,1+Math.floor(-b/a));
      else if(b<0){hi=0;break;}
    }
    if(lo>=hi)continue;
    ry+=dy*lo;ra+=da*lo;ru+=du*lo;
    for(let x=lo,i=(y*w+x0+lo)*4;x<hi;x++,i+=4,ry+=dy,ra+=da,ru+=du){
      if(ry>=0)continue;
      const k=-H/ry,d=along+ra*k;
      const lateral=across+ru*k,r=Math.abs(lateral),aft=Math.max(0,d-L*.93);
      if(r>B*.85+aft*.21)continue;
      const q=(d-flow*.57)/Math.max(B,5);
      const footprint=k*k*pixelStep;
      const n=sample(noise,lateral*9,4.5*d-flow*2.93);
      const foam=sample(wave,lateral*23+n*10,d*12.6-flow*9.2);
      const shoulder=unit(d/(L*.23));
      const side=B*.47*shoulder*(2-shoulder);
      const stern=unit(aft/B);
      const width=.08*B+.038*aft+.2+Math.min(footprint*.16,1.5);
      const ridge=side+aft*.12+width*(n*.78+sample(noise,q*31,lateral*4)*.69);
      const line=unit(1-Math.abs(r-ridge)/(width*1.75));
      const wash=unit(1-r/(.48*B+aft*.115));
      const breaking=unit(.58+foam*.22/(1+.77*footprint*footprint)+n*.67);
      const alpha=drive*haze*unit((end-d)/Math.max(1,tail*.85))*unit(d/(.046*L));
      const spray=alpha*unit(line*line*(.68+breaking*.72)+stern*wash*(.47+breaking*.45))*breaking;
      const churn=alpha*wash*stern*(.5+.45*n);
      const shadow=.49*unit((side+B*.29-r)/(.29*B))*unit(1-aft/(B*.7))*shoulder*haze;
      const keep=(1-shadow)*(1-spray)*(1-churn);
      pixels[i]=pixels[i]*keep+light*(spray*249+churn*(1-spray)*103);
      pixels[i+1]=pixels[i+1]*keep+light*(spray*255+churn*(1-spray)*179);
      pixels[i+2]=pixels[i+2]*keep+light*(spray*255+churn*(1-spray)*191);
    }
  }
}

export function makeWater(){
  const {wave,noise}=makeTiles();
  function paint(pixels,w,h,camera,style,own,traffic=[]){
    const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
    const {day,cloud,time:t,plan,visibility,fog,sun}=style;
    const H=Math.max(.05,m[13]-(style.seaY??0)),X=m[12],Z=m[14];
    const left=(-1+1/w+p[8])/p[0],top=(1-1/h+p[9])/p[5];
    const dx=2*m[0]/(w*p[0]),dy=2*m[1]/(w*p[0]),dz=2*m[2]/(w*p[0]);
    const rough=unit(Math.max(style.wind/16,style.wave*.55));
    const wet=unit(Math.sqrt(style.rain/14));
    const grey=Math.max(wet,unit(cloud*2-1)),clear=1-grey*.91;
    const brightness=.157+.843*day,light=brightness*(1-.25*grey);
    if(plan){
      // At the full-chart scale one pixel covers many wavelengths.
      const r=11*light,g=62*light,b=88*light;
      for(let i=0;i<pixels.length;i+=4){
        pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255;
      }
      return;
    }
    const glitter=day*clear*unit(sun[1]*8+.02);
    const wind=.75+rough*.45,drift=t*wind;
    const contrast=(.16+Math.sqrt(rough)*.91+wet*.21)*light;
    const haze=2.2/Math.max(150,Math.min(14000,visibility))/(1+H*.0011);
    // Keep full vertical resolution along the foreshortened direction.
    // Interpolate along the long axis of the crests. The separate hull
    // shadow and foam pass above retains one ray per output pixel.
    const stride=w>=1200&&h>=660?4:2;
    const sx=dx*stride,sy=dy*stride,sz=dz*stride;
    const whitecaps=unit((rough-.36)*2.4);
    for(let y=0;y<h;y++){
      const v=top-2*y/(h*p[5]);
      let rx=m[0]*left+m[4]*v-m[8],ry=m[1]*left+m[5]*v-m[9],rz=m[2]*left+m[6]*v-m[10];
      let i=y*w*4,r=0,g=0,b=0,lastR=0,lastG=0,lastB=0;
      for(let a=0;a<w;a+=16){
        const stop=Math.min(a+16,w),mid=(stop-a-1)*.5;
        const mx=rx+mid*dx,my=ry+mid*dy,mz=rz+mid*dz;
        const inv=1/Math.sqrt(mx*mx+my*my+mz*mz);
        const rise=Math.abs(my)*inv;
        const d=H/Math.max(rise,.00001),angle=mx*inv*sun[0]+rise*sun[1]+mz*inv*sun[2];
        const mist=d*haze,fade=mist*mist/(1+mist*mist);
        const fres=1/(1+4*rise+37*rise*rise);
        const air=1-fade;
        const red=air*light*(8+166*fres+grey*26)+fog[0]*fade;
        const green=air*light*(54+140*fres+grey*8)+fog[1]*fade;
        const blue=air*light*(79+138*fres-grey*7)+fog[2]*fade;
        const step=d*2/(h*p[5]*Math.max(.01,rise));
        // Attenuate frequencies smaller than a pixel before the horizon.
        const amp=air*contrast*(7+27*fres+32*rise*(1-rise))/(1+.0014*step*step);
        const coarse=.62/(1+.029*step*step),fine=.52/(1+.154*step*step);
        const horizontal=d*stride*2/(w*p[0]);
        const capillary=.34/(1+1.42*step*step+.28*horizontal*horizontal);
        const spec=glitter/(1+Math.max(0,1-angle)*85/(.2+rough));
        for(let x=a;x<stop;x+=stride,i+=4*stride,rx+=sx,ry+=sy,rz+=sz){
          if(ry>=0){
            const el=ry*inv,c=1/(.065+el);
            const u=rx*inv*c*48+t*.029,z=rz*inv*c*71+t*.017;
            const bank=sample(noise,u,z),detail=sample(noise,u*3+bank*12,z*3);
            const opacity=unit((bank+.42*detail+cloud-.58)*3.6)*unit(el*14);
            const saturation=unit(el*3.7/(1+el*2))*(1-.83*opacity)*clear;
            const glint=unit(1-(rx*sun[0]+ry*sun[1]+rz*sun[2])/Math.sqrt(rx*rx+ry*ry+rz*rz));
            const glow=glitter*(36/(1+glint*12)+160/(1+glint*700)+140*unit(1-glint*3400));
            const vapour=light*opacity*(30+detail*34)+grey*light*bank*23;
            r=fog[0]+vapour+glow-saturation*(day*126+17);
            g=fog[1]+vapour+glow*.89-saturation*(day*60+22);
            b=fog[2]+vapour+glow*.69-saturation*(day*5+24);
          }else{
            const k=-H/ry,u=X+k*rx,z=Z+k*rz;
            const swell=sample(wave,.71*u-.46*z,.46*u+.71*z-3.86*drift);
            const chop=sample(wave,2.84*u+.83*z,.913*u-3.11*z-8.13*drift+swell);
            const ripple=sample(wave,7.4*u-3.9*z+chop*1.5,4.2*u+8.5*z-12.25*drift);
            const grain=capillary>.012?sample(wave,12.4*u+3.8*z+3*ripple,2.9*u-18.8*z-19.6*drift):0;
            const tilt=swell*.48+coarse*chop+fine*ripple+capillary*grain;
            const foam=unit((tilt-2.35+rough*.95)*1.8)*whitecaps;
            const gleam=unit((tilt-1.16)*.87);
            const flash=spec*(65+280*gleam+40*tilt);
            const shade=amp*(tilt+.76*gleam*gleam)+foam*air*light*120;
            r=red+shade+flash;
            g=green+shade*1.07+flash*.96;
            b=blue+shade*1.08+flash*.88;
          }
          pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255;
          if(x>0){
            const rr=(lastR+r)*.5,gg=(lastG+g)*.5,bb=(lastB+b)*.5;
            if(stride===4){
              pixels[i-12]=(lastR+rr)*.5;pixels[i-11]=(lastG+gg)*.5;pixels[i-10]=(lastB+bb)*.5;pixels[i-9]=255;
              pixels[i-8]=rr;pixels[i-7]=gg;pixels[i-6]=bb;pixels[i-5]=255;
              pixels[i-4]=(r+rr)*.5;pixels[i-3]=(g+gg)*.5;pixels[i-2]=(b+bb)*.5;pixels[i-1]=255;
            }else{
              pixels[i-4]=rr;pixels[i-3]=gg;pixels[i-2]=bb;pixels[i-1]=255;
            }
          }
          lastR=r;lastG=g;lastB=b;
        }
      }
      for(let j=i-stride*4+4;j<(y+1)*w*4;j+=4){
        pixels[j]=r;pixels[j+1]=g;pixels[j+2]=b;pixels[j+3]=255;
      }
    }
    if(own)wash(pixels,w,h,camera,style,own,noise,wave,dx,dy,dz,left,top);
    for(const b of traffic)wash(pixels,w,h,camera,style,b,noise,wave,dx,dy,dz,left,top);
  }
  return {paint};
}
