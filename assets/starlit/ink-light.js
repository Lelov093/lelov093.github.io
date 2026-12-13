import { rays } from './formation.js';
import { easeBetween as ease } from './charge.js';

// Both strokes are attached to the live text bounds. The tail shares the
// front light canvas with the tree, so it can continue beyond the text box.
export function lightInk(s,ctx,glow,dot,script,title,alpha,crown) {
  if(alpha<=0) return;
  const t=s.clock,scale=Math.min(1.45,script.width/480);
  const glint=(x,y,length,power,warm=true)=>{
    const at={x,y},v=power*alpha;
    glow(at,length*3.2,v*.76,warm);
    rays(ctx,at,length,v,.12);
    dot(at,.75+scale*.56,v,warm);
  };
  const x=script.left,y=script.top,w=script.width,h=script.height;
  const breath=(phase)=>.48+.52*(.5+.5*Math.cos(1.41*t+phase))**3;
  const point=(u,v,size,phase)=>glint(x+u*w,y+v*h,size*scale,breath(phase));
  point(.242,.10,19,0);
  point(.601,.14,20,1.25);

  // The hairline after "Christmas" curls down, then rises into a star.
  const sx=x+.71*w,sy=y+.64*h;
  const tx=Math.min(s.skyW-15,script.right+.193*w);
  const ty=sy-h*(.095+.027*Math.sin(t*.74));
  const tail=ctx.createLinearGradient(sx,sy,tx,ty);
  tail.addColorStop(0,'#ffd8ef00');tail.addColorStop(.25,'#fae5ffb8');
  tail.addColorStop(.7,'#fff7ed');tail.addColorStop(1,'#ffe5c7');
  ctx.strokeStyle=tail;ctx.lineWidth=Math.max(.8,scale*1.22);ctx.globalAlpha=alpha;
  ctx.beginPath();ctx.moveTo(sx,sy);
  ctx.bezierCurveTo(sx+w*.2,sy+h*.75,tx-w*.11,ty-h*.37,tx,ty);
  ctx.bezierCurveTo(tx+w*.016,ty+h*.085,tx-w*.013,ty+h*.19,tx-w*.034,ty+h*.16);
  ctx.stroke();
  glint(tx,ty,16*scale,breath(2.6));
  const space=Math.min(.18*w,s.skyW-tx-3);
  for(let i=0;i<34;i++) {
    const k=i/34,fade=(1-k)*alpha;
    const mark={x:tx+space*k,y:ty+h*(.12*Math.sin(4.5*k)+.027*Math.cos(t+i*2.4))};
    dot(mark,.38+scale*(i%11===0?.85:.23),fade*.77,i%4!==0);
  }

  // The last downstroke of 乐 ends at (500,103) in the 520 × 150 pen space.
  const a=title.left+title.width*500/520,b=title.top+title.height*101/150;
  const width=Math.min(title.width*.37,s.skyW-a-5);
  const silk=ctx.createLinearGradient(a,b,a+width,b);
  silk.addColorStop(0,'#efc2ff00');silk.addColorStop(.31,'#fbc6fe');
  silk.addColorStop(.65,'#8de7ffb8');silk.addColorStop(1,'#b4c8ff00');
  ctx.strokeStyle=silk;
  for(let i=0;i<6;i++) {
    const wave=.15+.035*Math.sin(.87*t+i*.43);
    ctx.beginPath();ctx.moveTo(a-8*scale,b-4*scale);
    ctx.bezierCurveTo(a+width*.27,b+width*wave,a+width*.36,b-width*(wave+i*.018),a+width*.6,b-width*wave);
    ctx.bezierCurveTo(a+width*.79,b-width*(wave-i*.022),a+width*.89,b,a+width,b-width*.22);
    ctx.lineWidth=i?scale*(i+1):1.13;ctx.globalAlpha=alpha*(i?.11:.94);ctx.stroke();
  }
  const spark=.36+.57*(.5+.5*Math.sin(t*1.06));
  glow({x:a+.34*width,y:b-width*.05},32*scale,spark*alpha,false);
  for(let i=0;i<32;i++) {
    const k=i/32,v=k*(1-k);
    dot({x:a+width*k,y:b-width*(.17*k+.05*Math.sin(6*k-2))+
      width*v*.16*Math.cos(i*2.4+t)},.45+scale*.26,alpha*v*2.2,i%3===0);
  }

  // A single light leaves the pen occasionally, in the quiet between
  // messages. It lands at the projected crown even when the view turns.
  const age=t%22-15.5;
  if(!s.motion || !crown || age<0 || age>2.35) return;
  for(let i=0;i<17;i++) {
    const k=ease(age-i*.018,0,2),arc=Math.sin(k*Math.PI);
    const v=arc*(1-i/17)*alpha;
    const mark={x:tx+(crown.x-tx)*k+arc*(s.portrait?w*.119:0),
      y:ty+(crown.y-ty)*k-arc*s.skyH*.084};
    if(!i) {glow(mark,32,v);rays(ctx,mark,12*scale,v,.14);}
    dot(mark,1.57*scale,v,true);
  }
}
