import { clamp, crownHeight } from './tree.js';
import { score } from './score.js';
import { easeBetween as ease } from './charge.js';
import { createFireworks } from './fireworks.js';

const tau=Math.PI*2;
const pearl=['#ffdfae','#fff5df','#d7e6ff','#f1f4ff'];
const colors=['#ffce75','#fff0bb','#97d6ff','#e6f9ff'];

function sprite(kind) {
  const image=document.createElement('canvas');
  image.width=image.height=64;
  const g=image.getContext('2d');
  g.translate(32,32);
  if(kind==='snow') {
    g.strokeStyle='#ddf6ff';g.lineWidth=2;
    for(let i=0;i<6;i++) {
      g.rotate(tau/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-28);
      for(const y of [-12,-19]) {
        g.moveTo(-6,y-5);g.lineTo(0,y);g.lineTo(6,y-5);
      }
      g.stroke();
    }
  } else {
    const light=g.createRadialGradient(0,0,0,0,0,32);
    if(kind==='blur') {
      light.addColorStop(0,'#ffdf9499');light.addColorStop(.67,'#ffc46946');
      light.addColorStop(.80,'#ffdea05c');light.addColorStop(1,'#ffbb6500');
    } else {
      light.addColorStop(0,'#fff');light.addColorStop(.14,'#ffdf8dc9');
      light.addColorStop(.45,'#ffb44b44');light.addColorStop(1,'#ffbe6000');
    }
    g.fillStyle=light;g.fillRect(-32,-32,64,64);
    if(kind==='star') {
      g.fillStyle='#fff8d8';g.beginPath();
      for(let i=0;i<8;i++) {
        const a=tau*i/8,r=i%2?2.7:31;
        g.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      g.fill();
    }
  }
  return image;
}

// Integral of smoothstep. Both speed and acceleration match at each join.
function ramp(t,a,b) {
  if(t<=a) return 0;
  if(t>=b) return t-(a+b)/2;
  const u=(t-a)/(b-a);
  return (b-a)*u*u*u*(1-u*.5);
}

function flightTime(t,near=0) {
  const v=t-(score.starfall-score.finale);
  return t-(.62-.17*near)*ramp(v,-.55,.51)+(.29-.08*near)*ramp(v,.51,1.65);
}

export function createFinale(launches,compact) {
  let seed=122419;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const star=sprite('star'),snow=sprite('snow'),blur=sprite('blur');
  const fireworks=createFireworks(compact,rand,star);

  // Flights start at the same grains that fade out of the tree buffer.
  // Spread endpoints over the rectangle, including all four corners.
  const grains=launches.map((origin,i)=>{
    const side=origin.x+.38*origin.z>0?1:-1;
    const hue=rand()<.32?2:0;
    return {origin,side,dx:side*(.065+.57*rand()),y:rand()*1.31-.26,
      arc:(rand()-.32)*.44,bow:(rand()-.5)*.24,lag:rand()*.12,
      travel:.69+1.28*rand(),fall:.025+.073*rand(),phase:rand()*tau,
      color:colors[hue+(i%2)],pearl:pearl[hue+(i%2)],size:.72+rand()**3*2.05,ice:!!hue,
      life:i%3===0?3.6+rand():.86+rand()*1.54};
  });

  function scatter(s,t,close,ctx,rear,project,glow) {
    const w=s.skyW,h=s.skyH,scale=clamp(s.unit/530,.74,1.45);
    const finish=1-ease(s.opening,score.starfall+.40,score.calm+1.25);
    const pull=1-.116*s.squeeze;
    for(let i=0;i<grains.length;i++) {
      const g=grains[i],age=t+(close-t)*ease(g.size,1.25,2.77)-g.lag;
      if(age<=0 || age>=g.life) continue;
      const f=clamp(age/g.travel),u=1-(1-f)**3;
      const {x,y,z}=g.origin;
      const p=project(x*pull,y,z*pull);
      const vx=w*(.5+g.dx)-p.x,vy=h*g.y-p.y;
      const fall=Math.max(0,age-1);
      const px=p.x+vx*u+w*g.bow*u*(1-u)+fall*17*Math.sin(g.phase+fall);
      const py=p.y+vy*u-h*g.arc*u*(1-u)+h*g.fall*fall*fall;
      if(px< -65 || px>w+65 || py< -65 || py>h+65) continue;
      const twinkle=.58+.42*Math.cos(age*8+g.phase)**4;
      const alpha=finish*(s.feather?.68+.32*ease(age,.48,1.17):1)*twinkle*ease(age,0,.063)*(1-ease(age,g.life*.58,g.life));
      const brush=p.depth>0?ctx:rear;
      const size=g.size*scale*(s.feather?.80+.20*ease(age,.35,1):1);
      brush.globalAlpha=alpha;brush.fillStyle=s.feather?g.pearl:g.color;
      brush.fillRect(px-size*.5,py-size*.5,size,size);
      if(!s.feather && i%6===0 && f<.86) {
        const d=.039*(1-f)**2/g.travel;
        brush.globalAlpha=alpha*.72;brush.strokeStyle=g.color;brush.lineWidth=.49+size*.31;
        brush.beginPath();brush.moveTo(px,py);
        brush.lineTo(px-(vx+w*g.bow*(1-2*u))*d,py-(vy-h*g.arc*(1-2*u))*d);
        brush.stroke();
      }
      if(i%21===0) glow({x:px,y:py},size*13,alpha*.8,!g.ice,brush);
      if(i%(s.feather?79:47)===0) {
        const span=(.52+twinkle**4)*scale*18;
        brush.globalAlpha=alpha;brush.drawImage(star,px-span/2,py-span/2,span,span);
      }
      if(i%(s.feather?209:119)===0 && f<1) {
        const sprite=i%2?blur:snow,diameter=scale*(i%2?65:22)*(.28+u);
        brush.save();brush.translate(px,py);brush.rotate(g.phase+g.side*u*3);
        brush.globalAlpha=alpha*Math.sin(f*Math.PI)*(i%2?.48:.91);
        brush.drawImage(sprite,-diameter/2,-diameter/2,diameter,diameter);brush.restore();
      }
    }
  }

  // Brighter fragments travel on long parabolic arcs. Some pass close to
  // the lens, others disappear behind the tree on their way to the horizon.
  const plumes=Array.from({length:compact?36:68},(_,i)=>{
    const origin=i%14===0?{x:0,y:crownHeight,z:0}:launches[Math.floor(rand()*launches.length)];
    const side=origin.x+.38*origin.z>0?1:-1;
    return {origin,dx:side*(.34+rand()*.41),y:rand()*1.42-.37,arc:.045+.34*rand(),
      speed:.69+.57*rand(),lag:.14*rand(),warm:i%4!==0,weight:.75+.77*rand()};
  });

  function streams(s,t,ctx,rear,project,glow) {
    const w=s.skyW,h=s.skyH,scale=clamp(s.unit/560,.73,1.3);
    for(const lane of plumes) {
      const age=(t-lane.lag)/lane.speed;
      if(age<=0 || age>=1) continue;
      const {x,y,z}=lane.origin;
      const p=project(x,y,z),brush=p.depth<0?rear:ctx;
      const brightness=ease(age,0,.11)*(1-ease(age,.56,1));
      const vx=w*(.5+lane.dx)-p.x,vy=h*lane.y-p.y;
      const u=age*(2-age),sx=p.x+vx*u,sy=p.y+vy*u-h*lane.arc*u*(1-u);
      const q=clamp(age-.22),v=q*(2-q);
      const x0=p.x+vx*v,y0=p.y+vy*v-h*lane.arc*v*(1-v);
      const beam=brush.createLinearGradient(x0,y0,sx,sy);
      beam.addColorStop(0,lane.warm?'#ffb65200':'#4e9eff00');
      beam.addColorStop(.75,lane.warm?'#ffd17abc':'#a3d6ffbe');beam.addColorStop(1,'#ffffeb');
      brush.beginPath();brush.moveTo(x0,y0);
      brush.quadraticCurveTo((x0+sx)/2,(y0+sy)/2-h*lane.arc*(u-v)**2/2,sx,sy);
      brush.strokeStyle=beam;
      for(const width of [7,2.8,1]) {
        brush.lineWidth=scale*lane.weight*width;
        brush.globalAlpha=brightness/(width**1.3);brush.stroke();
      }
      glow({x:sx,y:sy},scale*42*lane.weight,brightness,lane.warm,brush);
      brush.globalAlpha=brightness;brush.fillStyle='#fff7d7';
      brush.beginPath();brush.arc(sx,sy,scale*1.75*lane.weight,0,tau);brush.fill();
    }
  }

  return function drawFinale(s,ctx,rear,project,glow) {
    const elapsed=s.opening-score.finale;
    const t=flightTime(elapsed),close=flightTime(elapsed,1);
    ctx.save();rear.save();
    scatter(s,t,close,ctx,rear,project,glow);
    if(!s.feather && t<1.42) streams(s,t,ctx,rear,project,glow);
    fireworks(s,t,rear,project,glow);
    rear.restore();ctx.restore();
  };
}
