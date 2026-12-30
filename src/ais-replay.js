import {findReports,voyageHistory,sampleHistory} from './ais-history.js';
import {prepareHull,labels} from './watch-vessels.js';

const stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ');
export function replayPanel({root,signal,tr,open,leave,current}){
 const panel=document.createElement('section');
 panel.id='obsArchive';panel.className='glass';panel.hidden=true;
 tr.html(panel,tr=>`
   <div class="row"><strong>${tr('船の航跡を再生','Vessel replay')}</strong><button class="push" data-hide aria-label="Close">×</button></div>
   <form class="row"><input aria-label="AIS" name="vessel" autocomplete="off" minlength="2" maxlength="36" required placeholder="${tr('船名の先頭か MMSI','Name prefix or MMSI')}"><button>${tr('検索','Find')}</button></form>
   <select aria-label="AIS results" size="3"></select>
   <label>UTC <input type="datetime-local"></label>
   <div class="row"><select aria-label="Duration"><option value="24">24 h</option><option value="6">6 h</option><option value="1">1 h</option></select>
   <button data-go>${tr('この船を再生','Play track')}</button></div>
   <small aria-live="polite"></small>
   <small>${tr('検索語は Open Waters に送信します。船名は表示せず、船型と識別番号の末尾で区別します。','Query sent to Open Waters. Results use type and masked identifier.')}</small>`);
 const strip=document.createElement('aside');
 strip.id='obsPlayback';strip.className='glass';strip.hidden=true;
 tr.html(strip,tr=>`<div class="row"><strong></strong><button class="push">${tr('現在に戻る','Exit replay')}</button></div><input type="range" min="0" step="1" aria-label="UTC"><small></small>`);
 root.append(panel,strip);
 const q=s=>panel.querySelector(s),notice=tr.message(q('small')),range=tr.message(strip.querySelector('small'));
 const options=q('select'),date=q('input[type=datetime-local]'),slider=strip.querySelector('input');
 const field=q('input[name=vessel]'),go=q('[data-go]');
 date.value=stamp(Date.now()-86400000).replace(' ','T');
 let controller,ships=[],record=null;
 function select(list){
   ships=list;
   options.replaceChildren(...list.map((s,i)=>new Option(tr(...labels[prepareHull(s).kind])+'  ···'+String(s.id).slice(-4)+'  '+stamp(s.seen).slice(0,10),String(i))));
   options.selectedIndex=list.length?0:-1;go.disabled=!list.length;
 }
 tr.onChange(()=>{
   const index=options.selectedIndex;
   select(ships);options.selectedIndex=index;
   if(!record)strip.querySelector('strong').textContent='';
 });
 function cancel(){controller?.abort();controller=new AbortController();return controller.signal}
 function failed(s,e){if(!s.aborted)notice(()=>e.message==='429'?tr('照会上限。少し待ってください','Rate limited. Try later.'):tr('取得失敗。日時と通信をご確認ください','No response. Check time and network.'))}
 signal.addEventListener('abort',()=>controller?.abort(),{once:true});
 q('[data-hide]').onclick=()=>{cancel();panel.hidden=true;};
 root.querySelector('#obsHistory').onclick=()=>{
   panel.hidden=!panel.hidden;cancel();
   if(panel.hidden)return;
   const s=current();
   if(s?.observed&&!s.replay){select([s]);notice(()=>tr('選択中の船 · 最終受信 ','Selected · last report ')+stamp(s.seen));}
   else if(!ships.length){select([]);notice(()=>tr('選択した船か、検索した船の過去を表示','Select a vessel or search above.'));}
 };
 q('form').onsubmit=async e=>{
   e.preventDefault();const s=cancel();select([]);notice(()=>tr('検索中…','Looking up…'));
   try{
     const list=await findReports(field.value,s);if(s.aborted)return;
     select(list);notice(()=>list.length?tr('候補と最終受信日 · ','Matches and last reports · ')+list.length:tr('表示できる民間船が見つかりません','No eligible vessel'));
   }catch(err){failed(s,err)}
 };
 go.onclick=async()=>{
   const ship=ships[options.selectedIndex],start=Date.parse(date.value+'Z');
   if(!ship||!Number.isFinite(start)||start>Date.now()){notice(()=>tr('過去の日時を指定してください','Choose a past date'));return;}
   const s=cancel();notice(()=>tr('航跡を取得中…','Loading track…'));
   try{
     const data=await voyageHistory(ship,start,+q('[aria-label=Duration]').value,s);
     if(s.aborted)return;
     if(!data||data.positions.length<2){notice(()=>tr('この時間帯は再生できる受信点が不足しています。','Insufficient permitted reports in this period.'));return;}
     const first=data.positions[0],last=data.positions.at(-1);
     const hull=prepareHull({...ship,...sampleHistory(data.positions,first.time),replay:true,origin:first,
       acquiredAt:first.time,name:'AIS ···'+String(ship.id).slice(-4),destination:'',track:data.positions});
     const span=(last.time-first.time)/1000;
     record={data,hull,span,at:first.time};panel.hidden=true;strip.hidden=false;slider.max=span;slider.value=0;
     range(()=>stamp(first.time)+' — '+stamp(last.time)+' UTC · '+data.positions.length+tr('点',' fixes')+(data.truncated?tr(' · 上限あり',' · capped'):''));
     open(record);
   }catch(e){failed(s,e)}
 };
 strip.querySelector('button').onclick=leave;
 return {
   slider,close(){strip.hidden=true;record=null;controller?.abort();panel.hidden=true;},
   update(seconds){
     const t=record.at+seconds*1000,fix=sampleHistory(record.data.positions,t);
     slider.value=seconds;
     strip.querySelector('strong').textContent=tr('過去AIS ','History ')+stamp(t)+' UTC · '+(fix?tr('受信点間を補間','Interpolated'):tr('欠測','Gap'));
     if(fix)Object.assign(record.hull,fix);
     return !!fix;
   }
 };
}
