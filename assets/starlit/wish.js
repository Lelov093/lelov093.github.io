import { clamp } from './tree.js';
import { createFormation, rays } from './formation.js';
import { score } from './score.js';
import { createGalaxy } from './galaxy.js';
import { lightCrystal } from './crystal.js';

import { createSkyEvents } from './sky-events.js';
import { createWinter, lightShore } from './sky.js';
import { createFinale } from './finale.js';
import { createStarburst } from './starburst.js';
import { wishCharge, wishBurst, wishDuration, lastArrival, overhead, landing, easeBetween } from './charge.js';

const TAU=Math.PI*2;
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const smooth=t=>t*t*(3-2*t);
export function wishPhase(t) {
  if(t>=wishDuration) return 'idle';
  if(t<wishCharge) return 'rising';
  if(t<lastArrival) return 'kindling';
  if(t<overhead) return 'unfolding';
  if(t<wishBurst) return 'crystal';
  if(t<wishBurst+.84) return 'radiating';
  return t<landing?'settling':'afterglow';
}

function makeLight(color) {
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=96;
  const ctx=sprite.getContext('2d');
  if(!ctx) return sprite;
  const light=ctx.createRadialGradient(48,48,0,48,48,48);
  light.addColorStop(0,'#fffbea'); light.addColorStop(.08,'#fff2dbe8');
  light.addColorStop(.25,color+'87'); light.addColorStop(.56,color+'27');
  light.addColorStop(1,color+'00');
  ctx.fillStyle=light; ctx.fillRect(0,0,96,96);
  return sprite;
}

// The live and print passes use identical perspective and light sprites.
export function projector(s) {
  const cy=Math.cos(s.viewYaw), sy=Math.sin(s.viewYaw), cp=Math.cos(s.pitch), sp=Math.sin(s.pitch);
  const unit=s.unit,cos=Math.cos(s.roll),sin=Math.sin(s.roll);
  function magnification(depth,y) {
    if(s.voyageLens) return s.focusDistance/(s.focusDistance-depth*cp+y*sp);
    const k=2.7/(2.7-depth*cp+y*sp);
    return k;
  }
  function project(x,y,z) {
    const depth=z*cy-x*sy;
    const k=magnification(depth,y);
    const px=x*cy+z*sy,py=y*cp+depth*sp;
    return {x:s.stageX+s.kickX+(px*cos-py*sin)*unit*k,y:s.stageY+s.kickY-((py*cos+px*sin)*k-s.centerY)*unit,depth};
  }
  return project;
}

export function lightBrush(ctx) {
  const gold=makeLight('#ffc578'), silver=makeLight('#b8ddff');
  function glow(p,size,alpha,warm=true,brush=ctx) {
    if(alpha<=0) return;
    brush.globalAlpha=clamp(alpha);
    brush.drawImage(warm?gold:silver,p.x-size/2,p.y-size/2,size,size);
  }
  function dot(p,r,alpha,warm) {
    ctx.globalAlpha=clamp(alpha); ctx.fillStyle=warm?'#ffe1a7':'#d3edff';
    ctx.beginPath(); ctx.arc(p.x,p.y,r,0,TAU); ctx.fill();
  }
  return {glow,dot};
}

