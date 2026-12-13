import { clamp, threadPosition } from './tree.js';
import { easeBetween as ease } from './charge.js';
import { score } from './score.js';

const tau=Math.PI*2;

// Positions are fractions of the sky. Portraits leave the middle of the
// screen open for the tree and stagger the small blooms vertically.
export const show=[
  {at:.54, h:.52, shape:'willow', warm:true,  wide:[.232,.284,.153], tall:[.235,.208,.183]},
  {at:.85, h:.61, shape:'frost',  warm:false, wide:[.754,.287,.135], tall:[.760,.239,.169]},
  {at:1.27,h:.34, shape:'ring',   warm:false, wide:[.107,.528,.096], tall:[.165,.416,.132]},
  {at:1.47,h:.29, shape:'puff',   warm:true,  wide:[.881,.465,.088], tall:[.825,.448,.128]},
  {at:1.98,h:.45, shape:'willow', warm:true,  wide:[.257,.342,.212], tall:[.201,.285,.243], grand:true},
  {at:2.04,h:.40, shape:'willow', warm:false, wide:[.750,.345,.209], tall:[.799,.290,.243], grand:true}
];

function launch(ctx,start,end,age,r,warm,glow,feather) {
  const flight=.53,head=clamp(1+age/flight);
  if(head<=0 || age>.16) return;
  const color=warm?'#ffcd72':'#9fdfff';
  const bow=Math.max(.18*r,.22*Math.abs(end.x-start.x));
  let last;
  const strength=ease(head,0,.14)*(1-ease(age,0,.16));
  if(feather){
    // Discrete cinders only on the way up. Preserve the blossom choreography.
    for(let i=0;i<10;i++) {
      const u=head-.014*i;
      if(u<0)break;
      const spread=i*.43;
      const x=start.x+(end.x-start.x)*u+spread*Math.cos(i*27+age*9);
      const y=start.y+(end.y-start.y)*u-bow*4*u*(1-u)+spread*Math.sin(i*9+age*7);
      const a=strength*(1-i/10)**1.7;
      if(i<2)glow({x,y},i?18:clamp(r*.43,30,59),a*.88,true,ctx);
      ctx.fillStyle='#fff4dd';ctx.globalAlpha=a;ctx.beginPath();
      ctx.arc(x,y,i?(.68+.36*Math.sin(7*i)**2):1.78,0,tau);ctx.fill();
    }
    return;
  }
  for(let i=0;i<=22;i++) {
    const u=head-i*.018;
    if(u<0) break;
    const p={x:start.x+(end.x-start.x)*u,y:start.y+(end.y-start.y)*u-bow*4*u*(1-u)};
    const alpha=strength*(1-i/23)**1.85;
    if(last) {
      ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);
      ctx.strokeStyle=color;ctx.globalAlpha=.18*alpha;ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle='#fff4d7';ctx.globalAlpha=alpha;ctx.lineWidth=.72+1.33*alpha;ctx.stroke();
      if(i%3===0) glow(p,23,alpha*.51,warm,ctx);
    } else glow(p,clamp(r*.42,32,71),strength,warm,ctx);
    last=p;
  }
}

// Ice crystals grow along six spines and branch out twice on the way to
// the tips. The whole flake drifts with the neighbouring luminous dust.
function frost(ctx,p,r,age,alpha,glow,star) {
  const radius=r*(1-Math.exp(-4.9*age));
  ctx.save();
  ctx.translate(p.x,p.y+r*.19*age*age);
  ctx.rotate(.18+age*.16);ctx.lineCap='round';
  for(let i=0;i<6;i++) {
    ctx.rotate(tau/6);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-radius);
    for(const f of [.38,.66]) {
      const branch=Math.max(0,Math.min(radius-f*r,r*(f<.5?.29:.20)));
      if(!branch) continue;
      ctx.moveTo(-branch,-f*r-branch*.76);ctx.lineTo(0,-f*r);ctx.lineTo(branch,-f*r-branch*.76);
    }
    ctx.strokeStyle='#5cafef';ctx.globalAlpha=.15*alpha;ctx.lineWidth=7;ctx.stroke();
    ctx.strokeStyle='#ceefff';ctx.globalAlpha=.73*alpha;ctx.lineWidth=1.23;ctx.stroke();
    glow({x:0,y:-radius},.30*r,alpha,false,ctx);
    ctx.globalAlpha=alpha;ctx.drawImage(star,-r*.091,-radius-r*.091,r*.182,r*.182);
  }
  ctx.restore();
}

