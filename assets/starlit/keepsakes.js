import { clamp } from './tree.js';
import { landing, homecoming, lastArrival, easeBetween, wishDuration } from './charge.js';
import { rays } from './formation.js';
import { score } from './score.js';
import { lights, hopeLight, lightFor, starName } from './wish-colors.js';
import { createConstellation } from './constellation.js';

const storageKey='starlit.wishes.v1';
const tau=2*Math.PI;

export function drawJewel(ctx,p,size,opacity,color) {
  // Long diffraction spikes and a warm, cut diamond distinguish a
  // wish from the smaller, twinkling lights already in the canopy.
  const halo=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,size*1.73);
  halo.addColorStop(0,color.light);halo.addColorStop(.27,color.shade+'80');halo.addColorStop(1,color.shade+'00');
  ctx.globalAlpha=opacity;ctx.fillStyle=halo;
  ctx.fillRect(p.x-size*1.75,p.y-size*1.75,size*3.5,size*3.5);
  rays(ctx,p,size*1.28,opacity,.04,color.light);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(.04);
  ctx.beginPath();
  for(let k=0;k<8;k++) {
    const a=k*Math.PI/4,r=size*(k%2?.167:k%4?.59:.43);
    ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  ctx.closePath();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=opacity;
  const facet=ctx.createLinearGradient(-size*.27,-size*.35,size*.27,size*.35);
  facet.addColorStop(0,'#fffcf2');facet.addColorStop(.38,color.light);
  facet.addColorStop(.58,color.shade);facet.addColorStop(1,color.light);
  ctx.fillStyle=facet;ctx.fill();
  ctx.strokeStyle=color.light;ctx.lineWidth=1;ctx.stroke();
  ctx.scale(.44,.44);ctx.fillStyle='#fffdf8';
  ctx.beginPath();ctx.moveTo(0,-size*.61);ctx.lineTo(size*.22,0);
  ctx.lineTo(0,size*.61);ctx.lineTo(-size*.22,0);ctx.fill();
  ctx.restore();
}

function readStars() {
  try {
    const list=JSON.parse(localStorage.getItem(storageKey));
    // Old triples and voice-preserving quadruples have no recorded day.
    // Keep their positions and voices, even if the site language changes.
    if(Array.isArray(list)) return list.filter(p=>Array.isArray(p) && [3,4,6].includes(p.length) &&
      p.slice(0,3).every(n=>Number.isFinite(n) && Math.abs(n)<.5) &&
      (p.length===3 || Number.isSafeInteger(p[3]) && p[3]>=0) &&
      (p.length!==6 || lights.some(t=>t.id===p[4]) && /^\d{4}\.\d{2}\.\d{2}$/.test(p[5])))
      .map((p,i)=>p.length===3?[...p,i]:p);
  } catch { /* Storage may be unavailable in a private window. */ }
  return [];
}

// Prefer a real branch tip facing the viewer, away from existing ornaments.
function chooseTip(s,tips,stars) {
  const cy=Math.cos(s.yaw),sy=Math.sin(s.yaw);
  const across=(x,z)=>x*cy+z*sy;
  let best=-Infinity,site;
  for(const p of tips) {
    const x=p.x*1.06,z=p.z*1.06,y=p.y;
    if(y<-.36 || y>.27) continue;
    const u=across(x,z),depth=z*cy-x*sy;
    let space=.25;
    for(const [a,b,c] of stars) space=Math.min(space,Math.hypot(u-across(a,c),y-b));
    const side=stars.length%2?-1:1;
    const score=space+(space<.035?-1:0)+.075*Math.random()+.10*depth-.5*Math.abs(u-side*.125)
      -.30*Math.abs(y-.035)+(depth>.04?.14:0);
    if(score>best) {best=score;site=[x,y,z];}
  }
  return site;
}

