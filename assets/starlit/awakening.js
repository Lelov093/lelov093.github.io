import { clamp, crownHeight, threadPosition } from './tree.js';
import { easeBetween as ease } from './charge.js';
import { score } from './score.js';

const tau=2*Math.PI;

// Lift just the loose motes. The helix itself stays unbroken underneath.
function gatherCrown(s,ctx,project,glow,dot) {
  const start=score.hush-.68;
  const t=s.opening-start;
  if(t<0 || s.opening>score.nova) return;
  const count=s.compact?82:156;
  for(let i=0;i<count;i++) {
    const phase=i*.618034%1,birth=.79*(i*.431%1);
    const p=clamp((t-birth)/(score.nova-start-birth-.18*phase));
    if(!p || p===1) continue;
    const u=p*p*(2-p),h=.06+.83*phase;
    const a=threadPosition(h+u*(1-h),.6);
    const spread=(1-u)*(.07+.14*(i*.31%1)),turn=i*2.4+5*u;
    const pos=project(a.x+spread*Math.sin(turn),a.y+.046*u*u,a.z+spread*Math.cos(turn));
    const power=Math.sin(Math.PI*p)**.54;
    dot(pos,.65+(i%6)*.21,power,i%3!==1);
    if(i%3===0) glow(pos,s.unit*.043,power*.83);
  }
}

function kindle(s,ctx,project,glow,dot,rays) {
  const t=s.opening,u=s.unit,core=project(0,crownHeight,0);
  const age=t-score.nova,fade=1-ease(age,.19,.79);
  const flash=ease(age,-.16,.08)*fade;
  const energy=ease(t,score.ignition,score.ignition+.19)*fade;
  glow(core,u*(.058+.18*flash),energy*.78);
  dot(core,u*.004,energy,true);
  // A narrow beam leaves each facet first; a wider, translucent shaft
  // trails it. The two lower points fan out above the descending helix.
  const span=u*.065*(1+s.starFlex)*2.7/(2.7+crownHeight*Math.sin(s.pitch));
  const tilt=Math.cos(.4*Math.sin(s.viewYaw));
  const spread=1-(1-clamp(age/.46))**3;
  for(let i=0;i<5;i++) {
    const reach=ease(t-i*.061,score.ignition+.035,score.nova-.26);
    if(!reach) continue;
    const a=tau*i/5-Math.PI/2;
    const tip={x:core.x+Math.cos(a)*span*reach*tilt,y:core.y+Math.sin(a)*span*reach};
    ctx.strokeStyle='#ffe1a7';ctx.lineWidth=1.35;ctx.globalAlpha=fade*.82;
    ctx.beginPath();ctx.moveTo(core.x,core.y);ctx.lineTo(tip.x,tip.y);ctx.stroke();
    glow(tip,u*.056,reach*fade*.91);
    if(age<=0 || !flash) continue;
    const length=span+spread*(i===0?Math.min(u*.22,core.y*.65):
      Math.min(u*((i===1||i===4) ? .52 : .41),s.skyW*.40));
    ctx.save();ctx.translate(core.x,core.y);ctx.rotate(Math.atan2(Math.sin(a),Math.cos(a)*tilt));
    const light=ctx.createLinearGradient(0,0,length,0);
    light.addColorStop(0,'#fffbe4');light.addColorStop(.24,'#fff4be');
    light.addColorStop(.59,'#ffbe5da6');light.addColorStop(1,'#ff8a2600');
    ctx.fillStyle=light;
    for(const [width,alpha] of [[.055,.057],[.032,.094],[.014,.23],[.0036,.90]]) {
      const half=u*width*(.46+.54*spread);
      ctx.globalAlpha=flash*alpha;ctx.beginPath();ctx.moveTo(0,0);
      ctx.lineTo(span,half);ctx.lineTo(length,0);ctx.lineTo(span,-half);ctx.fill();
    }
    ctx.restore();
  }
  if(age<=0) return;
  if(flash>0) {
    const radius=Math.min(u*.59,s.skyW*.49)*(.12+.88*(1-(1-clamp(age/.83))**2));
    const halo=ctx.createRadialGradient(core.x,core.y,0,core.x,core.y,radius);
    for(const [at,color] of [[0,'#fff3bf76'],[.24,'#ffaf3646'],[.7,'#ff8c2705'],
      [.90,'#ffb74612'],[.94,'#ffe7992c'],[.96,'#ffac7021'],[1,'#e9956100']]) halo.addColorStop(at,color);
    ctx.globalAlpha=flash;ctx.fillStyle=halo;
    ctx.fillRect(core.x-radius,core.y-radius,radius*2,radius*2);
    rays(ctx,core,u*.135,flash*.70,.05);
  }
  // Motion is computed from the same ballistic curve for the head and
  // tail. Sparks fan out from the ridges and curve down under gravity.
  const size=Math.min(s.skyW*.90,u);
  for(let i=0;i<(s.compact?123:235);i++) {
    const launch=(i*.38197)%1,seed=(i*.72211)%1;
    const time=age-.132*launch,life=.44+.98*seed;
    if(time<=0 || time>=life) continue;
    const angle=tau*(i%5)/5-Math.PI/2+Math.sin(13.82*i)*(.045+.56*launch);
    const speed=size*(.13+.36*((i*.25731)%1));
    const x=Math.cos(angle),y=Math.sin(angle);
    const distance=dt=>size*.057+speed*(1-Math.exp(-4.4*dt));
    const r=distance(time),p={x:core.x+x*r,y:core.y+y*r+size*.285*time*time};
    const alpha=ease(time,0,.055)*(1-ease(time,life*.32,life))*
      (.64+.29*Math.sin(33*time+i))*ease(p.y,0,s.skyH*.09);
    if(alpha<.005) continue;
    const prev=Math.max(0,time-.022-.029*launch),tail=distance(prev);
    ctx.globalAlpha=alpha;ctx.lineWidth=.58+.79*seed;ctx.strokeStyle=i%5?'#ffd385':'#fff7e0';
    ctx.beginPath();ctx.moveTo(core.x+x*tail,core.y+y*tail+size*.285*prev*prev);
    ctx.lineTo(p.x,p.y);ctx.stroke();
    if(i%4===1) {
      glow(p,size*.048,alpha*.83);
      dot(p,1.08+seed,alpha,true);
      if(i%16===1) rays(ctx,p,size*.023,alpha,.14);
    }
  }
}

