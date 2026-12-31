// One output gain per category on the existing shared Web Audio context.
// Keep the old routes untouched until the helm has installed its sound UI.
let mix;
const channels=new Map();
export function bridgeGain(key){
  if(!mix)return 1;
  if(!mix.enabled||mix[key]===false)return 0;
  return mix.volume/100*(key==='telegraph'?(mix.telegraphLevel??100)/100:1);
}
export function updateBridgeMix(settings){
  mix=settings;
  for(const [key,channel] of channels)channel.gain.value=bridgeGain(key);
}
export function bridgeOutput(ctx,key){
  if(!mix)return ctx.destination;
  let channel=channels.get(key);
  if(channel?.context!==ctx){
    channel=ctx.createGain();
    channel.gain.value=bridgeGain(key);
    channel.connect(ctx.destination);
    channels.set(key,channel);
  }
  return channel;
}
