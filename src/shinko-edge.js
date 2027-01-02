// At Shinko the offshore chart's coarse edge fronts the denser Tokyo Bay
// scenery. Fit a coping and a park terrace to that rendered edge. Colours,
// widths, plantings and furniture are estimates, never collision geometry.
export function shinkoEdge(a,b,park,base,v,rgb,faces){
  const length=Math.hypot(b.x-a.x,b.y-a.y);
  if(length<8)return;
  const u=(b.x-a.x)/length,w=(b.y-a.y)/length;
  function point(x,y,z,c){
    v.push(a.x+x*u-z*w,y,a.y+x*w+z*u);
    rgb.push(c[0],c[1],c[2]);
  }
  function strip(x,right,y,top,z,end,c){
    const i=base+v.length/3;
    point(x,y,z,c);point(x,top,end,c);
    point(right,top,end,c);point(right,y,z,c);
    faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  const cement=[.31,.292,.246],paving=[.22,.21,.193],steel=[.18,.20,.205];
  const n=Math.ceil(length/12),d=length/n;
  for(let j=0;j<n;j++){
    const x=j*d,r=x+d-.065;
    const patina=.118+.028*Math.cos(4.3*j+w*3);
    strip(x,r,.8,2.55,-.12,-.12,[patina,patina*.97,patina*.84]);
    strip(x,r,.08,.8,-.12,-.12,[.045,.05,.041]);
    strip(x,r,2.55,2.55,-.12,.75,cement);
    strip(x,r,2.55,2.39,.75,.75,paving);
    if(!park&&j%2===1)strip(x+1,x+2.3,.23,2.33,-.23,-.23,[.018,.019,.021]);
  }
  strip(.6,length-.6,2.39,2.35,.7,5.9,paving);
  strip(.6,length-.6,2.35,1.45,5.9,6.3,[.086,.075,.063]);
  if(!park||length<40)return;
  for(let i=1;i<length-1;i+=3.4)strip(i,i+.095,2.55,3.53,.32,.32,steel);
  for(const y of [3,3.46])strip(1,length-1,y,y+.084,.29,.29,steel);
  const grass=[.109,.183,.058],edge=[.071,.122,.045];
  for(let i=10;i+18<length;i+=52){
    const r=Math.min(i+46,length-8);
    strip(i,r,2.26,2.93,6,10,edge);
    strip(i,r,2.93,2.69,10,31,grass);
    strip(i,r,2.69,1.46,31,34,edge);
    strip(i,r,2.74,2.74,25,28,paving);
    for(let j=i+5;j<r-3;j+=7.1){
      const phase=1+Math.cos(j*2.453+u*2.11),h=5.25+phase*1.7,z=15+phase*4;
      strip(j-.21,j+.21,2.75,h, z,z,[.081,.062,.035]);
      const t=base+v.length/3;
      for(let k=0;k<7;k++){
        const angle=k*Math.PI*2/7,s=Math.sin(angle),c=Math.cos(angle),radius=3+.53*Math.sin(j+k*2);
        point(j+c*radius,h-.84+.25*c,z+s*radius,[.03,.069,.027]);
        point(j+2.05*c,h+1.78+.51*s,z+1.84*s,[.052+.01*phase,.118+.017*phase,.041]);
        const p=t+2*k,q=t+2*((k+1)%7);
        faces.push(p,p+1,q+1,p,q+1,q,p+1,t+14,q+1,p,q,t+15);
      }
      point(j,h+2.6,z,grass);point(j,h-1.86,z,[.026,.049,.022]);
    }
  }
}
