import { clamp, crownHeight } from './tree.js';
import { easeBetween as ease } from './charge.js';
import { encoreScore, echoes } from './score.js';
import { rays } from './formation.js';

const {sin,cos,PI}=Math;
const tau=2*PI;
const {burst,rain}=encoreScore;

// Keep a white centre even on the coloured stars. The long spikes and
// narrow halo are baked once per tint, not drawn for every moving spark.
function starLight({light,shade},soft=false) {
  const canvas=document.createElement('canvas');
  const r=soft?16:96;
  canvas.width=canvas.height=2*r;
  const ctx=canvas.getContext('2d');
  ctx.translate(r,r);
  const haze=ctx.createRadialGradient(0,0,0,0,0,r);
  for(const [p,c] of [[0,'#fffef4'],[.046,'#fff7ef'],[.09,light+'ed'],[.21,light+'75'],
    [.46,shade+'4a'],[.76,shade+'17'],[1,shade+'00']]) haze.addColorStop(p,c);
  ctx.fillStyle=haze;ctx.fillRect(-r,-r,r*2,r*2);
  if(soft) return canvas;
  for(let i=0;i<8;i++) {
    const len=i%2?39:i%4?94:74;
    const tip=ctx.createLinearGradient(0,0,len,0);
    tip.addColorStop(0,'#ffffff');tip.addColorStop(.18,'#fffbed');
    tip.addColorStop(.62,light+'c3');tip.addColorStop(1,light+'00');
    const b=i%2?2:7;
    ctx.fillStyle=tip;ctx.globalAlpha=i%2?.76:1;
    ctx.beginPath();ctx.moveTo(0,-b);
    ctx.bezierCurveTo(len*.09,-1,len*.16,-.85,len,0);
    ctx.bezierCurveTo(len*.16,.85,len*.09,1,0,b);ctx.fill();
    ctx.rotate(PI/4);
  }
  return canvas;
}

function glint(ctx,image,x,y,r,power,angle=0) {
  if(power<=.01) return;
  ctx.globalAlpha=clamp(power);
  if(angle && r>15) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.drawImage(image,-r,-r,2*r,2*r);ctx.restore();
  } else ctx.drawImage(image,x-r,y-r,2*r,2*r);
}

function trail(ctx,x0,y0,x,y,color,power,width) {
  if(power<=.01) return;
  const beam=ctx.createLinearGradient(x0,y0,x,y);
  beam.addColorStop(0,color+'00');beam.addColorStop(.81,color+'bf');beam.addColorStop(1,'#fffce7');
  const norm=width/Math.max(1,Math.hypot(x-x0,y-y0));
  const vx=(y-y0)*norm,vy=(x0-x)*norm;
  ctx.fillStyle=beam;
  for(const b of [3,.72]) {
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x+vx*b,y+vy*b);
    ctx.lineTo(x-vx*b,y-vy*b);ctx.closePath();
    ctx.globalAlpha=power*(b>1?.13:1);ctx.fill();
  }
}

function gather(s,ctx,project,top,palette,glow) {
  const {trio,age,pull}=s.encore,u=s.unit;
  for(const [i,star] of trio.entries()) {
    const start=project(...star),tint=palette[i];
    const phase=age-.13*i;
    const amount=1-ease(phase,1.52,1.80);
    if(amount<=0) continue;
    let x0,y0;
    for(let j=0;j<52;j++) {
      const q=ease(phase-.009*j,.11,1.66),tail=1-j/52;
      const circle=q*5.4+i*tau/3;
      const r=u*.33*sin(q*PI);
      const x=start.x+(top.x-start.x)*q+r*cos(circle);
      const y=start.y+(top.y-start.y)*q+.29*r*sin(circle);
      if(!j) glint(ctx,tint.image,x,y,.097*u,amount);
      else {
        ctx.strokeStyle=tint.light;ctx.lineWidth=.38+tail*1.76;
        ctx.globalAlpha=tail*amount;
        ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x,y);ctx.stroke();
        ctx.fillStyle=tint.light;
        for(let k=1;k<4;k++) {
          const a=j*2.39+k*23.8,d=k*j*.24;
          ctx.fillRect(x+d*cos(a),y+d*sin(a),1.65,1.65);
        }
      }
      x0=x;y0=y;
    }
  }
  if(pull<=0) return;
  // The last grains hit the crown before the short, still downbeat.
  const intake=ease(age,.59,2);
  for(let i=0;i<264 && intake<1;i++) {
    const a=i*2.4+.37*age,q=i*.4142%1;
    const d=(.14+.98*q)*(1-intake)*u;
    const x=top.x+d*cos(a),y=top.y+d*sin(a);
    trail(ctx,x+cos(a)*d*.15,y+sin(a)*d*.15,x,y,palette[i%3].light,pull*(1-intake**5),.61+q);
  }
  const hold=1-ease(age,burst-.55,burst-.11);
  glow(top,u*(.12+.42*pull)*(.16+.84*hold),pull*.75*hold);
  glint(ctx,palette[3].image,top.x,top.y,u*.20*hold,pull*hold);
  rays(ctx,top,u*.26*hold,pull*.86*hold,.35*(1-intake));
}

