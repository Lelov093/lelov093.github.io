import {flight,treeView} from './voyage-flight.js';
import {easeBetween as E} from './charge.js';
import {projector} from './wish.js';
import {threadPosition,clamp} from './tree.js';
const gate=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d));
export function createJourney(dialog,stage,tree,sound){
  const $=sel=>dialog.querySelector(sel),layer=document.createElement('canvas');
  layer.className='sl-crossing';layer.setAttribute('aria-hidden','true');
  const ink=document.createElement('div'),lines=dialog.lang==='zh'?['愿你所追寻的光，','也在奔赴你的路上。']:['The light you seek','is on its way to you, too.'];
  ink.className='sl-arrival';ink.setAttribute('role','status');
  for(const line of lines)ink.append(document.createElement('span'));
  dialog.append(layer,ink);
  const c=layer.getContext('2d');
  const veil=(key,n)=>dialog.style.setProperty('--trip-'+key,clamp(n).toFixed(4));
  // The held gesture and the journey share the same envelope, including
  // the exact frame in which the pointer reaches the two-second threshold.
  let letter=1;
  function setLetter(n){
    if(n===letter)return;
    letter=n;
    if(n===1)dialog.style.removeProperty('--trip-letter');
    else veil('letter',n);
  }
  const controls=[stage,$('.sl-blessing'),...dialog.querySelectorAll('.sl-header button:not([data-action=close],[data-action=sound])')];
  const cache=new Map();
  let age=-1,quiet=false,inside=0,fly,virtual,k,x,y,wideView,reading=false,locked=[],focus=null;
  function start(){
    if(age>=0)return;
    age=0;quiet=!c||matchMedia('(prefers-reduced-motion: reduce)').matches;
    focus=document.activeElement;
    locked=controls.filter(el=>!el.inert);
    for(const el of locked)el.inert=true;
    dialog.classList.add('sl-flying');
    setLetter(0);veil('tree',1);veil('outer',1);
    if(!quiet)sound.play('voyage');else sound.chime();
  }
  function stop(){
    setLetter(1);
    if(age<0)return;
    age=-1;inside=0;virtual=null;reading=false;
    dialog.classList.remove('sl-flying');
    for(const el of locked)el.inert=false;
    for(const el of ink.children)el.textContent='';
    if(c)layer.width=layer.height=1;
    if(!quiet)sound.play('room');
    if(focus?.classList.contains('sl-north'))requestAnimationFrame(()=>focus.focus({preventScroll:true}));
  }
  function skip(){
    if(age<0)return;
    if(!quiet)sound.cut(.24);
    stop();
  }
  function frame(s,dt){
    if(age<0)return s;
    if(!s.motion&&!quiet){sound.cut(.25);sound.play('room');quiet=true;age=0;}
    age+=dt;
    if(age>=(quiet?5.8:14.6)){stop();return s;}
    const a=quiet?age+8.8:age;
    const appear=E(a,9.55,10.51),out=1-E(a,13.06,13.91);
    if(appear&&!reading){
      reading=true;
      lines.forEach((line,i)=>ink.children[i].textContent=line);
    }
    ink.classList.toggle('sl-low',s.portrait||!!s.view);
    ink.classList.toggle('sl-bottom',!!s.view);
    for(let i=0;i<2;i++){
      const alpha=i?E(a,10.21,11.22):appear,el=ink.children[i];
      el.style.opacity=alpha*out;
      if(!quiet)el.style.transform='translateY('+(1-alpha)*7+'px)';
    }
    setLetter(E(a,13.85,14.58));
    const center=quiet?0:gate(age,0,1.5,8.56,10.15);
    inside=quiet?0:gate(age,2.20,2.53,8.4,8.74);
    veil('outer',1-inside);
    veil('tree',quiet?1:1-.87*gate(age,2.42,2.79,5.33,5.89));
    if(!quiet)sound.follow(age,false,null);
    // Keep the user's pose and immersive mode intact. Only the render copy travels.
    return {...s,view:Math.max(s.view,center),hover:0,starFlex:s.starFlex+(quiet?0:.29*(1-E(age,0,.67))),
      night:s.night+(quiet?0:.31*(1-E(age,0,1.35))+.58*inside)};
  }
  function lens(s){
    virtual=null;
    s.voyageLetter=letter;
    if(age<=0||quiet||age>8.96)return s;
    const t=age+19.5,w=s.skyW,h=s.skyH;
    wideView=w>=h;
    const W=wideView?1280:540,H=wideView?720:960;
    k=Math.min(Math.max(w/W,h/H),Math.min(w/W,h/H)*1.24);
    x=(w-k*W)/2;y=(h-k*H)/2;
    if(!cache.has(wideView))cache.set(wideView,flight(c,tree,wideView));
    fly=cache.get(wideView);
    const drive=gate(t,21.4,22.2,26.61,27.88)**1.9,cross=E(t,22.38,23.9);
    const preload=gate(t,20.70,21.38,21.4,21.9);
    const home=projector(s)(0,s.crownY,0).y;
    const hero=s.unit,detail=gate(t,20.90,22.2,26,27.5);
    s.voyageLens=true;
    s.focusDistance=(2.7-1.09*drive)/(1-.068*preload+1.74*drive);
    s.unit*=1-.068*preload+1.74*drive;
    s.pitch+=drive*(.21-.33*cross);
    s.viewYaw+=detail*(-.14+.29*cross);
    s.roll=detail*(wideView?-.11+.226*cross:-.16+.335*cross);
    s.stageX+=drive*hero*(wideView?.117-.222*cross:.084-.181*cross);
    s.stageY+=drive*hero*(wideView?-.642+.561*cross:-.696+.623*cross);
    s.veil=gate(t,25.64,26.15,26.66,27.44);
    s.reflection*=1-E(drive,0,.56);
    s.density=s.dpr*clamp(s.unit/375,.76,2.24-.42*drive);
    if(t<21.36){s.lead=1-E(age,.05,1.78);s.twin=1-E(age,.19,1.92)}
    else if(t<27.96){
      const run=z=>.198*E(z,20.73,22.24)+.51*E(z,21.99,24.9)+.36*E(z,24.5,26.27);
      s.lead=run(t);s.twin=run(t-.29);
    }
    virtual={...s,wide:wideView,stageX:(s.stageX-x)/k,stageY:(s.stageY-y)/k,unit:s.unit/k,
      homeY:(home-y)/k,ex:Math.max(0,-x/k),ey:Math.max(0,-y/k)};
    if(!inside)return s;
    const v=treeView(t,virtual);
    return {...v,unit:v.unit*k,stageX:x+k*v.stageX,stageY:y+k*v.stageY};
  }
  function draw(s){
    if(!c)return;
    c.clearRect(0,0,layer.width,layer.height);
    if(quiet||!virtual)return;
    const w=s.skyW,h=s.skyH,d=Math.min(devicePixelRatio,1.6,1920/w,1800/h);
    if(layer.width!==Math.round(w*d)||layer.height!==Math.round(h*d)){
      layer.width=Math.round(w*d);layer.height=Math.round(h*d);
    }
    c.save();
    if(age<2.36){
      c.setTransform(d,0,0,d,0,0);
      const project=projector(s);
      c.globalCompositeOperation='lighter';
      for(let i=56;i>=0;i--){
        const a=age-i*.006,q=1-E(a,.03,1.83)+.19*E(a,1.84,2.74);
        const p=threadPosition(q,.6),xy=project(p.x,p.y,p.z);
        const r=(i===0?36:7*(1-i/60))*s.unit/500;
        const g=c.createRadialGradient(xy.x,xy.y,0,xy.x,xy.y,r);
        g.addColorStop(0,'#fffae7');g.addColorStop(.21,'#ffcb70a0');g.addColorStop(1,'#ff993700');
        c.fillStyle=g;c.globalAlpha=gate(a,0,.22,1.99,2.33)*(1-i/56);
        c.fillRect(xy.x-r,xy.y-r,2*r,2*r);
      }
    }
    if(age>1.92){
      c.setTransform(d*k,0,0,d*k,d*x,d*y);
      fly(age+19.5,virtual,inside);
    }
    c.restore();
  }
  return {frame,lens,draw,stop,skip,start,setLetter,get active(){return age>=0},get inside(){return inside>=1}};
}
