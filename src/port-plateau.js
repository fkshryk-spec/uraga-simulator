// PLATEAU 2023 LOD0. © MLIT Project PLATEAU, Pacific Spatial Solutions and
// shiwaku. Coastal subset, projection, height fallback and simplification here.
// https://github.com/shiwaku/mlit-plateau-bldg-pmtiles · https://creativecommons.org/licenses/by/4.0/
// The range index below omits existing local building cells. Recheck against
// loaded local roof footprints when drawing, especially at cell boundaries.
import {plateauFeatures} from './watch-vector.js';
const archive='https://shi-works.com/pmtiles/plateau/PLATEAU_2023_LOD0.pmtiles';
const tag='"61cbecbb64e86630bec37492fcd007aa-47"';
const tileBudget=320*1024,requestLimit=3,roofLimit=3200;
let grid;
export function combineRoofs(osm,pm){
  if(!pm?.outlines.length)return osm;
  for(const p of pm.outlines)p.plateau=true;
  return pm.outlines.concat(osm.filter(p=>{
    let x=0,y=0;
    for(let i=0;i<p.length;i+=2){x+=p[i];y+=p[i+1];}
    x*=2/p.length;y*=2/p.length;
    return !pm.coverage.some(([a,b,c,d])=>a<=x&&x<c&&b<=y&&y<d);
  }));
}
function lookup(i,j){
  if(!grid){
    grid=new Map();
    const b=Uint8Array.from(atob(ranges),c=>c.charCodeAt(0));
    const v=new DataView(b.buffer);
    for(let k=0;k<b.length;k+=11){
      const x=v.getUint16(k,true),y=v.getUint16(k+2,true);
      const p=v.getUint32(k+4,true),size=v.getUint16(k+8,true)+b[k+10]*65536;
      const key=(y>>2)*16384+(x>>2);
      if(!grid.has(key))grid.set(key,[]);
      const spans=grid.get(key),last=spans.at(-1);
      // PMTiles tiles are spatially clustered. Merge adjacent reads,
      // allowing only a short gap when a neighbouring tile is excluded.
      if(!last||p-last.end>4096||p+size-last.start>tileBudget)
        spans.push({start:p,end:p+size,items:[]});
      const span=spans.at(-1);
      span.end=Math.max(span.end,p+size);
      span.items.push({x:(x&3)*128,y:(y&3)*128,p:p-span.start,size});
    }
  }
  return grid.get(j*16384+i);
}
async function readRange(a,b,signal,retry=false){
  const r=await fetch(archive,{signal,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
    cache:retry?'no-store':'default',headers:{Range:'bytes='+a+'-'+(b-1)}});
  if(r.status!==206||r.headers.get('ETag')!==tag||
    r.headers.get('Content-Range')!=='bytes '+a+'-'+(b-1)+'/3134912302'||
    Number(r.headers.get('Content-Length'))!==b-a){
    await r.body?.cancel();
    if(r.status===200&&!retry)return null;
    throw Error('PLATEAU range unavailable');
  }
  const data=new Uint8Array(await r.arrayBuffer());
  if(data.length!==b-a)throw Error('Incomplete PLATEAU range');
  return data;
}
async function unpack(data){
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader=stream.getReader(),chunks=[];
  let n=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    if((n+=value.length)>2*1024*1024){
      await reader.cancel();throw Error('Large PLATEAU tile');
    }
    chunks.push(value);
  }
  return new Blob(chunks).arrayBuffer();
}
function rings(buf,x,y){
  const found=[];
  // Keep one owner for outlines in the vector tile buffer. Outer rings
  // are clockwise in screen coordinates. Ignore holes and empty polygons.
  plateauFeatures(buf,(_,attrs,type,put)=>{
    if(type!==3)return;
    let ring;
    const h=attrs.measured_height>0?attrs.measured_height:attrs.cal_height_m;
    const path={
      moveTo(u,v){ring=[u,v];},
      lineTo(u,v){ring.push(u,v);},
      closePath(){
        const r=ring;
        if(!r||r.length<6||r.length>2048)return;
        let sx=0,sy=0,a=0;
        for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
          sx+=r[i];sy+=r[i+1];a+=r[j]*r[i+1]-r[i]*r[j+1];
        }
        if(a<=0||sx<0||sy<0||sx>=256*r.length||sy>=256*r.length)return;
        for(let i=0;i<r.length;i+=2){r[i]=x+r[i]/4;r[i+1]=y+r[i+1]/4;}
        r.height=Math.max(3,Math.min(350,Number(h)||8));
        found.push(r);
      }
    };
    put(path);
  });
  return found;
}
// One z14 request represents up to sixteen z16 tiles. If a range is missing
// or stale, the caller keeps its existing OSM buildings there.
export async function plateau(i,j,signal){
  if(signal?.aborted||typeof DecompressionStream==='undefined')return null;
  const spans=lookup(i,j);
  if(!spans)return null;
  const timer=AbortSignal.timeout(4500);
  const stop=signal?AbortSignal.any([timer,signal]):timer;
  const outlines=[],coverage=[];
  let bytes=0,budget=tileBudget,requests=0;
  for(const {start,end,items} of spans){
    if(stop.aborted||requests>=requestLimit)break;
    if(end-start>budget)continue;
    budget-=end-start;
    let data;
    try{
      requests++;
      data=await readRange(start,end,stop);
      // Some first requests return a full response. Its stream was
      // cancelled without buffering. Retry once within the same budget.
      if(!data&&requests<requestLimit&&!stop.aborted&&end-start<=budget){
        requests++;budget-=end-start;
        data=await readRange(start,end,stop,true);
      }
      if(!data)break;
    }
    catch{break;}
    bytes+=data.length;
    for(const {x,y,p,size} of items){
      if(stop.aborted)break;
      try{
        const roofs=rings(await unpack(data.subarray(p,p+size)),x,y);
        if(!roofs.length||outlines.length+roofs.length>roofLimit)continue;
        outlines.push(...roofs);
        coverage.push([x,y,x+128,y+128]);
      }catch{/* A damaged sub-tile must not erase the fallback layer. */}
    }
  }
  return !signal?.aborted&&bytes?{outlines,bytes,coverage}:null;
}

