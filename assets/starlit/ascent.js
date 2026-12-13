import { score } from './score.js';
import { crownHeight, clamp } from './tree.js';
import { easeBetween as ease } from './charge.js';

const tau=Math.PI*2;

// The pendant and the middle of the disk share an axis. Measure its screen
// length after projection so the light stays attached through the camera roll.
export function drawAscent(s,ctx,project,glow,dot,rays) {
  const t=s.opening-score.spiral,u=s.unit;
  const core=project(0,0,0),height=crownHeight*s.lift,head=project(0,height,0);
  const flash=ease(t,-.22,.14)*(1-ease(t,.19,.60));
  if(flash>0) {
    glow(core,u*(.23+.22*flash),.59*flash);
    rays(ctx,core,u*.26,.74*flash,-s.roll);
  }

  const dx=head.x-core.x,dy=head.y-core.y,length=Math.hypot(dx,dy);
  const lift=ease(length,0,u*.14);
  const energy=lift*(1-ease(t,.71,1.68));
  if(energy>0) {
    // Thin white core, wider champagne and violet penumbra. As the flame
    // dies down its base pulls away from the disk towards the pendant.
    ctx.save();
    ctx.translate(core.x,core.y);ctx.rotate(Math.atan2(dy,dx));
    const start=length*.91*ease(t,.81,1.68);
    for(const [width,color,alpha] of [
      [.14,'#987eff',.078],[.078,'#ffad54',.15],[.035,'#ffc375',.26],
      [.014,'#ffdd93',.49],[.004,'#fff9dc',.92]
    ]) {
      const light=ctx.createLinearGradient(start,0,length,0);
      light.addColorStop(0,color+'00');light.addColorStop(.28,color+'ab');
      light.addColorStop(.89,color);light.addColorStop(1,color+'00');
      const w=Math.max(.85,u*width*.5);
      ctx.globalAlpha=energy*alpha;ctx.fillStyle=light;ctx.beginPath();
      ctx.moveTo(start,-w);ctx.lineTo(length,0);ctx.lineTo(start,w);ctx.fill();
    }
    ctx.restore();

    // The two streams feeding the column curl in from opposite sides of
    // the disk, winding more tightly as they approach the ascending star.
    for(let i=0;i<4;i++) {
      const warm=i%2===0;
      ctx.strokeStyle=warm?'#ffdb91':'#bddfff';
      let last;
      for(let j=0;j<=34;j++) {
        const q=j/34,angle=q*7.7-t*6+i*tau/4;
        const r=(.091+.016*Math.sin(angle*2.4))*(1-q)**1.64;
        const p=project(Math.cos(angle)*r,height*q,Math.sin(angle)*r);
        if(last) {
          ctx.globalAlpha=energy*(.19+.44*ease(p.depth,-.06,.055))*(1-ease(q,.87,1));
          ctx.lineWidth=clamp(u*.002,.7,1.6);
          ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
          if(j%4===1) glow(p,u*.047,energy*.24,warm);
        }
        last=p;
      }
    }
  }

  // Delayed embers from the disk accelerate through the wake. Stable
  // low-discrepancy phases keep their positions continuous on replay.
  const tail=lift*(1-ease(t,1.19,1.98));
  if(!tail) return;
  const n=s.compact?108:194;
  for(let i=0;i<n;i++) {
    const seed=i*.618034%1;
    const q=(t-.06-i*1.19/n)/(.41+.34*seed);
    if(q<=0 || q>=1) continue;
    const angle=i*2.01+q*2.35;
    const radius=(.012+.124*seed**2)*(1-q*q);
    const x=radius*Math.cos(angle),z=radius*Math.sin(angle);
    const p=project(x,height*q*q,z);
    const warm=i%4!==1,light=tail*Math.sin(q*Math.PI)*(.34+.58*seed);
    dot(p,clamp(u*.0028,.85,1.8)*(.42+seed),light,warm);
    if(seed>.68) {
      const behind=project(x,height*q*q*.88,z);
      ctx.globalAlpha=light*.78;ctx.lineWidth=.87;ctx.strokeStyle=warm?'#ffd089':'#afdeff';
      ctx.beginPath();ctx.moveTo(behind.x,behind.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      if(seed>.89) glow(p,u*.042,light*.70,warm);
    }
  }
}