// Preserve the helix's exact depth. Extend the two ends to connect the
// crown to the first coil, then guide the last glimmer back to the trunk.
function strand(h,project) {
  const {x,y,z}=threadPosition(clamp(h),.6);
  const radius=ease(h,-.06,0);
  return project(x*radius,y+Math.max(0,h-1)*(crownHeight-.49)/.06,z*radius);
}

function descend(s,ctx,project,glow,dot,rays) {
  const h=s.cascade,u=s.unit;
  const power=ease(s.opening,score.cascade,score.cascade+.18)*(1-ease(s.opening,score.valley,score.valley+.33));
  const scale=clamp(u/520,.72,1.5);
  ctx.lineCap='round';
  let last=strand(h,project);
  for(let i=0;i<=68;i++) {
    const level=h+i*.0034;
    if(level>1.06) break;
    const p=strand(level,project);
    const strength=power*(1-i/68)**1.55*(.30+.70*ease(p.depth,-.12,.08));
    if(!i) {
      glow(p,u*.19,strength);
      rays(ctx,p,u*.071,strength,.1);
      dot(p,2.7*scale,strength,true);
    } else {
      ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);
      ctx.strokeStyle='#ffb34b';ctx.lineWidth=scale*(2+7*strength);ctx.globalAlpha=.16*strength;ctx.stroke();
      ctx.strokeStyle='#fff1ba';ctx.lineWidth=scale*(.58+2.2*strength);ctx.globalAlpha=strength;ctx.stroke();
      if(i%3===0) glow(p,u*.056,strength*.48);
    }
    last=p;
  }
}

// As the light passes each branch, a few sparks fall away from the needles.
// Their launch times invert the same smoothstep curve as the descending wave.
const embers=Array.from({length:168},(_,i)=>{
  const v=(i*.618034)%1,level=1.06-1.12*v*v*(3-2*v);
  const a=i*1.7331,r=(1-clamp(level))**.87*(.29+.135*(i*.387%1));
  return {x:r*Math.cos(a),y:-.43+.92*level,z:r*Math.sin(a),
    birth:score.cascade+v*(score.valley-score.cascade)+.22*(i*.748%1),life:.58+.84*(i*.553%1)};
});