// LOD0 2023 coastal range index. Derived from https://github.com/shiwaku/mlit-plateau-bldg-pmtiles (CC BY 4.0).
// MLIT Project PLATEAU / Pacific Spatial Solutions / shiwaku. No feature attributes are embedded.
export const ranges='W+SPX90IkI8aFgBa5I9f9x6Qjw0XAFrkjl8ENpCPdw8AWuSNX3tFkI8AAgBZ5I1fe0eQjzJLAFnkjF+tkpCPsAwAWOSNX12fkI8/AwBZ5I5fnKKQj8MJAFvkkl9frJCP/AEAW+SQX1uukI+MNQBc5JBf5+OQjy8JAFzkkV8W7ZCPhA4AXuSSX5r7kI/3AQBd5JNfkf2Qj/YBAF3kkl+H/5CPhwQAXOSSXw4EkY9uAgBf5JRffAaRj+sVAF/klV9nHJGPsCUAYuSWXyUDBJADCQBi5JdfKAwEkKF+AGHkl1/JigSQcUcAYOSXXzrSBJCPCgBg5JZfydwEkJuIAGHkll9kZQWQG24AYOSVX3/TBZDwIABj5JtfoiT4jxkfAGPkml+7Q/iPafYAYeSYX8gc/o/CogBi5Jhfir/+jysPAWLkmV+1zv+PwCUBY+SZX3X0AJD8EQFj5JhfcQYCkDmQAGTkmF+qlgKQCQIAZOSZX7OYApC2KgBk5JpfacMCkBaJAGTkm19/TAOQMU8AZeSbX7CbA5B1ZwBn5J9fKg/1jykCAGbknl+UFPWPqw4AZ+SeXz8j9Y9lOwBn5J1fpF71jxRUAGbknF+4svWP8oMAZuSdX6o29o/dcQBl5J1fh6j2j/sLAGXknF+CtPaPrqwAZOScXzBh948mJABq5J9fpxL0j8QWAGnkn19rKfSPTV4AaeSeX7iH9I+bBABo5J5fU4z0j6BuAGjkn1/z+vSPNxQAaOSgX3Ncmo+/DABp5KBfMmmaj/sxAGnkoV8tm5qPqwIAauSiXyq7mo8/HgBq5KNfadmaj4MIAGvkol/s4ZqPwwIAa+ShX6/kmo8sJgBq5KFf2wqbj4dIAGrkoF9iU5uPw0QAa+SgXyWYm49nKQBs5KFfjMGbj8F2AGzkol/5v5yPtAIAa+SnX1oEnY9BDQBq5KdfmxGdj0w0AGrkpl/nRZ2PQVgAa+SmXyienY/VEgBr5KVf/bCdj3YQAGrkpF9zwZ2PYRoAauSlX9TbnY9RagBs5KZfgeycj50VAGzkp18eAp2PPAIAauSqXweJn480AgBr5KtfO4ufjyFaAGvkql9c5Z+PMCkAa+SpX4wOoI9/EwBq5KlfCyKgj/AIAGrkqF/7KqCPoQQAa+SoX5wvoI+qEgBs5KhfRkKgj6MEAGzkqV/pRqCPegYAa+SvXyHHoI/qEwBq5K5fC9ugj84DAGvkrl/Z3qCP9zoAa+StX9AZoY9FDgBr5KxfFSihj30uAGrkrV+SVqGPbgcAbOSsX6aHoI+qEwBs5K1fUJugj/gEAGzkrl9FqaCPnRIAbOSvX+K7oI8/CwBr5LNfvxPgjygoAWvksl/nO+GP8GgBauSyX9ek4o+X2gBq5LNfbn/jj9MRAWrksF/4vOiPNQ8AauSxXy3M6I+64wBr5LFf56/pj+oqAWvksF/R2uqPyqUAbOSwX5uA648hOwBs5LFf5vTrj0ywAGzksl8ypeyPvxwBbOSzX/HB7Y8KTQFj5Ldfvr+xj6I2AGLkt19g9rGPA5sAYuS2X2ORso96JgFj5LZf3bezj0P/AGPktV8gt7SPEp8BYOS2X3DTuo95VABh5LZf6Se7j8QKAWHkt1+tMryPge0AYOS3Xy4gvY8FsQBm5LZfhlivj3ZEAGfktl/8nK+PrycBZ+S3X6vEsI9/VABm5LdfKhmxj+gEAGXkt18SHrGPMBYAZeS2X0I0sY/ZIQBk5LZfG1axj3dbAGTkt1+SsbGPLA4Aa+S3XwN7zo+7PABr5LZfvrfOj7v3AGrktl95r8+PCOEAauS3X4GQ0I+J+wBo5LdfzevSj/lOAWrktF8/stuPsCwBauS1X+/e3I/NWQFr5LVfvDjej6jNAGvktF9kBt+PWw0BbOS0X4CazI8sFwFs5LVfrLHNj+B2AGzktl+MKM6PazUAbOS3X9F4zo8yAgBf5LtfqPWXj4m8AF/kul8xspiPOkcAXuS7X2v5mI8lQgBf5LlfXlmZjxEZAF/kuF9vcpmPTAoAYOS4XzPRvY/m7gBg5LlfGcC+j+/KAGHkuF8Ii7+Pqh8AYOS6X7Kqv492OwBg5LtfKOa/j1sDAGTkuF+D6b+PWQcAZeS4X9zwv4/rCwBo5Lhfx/y/j/1vAGjkuV/EbMCPUAsAaeS5XxR4wI+p3wBp5LhfvVfBj9fBAGrkuF+UGcKPvNIAa+S4X1Dswo//eQBr5LlfT2bDjzLcAGrkuV+BQsSPKAQBauS6X6lGxY8yOABr5Lpf237FjySFAGvku1//A8aPiEsAauS7X4dPxo8ABABp5Lpfh1PGjw8JAGzku192l8iPo4QAbOS6XxkcyY8TcQBs5Llf4Y/JjzFtAGzkuF8S/cmPowYAW+S/XzPtk4/hDQBd5Lxf8CqUj9EiAF3kvV/BTZSPOmkAXOS9X/u2lI/zhABc5L5f7juVjw/DAFzkv1/9/pWPiWcAXeS+X4Zmlo9cEQBe5L1f4neWj341AF7kvF9grZaP6AUBX+S8X0izl49gQgBr5LxfllzGj3sDAGzkvF8RYMaPekoAbOS9X1hYx48dBgBb5MNft7Fzj3kGAFvkwl9GPHSPZQMAW+TBX6s/dI8FTQBc5MFfPn9zj3kyAFPkx191e3aP7QMAV+THX4C5dY+SCQBW5MdfEsN1j0sWAFXkx19d2XWPbycAWOTFX0qndI+XAgBZ5MVf4al0jx4NAFrkxF//tnSPLgsAW+TEXy3CdI8HXQBb5MVfNB91j3ghAFrkxV+sQHWP/QUAWeTHX6lGdY+2EgBZ5MZfX1l1j3cuAFjkxl/Wh3WPVCYAWOTHXyqudY9WCwBc5MRfMWJzjw0dAD/ky1/8V46P0D0APuTLX8yVjo9aJgBA5MpfmvB6j7Q5AEDky19OKnuPfDEAQeTLX8pbe48eOQBB5Mpf6JR7jwOqAELkyl/rPnyPu8AAQuTLX6b/fI9u1ABD5MtfFNR9j7gZAUPkyl/M7X6PpzIAQuTJX58uf499AgBE5MlfKmt/j3c0AEXkyV+hn3+PRQgARuTKX0Gsf4/CDABH5MpfA7l/j8cDAEfky1/KvH+PfB0ARuTLX0baf49EgwBF5Mtfil2Aj5NdAEXkyl8du4CP+o0AROTKXxdJgY/qbgBE5MtfAbiBj1agAEjky18Rm3iPsRMAUeTJX0qFdo8hDABQ5Mtfa5F2j4UCAFHkyl/wk3aP7RMAUuTKX92ndo+KBABT5MlfZ6x2j5tSAFLkyV8C/3aPtQQAUuTIX7cDd4+pAgBT5MhfYAZ3j/gOAFTkyF9YFXePFx0AVOTJX28yd4+vGwBV5MhfHk53j/MOADfkz1/L746PCQMAO+TNXya8jo/KBAA75M5f8MCOj30DADnkz19txI6PjhEAOOTPX/vVjo/QGQA85M5fpB2Nj+gLAD3kzV+MKY2Pf2cAPOTNXwuRjY9FLAA85MxfUL2Nj+ULAD3kzF81yY2PHDkAPuTMX1ECjo+rVQBG5MxfV1iCj/8BAEfkzF9WWoKPYS0AS+TOXzYheI/LKQBK5M5fAUt4j24CAEnkzV9vTXiPmQQASOTMXwhSeI8HOwBJ5MxfD414j84HAEvkzV/dlHiPNAYATuTOX2qNd48RBABP5M5fe5F3j/ABAE/kzV9rk3ePUhYAT+TMX72pd4/gOABO5M1fneJ3j+oCAE3kzV+H5XePGggATOTNX6Htd4+iAwBM5M5fQ/F3j4IpAE3kzl/FGniPcQYAUOTMXxFdd49ZMAAr5NNf57SIj9kXACvk0l/AzIiPZwQAKuTTXyfRiI+DAgAs5NJfqtOIj2RoACzk018OPImPOz4ALeTTX0l6iY+aEgAt5NJf44yJj/5iAC7k0l/h74mPZy0ALuTTX0gdio99BgAv5NNfxSOKj/oBAC7k0V+/JYqP9gEAMeTRX7Unio8NCQAw5NJfwjCKjwECADDk01/DMoqPzBsAMeTTX49Oio/IFwAx5NJfV2aKj3SBADLk0l/L54qPmGMAM+TRX2NLi4+VBAAz5NBf+E+Lj5AEADTk0F+IVIuPlwMANuTQXx9Yi4+IBAA35NBfp1yLj0RUADfk0V/rsIuPDhoAOOTRX/nKi4+vBQA45NBfqNCLjx+2ADnk0F/HhoyPBX8AOuTQX8wFjY/YFwAb5Ndfvs2Dj4ACABrk118+0IOP8AEAGeTXXy7Sg48MBgAj5Ndfhx2Fj3BhACfk1V/ToYSPBgIAJuTWX9mjhI8tBAAl5NdfBqiEj/8IACXk1l8FsYSPeAYAJOTXX323hI8KZgAo5NVfiKeIjwECACjk1F+JqYiP9wEAKeTUX4CriI/GBgAq5NRfRrKIj6ECABvk2l+3h4KPBAIAGeTYX7uJgo/6AwAa5NhftY2Cjy4cABrk2V/jqYKPSgMAG+TZXy2tgo+rBgAb5Nhf2LOCj8QuABzk2V+c4oKPfBgAHOTaXxj7go8AAgAe5NpfGP2Cj5IgAB7k21+qHYOPFQsAH+TbX78og48EAgAi5NhfKhmGj6AgACPk2F/KOYaPZd0AI+TZXy8Xh4+mbgAi5Nlf1YWHjy44ACLk2l8DvoePHycAI+TaXyLlh4+pDAAi5Ntfy/GHj4IKACHk219N/IePriIAIOTbX/seiI8BJAAk5NlfpE6Ij5IFACTk2F82VIiPUlMAIOTcX/xCiI+XBgAh5Nxfk0mIjxEFAHPj12TkqkZMBwgAc+PWZOuyRkz/MgBy49Zk6uVGTDECAHLj12Qb6EZMMQIAcePXZEzqRkw3CABw49dkg/JGTI1zAHDj1mQQZkdMkm8AcePWZKLVR0yXFgBw49Vk8fBHTMwmAHfj12SiMTtMBi0AduPXZKheO0y1LAB249ZkXYs7TFqFAHfj1mS3EDxME6wBdOPWZDzrRUzlOQB149ZkISVGTLAzAHXj12TRWEZMFTUAdOPXZOaNRkz+HABv49tkv6UVUAA9AG7j22S/4hVQZA0AcOPbZGQ3Okx8BQBw49pk4Dw6TMsSAHHj2mSrTzpMMQIAcePZZNxROkwOAwBw49lk6lQ6TN1RAHDj2GTHpjpMqHQAcePYZG8bO0z4BAB049hkZyA7TPYDAHXj2GRdJDtMEAsAduPYZG0vO0w1AgBr499kk1oWUKgFAGvj3mS1bxZQ2A0Aa+PdZI19FlALAgBu49xkI/AVULsOAG/j3GTe/hVQuUIAb+PdZJdBFlA8BgBt499k00cWUBYEAGzj3mTpSxZQqg4AcOPdZLgkOkzWBABw49xkjik6TNYNAGPj42QzkzVMRjMAY+PiZHnGNUwvQQBj4+FkcFs4TC8VAGTj4WTvgjhMogwAZOPiZJGPOExXKwBk4+Nk6Lo4TNgdAGXj42TA2DhM3g4AZePiZJ7nOEx7FABm4+NkGfw4TAMCAGjj4WS5DTlMQBQAaePhZPkhOUzpEQBr4+Bk0cc5TG4LAGvj4WQ/0zlMCQIAauPhZEjVOUxjAgBq4+Jkq9c5TDgIAGvj4mTj3zlMfAoAa+PjZF/qOUwGAwBp4+JkZe05TP4FAGjj4mRj8zlMngQAb+PiZFj/OUxtAwBu4+JkxQI6TOwBAGzj42SxBDpMwAMAbOPhZMgWOkzLBQBs4+Bkkxw6TOABAG3j4GRzHjpMKgMAX+PnZAtKt1lbjQFg4+dkFYAzTOpPAGDj5mT/zzNMBWIAZ+PlZEkcMEw2DQBm4+RkfykwTFQ9AGbj5WTTZjBMz20AZePlZKLUMEwGbQBl4+RkqEExTINAAGTj5GQrgjFMjwkAZOPlZLqLMUzfJQBt4+RkAfg5TKIEAGzj5WSj/DlMtQIAX+PoZNP+IVpYOwJf4+lkKzokWhcMAmDj6mQVxSxMlJIAYOPpZBKWLUwSLgFg4+hkJMQuTBmjAG3j7mRRKCJMTwIAbePtZKAqIkxKAgBu4+1k6iwiTNQDAGvj8GQTFiJM3gEAcOP5ZJkoF0whAgB23pplk3vYoAIJAHfemmWVhNigewQAdd6ZZZaZ2KA9CAB13phl06HYoGYcAHTemGU5vtig6gwAdN6ZZSPL2KDWCQCz35xlGxExmGAGALLfnGV7FzGYYxQAsd+cZd4rMZhpBgBx36FlT7ernEIgAHDfoWWR16ucnRIAc9+hZabcrZzoWgBy36FljjeunC5DAHLfoGW8eq6cLBwAc9+gZeiWrpzGQAB036FlrteunHADAHnfoWW5n7ecdYAAhN+iZcR1rZdmBwCP3qplWzrvn4MLAI/eqWXeRe+fcQ0Aj96oZU9T75/vBACQ3qhlHlb1n8wtAJDeqWXqg/Wfxj0Akd6pZbDB9Z+pFQCR3qhlWdf1n4APAJLeqmXZ5vWf+CcAkt6rZdEO9p/+AwCR3qplzxL2n/wCAJDeqmXLFfafwgwAhN+qZSp9rZc1AwBK4Kpl3EScII80AErgq2VreZwg3QgAS+CrZUiCnCD0IwBL4KplPKacIEZYAEvgqWWC/pwg+1wASuCpZX1bnSAIFQBN4Ktl5O2kIEswAEzgqmW9S6UgSDMATOCrZQV/pSBnDACd37NlR/utlzgEAJ3fsmV//62XKggAnt+yZakHrpeNDwCe37NlNheul6MKAJ/fsWXZIa6X3gYAnt+xZbcorpf4CgCe37BlrzOuly4CAJ/fsGXdNa6XGQIAod+xZe/sspc6BACg37FlKfGylw4CAKDfsmU387KX0RMAoN+zZQgHs5ehAgCh37JlqQmzl9cCAKLfs2WADLOXWAMAo9+zZdgPs5fKCACj37Jlohizl0wDAKPfsWXuG7OXpwYAot+xZZUis5ecAgCi37BlMSWzlzMMAKPfsGVkMbOXaBEAROCyZQaBrCBBAgBE4LNlR4OsILMBAJ7ftGXq8q2XOQMAnd+1ZSP2rZeHAgCd37Rlqvitl50CAKPftWUtrbaXwgMAo9+0Ze+wtpc1FwCi37RlJMi2l8kIAKDftGXt0LaXAQIAp9+2ZcumtpdiBgBE4LRl+oSsIEECAETgtWU7h6wgBAMAv97DZTzc45914gC/3sJlsb7kn6x1AL7ewmVdNOWfJzsAvt7DZYRv5Z/56QC93sNlfVnmn+XPALzewmWGiuefvCkAvd7CZUK0558gLAC93sFlYuDnn8EDALzewWUj5Oef9hEAvt7AZRn255/mAQC+3sFl//fnn+ITAL/ewWXhC+ifDVkAwt7DZTgB0Z5DDQDC3sJlew7RnpQaAMDewWUSz9KeS2YAwN7CZV010544XADB3sJllZHTnoU/AMHew2Ua0dOeZR4AwN7DZX/v0550ZgC/3sRlyJXin3RGAcDexGXzVdSe5mYAwd7FZUas1Z5OWwDB3sRllAfWnnNhAMLexGUHadaexgUAw97EZc1u1p52CgDD3sVlQ3nWni9FAMLexWVyvtae2EAAwt7GZUr/1p73+ADD3sZlQfjXng5eAMfex2X/dcKedg4Ax97GZXWEwp57BwDG3sZl8IvCnp0BAcbex2WNjcOe+4MAxd7HZYgRxJ4sOgHE3sdltEvFnsdjAMTexmV7r8We9kIAxd7GZXHyxZ4+HAHF3sVlrw7HnlC7AMTexWX/ycee2wwAxN7EZdrWx578AQDF3sRl1tjHnieKAMbexWW3QcmeEwIBx97FZcpDyp4QMQDL3sdl8S/CniglAMrex2UZVcKeSQ8Ayd7HZWJkwp6LBQDJ3sZl7WnCnuIFAMjexmXPb8KePgQAyN7HZQ10wp7yAQDG3shlDiLonlqnAMfeyGVoyeieHQ4Ay97KZbQtpZ7BGAHK3spldUamnmjyAMneyWVLqquelJYAyN7JZd9ArJ7VEwDI3shltFSsnk4HAMneyGUCXKyewQQAyt7IZcNgrJ7VDgDK3sllmG+snlwoAMveyWX0l6yeumsAy97IZa4DrZ4oFwDM3shl1hqtnp4PAM3eyGV0Kq2e7zkAzd7JZWNkrZ5XiADM3slluuytnjh6AMzeymXyZq6eX/0AzN7LZVFkr54c7QDN3stlbVGwniQdAc3eymWRbrGen5sAzt7KZTAKsp5fewHO3stlj4WznrplAc/ey2VJ67SeBgcBz97KZU/ytZ5SfwHO3slldLS4nvH/ANDeymX/FWSeTIcB0N7LZUudZZ67NAHR3stlBtJmnib1ANLey2XVUmqe8uMAz97NZS+Jlp56YQHP3sxlqeqXniY9Ac7ezGXPJ5mesL0Azd7MZZ/kmp6HhgDT3s9ldZqKnn8dANLezmWD84qektoA097OZRXOi56DrQDT3s1lmHuMniYyAdPezGW+rY2e1g0B0t7MZZS7jp7B4ADS3s1lVZyPnoS+ANHezWXZWpCe6noA0d7MZcPVkJ6TjQDQ3sxlVmORnizfANDezWWCQpKeTiAB0d7OZe/7k54J4ADU3sxldhKAnoSsANTezWX6voCe7oAB1d7NZeg/gp7BuQDW3s1l7XiFngN7ANbezmXw84We2qIA197OZcqWhp71tgDX3s9lv02HnulcANbez2WoqoeeD2AA1d7PZbcKiJ5ClwDV3s5l+aGInnw2AdTezmV12Imec7IA1N7PZeiKip6NDwDZ3s9lSBknng43ANjez2VWUCeecHEA2N7OZcbBJ55kCwHV3tBlBDTenQS+ANfe0WXciuWdvhoB1t7QZVXo553G4wDX3tBlG8zonUi7ANje0GVjh+mdem0B2N7RZd306p1k3QDZ3tFlQdLrnS2fANne0GVuceydNsgA2t7QZaQ57Z2CWgDb3tBlJpTtnQYEANve0WUsmO2dgG8A2t7RZawH7p1CgwDa3tJl7orunQtLANve0mX51e6dD14A297TZQg0753FBgHa3tNlzTrwnXTGANne0mXVBfGdJAMA2N7SZfkI8Z3xIADf3tNlgz8Znm15Ad/e0mXwuBqeSzQB3t7SZTvtG541GwHe3tNlcAgdntdnAd3e02VHcB6e1qcB3N7TZR0YIJ5o6ADc3tJlhQAhngxIAN3e0mWRSCGe7owB3d7RZX/VIp4/2ADc3tFlvq0jnsylAOHe02U7GxudDLgB4N7TZUHnHp0smQHc3tRlns4FnjwGAd3e1GXa1AaeXDcB3t7UZSpKFp6bMwHf3tRlxX0Xnr7BAeDe1GVtgCCdnq0B4d7UZQsuIp1IbgHi3tRlopEunfYrAePe1GWYvS+dRm4Av97jZTdkm5/7RgC/3uJlu7Sbnx9pAMHe4WVxazKfHscBwN7hZY8yNJ9T3gDA3uJl4hA1n769AMDe42WgzjWfd1EAwd7jZRcgNp/K3ADB3uJl4fw2n6MFAcLe4mWEAjifnVIAwt7jZSFVOJ9eBwDD3uNlf1w4n75XAMPe4mU9tDifr+sAw97hZeyfOZ8heQHC3uFlDRk7n8BFAcLe4GXNXjyfUoABxt7jZRqzQZ9UtgDF3uNlbmlCn2ABAcXe4mXOakOf06YAxN7iZaERRJ9sTwHE3uNlDWFFn4buAL/e5GW6MZuffTIAwt7mZQA2TZ+zCwDC3uRls0FNn/kLAMLe5WWsTU2fMR8Awd7lZd1sTZ98KgDB3uRlWZdNn3qJAMDe5GXTIE6fVioAwN7lZSlLTp/6EgDA3uZlI15On1MGAMHe5mV2ZE6f2wgAxN7kZZNPRp/sAgDF3uVlf1JGn9TnAMXe5GVTOkefn1YAxt7kZfKQR59ilgDG3uVl3RpJn2XTAMbe5mVC7kmfpHsAxt7nZSJXS59N4gDF3udlbzlMn2BYAMXe5mXPkUyfMaQA497lZebe9ZzxAQDF3uhllXROn/A4AMbe6GWFrU6fN3MA2N7pZYEehJ9+BwDH3u5lUW1On08FAMfe7WWgck6f9QEAyd7tZdOJUZ+OWwDI3u1lYeVRn4wPAMje7mXt9FGf+S0Ayd7vZeYiUp/6CADJ3u5l4CtSn6DAAMre7mWA7FKfJIcAyt7vZaRzU5/+CgDL3u5lon5Tn/JeAMve7WWU3VOf4SAAyt7tZXX+U5+nGgDL3uxlbT1Un6M+AMze7WV34VWfMT0AzN7uZageVp8tFgDM3u9l1TRWn4YLAM3e72VbQFaf+CMAzd7uZVNkVp/HGgDO3u5lGn9WnzWmAM/e7mVQ3lefFtAA0t7uZTvsjJ/yAQDR3u5lVIKNn5wdANDe7mXwn42fQVgAWt/uZXG4kZwFAgDL3vNlFpaVn4gcAMre82WespWfHwwAyt7yZb2+lZ/2MgDL3vJls/GVn7hTAMne82VrRZafkwMAzd7xZXcllZ+4BQDM3vFlLyuVny4FAMze8mVdMJWf9VEAzd7yZVKClZ/TEADN3vNlJZOVn/ECAG/f8mUnbGCbuwUAb9/zZeJxYJsSBwAj3vRlAUCkoW8DAMPe92V5/ZqfcwIAx973ZffcmJ+OMADH3vZlhQ2Zn3aeAMbe9mX7q5mfwggAxt73Zb20mZ9+AgDE3vdlO7eZn+UGAMTe9mUgvpmfbwoAxd72ZY/ImZ+UCgDG3vVlI9OZnzkoAMfe9WVc+5mfHQIByN70Zf5Ilp9hCQDI3vVlX1KWn03BAMne9WWsE5eftYwAyd70ZWGgl5+YOADK3vVliNyXn+QBAMre9mVs3peflwMAyd73ZQPil5/IDADJ3vZly+6Xn7mAAMje9mWEb5ifVGoAyN73ZdjZmJ8fAwDM3vdl2j+Tn4oCAMze9mVkQpOfORcAzd72ZZ1Zk58ADADN3vVlnWWTn6kJAM3e9GVGb5OfmBIA6N71ZUFu9ZzsAQCV3vllDtmln1USAJXe+2Wk+qWfCQIAld76Za38pZ+BAwDE3vhl7P+an4ARAMTe+WVsEZufrQQAxd75ZRkWm5/ZDgDH3vhl8iSbn38CAMbe+WVxJ5ufSQoAit7/Zeouq58VAgB63/xlleU7mxYCAHrf/WWr5zubVwQAEeD/ZcqO1h4OAgB73wNmA1Q0qd8BAGbeBGZ+hAildgYAZ94EZvSKCKXKJgBn3gVmvrEIpUgPAWbeBWYGwQml3WIAZt4GZuMjCqUuMwBn3gZmEVcKpVsJAGfeB2ZsYAqlTC0AZt4HZriNCqU8fgBr3gZmOx4Wpf8LAGreBmY6KhalEQ0Aad4GZks3FqXkCgBp3gVmL0IWpTobAGjeBWZpXRalS2sAaN4EZrTIFqVHIQBp3gRm++kWpZUHAGreBGaQ8RalDgUAat4FZp72FqVeCgBr3gVm/AAXpbsaAGveBGa3GxelOwMAbN4FZo8JFqUUAgBs3gZmowsWpZgSAD/fB2ZLJsWnWBAAQN8HZpsHEKhuFwAB4AZm755IABgCAAHgBWYHoUgAnQwAAOAFZqStSAD8BgAL4AdmoLRIAL8EAGfeC2Z81BSleA0AZ94KZvThFKU6BgBm3gpmLugUpf4nAGbeC2YsEBWlTTMAZd4KZnlrFaUEBgBm3ghmQ3MVpQAEAGfeCWZDdxWl7hUAZ94IZjGNFaW5CgBo3ghm6pcVpZMBAGreCGZ9mRWlbAcAat4JZumgFaViAgBp3gtmS6MVpQERAGneCmZMtBWl1xUAaN4KZiPKFaULDQBo3gtmLtcVpfIQAG3eC2Yt/xWlxgEAbN4LZvMAFqXDAQBs3gpmtgIWpdkGAD/fCGajNsWnIQcAQN8IZj0ZB6i+BwBE3wlmJUsIqAM7AETfCmYohgiolisARd8KZr6xCKh6EQBH3wtmOMMIqMIGAEjfC2Yrzv6nNjoAC+AJZq2LSAB6DwAL4AhmJ5tIAMgDADzeDma8ETCkXAMAXd4NZjzj7KTeKQBe3g1mAmrtpMQCAF/eDWbGbO2k4ggAYd4NZhAXE6XVEQBg3g1m5SgTpd86AGHeDmbC2xOlHzoAYt4OZuEVFKVaDQBj3g5mOyMUpf8XAGPeDWY6OxSlawgAYt4NZqVDFKXDAQBk3gxmZVQUpZQBAGXeDGb5VRSlxQMAZd4NZr5ZFKUwLQBk3g1m7oYUpeYKAGTeDmbUkRSlYgQAZd4OZjaWFKXhCwBm3g5mF6IUpb8EAGfeDmbWphSlGgIAZ94NZvCoFKUfDQBm3g1mD7YUpdAHAGbeDGbfvRSlugwAZ94MZpnKFKXjCQBo3gxmIOgVpcQKAGneDGbk8hWlrQMAaN4NZpH2FaWcCABH3w5mVIcGqAEmAEffDWZVrQaoQTMAR98MZpbgBqinOABI3wxmYQj/p8GfAEjfDWYiqP+nyWQASd8NZusMAKjCZQBJ3wxmrXIAqKJdAEvfDWZphQGo4qYASt8NZkssAqgAcABK3w5mS5wCqD71AEvfDmaJkQOo8bQAS98PZnpGBKgGgwBK3w9mgMkEqM9oAEnfD2ZPMgWomzkASd8OZuprBahAbwBI3w5mKtsFqO5nAEjfD2YYQwaoFDsAT98PZsIX56cDrQBO3w9mWALppxuSAE3fD2ZzlOmntowATN8PZikh6qelXABM3w5mzn3qp5OWAE3fDmZhFOunF8YASt8QZm3z4KfyPABL3xBmXzDhp3RRAE/fEmbzmOOnXRkATt8SZlCy46dnDwBN3xFmPDvkp54zAEzfEWbabuSnfT4ATN8QZlet5Kd6awBN3xBm0Rjlp/iHAE7fEGbJoOWncXMATt8RZjoU5qeTSgBP3xFmzV7mp6VAAE/fEGZyn+anUHgAU98TZjgH1afDGwBS3xNm+yLVp/I0AFLfEmbtV9WnmBcAU98SZoVv1adXDQBT3xFm3HzVp0cIAFLfEWYzR9anHBoAUd8RZk9h1qdL8wBR3xBmmlTXp0hxAFDfEGbixdenRbYAUN8RZid82Kdm5QBQ3xJmjWHZp1N9AFHfEmbg3tmniUwAUd8TZmkr2qc5FABQ3xNmoj/ap98fAFbfE2bPi9On3w8AVN8SZirY1KepBwBV3xNmeu3Upy0QAFTfE2an/dSnkQkAG+ASZu29QQDSTQBS3xRm5Nfap/ISAFPfFGbW6tqnvCEAU98VZpIM26eSMgBX3xdm0h7Sp/cEAFffFmbJI9KnSwkAVt8WZhQt0qdpKgBV3xZmNqfSp3gtAFXfFWau1NKnGhQAVN8VZsjo0qcOEQBU3xRm1vnSpwgZAFXfFGbeEtOnrwcAVt8UZo0a06ejCwBW3xVmMCbTpzIcAFffFWZiQtOnlygAV98UZvlq06eaDgBY3xVmqMnRp3YLAFnfFWYe1dGnuQgAWt8VZj3r0af8BwBa3xZmOfPRp/MFAFvfF2Ys+dGn5xMAWt8XZhMN0qfsBABZ3xdm/xHSp2ECAFjfFmZgFNKnLQcAWN8XZo0b0qdFAwBc3xdmWkvPp70aAHPeGWa5ehqlNAUAct4ZZu1/GqUuEQBx3hlmG5EapaECAHbeG2Ygnhml8wMAd94ZZhOiGaU6BQB23hlmTacZpXQDAHXeGWbBqhmlvwMAdN4aZoCuGaVbDAB13hpm27oZpdMXAHXeG2au0hmlBGMAdN4bZrI1GqUHRQB53hlmoXsXpY8DAHjeGWYwfxelMwQAeN4aZmODF6WrBQB43htmDokXpSomAHneG2Y4rxelbKcAed4aZqRWGKV7HwB63hpmH3YYpQEEAHreG2YgehilGSMAe94bZjmdGKUvDABZ3xhmEIjOp6EKAFrfGGaxks6nOxEAW98ZZme/zqepJwBb3xhmEOfOp3MmAFzfGGaDDc+nEBwAXd8YZpMpz6f8BABd3xlmjy7Pp+ABAFzfGWZvMM+n3xEAXd8aZntJz6ffAQA33h5m7ckvpIAEADfeH2Ztzi+krBAAcd4dZtakGqUCAwBx3hxm2KcapcsMAHLeHGajtBqlzAEAc94cZm+2GqUABQBx3h9mb7sapV4iAHHeHmbN3RqlIBQAd94fZvIiGaVgAgB23h9mUiUZpbQ8AHTeHGbfZxmlXCAAdd4cZjuIGaXTCgB63h5maKkYpcYBAHveHWYuqxil9gMAe94cZiSvGKVMRwB63hxmcPYYpVINAHreHWbCAxml+QMAed4dZrsHGaVrAwB53hxmJgsZpRYTAHjeHmY8HhmlygEAeN4fZgYgGaXsAgBm3x5m+AsRqSovAGffHmYiOxGpmRIAZ98dZrtNEanqDQBm3x1mpVsRqZkHAGjfHWaMlBKpchMAN94iZgztGqRqDQA33iFmdvoapCNiADfeIGaZXBukaTMAcd4hZt0IHqURBABx3iBm7gwepY8EAHLeIGZ9ER6lzwEAc94hZkwTHqVpAgBy3iFmtRUepfUCAHLeImaqGB6lxgEAdN4hZnAaHqVkAgB03iBm1BwepWMCAHXeIGY3Hx6lxwEAdt4gZv4gHqXDJwB33iBmwUgepRUGAHjeIGbWTh6lXAIAMd4rZkaJGqTLAQAw3itmEYsapGsCADHeKmZ8jRqkLhkAMd4vZoxHGqRfAgAw3i9m60kapKETADDeLmaMXRqkPRUAMd4uZslyGqQkBQC43y5mHvB8qqgFADHeMWaxqRikygEAmN83ZunLRanxAgC43zZmEOx8qg4EAJffOWZqOjqp9FEAmN84Zl6MOqnaJwCY3zlmOLQ6qXpgAJnfOWayFDupbUgAmd84Zh9dO6nIGQCa3zhm53Y7qdoKAJvfOWbhjzupBSIAmt85ZuaxO6mtMACa3zpmk+I7qZfpAJvfOmYqzDypiiwAm987ZrT4PKlFQACa3ztm+Tg9qRYqAJnfO2YPYz2p7hwAmd86Zv1/PanhgQCY3zpm3gE+qakoAJ/fO2bmyD+pG7QAnt86Zs3NQKk1HACe3ztmAupAqThqAJ3fO2Y6VEGpgh8AnN87ZrxzQakQKACc3zpmzJtBqSMmAJ3fOmbvwUGpskoAnN85ZisRQqm4OgCg3ztmQPKxqcV7AJzfPGYXjz6pBQYAnd88ZhyVPqmzEwCd3z1mz6g+qeAKAJ/fPmZmNz+p8A0An989ZlZFP6kEEACe3z1mWlU/qUgaAJ7fPGaibz+pOyYAn988Zt2VP6kJMwCg3zxmBW6yqQ0bAKHfPGYSibKp3B8Aod89Zu6osqkWCgCg3z1mBLOyqZ0aAKDfPmahzbKpygMAod8+ZmvRsqnpAwCi3z5mVNWyqWolAKPfPma++rKpJEAAo989ZuI6s6korwCi3z1mCuqzqf2IAKLfPGYHc7SpzR8BpN89ZuAZual2bgCk3z5mVoi5qQEPAKXfPmZXl7mpOwcApt8+ZpKeualaMACm3z9m7M65qYQQAKbfQmaEa7Kq6RgAp99CZm2EsqpjAwCn30Fm0IeyqjAtAKffQGYAtbKqNAcApt9AZjS8sqpuAwCm30Fmor+yqqkSAKvfQ2Z1lKiqigoAqt9DZv+eqKrvHgCq30Jm7r2oqjdeAKvfQmYlHKmqTFcAq99BZnFzqaqWlwCq30FmcxeqquaHAKnfQWZZn6qqJWoAqd9AZn4Jq6oTNACo30BmkT2rqu5GAKjfQWZ/hKuqiTcAqN9CZgi8q6oDCgCp30JmC8arqhYeAKnfQ2Yh5Kuq3gsAqN9DZv/vq6r/EgCs30JmzoWkqop0Aa3fQmZY+qWqIKABrd9DZniap6qR0ACs30NmCWuoqmwpAKrfRGYmZq2qJDEAq99EZkqXrapoUwCv30Zm0+yeqkUQAK7fRmYY/Z6q5AoArd9FZqAHoKqNOACs30VmLUCgqtUmAKzfRGYCZ6Cqb40Ard9EZnH0oKocMwCx30dmM+ybqvMOALDfRmYm+5uqogMAsN9HZsj+m6oPDgCx30hmLBmcqjgCAP/cT2aIizC1VgMA/9xTZux5MLW6BQD/3FJmpn8wtf0JAP/cUGajiTC15QEAKd1WZhAtU6xXAwD/3FtmHwYpteliAP/cWmYIaSm1+RkB/9xZZgfZLrXcDgAD3VtmlnGZq9koAALdW2Zvmpmr5TwAAd1bZlTXmasEVwAA3VtmnHycq8pHAAbdW2a14K6rrS8BBd1bZmIQsKtL1QAE3VtmreWwq4gTAA/dW2aFU+Wr+pAAE91bZnOc+KsUFgAS3Vtmh7L4q8JFABHdW2ZJ+Pirg1YAEN1bZl/H+auIWQAn3VtmZRBerEsaACbdW2awKl6sLSwAJd1bZt1WXqwIKgAk3VtmOLterKc0ACjdW2ZCmlGsHQUAUd5bZprnH6XjAQBR3lpmfekfpb0aAP/cX2YzWie1O3gA/9xeZm7SJ7WAigD/3F1m7lwotRkoAP/cXGaXzyi1iDYAAN1cZmbEnKvLFQAB3V1mMdqcq0saAADdXWZ89JyrERUAAN1eZo0JnauGQQAA3V9mE0udq2pPAAHdX2Z9mp2r1jEAAd1eZlPMnasLIwAC3V5mXu+dq5snAALdX2b5Fp6r9zkAA91fZvBQnqu1IAAD3V5mpXGeqyQKAAPdXWbJe56rtBoAAt1dZn2Wnqt0IQAD3Vxm8beeq8QIAATdXGa1wJ6r+QgABd1cZq7JnqsdNQAF3V1my/6eq0dcAATdXWYSW5+rOhAABN1eZkxrn6s9DQAE3V9miXifq7EvAAXdX2Y6qJ+r/wgABd1eZjmxn6v2WAAG3V5mLwqgq2XIAQbdXWYpv6erbZEBEN1cZucg+qs+1AAR3VxmJfX6q4TvABHdXWap5PuravsAE91dZrnzA6z1wgAS3V1mrrYErDtOARLdXGbpBAasAP8AE91cZukDB6yRywAj3V9m0fdfrHHVACTdXGbf716sUAIAJN1dZi/yXqzNHwAl3V1m/BFfrKUVACXdXGahJ1+sGi4AJt1cZrtVX6xBHgAn3Vxm/HNfrGQMACfdXWZggF+sUAoAJt1dZrCKX6zKAgAm3V5meo1frCgCACfdXmaij1+sKAkAJd1fZsqYX6z9CQAl3V5mx6JfrOgNACTdXmavsF+sExIAJN1fZsLCX6wPNQAo3V1mtpZRrIwDAGHeX2Z647SlKp8AA91jZn4vSq3dFwAC3WJmYmVKrbh6AQPdYmYa4EutyBUBA91hZuL1TK2M1QED3WBmbstOrRKwAALdYGaAe0+tp6oAAt1hZicmUK2EuAAB3WFmq95QrUZDAQHdYGbxIVKtuOwAAN1gZqkOU60yfwAH3WNmpd48rSa0AAbdY2bLkj2tptAABt1iZnFjPq0J1gAF3WFmfnBFrVdOAQTdYGa4TketU6UABN1hZgv0R60ruwAE3WJmNq9IrRmdAAXdYmZPTEmta4kABd1jZrrVSa3UUQAE3WNmjidKrfAHACPdYWZlwmSsdVYAI91gZnXgZqy1FAEk3WBmKvVnrBBHACTdYWY6PGisyjEAJd1hZgRuaKwMJgAl3WBmEJRorGsDACfdYWZ7l2ismQgAJt1hZhSgaKzrFAAm3WJm/7RorJRqACfdYmaTH2msdAQAJt1jZgckaazOKAAl3WNm1UxprLlKACXdYmaOl2msgGMAJN1iZg77aaxdGABh3mBm7tS4pR71AQXdZWayEzytTBMABd1kZv4mPK2dNgAG3WRmm108rVZSAAbdZWbxrzytvx4AB91kZrDOPK31DwAI3WRmxuM7rbkcAB/dZ2bz1pSsikEAH91mZn0YlaxqJgAi3WdmnCFqrBIEACLdZmauJWqsNBoAI91mZuI/aqxrCQAj3WVmTUlqrGsGACHdZWa4T2qsDxQAIN1lZs1waqzrQgAg3WZmuLNqrJcSACHdZmZPxmqsWU8AIN1nZqgVa6wVIQAl3WRmaxNqrOgHACbdZGZTG2qsSQYADN1oZspaC61EBgAN3WhmDmELrYajAA3daWaUBAytKesADN1pZr3vDK3VDgAM3Wpmkv4MrfUrAAzda2aHKg2turkADd1rZkHkDa1xQQEN3WpmsiUPrYBPAQ7damYydRCt3gABDt1rZhB2Ea31WgEP3WtmBdESrVqKAA/damZfWxOtGSQBDt1pZsBtFa2tVQEQ3WtmzAz1rBz5AB/da2ZQ+5KsmHQAH91qZuhvk6zjcgAf3Wlmy+KTrBUNAB7daWbg75OsdDsAHt1oZlQrlKwhiAAf3WhmdbOUrH4jACDdama9NmusSA0AIN1rZgVEa6zgBwAP3Wxm+/oEreZPAA7dbGbhSgWtH04BDt1tZgCZBq28nAAN3WxmItoHrY/2ABHdbGbFvAOtDTIAEN1sZtLuA63hKQAg3Wxm5UtrrFMJACHdbGY4VWusEAcAId1tZkhca6z6FwAg3W1mQnRrrEA6ACHdbmaiRm2sRcoAIt1uZucQbqzaWQAj3W5mjI5urM4HACPdbWZalm6sFQsAIt1tZm+hbqxsMQAk3W1m29JurMgDAA==';