function rings(ctx,p,r,age) {
  const reach=r*(1-Math.exp(-4*age));
  const power=ease(age,.09,.38)*(1-ease(age,.65,1.22));
  ctx.save();
  ctx.translate(p.x,p.y+r*.18*age*age);ctx.rotate(-.38);
  for(const tilt of [.38,.64]) {
    ctx.beginPath();ctx.ellipse(0,0,reach,reach*tilt,0,0,tau);
    ctx.strokeStyle=tilt<.5?'#9bdaff':'#ffdd93';
    ctx.lineWidth=6;ctx.globalAlpha=power*.12;ctx.stroke();
    ctx.lineWidth=1.18;ctx.globalAlpha=power*.81;ctx.stroke();
  }
  ctx.restore();
}

// The outer shell produces long falling willow strands. Inner sparks
// sample a sphere, a tilted double ring or six smaller sprays.
function sparks(shell,compact,rand) {
  const {shape,grand,warm}=shell;
  const count=(n)=>Math.round(n*(compact?.59:1));
  const outer=shape==='willow'?count(grand?116:76):0;
  const n=outer+count(grand?144:shape==='puff'?160:110);
  return Array.from({length:n},(_,i)=>{
    const long=i<outer,core=outer>0 && !long;
    const angle=tau*(long?(i+rand()*.8)/outer:rand());
    const depth=2*rand()-1,radial=Math.sqrt(1-depth*depth);
    let x,y,hot=warm;
    if(long) {
      const d=(.81+.30*rand())*(.76+.24*radial);
      x=Math.cos(angle)*d;y=Math.sin(angle)*d*.93-.065;
      hot=warm || rand()<.57;
    } else if(shape==='ring') {
      const dx=Math.cos(angle),dy=Math.sin(angle)*(i%3?.38:.64);
      x=dx*.93+dy*.37;y=dy*.93-dx*.37;hot=i%3===0;
    } else if(shape==='frost') {
      const a=i%6*tau/6+.18-Math.PI/2+(rand()-.5)*.71;
      const d=.37+.67*rand();
      x=d*Math.cos(a);y=d*Math.sin(a);
    } else {
      const d=radial*(.61+rand()*.48)*(core?.56:1);
      x=Math.cos(angle)*d;y=Math.sin(angle)*d;
      if(outer) hot=grand?!warm:rand()>.32;
    }
    return {x,y,long,hot,delay:core?.20+.38*rand():.092*rand(),phase:tau*rand(),drag:2.9+2.1*rand(),
      gravity:shape==='ring'?.18:long?.31+.26*rand():.12+.27*rand(),wind:(rand()-.5)*.175,
      size:.70+1.46*rand()**2,life:(long?1.16:1)+.61*rand(),
      trail:long?.49+.33*rand():.10+.17*rand()};
  });
}

// The last pair of blooms sheds trailing sparks. Hang briefly in the air,
// then accelerate on the scene clock while the main strands slow down.
function rain(s,ctx,center,r,age,stars,glow,star) {
  const elapsed=s.opening-score.starfall;
  if(elapsed<-.41) return;
  const w=s.skyW,h=s.skyH,scale=clamp(r/225,.66,1.45);
  const fade=1-ease(elapsed,1.25,2.40);
  const quiet=ease(s.opening,score.calm-.09,score.calm+.48);
  for(const [i,k] of stars.entries()) {
    const depth=ease(k.size,.70,2.16);
    const fall=elapsed+.32+.09*depth-.79*k.phase/tau;
    if(fall<=0) continue;
    const d=1-Math.exp(-age*k.drag);
    const x=center.x+r*(k.x*d+k.wind*fall)+scale*6*Math.sin(k.phase+fall*3);
    const y=center.y+r*(k.y*d+.14)+h*(.066+.24*k.gravity)*(.93+.16*depth)*fall*fall;
    if(y>h || y<0) continue;
    const nearText=w<h?ease(y,h*.61,h*.74):1-ease(x,w*.24,w*.36);
    const flicker=.37+.63*Math.sin(i+fall*5)**4;
    const light=fade*(1-quiet*nearText)*flicker*ease(fall,0,.48);
    const length=scale*fall*(7+9*k.size);
    const drift=length*k.wind*.93;
    ctx.globalAlpha=light*.51;ctx.strokeStyle='#ffce76';ctx.lineWidth=.88*scale;
    ctx.beginPath();ctx.moveTo(x-drift,y-length);ctx.lineTo(x,y);ctx.stroke();
    ctx.globalAlpha=light;ctx.fillStyle='#ffebac';
    ctx.fillRect(x,y,k.size*scale,scale*(1.55+k.size));
    if(i%3===0) glow({x,y},16*scale,light*.71,true,ctx);
    if(i%11===0) {
      const size=scale*(11+22*flicker);
      ctx.globalAlpha=light;ctx.drawImage(star,x-size/2,y-size/2,size,size);
    }
  }
}

