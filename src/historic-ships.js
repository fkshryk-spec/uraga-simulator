// Hulls in metres, -Z forward. Static details are baked once by boats.js.
// These are visual interpretations. No part of the armament is operable.
const sides=[-1,1],tau=2*Math.PI;
const black=0x181e22,iron=0x303b41,shadow=0x0b1217,brass=0xb9914a,ivory=0xe4ddc9,
  teak=0xb98a56,oak=0x77462a,navy=0x223853,red=0xb5262e,glass=0x1b3340,
  light=0x949da2,steel=0x697680,base=0x59646f,dark=0x3c4953;
const at=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function helpers({tube,quad,tri,box}){
  const wire=(a,b,r=.031,c=iron)=>tube(c,a,b,r,4);
  const post=(c,x,h,z,l,r,n=10)=>tube(c,[x,h,z],[x,h+l,z],r,n);
  function rail(a,b,c=steel,h=.89){
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.75);
    const up=(p,f)=>[p[0],p[1]+h*f,p[2]];
    for(let i=0;i<count;i++){
      const p=at(a,b,i/count);wire(p,up(p,1),.037,c);
    }
    for(const f of [.48,1])wire(up(a,f),up(b,f),f===1?.039:.025,c);
  }
  function railing(stations,c=light){
    for(const s of sides)for(let i=1;i<stations.length;i++){
      const top=([z,x,h])=>[s*x,h,z];
      rail(top(stations[i-1]),top(stations[i]),c);
    }
  }
  function hoist(x,y,z,w,h,us){
    const pt=(u,v)=>[x-.39*w*u+.07*w*Math.sin(6*u+v)*u,y-h*v-.12*h*u+.06*h*Math.sin(7*u),z+.84*w*u];
    if(us){
      for(let i=0;i<13;i++)for(let j=0;j<10;j++){
        if(i<7&&j<4)continue;
        quad(i%2?ivory:red,pt(j/10,i/13),pt((j+1)/10,i/13),pt((j+1)/10,(i+1)/13),pt(j/10,(i+1)/13));
      }
      for(let i=0;i<4;i++){
        quad(navy,pt(.1*i,0),pt(.1*i+.1,0),pt(.1*i+.1,7/13),pt(.1*i,7/13));
      }
      // 31 stars in 1853. The arrangement is illustrative.
      for(let row=0;row<5;row++){
        const count=row===2?7:6;
        for(let j=0;j<count;j++){
          const [a,b,c]=pt(.4*(j+.5)/count,(row+.5)*7/65);
          box(ivory,a,b,c,.017*w,.017*w,.017*w);
        }
      }
    }else{
      const point=a=>{
        const du=Math.cos(a),dv=1.5*Math.sin(a);
        const t=Math.min((du<0?-.36:.64)/du,.5/Math.abs(dv));
        return pt(.36+t*du,.5+t*dv);
      };
      const sun=a=>pt(.36+.158*Math.cos(a),.5+.237*Math.sin(a));
      for(let i=0;i<32;i++){
        const a=i*tau/32,b=(i+1)*tau/32;
        quad(i%2?ivory:red,sun(a),point(a),point(b),sun(b));
        tri(red,sun(a),sun(b),pt(.36,.5));
      }
    }
  }
  // Small boat on curved davits. A planked interior remains visible from above.
  function boat(x,y,z,l,colour){
    const a=[[-.5,0,.23],[-.37,.76,.1],[-.16,1,0],[.23,.91,0],[.48,.45,.14]];
    const p=([u,v,w],s,k)=>[x+s*v*k,y+w+k*.76,z+u*l];
    for(let i=1;i<a.length;i++){
      const lo=a[i-1],hi=a[i];
      for(const s of sides){
        quad(colour,p(lo,s,.14),p(hi,s,.14),p(hi,s,1),p(lo,s,1));
        wire(p(lo,s,1),p(hi,s,1),.064,oak);
      }
      quad(oak,p(lo,-1,.67),p(hi,-1,.67),p(hi,1,.67),p(lo,1,.67));
    }
    for(let i=-2;i<=2;i++)box(teak,x,y+.68,z+i*l*.13,1.58-.12*i*i,.085,.17);
    for(const d of sides){
      const u=z+l*d*.3,v=x-Math.sign(x)*1.36;
      wire([v,y-.45,u],[v,y+1.64,u],.102,colour);
      wire([v,y+1.64,u],[x,y+1.96,u],.101,colour);
      wire([x,y+1.96,u],[x,y+.7,u]);
    }
  }
  return {wire,post,rail,railing,hoist,boat};
}

