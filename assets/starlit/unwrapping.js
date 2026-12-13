import { easeBetween as ease } from './charge.js';

const pi=Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;

// Project the engraved constellations and lid seam from the SVG viewBox.
const engravings=[
  [[193,223],[206,213],[215,215],[222,197]],
  [[72,199],[83,183],[91,189],[100,175]],
  [[169,180],[48,140],[46,122],[162,83]],
  [[169,180],[293,136],[294,119],[162,83]]
];
function illuminate(t,k,point,ctx,glow,dot) {
  const fade=1-ease(t,.93,1.2);
  for(const [i,path] of engravings.entries()) {
    const start=.09+i*.12, progress=ease(t,start,start+(i<2?.29:.51));
    if(!progress) continue;
    let p=point(...path[0]);
    ctx.beginPath();ctx.moveTo(p.x,p.y);
    for(let j=1;j<path.length;j++) {
      const goal=point(...path[j]),q=Math.min(1,progress*(path.length-1)+1-j);
      p={x:mix(p.x,goal.x,q),y:mix(p.y,goal.y,q)};
      ctx.lineTo(p.x,p.y);
      if(q<1) break;
    }
    ctx.strokeStyle='#ffb854';ctx.lineWidth=6*k;ctx.globalAlpha=.17*fade;ctx.stroke();
    ctx.strokeStyle='#fff5c9';ctx.lineWidth=1.25*k;ctx.globalAlpha=.9*fade;ctx.stroke();
    glow(p,44*k,fade*.74);
    dot(p,1.6*k,fade,true);
  }
}

// Each loop of the bow unspools along one lobe of a figure eight. Width
// changes sign as a fold turns edge-on. The same two edges become filaments.
function ribbon(s,ctx,glow,dot,knot,side) {
  const t=s.opening, up=ease(t,.85,1.69), dissolve=ease(t,1.24,2.12);
  // Accelerate into the charm. The outer folds lag the inner ones so
  // each loop wraps around the centre as it collapses.
  const pull=Math.max(0,(t-1.8)/.5),gather=pull*pull;
  const origin={x:mix(knot.x,s.coreX,up),y:mix(knot.y,s.coreY,up)};
  const radius=Math.min(s.skyW*.408,s.h*.75)*(.41+.59*up);
  const amplitude=Math.min(radius*.38,s.h*.15);
  const head=ease(t,.73,1.82);
  const fade=ease(t,.75,.93)*(1-ease(t,2.235,2.30));
  const width=Math.min(s.unit*.038,21)*(1-gather)**.72,steps=92;
  const nodes=[];
  for(let j=0;j<=steps;j++) {
    const a=head*j/steps*pi;
    const z=side*Math.cos(a+.6),scale=1+.098*z;
    const x=side*radius*Math.sin(a)*scale;
    const y=side*amplitude*Math.sin(2*a)*scale-.078*x;
    const turn=gather*(3.72-2.31*Math.sin(a));
    const roll=Math.cos(a*2.35-t*3.7+side*.72);
    nodes.push({
      x:origin.x+(1-gather)*(x*Math.cos(turn)-y*Math.sin(turn)),
      y:origin.y+(1-gather)*(x*Math.sin(turn)*.58+y*Math.cos(turn)),
      w:width*scale*roll*Math.sin(pi*j/steps)**.58,
      phase:9*a-t*3.6+side
    });
    if(pull>0 && j%2) {
      // The dust keeps the momentum of the turning ribbon. Time-offset
      // samples give each grain a short curved-flight streak.
      const grains=s.compact?3:6;
      for(let i=0;i<grains;i++) {
        const seed=j*97+i*503+side*41;
        const delay=.5+.5*Math.sin(seed*1.17);
        const speed=1.35+delay*2.15;
        const arrival=.77+delay*.23;
        if(pull>=arrival) continue;
        const tint=i%3===0?'#c6e8ff':'#ffe097';
        const orbit=1.95+Math.cos(seed)*1.1;
        const drift=Math.sin(seed*36)*amplitude*.63;
        function grain(u) {
          const progress=(u/arrival)**speed;
          const angle=progress*orbit;
          const offset=y+drift*Math.sin(u*pi);
          return {
            x:origin.x+(1-progress)*(x*Math.cos(angle)-offset*Math.sin(angle)),
            y:origin.y+(1-progress)*(x*Math.sin(angle)*.58+offset*Math.cos(angle))
          };
        }
        const p=grain(pull),last=grain(Math.max(0,pull-.031));
        const alpha=ease(pull,0,.32)*(1-ease(pull,arrival-.085,arrival));
        ctx.globalAlpha=alpha*(.28+.52*delay);ctx.strokeStyle=tint;
        ctx.lineWidth=.67+.52*delay;ctx.beginPath();
        ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
        if(i===0) glow(p,Math.min(22,s.unit*.046),alpha*.82,side>0);
        dot(p,.64+.72*delay,alpha,i%3!==0);
      }
    }
  }
  // A normal at each centreline sample keeps the silk continuous through
  // the steepest turn, including the instant a lobe folds over itself.
  for(let i=0;i<=steps;i++) {
    const p=nodes[i],prev=nodes[Math.max(0,i-1)],next=nodes[Math.min(steps,i+1)];
    const dx=next.x-prev.x,dy=next.y-prev.y,length=Math.hypot(dx,dy)||1;
    p.nx=-dy/length;p.ny=dx/length;
  }
  function strand(path,j,edge) {
    const p=nodes[j];
    const spread=p.w*edge+Math.sin(p.phase+edge)*dissolve*width*.53*edge*Math.sin(j/steps*pi);
    path.lineTo(p.x+p.nx*spread,p.y+p.ny*spread);
  }
  if(dissolve<1) {
    const silk=ctx.createLinearGradient(origin.x,origin.y,origin.x+radius*side,origin.y-amplitude*.38);
    for(const [offset,color] of [[0,'#c18852'],[.17,'#ffedbc'],[.33,'#c18f56'],[.48,'#ffefc7'],
      [.62,'#c39261'],[.76,'#ffe5aa'],[.92,'#fff2da'],[1,'#a07049']]) silk.addColorStop(offset,color);
    const strip=new Path2D();
    for(let j=0;j<=steps;j++) strand(strip,j,1);
    for(let j=steps;j>=0;j--) strand(strip,j,-1);
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle=silk;ctx.globalAlpha=fade*(1-dissolve)*.93;ctx.fill(strip);
    ctx.globalCompositeOperation='lighter';
  }
  for(const edge of [-1,-.48,0,.56,1]) {
    const path=new Path2D();
    for(let j=0;j<=steps;j++) strand(path,j,edge);
    const light=edge===0?dissolve:Math.abs(edge)===1?.81:.12+.38*dissolve;
    ctx.strokeStyle=edge===-.48 || (!edge && side<0)?'#bbdfff':'#ffdc91';
    ctx.globalAlpha=fade*light;
    ctx.lineWidth=edge===0?1.8:.89;ctx.stroke(path);
    ctx.globalAlpha=fade*light*.12;ctx.lineWidth=edge===0?9:4;ctx.stroke(path);
  }
  // Specks shear off the two rims, drifting with the advancing head.
  for(let j=1;j<steps;j++) {
    const p=nodes[j],d=(j%2?1:-1)*p.w+width*dissolve*Math.sin(p.phase*.64+j*713)*.68;
    const star={x:p.x+p.nx*d,y:p.y+p.ny*d};
    const light=fade*(.34+.66*Math.cos(j*4.1+t*4)**4);
    dot(star,j%7?.89:1.69,light,side>0 || j%3!==0);
    if(j%7===0) glow(star,width*1.45,light*.72,side>0);
  }
  const tip=nodes[steps];
  glow(tip,width*4.7,fade,side>0);
  dot(tip,width*.13,fade,side>0);
}

