import {easeBetween as E} from './charge.js';
import {clamp} from './tree.js';
const tau=2*Math.PI;

// Tiny grains, a soft diffraction star and a loose circle of confusion.
// Each is drawn once. Particles leave no persistent lines on the canvas.
function sprite(style){
 const tile=document.createElement('canvas');
 tile.width=tile.height=256;
 const g=tile.getContext('2d');g.scale(2,2);g.translate(64,64);
 const stops=style==='mist'?
 [[0,'#fff3dcda'],[.20,'#ffe5b9b1'],[.44,'#ffdfa767'],[.69,'#ffd89323'],[1,'#ffd48b00']]:style==='near'?
 [[0,'#fff9d8ce'],[.12,'#ffeabd9d'],[.28,'#ffdda449'],[.57,'#ffce8717'],[1,'#ffcc7900']]:
 [[0,'#fffffc'],[.078,'#fffdf6ff'],[.119,'#fff6dfd9'],[.23,'#ffedbf66'],[.49,'#ffd29b20'],[1,'#ffbd7900']];
 const grad=g.createRadialGradient(0,0,0,0,0,64);
 for(const [x,col] of stops)grad.addColorStop(x,col);
 g.fillStyle=grad;g.fillRect(-64,-64,128,128);
 if(style==='star'){
   g.globalCompositeOperation='lighter';
   for(let i=0;i<4;i++){
     g.rotate(Math.PI/2);
     const halo=g.createLinearGradient(0,0,0,62);
     halo.addColorStop(0,'#fffef9');halo.addColorStop(.32,'#fff2c7ca');halo.addColorStop(1,'#ffe5bc00');
     g.fillStyle=halo;g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(-1,9,0,62);g.quadraticCurveTo(1,9,8,0);g.fill();
   }
 }
 return tile;
}

