// A public, temporary MQTT test channel for simulated ships. No retain,
// credentials, device identifiers, AIS data, broker history or private GPS.
// Only open after an explicit opt-in. QoS 0, clean sessions, fail closed.
const endpoint='wss://broker.emqx.io:8084/mqtt';
const topic='uraga-sim/sea/v1/echo';
const encoder=new TextEncoder(),decoder=new TextDecoder();
const field=s=>{const b=encoder.encode(s);return [b.length>>8,b.length&255,...b];};
function packet(type,bytes=[]){
  let n=bytes.length;
  const header=[type];
  do{const chunk=n%128;n=Math.floor(n/128);header.push(chunk+(n?128:0));}while(n);
  return Uint8Array.from([...header,...bytes]);
}
export const encodePosition=pose=>packet(0x30,[...field(topic),...encoder.encode(JSON.stringify(pose))]);
// Only accept complete QoS 0, non-retained, small messages on this exact topic.
export function readPosition(data){
  if(!(data instanceof Uint8Array)||data[0]!==0x30||data.length>300)return null;
  let j=1,size=data[j++];
  if(size&128)size=(size&127)+128*data[j++];
  if(size!==data.length-j||data[j++]!==0||data[j++]!==topic.length)return null;
  if(decoder.decode(data.subarray(j,j+topic.length))!==topic)return null;
  try{return JSON.parse(decoder.decode(data.subarray(j+topic.length)));}catch{return null;}
}
export function connectGhosts(id,receive,update){
  let socket,timer,alarm,heartbeat,closed=false,alive=false,delay=3500;
  const send=p=>{if(socket?.readyState===1&&socket.bufferedAmount<4096)socket.send(p);};
  function lost(){
    alive=false;clearTimeout(alarm);clearInterval(heartbeat);
    if(closed)return;
    update(false);timer=setTimeout(open,delay);delay=Math.min(delay*2,60000);
  }
  function open(){
    if(closed)return;
    try{socket=new WebSocket(endpoint,'mqtt');}catch{return lost();}
    const s=socket;s.binaryType='arraybuffer';
    alarm=setTimeout(()=>s.close(),12000);
    s.onopen=()=>send(packet(0x10,[...field('MQTT'),4,2,0,30,...field('ur'+id)]));
    s.onclose=lost;
    s.onmessage=e=>{
      if(closed||!(e.data instanceof ArrayBuffer)||e.data.byteLength>300)return;
      const m=new Uint8Array(e.data);
      if(m[0]===0x20&&m[1]===2&&m[3]===0){
        send(packet(0x82,[0,1,...field(topic),0]));
      }else if(!alive&&m[0]===0x90&&m[1]===3&&m[2]===0&&m[3]===1&&m[4]===0){
        alive=true;delay=3500;clearTimeout(alarm);update(true);
        heartbeat=setInterval(()=>{send(packet(0xc0));alarm=setTimeout(()=>s.close(),9000);},16000);
      }else if(m[0]===0xd0)clearTimeout(alarm);
      else if(alive)receive(readPosition(m));
    };
  }
  open();
  return {send(data){if(alive)send(encodePosition(data));},
    close(){closed=true;clearTimeout(timer);clearTimeout(alarm);clearInterval(heartbeat);
      if(alive)send(packet(0xe0));socket?.close();}};
}

export function connectLocal(id,receive,update){
  const channel=new BroadcastChannel('uraga-sim-local-v1');
  let closed=false;
  channel.onmessage=e=>{if(!closed&&Array.isArray(e.data))receive(e.data);};
  queueMicrotask(()=>{if(!closed)update(true);});
  return {send(a){if(!closed)channel.postMessage(a);},close(){closed=true;channel.close();}};
}