// Paths live in the tree's coordinate system, including their destinations.
// The camera can keep turning while a shower is in flight.
export function createSceneLight(canvas,rearCanvas,{tips,launches,wishSources},compact,keepsakes,postcard) {
  const ctx=canvas.getContext('2d');
  const rear=rearCanvas.getContext('2d');
  const {glow,dot}=lightBrush(ctx);
  const drawFormation=createFormation(compact,tips);
  const drawGalaxy=createGalaxy(compact);
  const drawFinale=createFinale(launches,compact);
  const sky=createSkyEvents(compact,tips,wishSources);
  const winter=createWinter();
  const starburst=createStarburst(compact);
  let centerX=0,centerY=0,dpr=1,lastDrawn=false;
  let rearDirty=false;

  function draw(s,t) {
    if(!ctx) return;
    const forming=s.opening>0 && s.opening<score.end;
    const active=s.opening>0;
    if(rearDirty) {
      rear.clearRect(0,0,rearCanvas.width/dpr,rearCanvas.height/dpr);
      rearDirty=false;
    }
    if(!active && !lastDrawn) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,canvas.width/dpr,canvas.height/dpr);
    lastDrawn=Boolean(active);
    if(!active) return;
    const unit=s.unit,project=projector(s);
    ctx.globalCompositeOperation='lighter';
    if(s.encore) {
      starburst(s,ctx,rear,project,glow);
      rearDirty=Boolean(rear);
    }
    const ribbon=easeBetween(s.opening,6.55,7.63)*(1-easeBetween(s.crystal,0,.42))*(1-s.dimming);
    if(ribbon>.005) {
      drawGalaxy(s,ctx,rear,project,glow,dot,ribbon);
      rearDirty=Boolean(rear);
    }
    lightShore(s,ctx,glow,easeBetween(s.opening,score.valley,score.valley+.67));
    postcard.draw(s,t,ctx,project,glow,dot,keepsakes.latest);
    winter(s,ctx,glow,dot,!forming && t===wishDuration && !s.encore);
    if(forming) {
      drawFormation(s,ctx,project,glow,dot,s.stageX,s.stageY);
      rearDirty=sky.gather(s,s.opening-score.gather,ctx,project,glow,rear)||rearDirty;
      if(s.motion && s.opening>=score.finale) {
        drawFinale(s,ctx,rear||ctx,project,glow);
        rearDirty=Boolean(rear);
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      return;
    }
    if(t<wishDuration) {
      const core=project(0,s.crownY,0);
      rearDirty=sky.ascend(s,t,ctx,project,glow,rear)||rearDirty;
      lightCrystal(s,ctx,project,glow,rays);
      const light=s.stored[0];
      const flare=s.motion*smooth(ramp(t,wishBurst,wishBurst+.18))*(1-smooth(ramp(t,wishBurst+.28,wishBurst+.93)));
      if(t>=wishCharge && t<overhead) {
        // Mark first contact in the nucleus, then let gold advance along the
        // near face of each existing facet as more stars arrive.
        const contact=smooth(ramp(t,wishCharge,wishCharge+.12))*(1-smooth(ramp(t,wishCharge+.14,wishCharge+.53)));
        const fill=(.58*s.stored[1]+.42*s.stored[3])*(1-s.crystal);
        const flux=s.influx;
        const ridgeRoot=core;
        const reach=.065*fill*(1+s.starFlex*fill);
        const span=reach*unit*2.7/(2.7+s.crownY*Math.sin(s.pitch));
        const turn=Math.cos(.4*Math.sin(s.viewYaw));
        for(let i=0;fill>.001 && i<5;i++) {
          const angle=Math.PI/2+i*TAU/5;
          const end={x:core.x+span*Math.cos(angle)*turn,y:core.y-span*Math.sin(angle)};
          const gradient=ctx.createLinearGradient(ridgeRoot.x,ridgeRoot.y,end.x,end.y);
          gradient.addColorStop(0,'#fff7de');gradient.addColorStop(.55,'#e6a049');gradient.addColorStop(1,'#fff2b4');
          ctx.strokeStyle=gradient;ctx.globalAlpha=smooth(ramp(fill,0,.12))*(.78+.20*flux);
          ctx.lineWidth=Math.max(1.1,unit*.0033);ctx.beginPath();
          ctx.moveTo(ridgeRoot.x,ridgeRoot.y);ctx.lineTo(end.x,end.y);ctx.stroke();
          glow(end,unit*.024,smooth(ramp(fill,.10,.52))*(.62+.32*flux));
        }
        // Incoming power widens a compact gold halo immediately; stored
        // energy sustains the nucleus after the last stream has passed.
        glow(core,unit*(.062+.060*light+.11*flux),.65*light+.83*flux);
        dot(core,Math.max(.7,unit*(.0016+.0038*flux+.0015*light)),Math.min(1,light+flux),true);
        glow(core,unit*.095,contact*(s.motion?.85:.34));
      }
      glow(core,unit*(.045+.045*light+.56*flare),light*(.42+.48*flare));
      if(flare>.01) {
        const length=unit*.415*flare;
        // Taper the rays to transparent so the light spills beyond the star.
        for(let i=0;i<8;i++) {
          const a=i*TAU/8+.055, l=length*(i%2?.45:1);
          const x=core.x+Math.cos(a)*l, y=core.y+Math.sin(a)*l;
          const g=ctx.createLinearGradient(core.x,core.y,x,y);
          g.addColorStop(0,'#ffebc9');g.addColorStop(1,'#ffe2a500');
          ctx.strokeStyle=g;ctx.globalAlpha=flare*.77;ctx.lineWidth=i%2?.8:1.4;
          ctx.beginPath();ctx.moveTo(core.x,core.y);ctx.lineTo(x,y);ctx.stroke();
        }
      }
      sky.burst(s,t-wishBurst,ctx,project,glow);
      sky.shower(s,t-wishBurst,ctx,project,glow);
    }
    if(keepsakes.count || t<wishDuration) keepsakes.draw(s,t,ctx,project,glow,dot,centerX,centerY);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }

  return {sampleCharge:sky.sampleCharge,startWish:sky.startWish,comets:sky.comets,draw,resize(width,height,stage,density) {
    dpr=Math.min(density,1.5);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    rearCanvas.width=canvas.width;rearCanvas.height=canvas.height;
    if(rear) {
      rear.setTransform(dpr,0,0,dpr,0,0);
      rear.globalCompositeOperation='lighter';
    }
    centerX=stage.left+stage.width/2;centerY=stage.top+stage.height/2;
  }};
}
