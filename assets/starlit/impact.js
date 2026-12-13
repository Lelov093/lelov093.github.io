import { score } from './score.js';
import { clamp } from './tree.js';
import { easeBetween as ease } from './charge.js';

const tau=Math.PI*2;
const colors=['#9ee4ff','#a6b8ff','#ffcc77','#fff1ca'];

// Relight only the snow-facing sides of the ridges. The cold initial pulse
// reaches the valley sooner than the softer, higher source at the crown.
export function lightValley(s,ctx) {
  if(!s.ridge) return;
  const warm=s.opening>=score.nova;
  const age=s.opening-(warm?score.nova:score.release);
  if(age<=0 || age>=1) return;
  const energy=ease(age,0,.10)*(1-ease(age,.10,warm?.97:.72))*(s.compact?.62:1);
  ctx.save();
  const light=ctx.createLinearGradient(0,s.skyH*.42,0,s.skyH);
  light.addColorStop(0,warm?'#ffbf6600':'#b6bbff00');
  light.addColorStop(.72,warm?'#ffb06036':'#799dff45');
  light.addColorStop(1,'#ffe9ba00');
  ctx.fillStyle=light;ctx.globalAlpha=energy;ctx.fillRect(0,0,s.skyW,s.skyH);
  ctx.globalAlpha=energy*.16;ctx.fillStyle=warm?'#ffd48a':'#a5ddff';ctx.fill(s.ridge.faces);
  ctx.globalAlpha=energy*.22;ctx.strokeStyle='#fff5cf';ctx.lineWidth=1.45;ctx.stroke(s.ridge.crest);
  ctx.restore();
}

function shock(s,ctx,p,t) {
  const progress=1-(1-clamp(t/.89))**2.2;
  const radius=Math.hypot(s.skyW,s.skyH)*.68*progress;
  const power=ease(t,0,.055)*(1-ease(t,.27,.89))*(s.compact?.66:1);
  if(radius<1 || !power) return;
  // Reproject a narrow annulus of the original sky through the pressure front.
  const bend=1+Math.min(.095,10/radius);
  ctx.save();
  ctx.beginPath();ctx.arc(p.x,p.y,radius,0,tau);ctx.arc(p.x,p.y,radius*.974,0,tau,true);
  ctx.clip('evenodd');
  ctx.globalAlpha=power*.38;ctx.globalCompositeOperation='source-over';
  ctx.drawImage(s.sky,p.x*(1-bend),p.y*(1-bend),s.skyW*bend,s.skyH*bend);
  ctx.restore();
  const rim=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius*1.085);
  for(const [at,color] of [[0,'#ffedc91a'],[.42,'#5664ff0c'],[.70,'#936aff21'],
    [.80,'#256fff13'],[.88,'#5dbbff34'],[.912,'#8edcff61'],[.92,'#fff9dcaf'],
    [.926,'#a5b5ff51'],[.96,'#bd8fff14'],[1,'#8160ff00']]) rim.addColorStop(at,color);
  ctx.fillStyle=rim;ctx.globalAlpha=power;
  ctx.fillRect(0,0,s.skyW,s.skyH);
}

function flare(s,ctx,p,t,glow,rays) {
  const energy=(1-ease(t,.055,.64))*(s.compact?.70:1);
  if(!energy) return;
  const flare=ease(t,0,.082)*energy;
  const u=s.unit;
  glow(p,u*(.15+flare*1.09),energy*.76,false);
  glow(p,u*(.084+flare*.41),energy);
  rays(ctx,p,u*(.06+.47*flare),energy,.03);
  const width=s.skyW*(.035+.58*ease(t,0,.22));
  const gleam=ctx.createLinearGradient(p.x-width,0,p.x+width,0);
  for(const [at,color] of [[0,'#99baff00'],[.22,'#87bdffa3'],[.5,'#ffedbd'],[.78,'#9ebfffab'],[1,'#8fafff00']]) gleam.addColorStop(at,color);
  ctx.fillStyle=gleam;
  for(const h of [14,5,1]) {
    ctx.globalAlpha=flare/h;
    ctx.fillRect(p.x-width,p.y-h/2,2*width,h);
  }
}

// The real tree particles settle into their two spiral arms in tree.js.
// These faster, nearer fragments travel beyond the view and leave long trails.
export function drawImpact(s,ctx,core,glow,dot,rays) {
  const t=s.opening-score.release;
  const size=Math.hypot(s.skyW,s.skyH)*.55;
  if(t>=0) shock(s,ctx,core,t);
  const count=s.compact?214:398;
  for(let i=0;i<count;i++) {
    const seed=i*.618034%1,near=i%7===0,angle=i*2.235+Math.sin(i*17.92);
    const speed=.31+.79*(i*.32247%1);
    if(t<0) {
      if(i%2 || t>=-.20) continue;
      const q=clamp((t+.88-.23*seed)/.45);
      if(!q || q===1) continue;
      const a=angle-.88*q*q,d=(1-q*q*q)*speed*size*.75;
      const p={x:core.x+Math.cos(a)*d,y:core.y+Math.sin(a)*d};
      const brightness=Math.sin(q*Math.PI)*(.42+.51*seed);
      dot(p,.6+1.1*seed,brightness,seed>.74);
      if(i%8===0) glow(p,s.unit*.038,brightness*.86,false);
      continue;
    }
    const age=t-.138*(i*.6947%1)**2,life=.48+.69*seed;
    if(age<=0 || age>=life) continue;
    const progress=age/life;
    const light=ease(age,0,.065)*(1-ease(progress,.34,1))*(.38+.55*seed);
    const radius=dt=>size*speed*(1-Math.exp(-dt*3.45))/(near?Math.max(.12,1-.87*dt):1);
    const r=radius(age),tail=radius(Math.max(0,age-(near?.076:.035)*(.32+seed)));
    const a=angle+.13*age*age,dx=Math.cos(a),dy=Math.sin(a);
    const p={x:core.x+r*dx,y:core.y+r*dy};
    const wide=near?1.2+2*progress:.45+seed*.8;
    const x=core.x+tail*dx,y=core.y+tail*dy;
    const color=colors[i%4],streak=ctx.createLinearGradient(x,y,p.x,p.y);
    streak.addColorStop(0,color+'00');streak.addColorStop(.86,color);streak.addColorStop(1,'#fff9ea');
    ctx.globalAlpha=light;ctx.strokeStyle=streak;ctx.lineWidth=wide;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke();
    if(near || i%5===0) {
      ctx.globalAlpha=light*.14;ctx.lineWidth=wide*4;ctx.stroke();
      glow(p,wide*s.unit*.027,light,i%4>1);
      dot(p,wide*1.1,light,i%4>1);
    }
  }
  if(t>=0) flare(s,ctx,core,t,glow,rays);
}