function valley(s,ctx,project,glow,rays) {
  const t=s.opening-score.finale,base=project(0,-.43,0),w=s.skyW,h=s.skyH;
  const pool=ease(s.opening,score.valley,score.valley+.14)*(1-ease(t,0,.42));
  glow(base,s.unit*(.34+.26*s.squeeze),pool);
  if(t<=0 || t>=2.7) return;
  // The far rim travels along the ridgeline. The near rim rolls all the
  // way past the viewer, so a tall screen sees the same wave arrive.
  const spread=1-(1-clamp(t/1.27))**2;
  const radius=w*.86*spread;
  const light=ease(t,0,.08)*(1-ease(t,.58,1.42));
  const front=(h-base.y)*1.36*spread**1.6,back=s.unit*.074*spread;
  const depth=(front+back)/2,cy=base.y+(front-back)/2;
  const band=ctx.createLinearGradient(base.x-radius,0,base.x+radius,0);
  for(const [at,c] of [[0,'#ffefbb'],[.26,'#ffc57391'],[.5,'#ffd37244'],[.74,'#ffc57391'],[1,'#ffefbb']]) band.addColorStop(at,c);
  ctx.strokeStyle=band;
  for(let i=0;i<3 && light>0;i++) {
    const r=1-i*.089;
    ctx.beginPath();ctx.ellipse(base.x,cy,radius*r,depth*r,0,0,tau);
    for(const [width,alpha] of [[28,.07],[8,.21],[1.75,.98]]) {
      ctx.lineWidth=width;ctx.globalAlpha=light*alpha/(1+2*i);ctx.stroke();
    }
  }
  for(const side of [-1,1]) {
    const p={x:base.x+radius*side,y:cy};
    glow(p,s.unit*.16,light);rays(ctx,p,s.unit*.061,light,.07);
  }
  if(!s.ridge) return;
  // Keep a warm reflection along the valley as the sparks drift down.
  const dusk=ease(t,0,.48)*(1-ease(t,1.1,2.7));
  const haze=ctx.createLinearGradient(0,h*.54,0,h);
  haze.addColorStop(0,'#ffb14600');haze.addColorStop(.63,'#ffbb6345');haze.addColorStop(1,'#ff9c4300');
  ctx.fillStyle=haze;ctx.globalAlpha=dusk;ctx.fillRect(0,h*.54,w,h*.46);
  // Only light the snow that is visible above the nearer mountain ranges.
  const shine=ctx.createLinearGradient(0,0,w,0);
  const reach=radius/w;
  for(const [x,c] of [[0,'#fff4cb00'],[.70,'#ffc67050'],[.94,'#ffde96'],[1,'#fff5cc'],[1.13,'#ffe6a400']]) {
    shine.addColorStop(clamp(.5-reach*x),c);shine.addColorStop(clamp(.5+reach*x),c);
  }
  ctx.globalAlpha=dusk*.09;ctx.fillStyle='#ffd090';ctx.fill(s.ridge.faces);
  ctx.globalAlpha=.35*light;ctx.fillStyle=shine;ctx.fill(s.ridge.faces);
  ctx.globalAlpha=.46*light;ctx.lineWidth=1.65;ctx.strokeStyle=shine;ctx.stroke(s.ridge.crest);
}

export function drawAwakening(s,ctx,project,glow,dot,rays) {
  const t=s.opening;
  if(!s.motion || t>=score.finale+2.7) return;
  gatherCrown(s,ctx,project,glow,dot);
  if(t<score.ignition) return;
  ctx.save();
  if(t<score.nova+1.56) kindle(s,ctx,project,glow,dot,rays);
  if(t>=score.cascade && t<score.valley+.33) descend(s,ctx,project,glow,dot,rays);
  for(const [i,e] of embers.entries()) {
    const v=(t-e.birth)/e.life;
    if(v<=0 || v>=1) continue;
    const p=project(e.x+.035*Math.sin(i+v*3)*v,e.y-.12*v*v,e.z);
    const brightness=Math.sin(v*Math.PI)*(.54+.36*Math.cos(10*v+i));
    dot(p,i%5===0?1.47:.86,brightness,i%4!==0);
    if(i%5===0) glow(p,s.unit*.042,brightness*.67);
  }
  if(t>=score.valley) valley(s,ctx,project,glow,rays);
  ctx.restore();
}