// Star clusters share a direction but differ in depth, speed and drift.
// The outer spray comes from the crown. Its brightest stars become the
// origins of the second, smaller clouds, then fall into the lake.
function cloud(rand,count,primary,index) {
  const stars=[];
  for(let i=0;i<count;i++) {
    const angle=tau*rand(),speed=(.27+.85*rand())*Math.sqrt(1-rand()**3);
    const kind=primary?i%3:index%3;
    const n=3+Math.floor(rand()*10);
    const gravity=.039+.093*rand();
    const lag=rand()*(primary?.22:.085),drag=1.64+rand()*2.24;
    for(let j=0;j<n;j++) {
      const v=speed*(1-.64*j/n)*(1+.16*rand());
      const a=angle+(rand()-.5)*(.023+.40*j/n);
      const size=rand(),seed=rand()*tau;
      stars.push({x:cos(a)*v,y:sin(a)*v,gravity,lag:lag+rand()*.08,drag,seed,
        ink:rand()<(primary?.35:.26)?3:kind,wind:(rand()-.5)*.12,
        radius:j?0:(primary?12:10)+size**3*(primary?34:23),
        grain:.75+size**2*1.71,life:1.65+rand()*.94,
        drop:!primary && !j && i%2===0});
    }
  }
  return stars;
}

// Sample the flight backwards from a bright grain. The drag bends each
// sparkling wake as gravity gradually takes over from the radial motion.
function wake(brush,tint,k,x,y,dx,dy,gravity,wind,time,alpha,scale,compact) {
  const n=compact?9:18;
  const span=Math.min(.48,time);
  const stretch=Math.exp(-time*k.drag);
  const seed=k.seed*17;
  brush.fillStyle=tint.light;
  brush.beginPath();brush.moveTo(x,y);
  for(let j=1;j<=n;j++) {
    const u=j/n,dt=u*span;
    const lag=stretch*(Math.exp(dt*k.drag)-1);
    const px=x-dx*lag-wind*dt;
    const py=y-dy*lag-gravity*dt*(2*time-dt);
    if(j%3===0) brush.lineTo(px,py);
    const a=j*19.86+seed,fuzz=(1+u*10)*scale;
    const r=scale*(.72+cos(a*2)**4);
    brush.globalAlpha=alpha*(1-u*u);
    brush.fillRect(px+cos(a)*fuzz,py+sin(a)*fuzz,r,r);
  }
  brush.strokeStyle=tint.light;brush.globalAlpha=alpha*.31;brush.lineWidth=.77*scale;brush.stroke();
}

function splash(ctx,x,y,t,tint,size,glow) {
  const p=clamp(t/.89);
  if(p>=1) return;
  const alpha=(1-p)**2;
  glow({x,y},94*size,alpha*.88,false);
  ctx.strokeStyle=tint.light;ctx.lineWidth=1.24;ctx.globalAlpha=alpha*.91;
  ctx.beginPath();ctx.ellipse(x,y,size*(3+71*p),size*(1+7*p),0,0,tau);ctx.stroke();
  ctx.fillStyle=tint.light;
  for(let i=0;i<10;i++) {
    const wave=sin(i*11+x+4*t);
    ctx.globalAlpha=alpha*.59*(1-i/10);
    ctx.fillRect(x+wave*5-8,y+i*3,14+wave*11,1.06);
  }
}