export function makeStardust(c,tree,wide,density){
 let seed=202612;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const star=sprite('star'),dust=sprite('dust'),near=sprite('near'),mist=sprite('mist');
 const grain=(img,x,y,r,alpha)=>{
   if(alpha<.007)return;
   c.globalAlpha=clamp(alpha);
   c.drawImage(img,x-r,y-r,r*2,r*2);
 };
 // Shells of different velocities disperse into clusters, with gaps between
 // them. Their cross-section broadens as they leave the tree.
 const clouds=Array.from({length:Math.round(36+7*wide)},(_,i)=>{
   const a=i*2.39996323+(rand()-.5)*.20;
   const leap=i%4===0,drift=rand()-.5;
   const u=rand(),tall=(350+u*285)*(1+.22*Math.abs(Math.sin(a)));
   const side=(365+u*287)*(.86+.52*Math.abs(Math.cos(a)));
   const reach=tall+(side-tall)*wide;
   const amount=14+Math.floor(29*rand());
   const spread=.035+.054*rand();
   return {a,reach,leap,bend:drift*.34,delay:.022*rand(),oy:(rand()-.46)*82,
     rate:3.8+rand()*1.64,phase:rand()*tau,
     grains:Array.from({length:amount},(_,k)=>{
       const scatter=rand()**.74;
       return {
         head:k===0,glint:k%11===0,phase:rand()*tau,
         offset:(rand()+rand()+rand()-1.5)*spread*(.38+scatter),
         speed:k===0?1.065:.98-.44*scatter+.074*rand(),
         delay:k===0?0:.031*rand(),life:(k===0?.49:.39)+rand()*.55,
         r:k===0?14+rand()*8:k%11===0?7+rand()*5:2.4+rand()**2*4.9,
         luminosity:k===0?.92:.44+.51*rand(),lift:12+rand()*73
       };
     })};
 });
 const branches=Array.from({length:152},(_,i)=>{
   const tip=tree.tips[Math.floor(rand()*tree.tips.length)];
   return {tip,delay:.045+.124*rand(),angle:(rand()-.5)*1.03,offset:rand()*tau,
     depth:.18+.74*rand(),reach:125+235*rand(),life:.48+rand()*.8,
     radius:4.2+rand()**3*11,close:i%8===0,star:i%7===0};
 });
 const flecks=Array.from({length:Math.round(530+120*wide)},(_,i)=>({
   a:i*2.39996323+rand()*.15,speed:.34+.78*rand(),delay:.052*rand(),
   d:rand(),phase:rand()*tau,r:2.4+rand()**3*6,life:.33+.65*rand()
 }));
 for(const cloud of clouds) cloud.grains.length=Math.ceil(cloud.grains.length*Math.sqrt(density));
 flecks.length=Math.ceil(flecks.length*density);
 return function spray(t,p,w,h,project){
   if(t>1.43)return;
   for(const cloud of clouds){
     const age=t-cloud.delay;
     if(age<=0||age>1.06)continue;
     // A brief scattering of light in the dust itself. Low-contrast broad
     // patches travel with the clusters and dissipate before the fireworks.
     const scattering=.45*E(age,.025,.097)*(1-E(age,.105,.246));
     if(scattering>0){
       const d=cloud.reach*.83*(1-Math.exp(-age*cloud.rate));
       const theta=cloud.a+age*cloud.bend;
       const stretch=cloud.leap?1+.8*age:1;
       const radius=d*stretch;
       c.save();
       c.translate(p.x+radius*Math.cos(theta),p.y+cloud.oy+radius*Math.sin(theta));
       c.rotate(theta);
       c.globalAlpha=(cloud.leap?.285:.158)*scattering;
       const w=radius*.57,h=11+.081*radius;
       c.drawImage(mist,-w,-h,2*w,2*h);
       c.restore();
     }
     for(const g of cloud.grains){
       const v=age-g.delay;
       if(v<=0||v>=g.life)continue;
       const f=v/g.life;
       const distance=cloud.reach*g.speed*(1-Math.exp(-v*cloud.rate))/
        (cloud.leap?Math.max(.24,1-1.78*v):1);
       const a=cloud.a+g.offset+v*cloud.bend;
       const x=p.x+Math.cos(a)*distance+v*7*Math.sin(g.phase+3*v);
       const y=p.y+cloud.oy+Math.sin(a)*distance+v*v*g.lift+v*6*Math.cos(g.phase-v*2);
       if(x< -46||y< -46||x>w+46||y>h+46)continue;
       const flash=Math.cos(g.phase+v*9)**6;
       const light=E(v,0,.033)*(1-E(f,.185,1))*g.luminosity*(.65+.35*flash);
       const size=g.r*(1-.36*f)*(1+.32*flash)*(cloud.leap?1+v*1.73:1);
       if(g.head)grain(near,x,y,size*1.94,light*.42);
       grain(g.glint?star:dust,x,y,size,light);
     }
   }
   // A fine, fast wave reaches the edge before the slower branch fragments.
   for(const g of flecks){
     const v=t-g.delay;
     if(v<=0||v>g.life)continue;
     const drive=v*(1+.48*g.d*Math.exp(-v/.185));
     const r=(545+wide*(216*Math.cos(g.a)**2-47))*g.speed*(1-Math.exp(-drive*4.96))/Math.max(.23,1-1.37*drive*g.d);
     const x=p.x+Math.cos(g.a)*r,y=p.y+Math.sin(g.a)*r+v*v*71+39*Math.sin(g.phase);
     if(x< -24||x>w+24||y< -24||y>h+24)continue;
     const alpha=E(v,.003,.036)*(1-E(v,.076,g.life))*(.67+.26*Math.cos(g.phase+11*v));
     grain(dust,x,y,g.r*(.81+v*g.d),alpha);
   }
   for(const g of branches){
     const v=t-g.delay;
     if(v<=0||v>=g.life)continue;
     const u=v/g.life,h=g.tip;
     const base=project(h.x*.76,h.y,h.z*.76);
     const a=Math.atan2(base.y-p.y,base.x-p.x)+g.angle;
     const depth=1-u*g.depth;
     const d=g.reach*(1-Math.exp(-u*2.62))/depth;
     const x=base.x+Math.cos(a)*d;
     const y=base.y+Math.sin(a)*d+65*u*u;
     if(x< -85||y< -85||x>w+85||y>h+85)continue;
     const alpha=E(v,0,.09)*(1-E(u,.33,1))*(.57+.37*Math.sin(g.offset+v*7)**4);
     const size=g.radius/depth;
     if(g.close)grain(near,x,y,size*4,alpha*.46);
     grain(g.star?star:dust,x,y,size,alpha);
   }
 };
}