// Each wheel has its own local +X shaft. Both sides share this geometry.
export function paddle(g){
  const {tube,quad}=g;
  const metal=0x773322,spoke=0xb74a32;
  const rim=(x,a,r)=>[x,Math.sin(a)*r,Math.cos(a)*r];
  for(let i=0;i<20;i++){
    const a=i*tau/20,b=(i+1)*tau/20;
    for(const s of sides){
      tube(spoke,[s*1.28,0,0],rim(s*1.28,a,4.78),.118,5);
      for(const r of [2.3,4.24])tube(metal,rim(s*1.28,a,r),rim(s*1.28,b,r),.124,5);
    }
    quad(i%2?0xa36742:0x8a5739,rim(-1.46,a,3.99),rim(1.46,a,3.99),rim(1.46,a,4.84),rim(-1.46,a,4.84));
    tube(spoke,rim(-1.47,a,4.84),rim(1.47,a,4.84),.09,6);
  }
  tube(iron,[-1.58,0,0],[1.58,0,0],.68,12);
  tube(brass,[-1.65,0,0],[1.65,0,0],.39,12);
}

export function kurofune(g){
  const {hull,tube,quad,box,loft}=g;
  const {wire,post,rail,railing,hoist,boat}=helpers(g);
  const stations=[[-39.15,.09,6.18,3.8],[-37.6,2.61,6.05,2.4],[-34,4.54,5.81,1.3],
    [-29,5.72,5.61,.42],[-21,6.48,5.44],[-14,6.86,5.35],[14,6.86,5.35],
    [23,6.71,5.4],[29,6.4,5.58],[34,5.8,5.9],[37.8,4.85,6.02,-1.2],[39.15,3.87,6.12,-1.94]];
  hull(stations,[[-1.15,.2],[-.9,.59,0x305348],[-.37,.95,0x427266],
    [.035,.98,0x4a7a65],[.084,1,oak],[.18,1,black],[.211,1,iron],[.469,.99,black],
    [.632,.987,ivory],[.668,.98,black],[.861,.966,black],[.884,.961,brass],[.96,.96,black],
    [1,.96,oak]],teak);
  railing(stations,oak);
  // Plank margins, hatch gratings and the fore capstan, visible from the bridge.
  for(let k=1;k<stations.length;k++){
    const [a,wa,ha]=stations[k-1],[b,wb,hb]=stations[k];
    for(const s of sides)for(let j=0;j<Math.ceil(Math.max(wa,wb)*.96/.311);j++){
      const end=(z,w,h,i)=>[s*Math.min(w*.96,i*.311),h+.021,z];
      const c=[0xb58a5e,0xaf8053,0xbb9167,0xb38554][(j+k)%4];
      quad(c,end(a,wa,ha,j),end(b,wb,hb,j),end(b,wb,hb,j+.941),end(a,wa,ha,j+.941));
    }
  }
  for(const [z,y] of [[-15.4,5.43],[-26.29,5.57],[17.08,5.48],[33.12,5.91]]){
    box(oak,0,y+.14,z,3.37,.42,3.13);
    box(iron,0,y+.36,z,3.04,.05,2.74);
    for(let i=-5;i<=5;i++){
      box(teak,i*.28,y+.41,z,.071,.053,2.83);
      box(teak,0,y+.42,z+i*.242,3.1,.054,.062);
    }
  }
  post(oak,0,5.79,-31.37,.86,.51);
  post(iron,0,6.64,-31.37,.27,.61);
  post(brass,0,6.9,-31.37,.08,.55);
  for(const s of sides){
    for(let j=1;j<stations.length;j++){
      const edge=([z,w,h])=>[s*w*.97,h+.94,z];
      wire(edge(stations[j-1]),edge(stations[j]),.089,oak);
      const [za,wa,ha]=stations[j-1],[zb,wb,hb]=stations[j];
      const n=Math.round((zb-za)/2.93);
      for(let i=0;i<n;i++){
        const k=(i+.5)/n,z=za+(zb-za)*k,x=(wa+(wb-wa)*k)*.998;
        if(Math.abs(z)<9||Math.abs(z)>34.5)continue;
        const y=(ha+(hb-ha)*k)*.55;
        box(shadow,x*s,y,z,.32,1.04,1.23);
        tube(iron,[s*(x-.19),y,z],[s*(x+.71),y,z],.18,8);
        box(oak,(x+.15)*s,y+.58,z,.49,.104,1.31);
      }
    }
    // Curved paddle boxes. The lower opening leaves the paddles visible.
    const arch=(a,x,r)=>[s*x,3.03+Math.sin(a)*r,Math.cos(a)*r];
    for(let j=0;j<24;j++){
      const a=Math.PI*j/24,b=Math.PI*(j+1)/24;
      quad(black,arch(a,6.36,5.12),arch(a,10.2,5.12),arch(b,10.2,5.12),arch(b,6.36,5.12));
      for(const [inner,outer,c] of [[1.03,3.91,black],[3.91,4.04,brass],[4.04,4.91,black],[4.91,5.12,ivory]]){
        quad(c,arch(a,10.2,inner),arch(a,10.2,outer),arch(b,10.2,outer),arch(b,10.2,inner));
      }
      wire(arch(a,10.24,1.07),arch(a,10.24,3.87),.041,j%2?iron:brass);
    }
    for(const d of sides){
      box(black,8.17*s,4.25,6.88*d,3.56,2.16,3.71);
      box(teak,8.17*s,5.39,6.88*d,3.65,.16,3.76);
      box(brass,9.98*s,4.82,6.88*d,.08,.12,3.77);
      for(const j of [-1,0,1]){
        box(iron,10*s,4.07,6.88*d+j*.93,.18,.66,.68);
        box(glass,10.09*s,4.07,6.88*d+j*.93,.04,.47,.47);
      }
      wire([s*6.71,1.33,10*d],[s*9.78,3.35,7.72*d],.17,iron);
      rail([s*9.92,5.45,5.14*d],[s*9.92,5.45,8.71*d],oak);
      boat(s*5.39,5.79,d*14.8,7.63,ivory);
    }
    // Stock anchors and deck leads.
    wire([s*4.21,4.44,-34],[s*5.49,2.09,-31.22],.18,iron);
    for(const d of sides)wire([s*5.49,2.1,-31.22],[s*(5.68+.25*d),2.53,-31.22+.97*d],.19,iron);
    for(const z of [-31.2,-26,23.12,34.6]){
      post(iron,s*3.94,5.43,z,1.07,.27);
      post(brass,s*3.94,6.43,z,.14,.34);
    }
  }
  // Elevated paddle bridge with a wood wheelhouse and a brass binnacle.
  for(const x of [-7,-5,5,7])for(const z of [-4.1,-8.08]){
    post(iron,x,5.28,z,3.56,.133,7);
    wire([x,6.32,z],[x-.91*Math.sign(x),8.88,z],.09,iron);
  }
  box(oak,0,8.77,-6.52,15.1,.37,5.45);
  box(teak,0,8.99,-6.52,15.14,.13,5.48);
  rail([-7.54,9.05,-9.22],[7.54,9.05,-9.22],oak,1.02);
  for(const s of sides)rail([7.54*s,9.05,-9.22],[7.54*s,9.05,-3.81],oak,1.02);
  box(oak,0,9.63,-5.84,5.32,1.13,3.06);
  box(glass,0,10.73,-5.84,5.26,1.07,3.02);
  for(let i=-3;i<=3;i++)box(teak,i*.823,10.73,-7.39,.093,1.12,.102);
  box(ivory,0,11.39,-5.84,5.61,.24,3.33);
  post(brass,1.76,9.04,-8.45,.97,.23);post(brass,1.76,10.01,-8.45,.27,.335);
  loft(0,[[5.29,24.7,5.9,7.8,.5,oak],[6.6,24.7,5.9,7.8,.5,oak],
    [7.34,24.7,5.94,7.86,.5,glass],[7.56,24.7,6.25,8.03,.55,ivory]]);
  for(const x of [-2.5,-1.5,-.5,.5,1.5,2.5]){
    box(brass,x,4.19,38.63,.83,1.09,.37);
    box(glass,x,4.19,38.79,.68,.96,.105);
    box(oak,x,4.19,38.86,.065,.97,.046);
  }
  // Single central uptake, strengthening hoops, three masts and stays.
  post(iron,0,5.27,0,3.27,2.16,18);
  post(black,0,8.46,0,11.68,1.51,20);
  for(let i=0;i<7;i++)post(iron,0,8.79+i*1.72,0,.137,1.57,20);
  post(brass,0,18.52,0,.34,1.56,20);post(shadow,0,20.05,0,.24,1.62,20);
  for(const s of sides)for(const d of sides)wire([0,18.49,0],[s*5.52,5.47,d*11.11]);
  wire([0,5.19,-33],[0,9.05,-48.66],.241,oak);
  wire([0,1.18,-36],[0,9.05,-48.66],.052);
  for(const [z,h,span] of [[-21.86,33.1,10.14],[9.32,35.76,11.11],[29.58,27.83,7.13]]){
    const base=z===9.32?5.34:5.58;
    post(oak,0,base,z,h*.6-base,.344);post(oak,0,h*.6,z,h*.22,.231);
    post(teak,0,h*.82,z,h*.18,.136);post(brass,0,h,z,.176,.23);
    for(const f of [.603,.813]){
      post(black,0,h*f,z,.25,f>.8?.89:1.51,12);
      post(oak,0,h*f+.25,z,.098,f>.8?.98:1.66,12);
    }
    for(const s of sides){
      const r=z>20?5.92:6.3;
      for(let i=0;i<5;i++)wire([s*.54,h*.61,z],[s*r,5.74,z-3+i*1.44],.038);
      for(let j=0;j<16;j++){
        const f=(j+1)/17,x=(r*(1-f)+.54*f)*s,y=5.74*(1-f)+h*.61*f;
        wire([x,y,z-3*(1-f)],[x,y,z+2.76*(1-f)],.022);
      }
      wire([0,h*.814,z],[s*r,5.74,z+5.07],.039);
    }
    // Steam configuration, most canvas furled. Set the upper topsails
    // with camber and scalloped hems so the bridge can see under them.
    for(const [j,f,t] of [[0,.546,1],[1,.756,.77],[2,.917,.51]]){
      const width=span*t;
      for(const s of sides){
        wire([0,h*f,z],[s*width,h*f+.21,z],.123,oak);
        wire([s*width,h*f+.21,z],[0,h*Math.min(1,f+.18),z]);
        if(j!==1||z>20)for(let i=0;i<8;i++){
          const y=h*f+.07+i*.024;
          tube(ivory,[s*width*i/8,y,z-.16],[s*width*(i+.95)/8,y,z-.16],.24+.064*(i%3),8);
        }
      }
      if(j===1&&z<20){
        const sail=(u,v)=>[width*u*(.97+.2*v),h*f-.06-h*.162*v+.21*u*u-.074*Math.cos(u*18.85)*v,
          z-.22-1.46*(1-u*u)*Math.sin(Math.PI*.81*v)-.08*Math.cos(u*18.85)];
        for(let i=-12;i<12;i++)for(let k=0;k<6;k++){
          const a=i/12,b=(i+1)/12,v=k/6,w=(k+1)/6;
          quad(i%3===0?0xd8cbb0:ivory,sail(a,v),sail(b,v),sail(b,w),sail(a,w));
        }
      }
    }
  }
  for(const [a,b] of [[[0,9,-48.6],[0,33,-21.86]],[[0,33,-21.86],[0,35.71,9.32]],
    [[0,35.71,9.32],[0,27.78,29.58]]])wire(a,b,.047);
  // Approximate mizzen gaff, topping lift and ensign halyard.
  wire([0,13.7,29.58],[0,19.2,40.2],.135,oak);
  wire([0,23.15,29.58],[0,19.2,40.2],.039);
  wire([0,19.2,40.2],[0,6.15,38.57],.031);
}