// Drag slows the sparks in mid-air. After the crest, the same particles
// accelerate down to the water. Only the brightest have a visible wake.
function scatter(frame,group,origin,t,rx,ry,primary) {
  const {s,ctx,back,scale,shore,palette,glow}=frame;
  const {age}=s.encore,h=s.skyH,w=s.skyW;
  for(const k of group) {
    const a=t-k.lag;
    if(a<=0) continue;
    const delay=.11*k.seed;
    const fall=primary?0:Math.max(0,age-rain-delay);
    const drift=a-fall;
    const d=1-Math.exp(-drift*k.drag);
    const dx=k.x*rx,dy=k.y*ry*(primary&&k.y<0?1-.27*frame.wide:1);
    const landing=shore+(h-shore)*(.35+4.1*k.wind);
    const duration=1.12+.93*sin(k.seed*2)**2;
    const p=fall/duration;
    const x=origin.x+dx*d+w*k.wind*(.12*drift+.44*Math.min(1,p));
    if(x< -36 || x>w+36) continue;
    const tint=palette[k.ink];
    const gravity=h*k.gravity*(primary?.43:.25);
    const y0=origin.y+dy*d+gravity*drift*drift;
    if(y0>shore) continue;
    if(p>=1) {
      if(k.drop) splash(ctx,x,landing,fall-duration,tint,scale,glow);
      continue;
    }
    const y=y0+(landing-y0)*p*p;
    if(y< -38) continue;
    const fade=primary?1-ease(a,k.life*.54,k.life):k.drop?1:1-ease(p,.43,1);
    if(fade<=0) continue;
    const pulse=cos(k.seed*2.83+age*3.71)**6;
    const alpha=fade*ease(a,0,.096)*(primary?.34+.66*ease(t,.13,.50):1)*(.49+.51*pulse);
    const brush=k.drop?ctx:back;
    if(k.radius) {
      if(fall===0 && drift<1.65) {
        wake(brush,tint,k,x,y,dx,dy,gravity,w*k.wind*.12,drift,
          alpha*(primary?.43:1)*(1-ease(drift,.69,1.65)),scale,s.compact);
      }
      if(k.drop && fall>.05) {
        const dt=Math.min(.14,.17*p);
        trail(ctx,x-w*k.wind*.44*dt,y0+(landing-y0)*(p-dt)**2,
          x,y,tint.light,alpha,scale*(.6+k.grain*.47));
      } else if(d<.978) {
        const delta=(1-d)*(Math.exp(Math.min(.17,a)*k.drag)-1);
        trail(brush,x-dx*delta,y-dy*delta,x,y,tint.light,alpha*(primary?.19:.68),scale*.78);
      }
      const size=scale*k.radius*(.63+.51*pulse+.23*p);
      glint(brush,tint.image,x,y,size,alpha,.31*sin(k.seed+age*.92));
    } else {
      const r=k.grain*scale;
      if(k.grain>1.48) glint(brush,tint.halo,x,y,3.5*r,alpha*.91);
      brush.fillStyle=tint.light;brush.globalAlpha=alpha*.91;
      brush.fillRect(x,y,.77*r,r*(1+p*p*1.82));
    }
  }
}

// A second population moves in Z. Perspective stretches the last part of
// the flight past the camera, after the distant spray has already opened.
function flyby(frame,top,t,near) {
  const {s,ctx,scale,palette}=frame;
  if(t<.13 || t>1.87) return;
  const w=s.skyW,h=s.skyH;
  for(const k of near) {
    const p=(t-k.delay)/k.life;
    if(p<=0 || p>=1) continue;
    const depth=1/(1-.88*p),d=p*depth;
    const x=top.x+k.x*w*d,y=top.y+k.y*h*d;
    const size=k.size*scale*(.12+.53*depth)*ease(p,0,.58);
    if(x< -size || x>w+size || y< -size || y>h+size) continue;
    const tint=palette[k.ink];
    const alpha=ease(p,.10,.43)*(1-ease(p,.91,1))*(.63+.37*cos(k.angle+5*t)**2);
    const q=Math.max(0,p-.119);
    const behind=q/(1-.88*q);
    trail(ctx,top.x+k.x*w*behind,top.y+k.y*h*behind,x,y,tint.light,alpha*.79,
      scale*.57+.029*size);
    glint(ctx,tint.image,x,y,size,alpha,.21*sin(k.angle+2.3*p));
  }
}

function split(frame,top,cue,i,group) {
  const {s,back,palette,scale,glow}=frame;
  const w=s.skyW,h=s.skyH,t=s.encore.age-cue.at;
  const tint=palette[i%3];
  const center={x:w*cue.x,y:h*(s.portrait?cue.y*1.09+.03:cue.y)};
  const r=cue.r*Math.min(w,h)*(s.portrait?1.59:1.14);
  if(t<0) {
    const travel=cue.at-burst-.09-i*.031;
    const p=clamp(1+t/travel);
    if(!p) return;
    for(let j=0;j<44;j++) {
      const q=clamp(p-j*.008),d=1-(1-q)**2;
      const x=top.x+(center.x-top.x)*d;
      const y=top.y+(center.y-top.y)*d-h*(.26+.12*cos(i))*q*(1-d);
      const power=ease(p,0,.18)*(1-j/44);
      if(!j) glint(back,tint.image,x,y,(39+19*p)*scale,power);
      else {
        const spread=j*.29;
        back.globalAlpha=power;back.fillStyle=tint.light;
        back.fillRect(x,y,2*scale,2*scale);
        back.fillRect(x+spread*cos(j*47),y+spread*sin(j*32),scale,scale);
      }
    }
    return;
  }
  if(t<.85) {
    const heat=1-ease(t,.07,.85);
    glint(back,tint.image,center.x,center.y,scale*58+r*ease(t,0,.32)*.40,heat,.24*sin(i*5));
    glint(back,tint.halo,center.x,center.y,r*(.61+t*1.3),.45*heat);
    rays(back,center,r*.49,heat*.68,i*.17,tint.light);
  }
  scatter(frame,group,center,t,r,r,false);
}

