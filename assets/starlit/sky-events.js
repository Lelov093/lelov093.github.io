import { clamp, crownHeight } from './tree.js';
import { starFlights, lastArrival, createChargeSampler } from './charge.js';
import { branchPoint } from './disk.js';

const tau=2*Math.PI;
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const smooth=u=>u*u*(3-2*u);
const mix=(a,b,u)=>a+(b-a)*u;
const colors=['#ffe0a0','#c2e8ff','#ddd1ff','#fff7de'];

function sprite(kind,color) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=48;
  const g=tile.getContext('2d');
  if(!g) return tile;
  g.translate(24,24);g.strokeStyle=color;g.fillStyle=color;g.lineWidth=2.2;
  if(kind==='flake') {
    for(let i=0;i<6;i++) {
      g.rotate(tau/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-19);
      for(const y of [-9,-14]) {g.moveTo(-4,y-3);g.lineTo(0,y);g.lineTo(4,y-3);}
      g.stroke();
    }
  } else {
    g.beginPath();
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5-Math.PI/2,r=i%2?6:19;
      g.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    g.closePath();g.fill();
  }
  return tile;
}

// Sky events use the whole viewport; origins and destinations on the tree use
// its live 3D projection so they remain attached while a visitor turns it.
export function createSkyEvents(compact,tips,wishSources) {
  let seed=251227;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=arr=>arr[Math.floor(rand()*arr.length)];
  const atlas=['flake','star'].map(kind=>colors.map(color=>sprite(kind,color)));
  const count=(small,large)=>compact?small:large;
  const make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const baseGrain=()=>({hue:Math.floor(rand()*4),size:.52+2*rand()**3,seed:rand(),lag:rand()});
  // The angle is measured in viewport space. Intersect the ray with a
  // rectangle, rather than a circle: the streams also visit the four corners.
  const edge=a=>{
    const x=Math.cos(a),y=Math.sin(a),d=Math.max(Math.abs(x),Math.abs(y));
    return {x:x/d,y:y/d};
  };
  const streams=make(count(27,39),i=>({
    edge:edge(tau*(i+rand()*.62)/count(27,39)),tip:pick(tips),
    delay:.32+rand()*1.03,turn:2.03+rand()*.91,life:1.36+rand()*.43,
    comet:i%3===0,warm:i%2===0,grains:[]
  }));
  for(let i=0;i<count(1250,2350);i++) {
    const grain=baseGrain(),lane=pick(streams);
    grain.dx=rand()-.5;grain.dy=rand()-.5;grain.spin=(rand()-.5)*5;
    if(lane.comet && grain.seed<.78) grain.hue=lane.warm?0:1;
    lane.grains.push(grain);
  }
  const spray=make(count(1250,2200),i=>({
    ...baseGrain(),edge:edge(rand()*tau), reach:.46+rand()*.97,
    bend:(rand()-.5)*.28,life:.85+rand()*1.55, spin:(rand()-.5)*5,
    shape:i%17===0?0:i%11===0?1:-1
  }));
  // Reuse the same grains on replay. Launch lag sets the length of each
  // moving plume, while position and speed scatter individual grains.
  const trains=starFlights.map(cue=>make(Math.round(count(290,475)*cue.train),()=>({
    lag:rand(),dx:rand()*2-1,dy:rand()*2-1,dz:rand()*2-1,
    slip:(rand()-.5)*.22,size:.7+2.0*rand()**2,hue:rand()
  })));
  const sampleCharge=createChargeSampler(trains);
  let launches=[],returnSites=[];
  function startWish(s) {
    const groups=wishSources.slice();
    let branchIndex=0,skyIndex=0;
    const cy=Math.cos(s.yaw),sy=Math.sin(s.yaw),cp=Math.cos(s.pitch),sp=Math.sin(s.pitch);
    const sectors=['overhead','lower','deep','side'];
    const mirror=Math.random()<.5?-1:1;
    const width=Math.min(1.08,.46*s.skyW/s.unit);
    const ceiling=Math.min(.98,s.centerY+.48*s.h/s.unit);
    const floor=Math.max(-.86,s.centerY-.48*s.h/s.unit);
    const apex=crownHeight*cp*2.7/(2.7+crownHeight*sp);
    const range=(lo,hi)=>mix(lo,hi,Math.random());
    function fromCamera(x,y,z) {
      const depth=y*sp+z*cp;
      return {x:x*cy-depth*sy,y:y*cp-z*sp,z:x*sy+depth*cy};
    }
    function skyRoute() {
      // A shuffled cycle guarantees all four regions appear even during
      // the short crescendo. Mirror each region on its next visit.
      const cycle=Math.floor(skyIndex/sectors.length);
      const left=sectors.length-(skyIndex%sectors.length);
      skyIndex++;
      const index=Math.floor(Math.random()*left),region=sectors[index];
      sectors[index]=sectors[left-1];sectors[left-1]=region;
      const side=mirror*(cycle%2?-1:1)*(region==='deep'||region==='lower'?-1:1);
      let x,y;
      if(region==='overhead') {
        y=range(apex+.045,ceiling);
        x=side*width*(cycle%3===0?range(.02,.19):range(.23,.80));
      } else if(region==='lower') {
        y=range(floor,Math.min(-.24,floor+.17));
        x=side*range(Math.min(width*.92,.47),width);
      } else {
        y=range(-.23,apex+.02);
        const rim=.43*(1-ramp(y,-.43,.49))**.88+.09;
        x=side*range(Math.min(width*.90,rim),width);
      }
      const z=region==='deep'?-range(1.55,2.75):range(-.74,.83);
      const scale=1-z/2.7;
      const origin=fromCamera(x*scale,y*scale,z);
      // Bend across the *projected* flight direction. Long obliques have
      // room to sweep; short overhead streaks stay inside the upper sky.
      const dx=-x,dy=apex-y,chord=Math.hypot(dx,dy);
      const turn=Math.random()<.5?-1:1;
      const sweep=turn*Math.min(chord*range(.12,.36),width*.33,.34);
      function offset(amount) {
        return fromCamera(-dy/chord*amount,dx/chord*amount,range(-.28,.28));
      }
      const first=offset(sweep*range(.38,1.35));
      const second=offset(sweep*range(-.90,1.05));
      return {origin,firstX:first.x,firstY:first.y,firstZ:first.z,
        secondX:second.x,secondY:second.y,secondZ:second.z};
    }
    function branchOrigin() {
      const remaining=groups.length-(branchIndex%groups.length);
      branchIndex++;
      const index=Math.floor(Math.random()*remaining),group=groups[index];
      groups[index]=groups[remaining-1];groups[remaining-1]=group;
      return group[Math.floor(Math.random()*group.length)];
    }
    function branchRoute() {
      const origin=branchOrigin(),length=Math.hypot(origin.x,crownHeight-origin.y,origin.z);
      const a=Math.random()*tau,b=a+(Math.random()-.5)*tau;
      const first=Math.min(.22,length*range(.09,.33)),second=Math.min(.18,length*range(.06,.24));
      return {origin,firstX:first*Math.cos(a),firstZ:first*Math.sin(a),firstY:first*range(-.4,.6),
        secondX:second*Math.cos(b),secondZ:second*Math.sin(b),secondY:second*range(-.5,.5)};
    }
    launches=starFlights.map((cue,i)=>{
      const outside=i%2===1,route=outside?skyRoute():branchRoute();
      const {origin}=route,length=Math.hypot(origin.x,crownHeight-origin.y,origin.z);
      return {...route,cue,outside,length,warm:i%3!==0,spread:Math.min(1,length/.5)};
    });
    returnSites=launches.filter(star=>!star.outside);
    return launches.map(({origin:p})=>clamp((p.x*cy+p.z*sy)*2*s.unit/s.skyW,-1,1));
  }

  const rain=make(count(780,1450),i=>({
    ...baseGrain(),source:i,reach:.2+.99*rand(),side:rand()>.5?1:-1,
    depth:rand(),duration:1.21+rand()*1.18
  }));

  function speck(ctx,x,y,p,alpha,radius) {
    ctx.globalAlpha=clamp(alpha);ctx.fillStyle=colors[p.hue];
    ctx.fillRect(x-radius*.5,y-radius*.5,radius,radius);
  }
  function streak(ctx,x,y,dx,dy,p,alpha) {
    ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=colors[p.hue];ctx.lineWidth=Math.max(.65,p.size*.61);
    ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x,y);ctx.stroke();
  }

  function gather(s,t,ctx,project,glow,rear) {
    if(t<=0 || t>=3.6 || !s.motion) return false;
    const w=s.skyW,h=s.skyH,scale=clamp(s.unit/530,.71,1.38);
    for(const lane of streams) {
      const {edge,tip,delay,life,comet,warm}=lane;
      const age=t-delay;
      if(age<-.24 || age>life+.44) continue;
      const branch=branchPoint(s,tip);
      const target=project(branch.x,branch.y,branch.z);
      const brush=rear && target.depth<0?rear:ctx;
      const strength=(target.depth<0?.61:1)*(compact?.82:1);
      // A shared, contracting orbit keeps each plume intact as the camera
      // moves. Snow lifts from the valley first, then joins the spiral.
      const lift=Math.max(0,edge.y)*h*.27;
      function orbit(u) {
        const a=lane.turn*u*u,c=Math.cos(a),d=Math.sin(a);
        const v=u*u*(2-u),r=(1-v)*.414;
        return {
          x:mix(w*.5,target.x,v)+w*r*(edge.x*c-edge.y*d),
          y:mix(h*.5,target.y,v)+h*r*(edge.y*c+edge.x*d)-lift*u*(1-u)
        };
      }
      for(const p of lane.grains) {
        const u=clamp((age-p.lag*.44)/life);
        const alpha=smooth(ramp(age,-.24+.39*p.lag,.38+.39*p.lag))*(1-smooth(ramp(u,.74,1)));
        if(!alpha) continue;
        const point=orbit(u),spread=(1-u)*(comet?.07:.17)*(.42+p.lag);
        const x=point.x+p.dx*w*spread,y=point.y+p.dy*h*spread;
        const light=alpha*strength*(.24+.66*p.seed);
        if(edge.y>.6 && p.seed>.88 && u<.7) {
          const size=scale*(9+9*p.lag)*(1-smooth(u/.7));
          brush.save();brush.translate(x,y);brush.rotate(tau*p.seed+u*p.spin);
          brush.globalAlpha=light*.82;
          brush.drawImage(atlas[0][p.hue],-size/2,-size/2,size,size);brush.restore();
        }
        speck(brush,x,y,p,light,p.size*scale);
        if(p.seed>.74 && u>.009) {
          const prev=orbit(u-.009);
          streak(brush,x,y,point.x-prev.x,point.y-prev.y,p,light*.68);
        }
        if(p.seed>.981) glow({x,y},s.unit*.032,light*.76,p.hue===0,brush);
      }
      if(!comet || age<0 || age>=life+.16) continue;
      // Taper a curved tail along the same arc as its slower train of dust.
      const u=clamp(age/life),head=orbit(u);
      const shine=strength*smooth(ramp(u,0,.24))*(1-smooth(ramp(age,life-.09,life+.16)));
      brush.strokeStyle=warm?'#ffe0a0':'#c2edff';
      let last=head;
      for(let i=1;i<=16;i++) {
        const back=i*.009;
        if(back>u) break;
        const point=orbit(u-back),fade=(1-i/17)**1.7;
        brush.globalAlpha=shine*fade*.8;brush.lineWidth=scale*(.55+1.54*fade);
        brush.beginPath();brush.moveTo(last.x,last.y);brush.lineTo(point.x,point.y);brush.stroke();
        if(i%3===0) glow(point,s.unit*.044,shine*fade*.54,warm,brush);
        last=point;
      }
      glow(head,s.unit*.086,shine,warm,brush);
      brush.globalAlpha=shine;brush.fillStyle=warm?'#fff4d1':'#e8f8ff';
      brush.beginPath();brush.arc(head.x,head.y,2.05*scale,0,tau);brush.fill();
    }
    return Boolean(rear);
  }

  function burst(s,t,ctx,project,glow) {
    if(t<0 || t>2.72) return;
    const w=s.skyW,h=s.skyH,center=project(0,0,0);
    center.y-=s.centerY*s.unit;
    glow(center,s.unit*(.30+.80*ramp(t,0,.43)),(1-ramp(t,0,.84))*(s.motion?.48:.88));
    if(!s.motion) return;
    // Leave the first frames clear for the six radiating crystal arms.
    for(const p of spray) {
      const u=(t-.058-p.lag*.29)/p.life;
      if(u<=0 || u>=1) continue;
      const v=1-(1-u)**2.35;
      const dx=(w*(.5+.60*p.edge.x)-center.x)*p.reach,dy=(h*(.5+.60*p.edge.y)-center.y)*p.reach;
      const x=center.x+dx*v+p.bend*w*u*(1-u);
      const y=center.y+dy*v+h*.10*u*u;
      const alpha=ramp(u,0,.13)*(1-smooth(ramp(u,.47,1)))*(.44+.55*p.seed);
      if(p.shape>=0) {
        const size=(5+p.seed*13)*(.62+v*.7)*(compact?.84:1);
        ctx.save();ctx.translate(x,y);ctx.rotate(p.seed*tau+u*p.spin);ctx.globalAlpha=alpha*.90;
        ctx.drawImage(atlas[p.shape][p.hue],-size/2,-size/2,size,size);ctx.restore();
      } else {
        speck(ctx,x,y,p,alpha,p.size*(.90+.65*v));
        if(p.seed>.68) streak(ctx,x,y,dx*.022*(1-u)**1.35,dy*.022*(1-u)**1.35,p,alpha*.74);
      }
      if(p.seed>.973) glow({x,y},s.unit*.032,alpha,p.hue%2===0);
    }
  }

  function ascend(s,t,ctx,project,glow,rear) {
    if(t>lastArrival) return false;
    let usedRear=false;
    for(const [index,star] of launches.entries()) {
      const {cue,origin,warm}=star;
      const age=t-cue.depart;
      if(age<-.12 || age>=cue.flight+cue.train) continue;
      const source=project(origin.x,origin.y,origin.z);
      const kindle=smooth(ramp(age,-.12,.02))*(1-smooth(ramp(age,.04,.26)));
      glow(source,s.unit*(star.outside?.046:.059),kindle*(star.outside?.47:.63),warm);
      if(!s.motion || age<0) continue;
      function position(q,p) {
        const v=1-q,bow=4*q*v;
        const scatter=p ? ((.012+.046*p.lag)*bow+.014*p.lag*v*v)*star.spread : 0;
        return project(origin.x*v+bow*mix(star.firstX,star.secondX,q)+(p?p.dx*scatter:0),
          mix(origin.y,crownHeight,q)+bow*mix(star.firstY,star.secondY,q)+(p?p.dy*scatter*.62:0),
          origin.z*v+bow*mix(star.firstZ,star.secondZ,q)+(p?p.dz*scatter:0));
      }
      for(const p of trains[index]) {
        const u=(age-p.lag*cue.train)/cue.flight;
        if(u<=0 || u>=1) continue;
        const q=u+p.slip*u*(1-u),pos=position(q,p);
        const brush=rear && pos.depth<-.045?rear:ctx;
        if(brush===rear) usedRear=true;
        const clearance=smooth(ramp((1-q)*star.length,.012,.16));
        const body=(1-smooth(ramp(q,.78,1)))*clearance;
        const perspective=clamp(2.7/(2.7-pos.depth),.50,1.38);
        const size=p.size*(.62+.52*body)*perspective;
        brush.fillStyle=p.hue>.83?'#fff6df':warm?'#ffd38c':'#b8dfff';
        brush.globalAlpha=ramp(u,0,.055)*(.5+.45*(1-p.lag))*(.27+.73*clearance);
        brush.fillRect(pos.x-size/2,pos.y-size/2,size,size);
        if(p.hue>.88 && body>.1) {
          const prev=position(Math.max(0,q-.019),p);
          brush.strokeStyle=brush.fillStyle;brush.lineWidth=.85;
          brush.beginPath();brush.moveTo(prev.x,prev.y);brush.lineTo(pos.x,pos.y);brush.stroke();
        }
      }
      if(age<cue.flight) {
        const u=age/cue.flight,head=position(u),brush=rear && head.depth<-.045?rear:ctx;
        if(brush===rear) usedRear=true;
        const shine=.25+.75*smooth(ramp((1-u)*star.length,.015,.15));
        const radius=clamp(s.unit*.007,2.5,4.8)*shine*clamp(2.7/(2.7-head.depth),.53,1.28);
        glow(head,radius*8,.90,warm,brush);
        brush.fillStyle=warm?'#fff1cb':'#eefaff';brush.globalAlpha=.96;
        brush.beginPath();brush.arc(head.x,head.y,radius*.54,0,tau);brush.fill();
      }
    }
    return usedRear;
  }

  function shower(s,t,ctx,project,glow) {
    if(t<.02 || t>4.1) return;
    const core=project(0,0,0),w=s.skyW,h=s.skyH;
    core.y-=s.centerY*s.unit;
    const embers=new Float32Array(returnSites.length);
    for(const p of rain) {
      const u=(t-.08-p.lag*.68)/p.duration;
      if(u<=0) continue;
      const site=p.source%returnSites.length;
      const tip=returnSites[site].origin;
      const dest=project(tip.x,tip.y,tip.z);
      if(u>=1) {
        const age=(u-1)*p.duration;
        const ember=(1-smooth(ramp(age,.12,.96)))*(.45+.48*p.seed);
        if(ember<=0) continue;
        embers[site]=Math.max(embers[site],ember);
        continue;
      }
      if(!s.motion) continue;
      // Leave in a wide vault, then descend almost vertically onto the rotating branch.
      const v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,d=u*u*u;
      const cx=core.x+p.side*w*.83*p.reach,cy=core.y-h*(.26+.51*p.depth);
      const bx=dest.x+p.side*w*(.08+.16*p.reach),by=dest.y-h*(.24+.22*p.depth);
      const x=a*core.x+b*cx+c*bx+d*dest.x,y=a*core.y+b*cy+c*by+d*dest.y;
      const alpha=ramp(u,0,.075)*(.40+.6*p.seed)*(1-.28*smooth(ramp(u,.50,1)));
      speck(ctx,x,y,p,alpha,p.size);
      if(p.seed>.49) streak(ctx,x,y,.026*(v*v*(cx-core.x)+2*v*u*(bx-cx)+u*u*(dest.x-bx)),
        .026*(v*v*(cy-core.y)+2*v*u*(by-cy)+u*u*(dest.y-by)),p,alpha*.86);
      if(p.seed>.977) glow({x,y},s.unit*.027,alpha,p.hue%2===0);
    }
    returnSites.forEach(({origin,warm},i)=>{
      if(embers[i]>0) glow(project(origin.x,origin.y,origin.z),s.unit*.078,embers[i]*.69,warm);
    });
  }
  const comets=streams.filter(lane=>lane.comet).map(({delay,life,edge})=>({delay,life,pan:edge.x}));
  return {sampleCharge,startWish,comets,gather,burst,ascend,shower};
}