export function createKeepsakes(stage,tips,label,wake,ring,onTap) {
  const stars=readStars(),buttons=[],history=[];
  const lang=stage.closest('[lang]').lang;
  const constellation=createConstellation(stars,ring,wake);
  let persistent=true;
  let wishing=false,pending=null,tone,flight,lit=-1,age=1,previous=0;
  function save() {
    try {
      if(stars.length) localStorage.setItem(storageKey,JSON.stringify(stars.map((p,i)=>p.length===4 && p[3]===i?p.slice(0,3):p)));
      else localStorage.removeItem(storageKey);
      persistent=true;
    } catch { persistent=false; }
  }
  function play(i,landed=false) {
    if(!stars[i]) return;
    lit=i;age=0;ring(stars[i]);
    if(!landed) onTap(stars[i],constellation.start(i));
    wake();
  }
  function mount(i) {
    const button=document.createElement('button');
    button.type='button';button.className='sl-kept';button.hidden=true;
    button.setAttribute('aria-label',label+' '+(stars[i][3]+1)+' · '+starName(stars[i],lang)+(stars[i][5]?' · '+stars[i][5]:''));
    button.addEventListener('click',()=>play(i));
    stage.append(button);buttons.push(button);
  }
  stars.forEach((_,i)=>mount(i));
  function edit(i) {
    if(wishing) return;
    if(i==='undo') {
      const last=history.pop();
      if(!last) return;
      stars.splice(last.at,0,...last.removed);
    } else {
      const all=i==='all',at=all?0:i;
      if(!stars[at]) return;
      history.push({at,removed:stars.splice(at,all?stars.length:1)});
    }
    lit=-1;age=1;constellation.reset();
    buttons.splice(0).forEach(button=>button.remove());
    stars.forEach((_,i)=>mount(i));
    save();wake();
  }
  function reset() {
    wishing=false;pending=null;lit=-1;age=1;tone=flight=null;constellation.reset();
    for(const button of buttons) button.hidden=true;
  }
  function choose(id,origin,at=0) {
    if(!wishing) return;
    tone=lights.find(t=>t.id===id);
    flight=tone && origin?{...origin,at,duration:Math.min(1.32,lastArrival+.32-at)}:null;
  }
  function update(s,t) {
    constellation.update(s);
    age=s.motion?clamp(age+Math.max(0,s.clock-previous)):1;
    previous=s.clock;
    // A visitor may turn the tree during collection. Pick a visible branch
    // only once the return angle is known, and persist on landing, not on tap.
    if(wishing && !pending && t>=homecoming-.25) pending=chooseTip(s,tips,stars);
    if(pending && t>=landing) {
      history.length=0;
      const voice=stars.reduce((next,p)=>Math.max(next,p[3]+1),0);
      const now=new Date();
      const day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
      tone??=lights[Math.floor(Math.random()*lights.length)];
      stars.push([...pending,voice,tone.id,day]);pending=null;wishing=false;
      mount(stars.length-1);play(stars.length-1,true);save();
    }
  }
  function draw(s,t,ctx,project,glow,dot,centerX,centerY) {
    const u=s.unit,alpha=easeBetween(s.opening,score.blessing,score.end)*
      (1-s.dimming)*(1-easeBetween(s.crystal,0,.28));
    const positions=stars.map(([x,y,z])=>project(x,y,z));
    if(s.opening>=score.end && t===wishDuration) constellation.draw(s,positions,ctx,glow,dot);
    positions.forEach((p,i)=>{
      const button=buttons[i];
      button.hidden=alpha<.18 || s.opening<score.end || t<wishDuration;
      if(alpha<.18 || s.opening<score.end) return;
      const x=p.x-centerX,y=p.y-centerY;
      button.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
      const hover=button.matches(':hover,:focus-visible');
      const flash=i===lit?1-age:0;
      const emphasis=hover?1:Math.max(flash,p.chime||0);
      const visible=alpha*(p.awake??1)*(.55+.45*easeBetween(p.depth,-.17,.08))*(1-.86*(s.encore?.flash??0));
      const color=lightFor(stars[i]);
      const pulse=.94+.09*Math.sin(s.clock*2.2+i*3);
      const chime=s.motion && i===stars.length-1 && t>=landing && t<landing+1.2
        ? Math.sin((t-landing)*Math.PI/.6)**2 : 0;
      const size=clamp(u*.052,18,34)*(pulse+.32*emphasis+.38*chime);
      jewel(p,size,visible,color);
      if(emphasis>0) {
        for(let k=0;k<26;k++) {
          const a=k*2.4+s.clock*.4;
          const q=flash?age:k/26;
          const r=size*(flash?.4+3.3*(1-(1-q)**2):.36+1.34*(1-(q+s.clock*.49)%1));
          const d={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
          ctx.fillStyle=color.light;ctx.globalAlpha=visible*emphasis;
          ctx.beginPath();ctx.arc(d.x,d.y,.65+(k%4)*.33,0,tau);ctx.fill();
          if(k%3===1) glow(d,size*.45,visible*emphasis,color.id==='gold');
        }
      }
    });
    // The actual chosen point on the arc rises into the moving crown.
    // Unclaimed wishes reveal their colour only when they reach a branch.
    if(flight && s.motion && t<flight.at+flight.duration) {
      const start={x:flight.x*s.skyW,y:flight.y*s.skyH},end=project(0,s.crownY,0);
      const side=start.x>s.skyW*.5?1:-1;
      for(let k=24;k>=0;k--) {
        const q=easeBetween((t-flight.at)/flight.duration-k*.009,0,.82);
        if(q>=1) continue;
        const arc=Math.sin(q*Math.PI),weight=1-k/25;
        const p={x:start.x+(end.x-start.x)*q+side*arc*u*.121,
          y:start.y+(end.y-start.y)*q-arc*u*.088};
        if(!k) jewel(p,u*.058*(1-.61*q),1,tone);
        else {
          ctx.fillStyle=tone.light;ctx.globalAlpha=weight*.83;
          ctx.beginPath();ctx.arc(p.x,p.y,weight*2.65,0,tau);ctx.fill();
        }
      }
    }
    if(pending && t>=homecoming-.25 && s.motion) {
      const progress=easeBetween(t,homecoming-.25,landing);
      const start=project(0,s.crownY,0),end=project(...pending);
      const side=end.x>start.x?1:-1;
      for(let i=0;i<22;i++) {
        const q=Math.max(0,progress-i*.009);
        const p={x:start.x+(end.x-start.x)*q+Math.sin(q*Math.PI)*u*.145*side,
          y:start.y+(end.y-start.y)*q};
        if(i===0) jewel(p,u*.044,alpha,tone??hopeLight);
        else glow(p,u*.05,alpha*(1-i/22)*.56);
      }
    }
    function jewel(p,size,opacity,color) {
      drawJewel(ctx,p,size,opacity,color);
    }
  }
  return {reset,update,draw,play,edit,
    stopShow:constellation.reset,
    remember(){constellation.start(0,true);},
    start(id,origin){constellation.reset();wishing=true;choose(id,origin);},
    choose,
    at(i){return stars[i];},
    number(i){return stars[i][3]+1;},
    get latest(){return stars.at(-1);},
    get canUndo(){return history.length>0;},
    get persistent(){return persistent;},
    get count(){return stars.length;}};
}