function lake(s,ctx,rear,shore) {
  const w=s.skyW,depth=s.skyH-shore;
  if(ctx===rear || depth<1) return;
  const canvas=rear.canvas,dy=canvas.height*shore/s.skyH;
  const rows=s.compact?14:25;
  for(let i=0;i<rows;i++) {
    const p=i/rows,d=dy/rows;
    const wave=sin(i*7.17+s.clock*2.4)+.53*cos(i*3.72-s.clock*1.67);
    ctx.globalAlpha=(.33+.11*wave)*(1-p*.84);
    ctx.drawImage(canvas,0,Math.max(0,dy-d*(i+1)),canvas.width,d,
      wave*(1+p*9),shore+p*depth,w,depth/rows+.48);
  }
}

export function createStarburst(compact) {
  let dust,near,fragments;
  const images=new Map();

  // Prepare once on the first three-star gesture, with stable trajectories
  // when the user rotates the tree, resizes the window or replays the show.
  function prepare() {
    let seed=1225;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    dust=cloud(rand,compact?107:233,true);
    fragments=echoes.map((_,i)=>cloud(rand,compact?20:48,false,i));
    near=Array.from({length:compact?96:216},(_,i)=>{
      const angle=rand()*tau,speed=.105+rand()*.236;
      return {angle,x:cos(angle)*speed,y:sin(angle)*speed*1.43+.055,
        size:5+rand()**4*35+(i%16===0?39:0),ink:i%4,
        life:.68+rand()*.73,delay:.13+rand()*.32};
    });
  }

  return function drawStarburst(s,ctx,rear,project,glow) {
    const {colors,age,flash}=s.encore;
    const palette=[...colors,{light:'#ffe5a2',shade:'#e68b34'}].map(tone=>{
      if(!images.has(tone.light)) images.set(tone.light,{
        image:starLight(tone),halo:starLight(tone,true),light:tone.light
      });
      return images.get(tone.light);
    });
    const back=rear||ctx,top=project(0,crownHeight,0);
    const w=s.skyW,h=s.skyH,t=age-burst;
    const scale=clamp(Math.min(w/1130,h/710),.66,1.57);
    const shore=s.ridge?.shore??h*.835;
    const wide=clamp((w/h-9/16)/(16/9-9/16));
    const frame={s,ctx,back,scale,shore,palette,glow,wide};
    ctx.save();back.save();
    if(!s.motion) {
      // Keep the still frame clear of the toolbar on short screens.
      glint(back,palette[3].image,top.x,top.y,.16*s.unit,.76);
      const up=clamp(top.y-62,0,.2*s.unit);
      for(let i=0;i<96;i++) {
        const angle=i*2.4,d=.16+.84*(i*.4142%1);
        const x=top.x+cos(angle)*d*.43*s.unit;
        const y=top.y+sin(angle)*d*(sin(angle)<0?up:.24*s.unit);
        glint(back,palette[i%4].image,x,y,scale*(6+17*cos(i)**6),.82);
      }
    } else {
      if(!dust) prepare();
      if(t<.32) gather(s,ctx,project,top,palette,glow);
      if(flash>0) {
        glow(top,s.unit*.99,flash*.28,false,back);
        glint(ctx,palette[3].image,top.x,top.y,s.unit*.29,flash*.85);
        rays(ctx,top,s.unit*.43,flash*.42,.05,palette[0].light);
      }
      if(t>=0) {
        if(t<2.85) scatter(frame,dust,top,t,w*(.61+.04*wide),h*(.62-.03*wide),true);
        echoes.forEach((cue,i)=>split(frame,top,cue,i,fragments[i]));
        flyby(frame,top,t,near);
        lake(s,ctx,back,shore);
      }
    }
    back.restore();ctx.restore();
  };
}
