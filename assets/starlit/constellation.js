import { easeBetween as ease } from './charge.js';
import { encoreScore } from './score.js';
import { lightFor } from './wish-colors.js';

// Connect nearby branches in 3D, once per performance. Projecting the
// same edges as the tree turns keeps the constellation from jumping.
function route(stars,first) {
  const n=stars.length,edges=[],distance=new Float64Array(n).fill(Infinity);
  const parent=new Int32Array(n).fill(-1);
  let i=first;
  while(i>=0) {
    edges.push({i,from:parent[i]});
    distance[i]=-1;
    const [x,y,z]=stars[i];
    let next=-1;
    for(let j=0;j<n;j++) {
      if(distance[j]<0) continue;
      const [a,b,c]=stars[j];
      const d=(a-x)**2+(b-y)**2+(c-z)**2;
      if(d<distance[j]) {distance[j]=d;parent[j]=i;}
      if(next<0 || distance[j]<distance[next]) next=j;
    }
    i=next;
  }
  return edges;
}

function beam(ctx,a,b,color,tint,opacity,width) {
  const ink=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
  ink.addColorStop(0,color);ink.addColorStop(1,tint);
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
  ctx.strokeStyle=ink;ctx.lineWidth=width*4;ctx.globalAlpha=opacity*.16;ctx.stroke();
  ctx.lineWidth=width;ctx.globalAlpha=opacity;ctx.stroke();
}

export function createConstellation(stars,ring,wake) {
  let trace=null,clearTimer=0;
  const taps=new Map();
  function reset() {
    clearTimeout(clearTimer);clearTimer=0;
    trace=null;taps.clear();
  }
  function start(first,returning=false) {
    if(!stars[first] || trace?.shower) return false;
    clearTimeout(clearTimer);clearTimer=0;
    let shower=null;
    if(!returning) {
      const now=performance.now();
      for(const [i,at] of taps) if(now-at>8000) taps.delete(i);
      taps.set(first,now);
      if(taps.size===3) {
        const trio=[...taps.keys()].map(i=>stars[i]);
        shower={trio,colors:trio.map(lightFor)};
        taps.clear();
      }
    }
    const path=stars.length>=3?route(stars,first):
      returning?stars.map((_,i)=>({i,from:-1})):[{i:first,from:-1}];
    const gap=Math.min(.53,2.85/Math.max(1,path.length-1));
    trace={path,returning,shower,gap,time:null,lastNote:-1};
    return shower;
  }
  // The camera, tree, music and both light canvases share this clock.
  // Set it before projecting any branches or moving the greeting.
  function update(s) {
    s.encore=null;
    if(!trace) return;
    const {path,shower,gap}=trace;
    trace.time??=s.clock;
    const end=(path.length-1)*gap;
    const t=s.motion?s.clock-trace.time:end+.16;
    if(!s.motion && !clearTimer) {
      clearTimer=setTimeout(()=>{trace=null;clearTimer=0;wake();},2900);
    }
    if(t>(shower?encoreScore.end:end+2.48)) {trace=null;return;}
    trace.age=t;
    if(shower) {
      shower.age=s.motion?t:encoreScore.rain-.26;
      shower.focus=s.motion*ease(t,0,1.20)*(1-ease(t,encoreScore.settle,encoreScore.end));
      const impact=t-encoreScore.burst;
      shower.pull=s.motion*ease(impact,-1.58,-.29)*(1-ease(impact,0,.32));
      shower.flash=s.motion*ease(impact,-.006,.038)*(1-ease(impact,.060,.31));
      s.encore=shower;
    }
  }
  function draw(s,points,ctx,glow,dot) {
    if(!trace) return;
    const {path,returning,gap,age:t}=trace;
    const end=(path.length-1)*gap;
    ctx.save();
    const fade=trace.shower?1-ease(t,1.25,2):1-ease(t,end+.76,end+2.48);
    for(let k=0;k<path.length;k++) {
      const {i,from}=path[k],p=points[i],age=t-gap*k;
      if(returning) p.awake=.2+.8*ease(age,-.14,.12);
      if(age< -gap) continue;
      if(age>=0 && !path[k].lit) {
        path[k].lit=true;
        if(s.motion && (returning || k) && t-trace.lastNote>.32) {
          ring(stars[i],returning?.36:.26);trace.lastNote=t;
        }
      }
      p.chime=ease(age,-.13,.04)*(1-ease(age,.04,.77));
      if(from<0 || fade<=0) continue;
      const a=points[from],q=ease(age,-gap,0);
      const head={x:a.x+(p.x-a.x)*q,y:a.y+(p.y-a.y)*q};
      const tint=lightFor(stars[i]).light;
      beam(ctx,a,head,lightFor(stars[from]).light,tint,fade*.84,1.2);
      if(age<0) {
        glow(head,28,.8,false);
        dot(head,1.9,.94,true);
      }
    }
    ctx.restore();
  }
  return {start,update,draw,reset};
}
