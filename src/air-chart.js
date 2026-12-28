export function drawFlights(ctx,sim,x,y){
  for(const f of sim.flights??[]){
    ctx.save();ctx.translate(x(f),y(f));ctx.rotate(f.heading);
    ctx.strokeStyle='#c9b1f6';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,5);ctx.moveTo(-5,1);ctx.lineTo(0,-1);ctx.lineTo(5,1);ctx.moveTo(-2,5);ctx.lineTo(2,5);ctx.stroke();ctx.restore();
  }
}
