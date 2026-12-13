import { score } from './score.js';
import { frameNova } from './nova.js';
import { easeBetween as ease, returnToLetter, wishDuration } from './charge.js';
import { clamp, crownHeight, threadPosition } from './tree.js';
import { rays } from './formation.js';
import { inscription } from './lettering.js';
import { drawGreeting } from './greetings.js';
import { lightInk } from './ink-light.js';

const mix=(a,b,f)=>a+(b-a)*f;

// Sample the typeset words once in CSS pixels. The visible copy stays in
// the DOM, so it remains sharp and readable independently of the sparks.
function grains(labels) {
  const canvas=document.createElement('canvas'),out=[];
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx) return out;
  for(const label of labels) {
    const r=label.getBoundingClientRect(),style=getComputedStyle(label);
    if(!r.width || !r.height) continue;
    canvas.width=Math.ceil(r.width);canvas.height=Math.ceil(r.height);
    const ink=label.querySelector('.sl-ink');
    if(ink) {
      const pen=ink.querySelector('path');
      ctx.setTransform(pen.getCTM());
      ctx.fill(new Path2D(pen.getAttribute('d')));
    } else {
      ctx.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
      ctx.textBaseline='middle';
      ctx.textAlign=style.textAlign==='center'?'center':'left';
      ctx.letterSpacing=style.letterSpacing;
      const step=parseFloat(style.lineHeight),left=ctx.textAlign==='center'?r.width/2:0;
      label.innerText.split('\n').forEach((word,i)=>ctx.fillText(word,left,(i+.5)*step,r.width));
    }
    const {width,height}=canvas;
    const rgba=ctx.getImageData(0,0,width,height).data;
    const gap=Math.max(2,Math.round(Math.sqrt(width*height/4600)));
    for(let y=1;y<height;y+=gap) for(let x=1;x<width;x+=gap) {
      if(rgba[(y*width+x)*4+3]<60) continue;
      const i=out.length;
      out.push({x:r.left+x,y:r.top+y,along:x/width,seed:i*.618034%1,angle:i*2.39996});
    }
  }
  return out;
}