function blossom(s,ctx,center,r,age,shell,glow,star) {
  const {warm,shape,grand}=shell;
  const light=(1-ease(age,.23,.67))*(grand?.83:.66);
  const fade=1-ease(s.opening,score.calm-.18,score.calm+.50);
  const scale=clamp(r/190,.58,1.38);
  const expansion=ease(age,0,.063);
  glow(center,r*(.75+ease(age,0,.38)),light*.56*expansion,warm,ctx);
  glow(center,r*.51,light*expansion,true,ctx);
  if(shape==='frost') frost(ctx,center,r,age,expansion*(1-ease(age,.52,1.25)),glow,star);
  if(shape==='ring') rings(ctx,center,r,age);
  if(shape==='willow') {
    const drift={x:center.x,y:center.y+r*.14*age*age};
    glow(drift,r*1.83,fade*expansion*.23*(1-ease(age,.68,1.27)),warm,ctx);
    if(grand) rain(s,ctx,center,r,age,shell.stars,glow,star);
  }

  // Batch tail segments by tint and brightness. Sampling the same drag and
  // gravity at earlier times lets a trail hang naturally after its head falls.
  const paths=Array.from({length:10},()=>new Path2D());
  const steps=s.compact?7:10;
  for(const [index,k] of shell.stars.entries()) {
    const t=age-k.delay;
    if(t<=0 || t>=k.life) continue;
    const flicker=.58+.42*Math.sin(t*16+k.phase)**2;
    const alpha=fade*flicker*ease(t,0,.059)*(1-ease(t,k.life*.43,k.life));
    const color=k.hot?'#ffda8c':'#b6e3ff';
    const length=k.long?steps:4;
    let lastX,lastY;
    for(let j=0;j<=length;j++) {
      const part=j/length,dt=t-k.trail*part;
      if(dt<=0) break;
      const d=1-Math.exp(-dt*k.drag);
      const x=center.x+r*(k.x*d+k.wind*dt*dt);
      const y=center.y+r*(k.y*d+k.gravity*dt*dt);
      if(!j) {
        const size=scale*(.59+k.size);
        ctx.globalAlpha=alpha;ctx.fillStyle=color;
        ctx.fillRect(x-size*.5,y-size*.5,size,size);
        if(index%5===0) glow({x,y},scale*21,alpha*.77,k.hot,ctx);
        if(index%19===0) {
          const width=scale*(12+21*flicker);
          ctx.globalAlpha=alpha;ctx.drawImage(star,x-width/2,y-width/2,width,width);
        }
      } else {
        const tail=(1-part*.92)*alpha*ease(dt,0,.13);
        if(tail>.046) {
          const path=paths[(k.hot?0:5)+Math.min(4,Math.floor(tail*5))];
          path.moveTo(lastX,lastY);path.lineTo(x,y);
          if(k.long && (index+j)%2) {
            const a=17*j+k.phase,spread=scale*(.8+3*part);
            ctx.globalAlpha=tail;ctx.fillStyle='#fff6cf';
            ctx.fillRect(x+spread*Math.cos(a),y+spread*Math.sin(a),1.3*scale,1.3*scale);
          }
        }
      }
      lastX=x;lastY=y;
    }
  }
  for(const [i,path] of paths.entries()) {
    const v=(i%5+.68)/5;
    ctx.strokeStyle=i<5?'#ffb648':'#79bfff';
    ctx.lineWidth=scale*(3+2*v);ctx.globalAlpha=.13*v;ctx.stroke(path);
    ctx.strokeStyle=i<5?'#ffdf9c':'#bae9ff';
    ctx.lineWidth=scale*(.67+v*.73);ctx.globalAlpha=v*.91;ctx.stroke(path);
  }
}

export function createFireworks(compact,rand,star) {
  const display=show.map(shell=>({...shell,origin:threadPosition(shell.h,.6),stars:sparks(shell,compact,rand)}));
  return function draw(s,t,ctx,project,glow) {
    const w=s.skyW,h=s.skyH;
    for(const shell of display) {
      const age=t-shell.at;
      if(age<-.53 || age>1.86) continue;
      const [x,y,span]=w<h?shell.tall:shell.wide;
      const end={x:x*w,y:y*h},radius=Math.min(span*w,(shell.grand?.32:.248)*h);
      const p=shell.origin;
      launch(ctx,project(p.x,p.y,p.z),end,age,radius,shell.warm,glow,s.feather);
      if(age>0) blossom(s,ctx,end,radius,age,shell,glow,star);
    }
  };
}
