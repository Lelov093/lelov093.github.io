import {clamp} from './tree.js';
import {easeBetween as E} from './charge.js';
import {lightBrush,projector} from './wish.js';
import {rays} from './formation.js';

const tau=Math.PI*2;
const gate=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d));
import {makeStardust} from './stardust.js';
import {makePlumes} from './plumes.js';
// Only transform scenery. Buttons and the interactive stage keep their hit boxes.
export function createEruption(dialog,tree,compact){
 const front=dialog.querySelector('.sl-wish-light'),c=front.getContext('2d');
 if(!c)return {pose(){},draw(){}};
 const body=dialog.querySelector('.sl-tree'),rear=dialog.querySelector('.sl-wish-rear');
 const alps=dialog.querySelector('.sl-alps');
 const layers=[body,rear,front,alps,...dialog.querySelectorAll('.sl-sky,.sl-aurora,.sl-snow,.sl-crystals')];
 const {dot,glow}=lightBrush(c);
 let W,H,scale,wide,plumes,spray,active=false,frameTime=.016;
 // Blend the approved 540x960 and 1280x720 compositions in virtual pixels.
 // Pick a fixed particle budget before the shot to avoid visible popping.
 function prepare(s){
   const ratio=s.skyW/s.skyH;
   const mix=clamp((ratio-9/16)/(16/9-9/16));
   H=960-240*mix;scale=s.skyH/H;W=s.skyW/scale;
   const shape=Math.round(mix*32)/32;
   if(wide===shape)return;
   wide=shape;
   const slow=frameTime>.032 || body.dataset.renderer==='canvas';
   const density=slow?.34:frameTime>.022?.52:compact?.68:.86;
   spray=makeStardust(c,tree,wide,density);
   plumes=makePlumes(c,wide,density);
 }
 let seed=17011997;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const incoming=Array.from({length:305},(_,i)=>({
   root:tree.launches[Math.floor(random()*tree.launches.length)],
   theta:random()*tau,r:80+random()*265,duration:.23+.20*random(),delay:.195*random(),
   radius:.4+random()**3*1.25,warm:i%7!==1,phase:random()*tau
 }));
 const peak=t=>gate(t,-.70,-.112,-.002,.155);
 function pose(s,t,dt){
   if(t<-.90 && t>-4 && dt>0)frameTime+=(dt-frameTime)*.08;
   if(!s.motion || t<-.90 || t>1.45){
     if(active){
       for(const layer of layers)layer.style.transform='';
       alps.style.transformOrigin=body.style.opacity=rear.style.opacity='';
       // Release the shot's grains and sprites during the interactive scene.
       spray=plumes=wide=undefined;
       active=false;
     }
     return;
   }
   prepare(s);
   active=true;
   if(t<.36 || body.style.transform)camera(t,s);
   const compress=peak(t);
   // Compress a little further, then release the branch tips ahead of
   // the camera recoil. Preserve the original reveal and the later wide.
   s.squeeze+=1.30*gate(t,-.66,-.143,0,.073);
   s.squeeze*=1-.81*gate(t,0,.073,.12,.19);
   const kick=gate(t,0,.049,.072,.323);
   const rebound=gate(t,.13,.312,.312,.68);
   s.unit*=1-.116*kick+.021*rebound;
   s.flash=s.flash*(1-.7*compress)+.82*gate(t,0,.021,.043,.152);
   s.night=clamp(s.night+.42*compress);
   const lock=gate(t,-.30,-.088,.0,.20);
   s.viewYaw-=lock*(t+.1)*.10;
 }
 function camera(t,s){
   const amp=4.45*scale*gate(t,0,.024,.024,.194);
   const overscan=1+.051*gate(t,-.46,-.131,0,.147)+.013*gate(t,0,.047,.093,.31);
   const x=amp*Math.sin(t*99),y=amp*Math.sin(t*76+.25);
   const transform=overscan===1?'':'translate('+x+'px,'+y+'px) scale('+overscan+')';
   // The mountain image is bottom-aligned. Zoom around the same point as the sky.
   alps.style.transformOrigin='50% calc(100% - '+s.skyH/2+'px)';
   for(const layer of layers)layer.style.transform=transform;
   const light=exposure(t);
   body.style.opacity=rear.style.opacity=light===1?'':String(light);
 }
 function exposure(t){
   const compress=gate(t,-.55,-.134,0,.030);
   return 1-.745*compress;
 }
 function radial(x,y,rx,ry,stops,a){
   if(rx<.001||ry<.001||a<.002)return;
   c.save();c.translate(x,y);c.scale(rx,ry);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   for(const [pos,col] of stops)g.addColorStop(pos,col);
   c.globalAlpha=clamp(a);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 const fire=[[0,'#fffff6'],[.09,'#fff5d2e8'],[.25,'#ffce887a'],[.6,'#ff987421'],[1,'#ff957100']];
 function gather(t,p,project){
   const a=gate(t,-.80,-.39,-.18,-.071);
   if(a>0)for(const g of incoming){
     const u=(t+.737-g.delay)/g.duration;
     if(u<=0||u>=1)continue;
     const h=g.root,v=project(h.x,h.y,h.z);
     const at=z=>{
       const k=1-z**2.48,ang=g.theta+.63*z*z;
       return {x:p.x+(v.x-p.x+Math.cos(ang)*g.r)*k,y:p.y+(v.y-p.y+Math.sin(ang)*g.r)*k};
     };
     const tip=at(u);
     const b=a*Math.sin(u*Math.PI)**.66*(.52+.38*Math.sin(g.phase)**2);
     dot(tip,g.radius,b,g.warm);if(g.radius>1.2)glow(tip,21,b*.66,g.warm);
   }
   const pool=gate(t,-.6,-.18,-.119,.09);
   if(!pool)return;
   const k=1-E(t,-.45,-.069),size=12+42*k;
   radial(p.x,p.y,size,24+246*k,fire,pool*.77);
   glow(p,74+77*k,pool*.88,true);
   rays(c,p,20+57*k,pool,.01);
   dot(p,2.3+.74*k,pool,true);
 }
 function pressure(t,p,s){
   const u=clamp(t/.54);
   const radius=Math.max(690+142*wide,W*.64)*(1-(1-u)**2.05)+485*t*Math.exp(-6.8*t)*(1-E(t,.23,.48));
   const a=gate(t,0,.034,.125,.5);
   if(radius<1||!a)return;
   // Refract only the original sky in the high-pressure annulus.
   const stretch=1+Math.min(.081,(13)/radius);
   c.save();c.translate(p.x,p.y);c.scale(1,1.01);
   c.beginPath();c.arc(0,0,radius,0,tau);c.arc(0,0,radius*.972,0,tau,true);c.clip('evenodd');
   c.globalCompositeOperation='source-over';c.globalAlpha=.32*a;
   c.drawImage(s.sky,-p.x*stretch,-p.y*stretch,W*stretch,H*stretch);c.restore();
   const edge=[[0,'#ffddbc09'],[.48,'#ffe4ca0a'],[.79,'#ffd0aa1f'],[.872,'#f9c59041'],[.9,'#fff3d6b5'],[.913,'#ffedcd54'],[.963,'#dfdcff12'],[1,'#c1caff00']];
   radial(p.x,p.y,radius/.9,1.01*radius/.9,edge,a*.78);
 }
 function relight(t,p,s){
   const a=gate(t,0,.030,.043,.254);
   const r=E(t,0,.085);
   radial(p.x,p.y,260+128*r,300+130*r,fire,a*.53);
   radial(p.x,p.y,42+54*r,137+61*r,fire,a*.44);
   radial(p.x,p.y,(365+231*wide)*r,6+10*r,fire,a*.83);
   const light=gate(t,0,.032,.058,.185);
   if(light>0){
     glow(p,97+157*r,light*.86,true);rays(c,p,118+168*r,light,.033);
     rays(c,p,63+133*r,light*.63,-.46,'#b4dfff');
   }
   const bounce=gate(t,.007,.050,.109,.348);
   if(bounce<=0)return;
   c.save();
   const m=s.ridge,shore=m.shore/scale;
   c.scale(1/scale,1/scale);
   c.globalAlpha=bounce*(.23);c.fillStyle='#ffdfad';c.fill(m.faces);
   c.lineWidth=1.18;c.strokeStyle='#ffefc9';c.globalAlpha=.75*bounce;c.stroke(m.crest);
   c.restore();
   radial(p.x,shore,410+165*wide,123-13*wide,fire,bounce*.24);
   for(let i=0;i<48;i++){
     const y=shore+1+Math.pow(i/48,1.55)*(H-shore);
     const shift=Math.sin(i*27.4+t*2)*(.22+i*.02);
     radial(p.x+shift*39,y,5+76*Math.sin(i*12.268+t*4)**2,.65+i*.031,fire,bounce*.64*(1-i/54));
   }
 }
 function draw(s,t){
   if(!active || !c || t<-.8 || t>1.43)return;
   const screen=projector(s);
   const project=(x,y,z)=>{
     const v=screen(x,y,z);
     return {x:v.x/scale,y:v.y/scale};
   };
   const p=project(0,.078,0);
   c.save();
   c.scale(scale,scale);
   // Dim existing foreground lights, then draw the incoming core at full brightness.
   const light=exposure(t);
   if(light<1){
     c.globalCompositeOperation='destination-out';
     c.globalAlpha=1-light;c.fillStyle='#000';c.fillRect(0,0,W,H);
   }
   c.globalCompositeOperation='lighter';c.lineCap='round';
   if(t<.09)gather(t,p,project);
   if(t>0){
     pressure(t,p,s);
     relight(t,p,s);
     plumes(t,p,W,H);
     spray(t,p,W,H,project);
   }
   c.restore();
 }
 return {pose,draw};
}