export function steamEnsign(g,anchored){
  const {post,hoist}=helpers(g);
  if(anchored){
    post(oak,0,6.09,38.57,5.43,.092);
    hoist(0,11.46,38.57,1.5,.83,true);
  }else hoist(0,19.12,40.18,1.8,1,true);
}

const names={
  destroyer129:['シマカゼ','ゼカマシ'],
  destroyer118a:['ユキカゼ','ゼカキユ'],
  destroyer118b:['ヒビキ','キビヒ']
};
// Thin raised strokes follow the amidships side plating. Keeping them in
// the same vertex buffer makes the lettering independent of local fonts.
function lettering(g,id){
  const marks=[[[.28,-.53],[.36,-.39]],[[.45,-.54],[.52,-.42]]];
  const hi=[[[-.32,-.44],[-.32,.27],[-.29,.37],[-.18,.42],[.23,.42],[.42,.39]],
    [[-.32,.036],[.07,-.062],[.32,-.166]]];
  const strokes={
    'シ':[[[-.30,-.44],[-.02,-.30]],[[-.43,-.15],[-.15,-.018]],[[-.28,.41],[.04,.31],[.3,.12],[.47,-.18]]],
    'マ':[[[-.48,-.29],[.43,-.29],[.25,-.054],[.013,.16]],[[-.21,-.032],[.22,.414]]],
    'カ':[[[-.41,-.17],[.36,-.17],[.32,.26],[.256,.41],[.069,.35]],[[-.043,-.48],[-.08,-.05],[-.17,.17],[-.4,.38]]],
    'ゼ':[[[-.46,-.045],[.385,-.185],[.18,.108]],[[-.18,-.44],[-.18,.245],[-.13,.365],[.11,.39],[.36,.34]],...marks],
    'ユ':[[[-.322,-.283],[.212,-.283],[.14,.277]],[[-.455,.284],[.46,.284]]],
    'キ':[[[-.379,-.178],[.33,-.284]],[[-.45,.135],[.425,.001]],[[-.085,-.467],[.105,.45]]],
    'ヒ':hi,'ビ':[...hi,...marks]
  };
  for(const s of sides){
    const name=names[id][s<0?0:1];
    [...name].forEach((letter,i)=>{
      const label=([x,y])=>[5.636*s,1.486-1.84*y,1.42-s*((i-(name.length-1)/2)*5.11+x*1.97)];
      for(const line of strokes[letter]){
        for(let j=1;j<line.length;j++)g.tube(0xf5f4e9,label(line[j-1]),label(line[j]),.093,6);
      }
    });
  }
}

