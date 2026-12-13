import {easeBetween as E} from './charge.js';
const PI=Math.PI;

// No polylines or screen history. Every grain has its own finite flight,
// velocity dispersion and phase in the rotating cross-section of the plume.
function kernel(stops,size=96){
 const s=document.createElement('canvas');s.width=s.height=size;
 const g=s.getContext('2d');g.scale(size/96,size/96);const r=g.createRadialGradient(48,48,0,48,48,48);
 for(const [a,b] of stops)r.addColorStop(a,b);
 g.fillStyle=r;g.fillRect(0,0,96,96);return s;
}
export function makePlumes(ctx,wide,density){
 let state=252466;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const normal=()=>random()+random()+random()-1.5;
 const haze=kernel([[0,'#ffeed1f2'],[.18,'#ffe1add0'],[.43,'#ffda9e7c'],[.72,'#ffca8324'],[1,'#ffbb6900']]);
 const spark=kernel([[0,'#fffffaff'],[.17,'#fffdf0ff'],[.32,'#ffe0af90'],[.55,'#ffd0972d'],[1,'#ffc58000']],32);
 // Taller lobes point into the open sky. Shorter, oblique ones wrap around
 // the skirt and leave the horizon clear for the existing lake response.
 const arms=[
   [-166,.76],[-158,.60],[-141,1.1],[-131,.78],[-121,1.08],[-101,.55],
   [-84,.82],[-71,.71],[-56,1.13],[-43,.51],[-32,1.04],[-15,.86],
   [3,.78],[22,.56],[39,1.04],[57,.69],[72,.42],[107,.81],[121,.51],[138,.93],[160,.77]
 ].map(([deg,power],i)=>{
   const a=deg*PI/180,up=Math.sin(a)<0;
   const vertical=Math.abs(Math.sin(a));
   const tall=313+(up?202:65)*vertical;
   const side=306+266*Math.cos(a)**2+(up?82:42)*vertical;
   const length=(tall+(side-tall)*wide)*(.9+random()*.28);
   const fast=i%3===0,depth=fast?.52+.21*random():.04+.26*random();
   const delay=.001+.017*random(),width=(.087+random()*.086)*(1-.12*wide);
   const bend=(i%2?1:-1)*(.132+.232*random());
   const rate=(fast?6.1:3.48)+random()*1.62;
   const phase=PI*2*random(),rise=up?-random()*74:random()*74;
   const eddies=Array.from({length:5},(_,k)=>({
     angle:(k-2)*.29+normal()*.31,spin:normal()*.5,
     speed:random()*.21+.76,noise:random()*6.28
   }));
   const grains=Array.from({length:Math.round(power*(380+63*wide))},(_,j)=>{
     const clump=eddies[j%eddies.length],fine=j%5>0;
     const f=random();
     const scatter=(j%4===0?1.45:.53)*normal();
     return {clump,scatter,depth:normal()*.09,phase:random()*2*PI,
       birth:random()**2*.032,
       v:clump.speed*(.32+.79*Math.sqrt(f))*(1+.11*normal()),
       glow:.41+.49*random(),size:fine?.86+1.51*random():1.82+2.51*random()**3,
       flicker:16+15*random(),life:.34+.35*random()+.12*f};
   });
   return {a,delay,length,depth,rate,width,bend,phase,power,rise,eddies,grains,fast};
 });
 function blot(sprite,x,y,w,h,alpha){
   if(alpha<=.005)return;
   ctx.globalAlpha=Math.min(1,alpha);
   ctx.drawImage(sprite,x-w,y-h,2*w,2*h);
 }
 // Subsample every arm equally. Keep the same seed, travel and energy
 // across quality levels, so reduced detail never shortens the burst.
 const sizeGain=density**(-.31),gain=density**(-.30),limit=720+150*wide;
 for(const arm of arms) arm.grains.length=Math.round(arm.grains.length*density);
 const step=density<.6?3:2;
 return (time,p,W,H)=>{
   if(time<=0||time>.83)return;
   for(const arm of arms){
     const t=time-arm.delay;
     if(t<=0||t>.79)continue;
     // A short impulse, stronger on the leading edge. Grains farther
     // back fan out in the original time so the plumes retain their body.
     const impulse=arm.fast?.54:.40;
     const travel=t*(1+impulse*Math.exp(-t/.16));
     const u=1-Math.exp(-travel*arm.rate),depth=1/(1-arm.depth*u);
     const reach=arm.length*u*depth;
     const twist=arm.bend*(.15+.85*u);
     const life=E(t,.022,.097)*(1-E(t,.17,.5));
     const spread=1+1.76*E(t,.075,.59);
     const origin=p.y+arm.rise*(1-.12*u);
     ctx.save();ctx.translate(p.x,origin);ctx.rotate(arm.a);
     // Low-density warm light scattered by the moving grains. The plume
     // widens towards its edge and the root falls dark first.
     if(life>.002)for(let k=0;k<19;k+=step){
       const v=.18+k*.046;
       const x=reach*v,wide=4.1+arm.width*x*spread;
       const y=twist*x*v+Math.sin(v*7+arm.phase+2*t)*wide*.105;
       const env=E(v,.16,.46)*(1-E(v,.7,1.04));
       const fade=life*arm.power*env*(1-E(t,.13+.11*v,.3+.16*v))*E(x,24,106);
       const radius=8+reach*.14;
       blot(haze,x,y,radius*1.22,wide*1.65,.046*fade*step);
       for(const e of arm.eddies){
         const f=y+wide*(e.angle+.17*Math.sin(e.noise+4*v+t*4)+e.spin*u);
         blot(haze,x,f,radius,wide*.49,.031*fade*step);
       }
     }
     const cos=Math.cos(arm.a),sin=Math.sin(arm.a);
     for(const g of arm.grains){
       const age=t-g.birth;
       if(age<.001||age>g.life)continue;
       const boost=impulse*E(g.v,.33,1.01)*Math.exp(-age/.16);
       const z=1-Math.exp(-age*(1+boost)*arm.rate);
       const proj=1/(1-(arm.depth+g.depth)*z*g.v);
       const x=arm.length*z*proj*g.v;
       if(x>limit||x<16)continue;
       const wide=(2.3+arm.width*x)*spread;
       const e=g.clump;
       const y=twist*x*g.v+wide*(e.angle+e.spin*u+g.scatter+.17*Math.sin(e.noise+4*g.v+t*4)+.085*Math.sin(g.phase+6*t));
       const px=p.x+x*cos-y*sin,py=origin+x*sin+y*cos;
       if(px< -40||py< -40||px>W+40||py>H+40)continue;
       const f=age/g.life;
       const energy=E(age,.004,.051)*E(x,39,126)*(1-E(f,.27,1));
       const bright=energy*g.glow*arm.power*(.67+.33*Math.cos(g.phase+g.flicker*t)**4);
       if(bright*gain<=.005)continue;
       // Velocity projected over a short shutter; no coloured stem.
       const velocity=arm.length*arm.rate*(1-z)*g.v*proj*proj*(1+boost*(1-age/.16));
       const h=sizeGain*g.size*Math.min(1.8,proj)*(.96-.20*f);
       const w=h+Math.min(h*2.5,velocity*.003);
       blot(spark,x,y,w,h,bright*gain);
       if(g.size>3.5)blot(haze,x,y,w*1.36,h*2.9,bright*.26);
     }
     ctx.restore();
   }
 };
}
