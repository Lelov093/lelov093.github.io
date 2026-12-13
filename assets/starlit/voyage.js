import {createJourney} from './voyage-journey.js';
import {lights,lightFor} from './wish-colors.js';
import {projector} from './wish.js';
import {clamp} from './tree.js';
import {easeBetween as E} from './charge.js';

const PI=Math.PI;
const unlockKey='starlit.voyage.v1', tau=Math.PI*2, duration=2000;
const zh={unlock:'五种心愿，汇成一片星海。',guide:'长按树顶星，奔赴星海。',key:'按住空格或回车 2 秒，奔赴星海。'};
const en={unlock:'Five wishes, one sea of stars.',guide:'Hold the treetop star to journey among the stars',key:'Hold Space or Enter for 2 seconds'};

export function createVoyage(dialog,stage,stars,sound,wake,opts,tree){
  const journey=createJourney(dialog,stage,tree,sound);
  const copy=dialog.lang==='zh'?zh:en;
  const front=dialog.querySelector('.sl-wish-light'),c=front.getContext('2d');
  const target=document.createElement('button');
  target.type='button';target.className='sl-north';target.hidden=true;
  target.setAttribute('aria-label',copy.guide+(copy===zh?'':'. ')+copy.key);
  stage.append(target);
  const caption=document.createElement('span');
  caption.className='sl-voyage-caption';caption.setAttribute('role','status');
  dialog.querySelector('.sl-frame').append(caption);
  let unlocked=false,pending=null,seen=null,hold=null,release=null,show=null;
  let timer=0,now=0,charge=0;
  try{unlocked=localStorage.getItem(unlockKey)==='1'}catch{}
  function place(){
    const small=matchMedia('(orientation: portrait)').matches&&!dialog.classList.contains('sl-immersive');
    dialog.classList.toggle('sl-inset-note',small);
    if(small){const r=dialog.querySelector('.sl-blessing .sl-caption').getBoundingClientRect();caption.style.setProperty('--note-y',(r.top+r.height/2)+'px')}
  }
  window.addEventListener('resize',()=>{if(caption.textContent)requestAnimationFrame(place)},opts);
  function message(text='',ms=0){
    if(text)place();
    clearTimeout(timer);
    caption.classList.toggle('sl-unlock-note',text===copy.unlock);
    caption.textContent=text;dialog.classList.toggle('sl-guiding',!!text);
    if(ms)timer=setTimeout(()=>message(),ms);
  }
  // Ownership is earned only from landed wishes. Keep the flag separate
  // from wish history so removing a wish cannot undo a past unlock.
  function check(){
    if(unlocked||stars.count<lights.length||stars.latest===seen)return;
    seen=stars.latest;
    const tones=new Map();
    for(let i=0;i<stars.count;i++){
      const star=stars.at(i);tones.set(lightFor(star).id,star);
    }
    if(tones.size!==lights.length)return;
    unlocked=true;pending=lights.map(({id})=>tones.get(id));
    try{localStorage.setItem(unlockKey,'1')}catch{}
  }
  function reset(){
    journey.stop();
    hold=release=show=null;charge=0;
    target.hidden=true;message();
  }
  function begin(key){
    if(target.hidden||hold||journey.active||dialog.querySelector('dialog[open]'))return;
    sound.unlock();sound.chime();
    hold={start:performance.now(),key,next:1};
    release=show=null;message();wake();
  }
  function end(complete=false){
    if(!hold)return;
    const t=performance.now(),age=clamp((t-hold.start)/duration);
    hold=null;
    release=complete?null:{start:t,level:age};
    if(complete){
      charge=0;message();journey.start();target.hidden=true;
    }else if(age<.24)message(copy.guide,3000);
    wake();
  }
  function releaseKey(key){
    if(hold?.key===key)end(performance.now()-hold.start>=duration);
  }
  function cancel(){if(hold)end(false)}
  target.addEventListener('contextmenu',e=>e.preventDefault(),opts);
  target.addEventListener('pointerenter',e=>{
    if(e.pointerType==='mouse'&&!hold&&!show&&!release)message(copy.guide,3000);
  },opts);
  target.addEventListener('focus',()=>{if(target.matches(':focus-visible'))message(copy.key,3500)},opts);
  target.addEventListener('keydown',e=>{
    if(e.code!=='Space'&&e.code!=='Enter')return;
    e.preventDefault();if(!e.repeat)begin(e.code);
  },opts);
  target.addEventListener('keyup',e=>releaseKey(e.code),opts);
  target.addEventListener('blur',cancel,opts);
  window.addEventListener('blur',cancel,opts);
  stage.addEventListener('pointercancel',cancel,opts);
  stage.addEventListener('lostpointercapture',cancel,opts);
  dialog.addEventListener('pointerdown',e=>{if(hold&&hold.key!==e.pointerId)cancel()},{...opts,capture:true});
  opts.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});

  function prepare(s,ready){
    if(journey.active)return;
    check();
    if(!unlocked||!ready||s.encore||dialog.querySelector('dialog[open]')){
      if(!target.hidden)reset();
      return;
    }
    target.hidden=false;
    now=performance.now();
    if(pending&&!dialog.querySelector('.sl-memory:not([hidden])')){
      show={stars:pending,start:now,next:0};pending=null;
      message(copy.unlock,3150);
    }
    if(show){
      const age=(now-show.start)/1000;
      if(age>3.15)show=null;
      else if(show.next<5&&age>=show.next*.23){
        sound.star(show.next,(show.next-2)*.24,.54);show.next++;
      }else if(show.next===5&&age>2.23){sound.chime();show.next++}
    }
    if(hold){
      const u=(now-hold.start)/duration;
      if(u>=1){end(true);return;}
      else if(u>=hold.next*.20){sound.star(hold.next,0,.38+.05*hold.next);hold.next++}
    }
    const t=release?Math.max(0,(now-release.start)/1000):0;
    if(release&&t>.48)release=null;
    charge=hold?clamp((now-hold.start)/duration):release?release.level*(1-E(t,0,.46)):0;
    const emphasis=E(charge,0,1);
    s.starFlex+=s.motion*.29*emphasis;
    s.night+=s.motion*.31*E(charge,.33,1);
    journey.setLetter(1-E(charge,.06,.96));
  }
  function draw(s){
    if(journey.active){journey.draw(s);return;}
    if(target.hidden)return;
    const project=projector(s),p=project(0,s.crownY,0);
    const r=clamp(s.unit*.099,27,58);
    target.style.transform='translate('+p.x+'px,'+(p.y-(s.skyH-s.h)/2)+'px) translate(-50%,-50%)';
    if(!c)return;
    c.save();
    c.setTransform(front.width/s.skyW,0,0,front.height/s.skyH,0,0);
    c.globalCompositeOperation='lighter';
    const time=s.motion*s.clock;
    const calm=.5+.5*Math.sin(time*1.76),spin=time*.28;
    function spark(x,y,size,color,a){
      if(a<.006)return;
      c.globalAlpha=clamp(a);c.fillStyle=color;
      c.beginPath();c.arc(x,y,size,0,tau);c.fill();
    }
    function glow(x,y,r,color,a){
      if(a<.006||r<=0)return;
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,color);grad.addColorStop(.32,color+'76');grad.addColorStop(1,color+'00');
      c.globalAlpha=clamp(a);c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
    }
    const age=show?(now-show.start)/1000:-1;
    const crest=E(age,1.64,2.22)*(1-E(age,2.22,3.14));
    glow(p.x,p.y,r*1.7,'#f7c1ff',.055+.085*calm+charge*.18+crest*.17);
    for(let j=0;j<5;j++){
      const color=lights[j].light,theta=spin+j*tau/5;
      const a=theta+charge*.36,r1=r*(.94+.07*calm-.15*charge);
      const x=p.x+Math.cos(a)*r1,y=p.y+Math.sin(a)*r1*.86;
      glow(x,y,r*.196,color,.37+.17*calm);spark(x,y,1.06,color,.82);
      if(show&&s.motion){
        const [sx,sy,sz]=show.stars[j],start=project(sx,sy,sz);
        const t=age-.23*j;
        glow(start.x,start.y,r*.96,color,E(t,0,.15)*(1-E(t,.17,.68))*.76);
        for(let i=0;i<105;i++){
          const u=(t-i*.0042)/1.36;
          if(u<=0||u>=1)continue;
          const v=E(u,0,1),f=Math.sin(PI*u),a=theta+v*6.1;
          const dx=(p.x-start.x)*v+Math.cos(a)*s.unit*.14*f;
          const dy=(p.y-start.y)*v+Math.sin(a)*r*.69*f;
          const l=(1-i/105)*f,px=start.x+dx+f*Math.sin(i*3.82)*i*.047,py=start.y+dy+f*Math.cos(i*2.68)*i*.047;
          if(i%4===0)glow(px,py,8,color,.22*l);
          spark(px,py,.5+1.02*l,color,l);
        }
      }
      if(charge&&s.motion){
        for(let i=0;i<44;i++){
          const f=(i*.618034+charge*.94)%1,b=theta+f*1.98+charge*2.14;
          const len=r*(.57+2.33*(1-f)**2+.09*Math.sin(i*3.37));
          spark(p.x+Math.cos(b)*len,p.y+Math.sin(b)*len,.6+(i%8)*.13,color,Math.sin(PI*f)*E(charge,0,.23));
        }
      }
    }
    if(charge){
      c.lineWidth=1.13;c.globalAlpha=.85;c.strokeStyle='#ffdfab';
      c.beginPath();c.arc(p.x,p.y,r*1.17,-PI*.5,tau*charge-PI*.5);c.stroke();
      for(let i=0;i<360*charge;i++){
        const a=tau*i/360-PI*.5,d=r*(1.17+.09*Math.sin(i*28.83)*Math.sin(i*.31));
        spark(p.x+d*Math.cos(a),p.y+d*Math.sin(a),.46+.59*Math.sin(i*13)**2,lights[i%5].light,.72);
      }
      const a=tau*charge-PI*.5;
      glow(p.x+r*1.17*Math.cos(a),p.y+r*1.17*Math.sin(a),r*.37,'#ffedbc',.88);
    }
    if(s.motion&&crest){
      const t=E(age,2.15,3.13),power=crest;
      glow(p.x,p.y,r*(1.85+t),'#fff1d0',power*.59);
      for(let i=0;i<180;i++){
        const a=i*2.39996,d=r*(.76+t*(1.07+1.12*Math.sin(i*4.3)**2));
        spark(p.x+d*Math.cos(a),p.y+d*Math.sin(a),.54+Math.sin(i*1.7)**4,lights[i%5].light,power*.81);
      }
    }
    c.restore();
  }
  return {prepare,draw,begin,releaseKey,cancel,reset,
    frame:journey.frame,lens:journey.lens,skip:journey.skip,
    get inside(){return journey.inside},get flying(){return journey.active},
    get active(){return journey.active||!!(hold||release||show||pending&&!target.hidden)},
    contains(el){return el===target&&!target.hidden}
  };
}