export function periodDestroyer(g,id){
  const {box,quad,hull,tube,loft}=g;
  const {post,wire,rail,railing,boat,hoist}=helpers(g);
  const yuki=id==='destroyer118a',destroyer118b=id==='destroyer118b';
  const steel=yuki?0x75808a:destroyer118b?0x606d79:0x697680;
  const deck=3.02;
  // Fine bow, raised forecastle with a rounded break and a low, narrow run aft.
  const stations=[[-64.75,.06,6.45,5.41],[-63.4,.85,6.23,4.94],
    [-60,1.98,5.92,3.44],[-54,3.19,5.55,2.42],[-46,4.34,5.26,1.37],
    [-37,5.01,5.15,.75],[-29,5.46,5.09,.4],[-21,5.55,5.02],
    [-17.2,5.6,4.97],[-15.52,5.6,4.52],[-13.85,5.6,3.47],[-12.18,5.6,deck],
    [16,5.6,deck],[31,5.44,deck],[44,5.04,deck],[54,4.44,deck],
    [61.41,3.89,deck,-.73],[63.55,3.37,deck,-1.34],[64.75,2.42,deck,-1.97]];
  if(destroyer118b){
    stations[0][2]=7.02;stations[1][2]=6.67;stations[2][2]=6.26;
    stations[0][3]=6.65;stations[1][3]=5.81;
  }else if(yuki){
    stations[2][1]=2.15;stations[3][1]=3.58;stations[4][1]=4.67;
    stations[16][1]=4.21;stations[17][1]=3.78;
  }
  hull(stations,[[-1.33,.31],[-.86,.69,0x712e22],[-.28,.9,0x8b3e32],[.021,.952,0x863629],
    [.095,.983,iron],[.19,.992,base],[.77,1,steel],[.793,1,base],[.953,1,steel],
    [1,.994,light]],destroyer118b?0x815d4a:yuki?0x7c5544:0x735346);
  lettering(g,id);
  railing(stations,light);
  for(let j=1;j<stations.length;j++){
    const [a,x,h]=stations[j-1],[b,y,k]=stations[j];
    for(const s of sides){
      const u=[s*x,h,a],v=[s*y,k,b];
      quad(base,u,v,[s*Math.max(0,y-.44),k+.01,b],[s*Math.max(0,x-.44),h+.01,a]);
      const count=Math.ceil((b-a)/2.6);
      for(let i=0;i<count;i++){
        const t=(i+.5)/count,w=(x+(y-x)*t)*s,z=a+(b-a)*t;
        if(z< -55||z>61||Math.abs(z+14)<2||Math.abs(z-1.42)<9.3)continue;
        const height=(h+(k-h)*t)*.67;
        tube(base,[w-.14*s,height,z],[w+.09*s,height,z],.184,8);
        tube(glass,[w+.08*s,height,z],[w+.102*s,height,z],.132,8);
      }
    }
  }
  for(const s of sides){
    wire([s*2.02,5.94,-59.4],[s*.91,5.54,-50.02],.1,iron);
    post(dark,s*.91,5.36,-50.02,.71,.416);
    post(steel,s*.91,6.02,-50.02,.15,.52);
    tube(dark,[2.32*s,4.59,-57],[2.18*s,4.59,-58.2],.38,9);
    // Forecastle deck strips and the anchor-chain guides.
    for(let j=1;j<8;j++){
      const [a,x,h]=stations[j-1],[b,y,k]=stations[j];
      for(let i=1;i<=4;i++){
        const pt=(z,w,t,o)=>[s*Math.min(w*.9,i+o),t+.035,z];
        quad(0xb79155,pt(a,x,h,0),pt(a,x,h,.03),pt(b,y,k,.03),pt(b,y,k,0));
      }
    }
    for(const z of [-33,-47,37,54]){
      const x=(z<0?3.46:3.52)*s,y=z<0?5.17:deck;
      box(base,x,y+.081,z,.59,.17,1.72);
      for(const u of [-.51,.51])post(dark,x,y+.13,z+u,.52,.166);
    }
  }
  // Twin mounts, the after pair at different deck heights.
  loft(0,[[3.01,33.13,6.18,14.22,.73,steel],[5.43,33.13,6.18,14.22,.73,steel],
    [5.63,33.13,6.37,14.46,.74,dark]]);
  for(const [z,h,d] of [[-40.52,5.15,-1],[36.68,5.63,1],[46.03,deck,1]]){
    post(base,0,h-.1,z,.57,2.33,16);post(iron,0,h+.43,z,.19,2.36,16);
    loft(0,[[h+.61,z,4.93,5.09,.44,steel],[h+2.86,z-.22*d,4.96,5.57,.46,steel],
      [h+3.37,z-.58*d,4.46,4.82,.38,light]]);
    for(const s of sides){
      const x=s*.977;
      box(dark,x,h+1.97,z+2.54*d,.79,1.47,.28);
      tube(dark,[x,h+1.85,z+d*2.61],[x,h+1.99,z+d*3.39],.32,9);
      tube(base,[x,h+1.95,z+d*3.35],[x,h+2.28,z+d*6.91],.164,10);
      tube(iron,[x,h+2.274,z+d*6.85],[x,h+2.308,z+d*7.13],.185,9);
      box(base,x,h+3.49,z-.46*d,.73,.24,.94);
      box(iron,x,h+3.5,z-.03*d,.42,.107,.14);
      for(const r of [-1,1])box(base,2.48*s,h+1.98,z+r*1.31,.094,1.64,.1);
      wire([s*2.09,h+3.42,z+1.24],[s*2.09,h+3.42,z-1.83],.041,dark);
    }
    for(let i=0;i<7;i++)box(base,0,h+.81+i*.33,z-2.96*d,.71,.072,.282);
  }
  // Faceted wheelhouse, slotted bridge windows, rangefinder, and wings.
  loft(0,[[4.88,-22.65,6.35,11.68,1.05,base],[7.89,-22.65,6.35,11.68,1.05,steel],
    [8.19,-22.65,6.65,11.86,1.12,light],[10.69,-23.44,5.96,8.08,1.17,steel],
    [10.96,-23.44,6.32,8.18,1.13,light]]);
  loft(0,[[10.97,-23.16,6.44,7.43,1,base],[11.89,-23.16,6.44,7.43,1,steel],
    [12.97,-23.16,6.82,7.84,1.04,glass],[13.21,-23.16,7.09,8,1.12,light]]);
  for(let i=-4;i<=4;i++)box(light,i*.552,12.42,-26.99,.074,1.12,.19);
  for(const s of sides){
    for(let i=-3;i<=3;i++)box(steel,s*3.35,12.44,-23.17+i*.859,.17,1.14,.089);
    box(steel,s*3.78,11.18,-22.1,2.05,1.31,3.45);
    box(light,s*3.76,11.87,-22.1,2.25,.16,3.6);
    for(const z of [-22.94,-21.36]){
      wire([s*2.88,8.32,z],[s*4.68,10.75,z],.102,base);
      post(dark,s*4.03,11.88,z,.44,.134);
      tube(base,[s*4.03,12.32,z+.084],[s*4.03,12.41,z-.42],.109,7);
    }
    for(let i=0;i<4;i++){
      const z=-25.5+i*2.1;
      tube(dark,[s*3.14,6.86,z],[s*3.29,6.86,z],.176,8);
    }
    boat(4.19*s,5.89,-13.19,7.8,steel);
    for(let i=0;i<10;i++)box(light,3.3*s,5.67+i*.51,-24,.21,.09,.64);
  }
  post(base,0,13.24,-24.08,1.44,1.69,12);
  post(steel,0,14.62,-24.08,.5,1.37,12);
  if(destroyer118b){
    post(steel,0,15.09,-24.08,.69,1.28,12);
    post(dark,0,15.76,-24.08,.13,1.39,12);
    for(const s of sides){
      // Cowl intakes and projecting platforms on the Type III bridge.
      post(steel,3.41*s,5.21,-18.76,3.94,.681,12);
      tube(base,[3.41*s,9,-18.76],[3.41*s,9.39,-19.39],.646,12);
      tube(iron,[3.41*s,9.38,-19.41],[3.41*s,9.44,-19.58],.526,12);
      box(steel,s*3.44,9.43,-22.41,2.85,.34,5.02);
      rail([4.86*s,9.58,-24.88],[4.86*s,9.58,-19.92]);
    }
  }else if(yuki){
    box(base,0,13.28,-21.98,6.83,.23,4.59);
    for(const s of sides){
      rail([3.35*s,13.42,-23.92],[3.35*s,13.42,-19.78],light,.58);
      post(dark,s*2.59,13.44,-21.51,.71,.173,8);
      tube(steel,[s*2.59,14.09,-21.77],[s*2.59,14.09,-21.15],.25,8);
    }
  }
  tube(base,[-2.5,14.52,-24.08],[2.5,14.52,-24.08],.272,9);
  for(const s of sides)box(dark,s*2.41,14.62,-24.08,.43,.55,.72);
  // Raked elliptical funnels and steam pipes, with conspicuous black caps.
  const funnels=destroyer118b?[[-11.24,15.71,2.49,3.66],[4.84,14.09,3.88,5.73]]:
    yuki?[[-10.92,14.18,4.15,5.95],[5.37,13.1,3.6,4.45]]:
      [[-10.18,14.24,3.89,5.71],[6.22,12.86,3.35,4.86]];
  for(const [z,h,w,l] of funnels){
    const rim=y=>Array.from({length:20},(_,i)=>[w*.5*Math.sin(i*tau/20),y,z+l*.5*Math.cos(i*tau/20)+.205*(y-4)]);
    const shell=(a,b,c)=>{
      const p=rim(a),q=rim(b);
      for(let i=0;i<20;i++)quad(c,p[i],p[(i+1)%20],q[(i+1)%20],q[i]);
    };
    post(base,0,3,z,2.31,2.78,14);
    shell(5,h-1.87,steel);shell(h-1.87,h,black);
    const cover=rim(h);
    for(let i=0;i<20;i++)g.tri(shadow,cover[i],cover[(i+1)%20],[0,h-.25,z+.205*(h-4)]);
    for(const y of [6.62,8.93,h-1.86,h]){
      const r=rim(y);
      for(let i=0;i<20;i++)wire(r[i],r[(i+1)%20],.077,y===h?iron:dark);
    }
    for(const s of sides){
      const x=s*(w*.5+.093);
      tube(base,[x,4.05,z],[x,h-.39,z+.205*(h-4.39)],.175,8);
      wire([x,h-1.85,z+1.54],[s*4.43,deck,z+3.41],.034);
      for(let i=0;i<5;i++)box(dark,s*1.22,4.62,z-2.34+i*.38,1.82,.23,.17);
    }
  }
  // Shielded groups amidships. Kept in the stowed fore/aft position.
  const count=destroyer118b?3:yuki?4:5;
  for(const z of yuki?[-1.22,17.54]:destroyer118b?[-2.79,13.44,22.32]:[-.62,14.77,24.05]){
    const w=count*.747+.31;
    post(dark,0,deck,z,.66,w*.395,14);
    for(let i=-(count-1)*.5;i<=(count-1)*.5;i++){
      tube(base,[i*.747,4.31,z-3.83],[i*.747,4.31,z+3.84],.351,9);
      tube(iron,[i*.747,4.31,z+3.83],[i*.747,4.31,z+3.97],.309,9);
    }
    loft(0,[[4.01,z-.54,w,3.83,.26,steel],[5.63,z-.3,w,3.36,.26,steel],
      [5.84,z-.17,w-.33,2.94,.22,light]]);
    box(dark,0,5.79,z-.69,1.03,.42,1.29);
    box(glass,0,5.94,z+.04,.73,.14,.13);
  }
  if(yuki){
    for(const s of sides){
      for(const z of [-8.31,23.48]){
        box(steel,s*3.35,3.84,z,1.7,1.46,8.46);
        box(light,s*3.35,4.62,z,1.78,.126,8.53);
        for(let k=-2;k<=2;k++)box(base,s*3.35,4.71,z+k*1.67,1.78,.094,.111);
      }
      box(base,3.78*s,5.46,9.71,2.04,.29,4.89);
      for(const z of [8.15,11.22])post(steel,3.71*s,deck,z,2.51,.15);
      rail([4.77*s,5.61,7.31],[4.77*s,5.61,12.1]);
    }
  }
  // Mainmast and after mast with paired diagonal stays and signal halyards.
  for(const [z,h,y] of [[-18.92,24.89,8.32],[30.18,18.15,5.57]]){
    post(base,0,y,z,h-y,.164,7);
    for(const s of sides){
      wire([s*2.4,y,z+1.39],[0,h*.735,z],.131,base);
      wire([0,h-.1,z],[s*3.71,y,z+2.24],.024);
      for(const f of [.74,.887]){
        const x=s*(f>.8?2.91:4.43);
        wire([0,f*h,z],[x,f*h+.14,z],.102,steel);
        wire([x,f*h+.14,z],[0,h,z],.029,iron);
        for(const k of [.56,.8,1])wire([x*k,f*h+.14,z],[s*2.69*k,y,z-.55],.022);
      }
    }
    post(light,0,h*.7,z,.13,1.21);
    post(dark,0,h*.7+.15,z,.63,.86);
  }
  wire([0,24.89,-18.92],[0,18.15,30.18],.035);
  // After searchlight platform and deck fittings.
  box(steel,0,6.04,30.19,6.71,.66,5.65);
  for(const s of sides){
    rail([s*3.29,6.35,27.46],[s*3.29,6.35,32.92]);
    post(base,s*2.27,6.32,30.21,.99,.235);
    tube(dark,[s*2.27,7.3,29.89],[s*2.27,7.34,30.73],.43,12);
    tube(ivory,[s*2.27,7.34,30.71],[s*2.27,7.34,30.81],.363,12);
    for(let i=0;i<4;i++)tube(base,[s*1.37-.41,3.74,57.31+1.14*i],[s*1.37+.41,3.74,57.31+1.14*i],.34,8);
    box(dark,s*1.37,3.29,59.64,1.05,.46,6.08);
    for(const u of sides)wire([s*1.37+u*.55,4.12,56.75],[s*1.37+u*.55,4.12,63.82],.078,steel);
  }
  post(steel,0,deck,64.25,3.45,.083,7);
  hoist(0,6.38,64.25,1.65,1.1,false);
  wire([0,18.15,30.18],[0,6.41,64.25],.027);
}
