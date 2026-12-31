// A private track was read from its plotted line. This is a view index,
// not a navigation route, a log of a vessel or a set of chart fixes.
import guide from '../data/visit-tour.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
export const tourDistance=[0];
for(let i=1;i<guide.length;i++)tourDistance.push(tourDistance[i-1]+Math.hypot(guide[i][0]-guide[i-1][0],guide[i][1]-guide[i-1][1]));
export const tourPoint=i=>({x:guide[i][0],z:guide[i][1]});
export function tourView(s){
 const i=s.stop??8,d=s.reverse?-1:1,j=(i+d+49)%49,k=(i-d+49)%49;
 const p=tourPoint(i),a=tourPoint(k),b=tourPoint(j);
 const h=Math.atan2(b.x-a.x,a.z-b.z)+(s.look??0)*Math.PI/2;
 return [p,5.6,{x:p.x+250*Math.sin(h),z:p.z-250*Math.cos(h)},7,57];
}
export function tourChart(){
 const sections=[];
 for(const poly of coast.polygons){
   if(!poly.some(([x,z])=>x>-10750&&x<-7550&&z>-6760&&z<-3460))continue;
   let prev=false,before='';
   for(const [x,z] of poly){
     const inside=x>-10850&&x<-7450&&z>-6860&&z<-3360;
     const next=Math.round(x)+','+Math.round(z);
     if(inside||prev){if(!prev&&before)sections.push('M'+before);sections.push((prev||before?'L':'M')+next)}
     before=next;prev=inside;
   }
 }
 return '<svg width="122" height="128" viewBox="-10750 -6760 3200 3300" aria-hidden="true"><rect x="-10750" y="-6760" width="3200" height="3300" fill="#102c3a"/><path fill="none" stroke="#6b8b99" stroke-width="13" d="'+sections.join('')+'"/><polyline stroke-linejoin="round" stroke="#83dfbd" stroke-width="31" fill="none" points="'+guide.map(a=>a.join(',')).join(' ')+'"/><text x="-9150" y="-5280" font-size="181" fill="#c2dfeb" text-anchor="middle">AZUMA</text><text x="-8074" y="-3500" font-size="152" fill="#d7e4eb" text-anchor="middle">SHIOIRI</text><circle fill="#ffd371" stroke="#183438" stroke-width="18" r="72"/></svg>';
}
