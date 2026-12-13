import { clamp, coilAngle, crownHeight, threadPosition } from './tree.js';
import { branchPoint, diskAngle, diskPoint } from './disk.js';
import { easeBetween as ease } from './charge.js';
import { drawUnwrapping } from './gift.js';
import { drawAwakening } from './awakening.js';
import { drawAscent } from './ascent.js';
import { drawImpact, lightValley } from './impact.js';
import { score } from './score.js';

const tau=Math.PI*2;

function mist(color) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=96;
  const brush=tile.getContext('2d');
  const light=brush.createRadialGradient(48,48,0,48,48,48);
  light.addColorStop(0,color+'ea');light.addColorStop(.23,color+'90');
  light.addColorStop(.64,color+'20');light.addColorStop(1,color+'00');
  brush.fillStyle=light;brush.fillRect(0,0,96,96);
  return tile;
}

export function createFormation(compact,tips) {
  let seed=12252026;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const clouds=['#ffac5a','#856acd','#3276ea','#80caff'].map(mist);
  const particles=Array.from({length:compact?120:206},()=>({
    angle:rand()*tau,phase:rand(),size:rand(),reach:.25+rand()*.75
  }));
  // The veins of gas and the stellar disk follow the same two spiral arms.
  // Sample a thin filament in each arm that winds up on the finished tree.
  const count=compact?118:182;
  const arms=[0,1].map(arm=>Array.from({length:count+1},(_,i)=>{
    const r=i/count,h=1-r,phi=diskAngle(r,arm),p=threadPosition(h,.6);
    const delta=coilAngle(h,.6)-phi-2*tau;
    return {r,h,phi,delta,radius:Math.hypot(p.x,p.z),size:.12+rand()*.24,
      hue:r<.21?0:r>.53?2:1,noise:rand(),offset:(rand()-.5)*.49};
  }));
  function galaxy(s,ctx,project,glow) {
    const t=s.opening,u=s.unit;
    const alpha=ease(t,2.98,3.71)*(1-ease(t,5.1,6.62));
    const silk=ease(t,3.19,3.85)*(1-ease(t,6.48,7.64));
    for(const [index,arm] of arms.entries()) {
      let last;
      for(const {r,h,phi,delta,radius,size,hue,noise,offset} of arm) {
        const p=diskPoint(s,h,r,phi,0,delta,radius);
        const center=project(p.x,p.y,p.z);
        if(alpha>0) {
          const a=offset*(1-p.lift),c=Math.cos(a),d=Math.sin(a);
          const gas=project(p.x*c-p.z*d,p.y+a*.12,p.z*c+p.x*d);
          // Projected arms overlap heavily near the nucleus. Keep the
          // nebula in proportion to the disk even on a narrow screen.
          const width=size*u*s.diskRadius*1.14;
          const density=alpha*(1-p.lift)*(.055+.95*ease(r,.04,.85))*(1-ease(r,.78,1))*182/count;
          ctx.globalAlpha=density*(.11+.15*noise);
          ctx.drawImage(clouds[hue],gas.x-width/2,gas.y-width/2,width,width);
          ctx.globalAlpha=density*.21;
          const l=width*.32;
          ctx.drawImage(clouds[r<.28?0:3],center.x-l/2,center.y-l/2,l,l);
        }
        if(last) {
          const intensity=silk*(.20+.60*Math.sin(r*Math.PI)**.7)*(.40+.55*ease(center.depth,-.13,.22));
          ctx.globalAlpha=intensity;
          ctx.strokeStyle=index?'#a8ddff':'#ffe5ae';ctx.lineWidth=clamp(u*.0024,.75,1.75);
          ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(center.x,center.y);ctx.stroke();
          if(noise>.82) glow(center,u*.042,intensity*(.25+.75*ease(r,0,.48)),index===0);
        }
        last=center;
      }
    }
  }
  function release(s,ctx,project,glow,dot,centerX,centerY) {
    const t=s.opening,u=s.unit;
    const box={x:centerX,y:centerY+s.giftY-s.giftSize*.04};
    const core=project(0,0,0);
    const flux=ease(t,1.37,1.88)*(1-ease(t,1.91,2.29));
    glow(box,s.giftSize*.53,flux);
    for(const d of particles) {
      const q=(t-1.39-d.phase*.42)/(.35+.13*d.size);
      if(q<=0 || q>=1) continue;
      const a=d.angle+q*4.9;
      const r=d.reach*u*(.021+.121*Math.sin(q*Math.PI))*(1-q*q);
      const x=box.x+r*Math.cos(a),y=box.y+(core.y-box.y)*q+.36*r*Math.sin(a);
      const alpha=Math.sin(q*Math.PI)*(.25+.48*d.size);
      dot({x,y},.6+1.21*d.size,alpha,d.phase>.26);
      if(d.size>.86) glow({x,y},u*.038,alpha);
    }
  }
  function branchLight(s,ctx,project,glow,dot) {
    const u=s.unit;
    for(const [i,tip] of tips.entries()) {
      const {x,y,z,age,lift}=branchPoint(s,tip);
      if(age<-.13 || age>.78) continue;
      if(age<.21) {
        const v=ease(age,-.13,.055),end=.32+.68*v;
        const p=project(x*end,y+.026*(1-v),z*end);
        const start=project(x*.21,y+.066,z*.21);
        const alpha=ease(age,-.13,-.035)*(1-ease(age,.03,.21))*ease(lift,.50,.86);
        ctx.globalAlpha=alpha*.56;ctx.strokeStyle='#a3dfff';ctx.lineWidth=clamp(u*.00165,.67,1.3);
        ctx.beginPath();ctx.moveTo(start.x,start.y);
        ctx.quadraticCurveTo(start.x*.37+p.x*.63,p.y+u*.031,p.x,p.y);ctx.stroke();
        glow(p,u*.061,alpha*.84,p.depth>0);
      }
      if(age<.045) continue;
      // Loose gold and ice crystals carry the outward velocity of each tip.
      for(let j=0;j<(compact?4:7);j++) {
        const seed=(i*.31+j*.618)%1,dt=age-.045-.05*seed;
        const q=dt/(.34+.33*seed);
        if(q<=0 || q>=1) continue;
        const r=1.17+(.12+.33*seed)*(1-(1-q)**3);
        const angle=i*2.3+j*1.71,dx=.048*Math.cos(angle)*q,dz=.048*Math.sin(angle)*q;
        const p=project(tip.x*r+dx,tip.y+(.077*Math.sin(angle)+.045)*q-.079*q*q,tip.z*r+dz);
        const alpha=ease(q,0,.09)*(1-ease(q,.28,1));
        if(q<.49) {
          const d=.14*(1-2*q),last=project(tip.x*(r-d)+dx,tip.y+.035*q,tip.z*(r-d)+dz);
          ctx.globalAlpha=alpha*.47;ctx.lineWidth=.87;ctx.strokeStyle=j%2?'#ffcb78':'#a5dfff';
          ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
        }
        dot(p,.66+seed*.9,alpha,!!(j%2));
        if(j%4===0) glow(p,.028*u,alpha*.72,!!(i%2));
      }
    }
  }
  return function drawFormation(s,ctx,project,glow,dot,centerX,centerY) {
    const t=s.opening,u=s.unit,core=project(0,0,0);
    s.coreX=core.x;s.coreY=core.y;
    if(t<score.release) drawUnwrapping(s,ctx,glow,dot,centerX,centerY);
    if(!s.motion) return;
    if(t>1.37 && t<2.30) release(s,ctx,project,glow,dot,centerX,centerY);
    lightValley(s,ctx);
    if(t>1.61 && t<3.82) drawImpact(s,ctx,core,glow,dot,rays);
    if(t>2.98 && t<7.64) galaxy(s,ctx,project,glow);
    if(t>4.78 && t<7.1) drawAscent(s,ctx,project,glow,dot,rays);
    if(t>score.release && t<score.nova+.09) {
      const p=project(0,crownHeight*s.lift,0);
      const shine=ease(t,2.68,3.12)*(1-ease(t,score.ignition,score.nova+.09));
      const reach=1-ease(t,5,6.06);
      glow(p,u*(.15+.25*reach*s.diskRadius),shine*.89);
      rays(ctx,p,u*(.06+.14*reach*s.diskRadius),shine,.13+.08*Math.sin(t*2));
      dot(p,clamp(u*.006,1.8,4),shine,true);
      if(t>6.1 && t<8.98) branchLight(s,ctx,project,glow,dot);
    }
    if(t>=score.hush-.68) drawAwakening(s,ctx,project,glow,dot,rays);
  };
}

export function rays(ctx,p,length,alpha,angle,tint='#ffdeaa') {
  for(let i=0;i<8;i++) {
    const a=angle+i*tau/8, len=length*(i%2?.40:1);
    const x=p.x+Math.cos(a)*len,y=p.y+Math.sin(a)*len;
    const g=ctx.createLinearGradient(p.x,p.y,x,y);
    g.addColorStop(0,'#fff8df');g.addColorStop(.38,tint+'ad');g.addColorStop(1,'#e3ccff00');
    const wing=i%2?.85:1.8;
    ctx.fillStyle=g;ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.moveTo(p.x-Math.sin(a)*wing,p.y+Math.cos(a)*wing);
    ctx.lineTo(x,y);ctx.lineTo(p.x+Math.sin(a)*wing,p.y-Math.cos(a)*wing);ctx.fill();
  }
}