export function createPostcard(dialog,copy) {
  const get=sel=>dialog.querySelector(sel);
  const reveal=get('.sl-reveal'),words=[...reveal.querySelectorAll('.sl-word')];
  const letter=get('.sl-blessing'),script=letter.querySelector('.sl-script');
  const title=letter.querySelector('h2'),body=get('.sl-lines'),button=get('[data-action=wish]');
  const nextButton=get('.sl-next');
  const alps=get('.sl-alps'),snow=get('.sl-crystals');
  let big,small,anchor,seal,pair,turn,scriptBox,titleBox,inkLevel=0,sent=false,previous='';
  function measure() {
    const r=title.getBoundingClientRect(),b=button.querySelector('svg').getBoundingClientRect();
    titleBox=r;
    scriptBox=script.getBoundingClientRect();
    anchor={x:r.left+r.width*.05,y:r.bottom+(dialog.lang==='zh'?-r.height*.05:3),width:r.width};
    seal={x:b.left+b.width*.5,y:b.top+b.height*.5};
  }
  function resize() {big=small=anchor=null;previous='';}
  document.fonts.ready.then(resize);
  function message(after) {
    if(sent===after) return;
    sent=after;
    title.innerHTML=inscription(sent?copy.sentTitle:copy.greeting);
    script.textContent=sent?copy.sentScript:copy.script;
    body.textContent=pair?.[sent?1:0]??'';
    button.querySelector('span').textContent=sent?copy.again:copy.wish;
    letter.classList.toggle('sl-sent',sent);
    resize();
  }
  function readNext() {
    pair=drawGreeting(dialog.lang);
    if(sent) message(false);
    else body.textContent=pair[0];
  }
  function endTurn() {
    if(!turn) return;
    turn=null;
    nextButton.removeAttribute('aria-disabled');
    body.style.maskImage='';
    letter.style.removeProperty('--turn');
  }
  function reset() {
    endTurn();
    pair=null;
    message(false);
  }
  function next(s) {
    if(turn) return false;
    if(!s.motion) readNext();
    else {
      nextButton.setAttribute('aria-disabled','true');
      turn={start:s.clock,fromReply:sent,points:grains([body]),progress:0};
    }
    return true;
  }
  function turnPage(s) {
    const p=s.motion?clamp((s.clock-turn.start)/1.42):1;
    if(turn.progress<.5 && p>=.5) {
      readNext();
      turn.points=grains([body]);
    }
    if(p>=1) {endTurn();return;}
    turn.progress=p;
    // Sweep the old ink away right-to-left, then reveal the next note
    // left-to-right. The same clock drives the particles on the thread.
    const flight=2*Math.min(p,1-p);
    const edge=108-116*clamp((flight-.045)/.56);
    body.style.maskImage=`linear-gradient(90deg,#000 ${edge-8}%,transparent ${edge+8}%)`;
    if(turn.fromReply) letter.style.setProperty('--turn',1-ease(flight,0,.93));
  }
  function dissolve() {
    if(turn && turn.progress<.5) readNext();
    endTurn();
    measure();small=grains([title,script,body]);
  }
  // A single transform drives the point cloud, light layers, pointer,
  // star buttons and reflection. No reparenting at the scene cuts.
  function compose(s,t) {
    const w=s.skyW,h=s.skyH,vertical=s.portrait,o=s.opening;
    const opening=o<score.end;
    const sign=ease(o,score.blessing-.65,score.blessing+.47);
    let move=opening?ease(o,score.pan,score.end):
      1-ease(t,.045,1.13)+ease(t,returnToLetter,wishDuration);
    let ink=opening?ease(o,score.pan+.45,score.end-.04):
      1-ease(t,.015,.63)+ease(t,returnToLetter+.32,wishDuration-.03);
    let hero=opening?ease(o,score.blessing+.02,score.blessing+.68)*(1-ease(o,score.pan,score.pan+.46)):0;
    if(!s.motion) {
      hero=0;move=ink=Number(!opening && t===wishDuration);
    }
    // Travel the same path in reverse on return, even if interrupted.
    // A three-star performance borrows the centred framing temporarily.
    // The reader's immersive preference and greeting never change.
    s.framing=Math.max(s.view,s.encore?.focus??0);
    const view=ease(s.framing,.065,1);
    move*=1-view;
    ink*=1-ease(s.framing,0,.53);
    // Closing the gift before the card appears doesn't spend a greeting.
    if(!pair && ink>0) readNext();
    if(turn) turnPage(s);
    inkLevel=ease(ink,.48,.85);
    s.layout=move;
    s.stageX=w*(.5+(vertical?0:.174)*move);
    s.stageY=h*.5;
    if(opening && s.motion) {
      s.unit=mix(s.unit,Math.min(h*.635,w*(vertical?.975:.59)),sign);
      s.stageY-=h*(vertical?.005:.055)*sign;
    }
    const sideUnit=vertical?Math.min(w*.935,h*.465):Math.min(w*.52,h*.734);
    if(s.framing) {
      const breath=s.motion*.006*Math.sin(s.clock*.42);
      s.unit=Math.min(w*1.09,h*.78)*(1+breath);
      s.stageY=Math.min(h*.512,h*.848-s.unit*.5);
    }
    s.unit=mix(s.unit,sideUnit,move);
    s.stageY=mix(s.stageY,h*(vertical?.338:.46),move);
    if(s.motion && s.crystal) s.stageY-=s.iceLift*s.crystal;
    if(s.encore && s.motion) frameNova(s);
    s.water=Math.max(s.ridge?.shore??.832*h,s.stageY+s.unit*.54);
    s.reflection=ease(o,score.gather,score.apex)*(1-s.crystal)*(1-(vertical?move:0));
    s.density=s.dpr*clamp(s.unit/375,.76,1.96);
    const verse=ease(o,score.blessing+.49,score.blessing+1.03)*hero;
    const stamp=[move,ink,hero,verse].map(v=>v.toFixed(4)).join();
    if(previous===stamp) return;
    previous=stamp;
    const show=(el,key,n)=>el.style.setProperty(key,clamp(n).toFixed(4));
    show(reveal,'--show',hero);
    show(reveal,'--verse',verse);
    show(letter,'--script',ink*1.85);
    show(letter,'--heading',ink*1.58);
    show(letter,'--copy',(ink-.30)*1.55);
    show(letter,'--action',(ink-.63)*2.8);
    letter.style.visibility=ink>0?'visible':'hidden';
    // Keep the reading layout independent of the temporary burst camera.
    alps.style.translate=(-move*1.7)+'vw 0';
    snow.style.translate=(-move*5)+'vw 0';
  }

  function draw(s,t,ctx,project,glow,dot,last) {
    const w=s.skyW,h=s.skyH,o=s.opening,u=s.unit;
    const letter=s.voyageLetter??1;
    if(!letter||o<score.blessing-.6) return;
    const handoff=o<score.end?ease(o,score.pan,score.end-.18):ease(t,returnToLetter,wishDuration);
    const leaving=o>=score.end && t<1.24;
    const returning=t>=returnToLetter && t<wishDuration;
    const arrival=ease(o,score.blessing-.56,score.blessing+.61);
    if(!anchor) measure();
    if(s.layout>0 && s.framing<.62) {
      // Connect an actual point on the rotating coil to the inscription.
      const coil=threadPosition(s.portrait?.17:.50,.6),p=project(coil.x,coil.y,coil.z);
      const a=anchor,vertical=s.portrait,y=a.y,len=a.width;
      const end=vertical?a.x+len*.90:p.x;
      const ctrl=vertical?y-2:y+u*.165;
      const grad=ctx.createLinearGradient(a.x,y,end,y);
      grad.addColorStop(0,'#ffc57755');grad.addColorStop(.10,'#ffe7b4');
      grad.addColorStop(.45,'#dfa65d');grad.addColorStop(.72,'#fff0b7');grad.addColorStop(1,'#ffb44c33');
      ctx.save();ctx.beginPath();ctx.moveTo(a.x,y);
      ctx.bezierCurveTo(a.x+len*.53,y-u*(vertical?.012:.08),a.x+len*.85,ctrl,end,vertical?y:p.y);
      ctx.strokeStyle=grad;
      for(const weight of [8,3.5,1.05]) {
        ctx.lineWidth=weight;ctx.globalAlpha=letter*(weight>4?.06:weight>2?.16:.92)*ease(s.layout,.38,.95)*(1-ease(s.framing,.14,.61));
        ctx.stroke();
      }
      const light=letter*ease(s.layout,.46,.96)*(.76+.19*Math.sin(s.clock*2))*(1-ease(s.framing,.14,.61));
      glow(a,33,light);dot(a,2.1,light,true);rays(ctx,a,11,light,.15);
      if(dialog.lang==='zh' && !sent && inkLevel>0) {
        const alpha=turn?.fromReply?ease(turn.progress,.5,.88):1;
        lightInk(s,ctx,glow,dot,scriptBox,titleBox,letter*inkLevel*alpha,
          !turn && !leaving && t===wishDuration?project(0,crownHeight,0):null);
      }
      if(turn) {
        // Route the letter grains along the same cubic as the moving coil.
        const progress=turn.progress,flight=2*Math.min(progress,1-progress);
        const onThread=q=>{
          const k=1-q;
          return {x:a.x+3*k*k*q*len*.53+3*k*q*q*len*.85+q**3*(end-a.x),
            y:y-3*k*k*q*u*(vertical?.012:.08)+3*k*q*q*(ctrl-y)+q**3*(vertical?0:p.y-y)};
        };
        const pulse=Math.sin(Math.PI*progress);
        const tip=onThread(.08+.49*pulse);
        glow(tip,32,pulse,false);
        rays(ctx,tip,10,pulse,.3);
        for(const {x,y,seed,angle,along} of turn.points) {
          const f=clamp((flight-.56*(1-along)-seed*.06)/.38);
          if(!f || f>=1) continue;
          const arc=Math.sin(Math.PI*f);
          const to=onThread(.08+.49*f+seed*.08);
          const mark={x:mix(x,to.x,f)+arc*len*.062*Math.cos(angle),
            y:mix(y,to.y,f)+arc*len*.056*Math.sin(angle)};
          dot(mark,.45+.79*seed,arc*.86,seed>.83);
          if(seed>.96) glow(mark,12,arc*.6,false);
        }
      }
      ctx.restore();
    }
    if(!s.motion) return;
    if(s.framing>0 && s.framing<.9) {
      // Let the lettering drift away on its own, without sending a wish.
      small??=grains([title,script,body]);
      for(const {x,y,seed,angle,along} of small) {
        const p=clamp((s.framing-.24*(1-along)-.1*seed)/.56);
        if(!p || p>=1) continue;
        const alpha=letter*Math.sin(p*Math.PI)*(1-p*.64);
        const pt={x:x+u*p*(.14+.15*Math.cos(angle)+.14*p),
          y:y-u*p*(.1+.29*seed+.064*Math.sin(angle+p*4))};
        dot(pt,.45+seed*.95,alpha*.89,seed>.4);
        if(seed>.97) glow(pt,17,alpha,false);
      }
    }
    if(o<score.end && (arrival<1 || handoff>0 && handoff<1)) {
      big??=grains(words);
      const merge=handoff>0;
      for(const {x,y,angle,seed} of big) {
        const p=clamp(((merge?handoff:arrival)-seed*.25)/.75);
        if(p<=0||p>=1) continue;
        const arc=Math.sin(p*Math.PI);
        const dx=merge?mix(x,anchor.x+seed*anchor.width*.86,p):x+Math.cos(angle)*w*.245*(1-p);
        const dy=merge?mix(y,anchor.y-u*seed*.12,p):y+Math.sin(angle)*h*.39*(1-p);
        const mark={x:dx+arc*12*Math.sin(angle),y:dy-arc*(merge?.23:.048)*h*(.35+seed)};
        const fade=merge && Math.abs(mark.x-s.stageX)<u*.28?.22:.87;
        dot(mark,.45+seed*.98,arc*fade,seed>.17);
        if(seed>.978) glow(mark,19,arc*fade);
      }
    }
    if(leaving || returning || o<score.end && handoff>0) {
      const source=last && returning?project(last[0],last[1],last[2]):project(0,crownHeight,0);
      const progress=leaving?clamp(t/1.17):handoff;
      const start=leaving?seal:source,end=leaving?source:anchor;
      for(let i=0;i<37;i++) {
        const q=clamp(progress*1.2-i*.005);
        const a=Math.sin(q*Math.PI),v=(1-i/37)*a;
        const pt={x:mix(start.x,end.x,q)+a*w*(s.portrait?.25:.042),y:mix(start.y,end.y,q)-a*h*.14};
        if(!i){glow(pt,75,v);rays(ctx,pt,25,v,.21);}
        dot(pt,1+v*2,v,true);
      }
      if(leaving) for(const {x,y,seed,angle} of small||[]) {
        const p=clamp((progress-.33*seed)/.67);
        if(!p || p>=1) continue;
        const arc=Math.sin(p*Math.PI);
        const pt={x:mix(x,source.x,p)+arc*w*(.09*Math.sin(angle)+(s.portrait?.13:0)),
          y:mix(y,source.y,p)+arc*h*(.11*Math.cos(angle)-.09)};
        dot(pt,.53+seed,arc*.86,seed>.25);
        if(seed>.96) glow(pt,16,arc*.69);
      }
    }
  }
  return {compose,draw,resize,message,dissolve,next,reset,
    snapshot:()=>({sent,text:body.textContent})};
}