export function drawUnwrapping(s,ctx,glow,dot,centerX,centerY) {
  const t=s.opening;
  if(t<=0 || t>=2.5 || !s.motion) return;
  const k=s.giftSize/340;
  const point=(x,y)=>({x:centerX+(x-170)*k,y:centerY+s.giftY+(y-150)*k});
  ctx.save();
  if(t<1.2) illuminate(t,k,point,ctx,glow,dot);
  if(t>.75 && t<2.3) {
    const knot=point(165,110-29*ease(t,.74,1.16));
    for(const side of [-1,1]) ribbon(s,ctx,glow,dot,knot,side);
  }
  // Detach the charm from its cord, vault over the lid and follow the
  // moving galaxy centre so the next shot can pick up exactly this star.
  const charm=point(187,199),rise=ease(t,.84,1.80);
  const p={x:mix(charm.x,s.coreX,rise)+s.unit*.13*Math.sin(rise*pi),
    y:mix(charm.y,s.coreY,rise)-s.unit*.043*Math.sin(rise*pi)};
  const squeeze=ease(t,2.02,2.30);
  const light=ease(t,0,.2)*(1-squeeze);
  const size=Math.min(17,mix(k*12,s.unit*.031,rise))*(1-.86*squeeze);
  glow(p,size*(6.5+3*Math.sin(t*4.7)**2),light);
  if(t>.75 && light>0) {
    ctx.beginPath();
    for(let i=0;i<10;i++) {
      const a=i*pi/5-pi/2-.12+rise*(2*pi+.12),r=size*(i%2?.41:1);
      ctx.lineTo(p.x+r*Math.cos(a),p.y+r*Math.sin(a));
    }
    ctx.closePath();ctx.fillStyle='#ffd487';ctx.globalAlpha=light*ease(t,.75,.9);ctx.fill();
    ctx.strokeStyle='#fff9cb';ctx.lineWidth=1;ctx.stroke();
  }
  // Pin the last sparks to a stationary white-gold point for 200 ms.
  if(squeeze>0) {
    const r=Math.min(3.3,Math.max(2.1,s.unit*.0057));
    glow(p,r*22,squeeze,false);
    glow(p,r*14,squeeze,true);
    ctx.globalAlpha=squeeze;ctx.fillStyle='#fff8db';ctx.beginPath();
    ctx.moveTo(p.x-r*5,p.y);ctx.lineTo(p.x-r*.54,p.y-r*.54);
    ctx.lineTo(p.x,p.y-r*3.6);ctx.lineTo(p.x+r*.54,p.y-r*.54);
    ctx.lineTo(p.x+r*5,p.y);ctx.lineTo(p.x+r*.54,p.y+r*.54);
    ctx.lineTo(p.x,p.y+r*3.6);ctx.lineTo(p.x-r*.54,p.y+r*.54);ctx.fill();
    dot(p,r,squeeze,true);
  }
  ctx.restore();
}
