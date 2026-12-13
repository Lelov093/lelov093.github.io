import {easeBetween as E} from './charge.js';
import {clamp} from './tree.js';
import {projector} from './wish.js';
import {encoreScore} from './score.js';
const {cos,sin,exp,PI}=Math,T=2*PI;
const gate=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d));
function sprite(colors){
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const g=tile.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);
 for(const [k,v] of colors)r.addColorStop(k,v);
 g.fillStyle=r;g.fillRect(0,0,256,256);return tile;
}
const lock=t=>gate(t,-.54,-.115,-.008,.05);
const shape=s=>clamp((s.skyW/s.skyH-9/16)/(16/9-9/16));

// Frame the actual projected tip even if the visitor has tilted the tree.
export function frameNova(s){
 const {age,pull,flash}=s.encore;
 const t=age-encoreScore.burst,wide=shape(s);
 const room=gate(t,-1.82,-.29,2.69,4.39);
 s.unit*=1-(.12+.09*wide)*room;
 s.stageY+=s.skyH*(.025+.043*wide)*room;
 s.unit*=1+pull*.045+flash*.046;
 const anchor=projector(s)(0,s.crownY,0).y;
 const gather=gate(t,-1.52,-.16,-.028,.31);
 const drift=gate(t,-1.39,-.10,.11,1.61);
 const kick=gate(t,0,.147,.19,1.15);
 s.unit*=1+gather*(.06-.022*wide)-kick*(.098-.007*wide)-flash*.043;
 s.unit*=1-.113*wide*gate(t,-1.31,-.20,.20,1.65);
 const crown=projector(s)(0,s.crownY,0).y;
 const target=s.skyH*(.279-.03*wide);
 s.stageY+=anchor-crown+(target-anchor)*drift+kick*s.skyH*(18-2*wide)/(960-240*wide);
 s.starFlex-=lock(t)*1.13;
 s.night=clamp(s.night+.24*lock(t));
}

// Reserve the flash for the scenery. The controls and their hit boxes stay put.
export function createNova(dialog,compact){
 const front=dialog.querySelector('.sl-wish-light'),c=front.getContext('2d');
 const body=dialog.querySelector('.sl-tree'),alps=dialog.querySelector('.sl-alps');
 const layers=[body,alps,front,...dialog.querySelectorAll('.sl-wish-rear,.sl-sky,.sl-aurora,.sl-snow,.sl-crystals')];
 let shot,ratio,density,moving=false,interval=.016;
 function camera(s,t,wide){
   const prep=gate(t,-.78,-.084,0,.20),push=gate(t,.005,.056,.079,.33);
   if(!prep&&!push){
     if(moving) for(const el of layers) el.style.transform=el.style.transformOrigin='';
     moving=false;
     return;
   }
   moving=true;
   const k=1+prep*(.034-.004*wide)+push*.014;
   const kick=push*(3.6-.4*wide)*s.skyH/(960-240*wide);
   const transform='translate('+kick*sin(t*85)+'px,'+kick*sin(t*61+.52)+'px) scale('+k+')';
   for(const el of layers){
     el.style.transformOrigin=el===alps?'50% calc(100% - '+s.skyH*.64+'px)':'50% 36%';
     el.style.transform=transform;
   }
 }
 return function draw(s,dt){
   if(!c)return;
   const t=s.motion&&s.encore?s.encore.age-encoreScore.burst:Infinity;
   if(t< -1.72 || t>.96){
     if(moving)camera(s,1,0);
     shot=null;
     if(dt>0&&s.motion&&s.encore)interval+=(dt-interval)*.12;
     return;
   }
   const wide=shape(s);
   // Allocate before gathering. Never change the sample budget during a flash.
   if(!shot) density=body.dataset.renderer==='canvas'||interval>.032?.34:interval>.022?.55:compact?.68:1;
   const next=Math.round(wide*32)/32;
   if(!shot||ratio!==next){
     ratio=next;
     shot=makeNova(c,ratio,density);
   }
   camera(s,t,wide);
   if(t>=-.72)shot(s,t,projector(s));
 };
}

function makeNova(c,wide,density){
 const H=960-240*wide;
 const mix=(a,b)=>a+(b-a)*wide;
 const sizeGain=density**-.29;
 const pearl=sprite([[0,'#fffffe'],[.16,'#fffadb'],[.33,'#ffdfa99c'],[.56,'#ffd79731'],[1,'#ffba6100']]);
 const ice=sprite([[0,'#ffffff'],[.15,'#eefaff'],[.34,'#acdfffad'],[.57,'#89b4ff40'],[1,'#baaaff00']]);
 const mist=sprite([[0,'#fffcf3'],[.105,'#ffe8c7e0'],[.28,'#ffba8781'],[.60,'#ffae6526'],[1,'#ffd47800']]);
 const ether=sprite([[0,'#f3fcff'],[.14,'#cee8ffbb'],[.41,'#9eafff69'],[.65,'#b2a3ff23'],[1,'#81cfff00']]);
 let seed=713322;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const norm=()=>rand()+rand()+rand()-1.5;
 function glow(img,x,y,w,h,a){
   if(a<.002||w<.001||h<.001)return;
   c.globalAlpha=clamp(a);c.drawImage(img,x-w,y-h,2*w,2*h);
 }
 const intake=Array.from({length:Math.round(mix(485,586)*density)},(_,i)=>({
    angle:i*2.39996+norm()*.25,offset:rand()*.23,dist:112+rand()*346,
    plane:norm(),drift:.28+rand()*.54,size:1.11+rand()**4*4.2
 }));
 // A second, independent population is thrown out of the point source.
 // Seed short directional eddies in a sphere, then project their depth.
 seed=252011;
 const lanes=Array.from({length:Math.round(mix(37,45))},(_,i)=>{
    const az=i*2.399963+norm()*.17,down=Math.max(0,sin(az));
    const radius=362*(1+.67*down);
    const dx=mix(radius,652)*cos(az),dy=mix(radius,sin(az)<0?278:434)*sin(az);
    const a=Math.atan2(dy,dx);
    const momentum=.60+.56*rand(),forward=i%5===0;
    const depth=(forward?.68+rand()*.15:rand()*.45)*(1-wide*(forward?.37:.09)*E(sin(a),.24,.75));
    const reach=Math.hypot(dx,dy)*momentum;
    const width=mix(.045,.043)+rand()**2*mix(.142,.125),turn=norm()*.19;
    const rate=6.4+rand()*3.25;
    const phase=T*rand(),lag=rand()*.014,tone=rand()<.22;
    const grain=Array.from({length:Math.round(mix(156,168)*momentum)},(_,j)=>{
      const speed=.22+Math.sqrt(rand())*.86;
      return {speed,dz:norm()*.146,delay:.024*rand()**2,
        offset:norm()*(j%5?1.02:2.5),eddy:norm()*.95,p:rand()*T,
        fade:.39+.30*rand()+.16*speed,base:.33+.63*rand(),
        size:1.18+rand()**3*2.08+(j%13?0:rand()*2.15),tone:rand()<.13?!tone:tone};
    });
    // Sample within each lobe so the direction and timing survive on mobile.
    grain.length=Math.round(grain.length*density);
    return {a,depth,reach,width,turn,rate,phase,lag,tone,grain};
 });
 const dust=Array.from({length:Math.round(mix(1280,1670)*density)},(_,i)=>({
    a:i*2.39996+rand()*.04,z:rand(),p:T*rand(),lag:rand()*.033,
    r:1.6+rand()**3*4.3,life:.23+rand()*.57,v:.46+rand()*.66
 }));
 function condense(t){
   const k=lock(t);
   const lev=gate(t,-.58,-.22,-.01,.062);
   for(const g of intake){
     const u=clamp((t+.68-g.offset)/.40);
     if(!u||u>=1)continue;
     const a=g.angle+g.drift*u*u;
     const r=g.dist*(1-u**2.1),x=cos(a)*r*(1+.48*wide),y=sin(a)*r*(mix(.85,.74)+mix(.19,.15)*g.plane);
     const b=sin(PI*u)**.9*(.42+.46*u);
     glow(g.plane>0?pearl:ice,x,y,g.size,g.size,b);
   }
   const z=1-k,u=1-E(t,-.016,.038);
   glow(mist,0,0,167*z+23,167*z+23,.78*lev);
   glow(pearl,0,0,49*z+11,49*z+11,lev);
   glow(ice,0,0,112*z+43,1.8+z*2,lev*.83);
   glow(pearl,0,0,7+z*18,7+z*18,k*u);
 }
 // The lobes overlap in the first few frames. Limit their additive
 // energy near the source, keeping the forward particles bright at the rim.
 const headroom=d=>mix(.32,.26)+mix(.68,.74)*E(d,mix(38,39),mix(202,217));
 function ejection(t){
   if(t<=0||t>.92)return;
   for(const arm of lanes){
     const age=t-arm.lag;if(age<=0)continue;
     const v=1-exp(-arm.rate*age),head=arm.reach*v/(1-arm.depth*v);
     const spread=arm.width*(.6+1.42*E(age,.028,.39));
     const curl=arm.turn*v;
     c.save();c.rotate(arm.a);
     const haze=gate(age,.009,.062,.093,.38);
     if(haze)for(let j=0;j<15;j++){
       const f=.155+.055*j,x=f*head,swirl=x*curl*f;
       const thickness=5+x*spread;
       const y=swirl+thickness*.19*sin(f*10+arm.phase);
       const power=haze*sin(PI*f)**1.38*E(x,27,111)*headroom(x);
       glow(arm.tone?ether:mist,x,y,12+.16*head,thickness*1.4,power*.058);
       glow(arm.tone?ice:pearl,x,y,15+.14*head,thickness*.42,power*.032);
     }
     for(const g of arm.grain){
       const b=age-g.delay;if(b<=0||b>g.fade)continue;
       const boost=.57*exp(-b/.112)*g.speed;
       const f=1-exp(-arm.rate*b*(1+boost)),d=1-(arm.depth+g.dz)*f*g.speed;
       if(d<.07)continue;
       const x=arm.reach*f*g.speed/d;if(x>960||x<5)continue;
       const y=x*(curl*g.speed+spread*(g.offset+g.eddy*v+.105*sin(g.p+8*b)));
       const vertical=x*sin(arm.a)+y*cos(arm.a);
       const light=(1-.86*wide*E(vertical,304,472))*headroom(x)*g.base*E(b,.001,.031)*E(x,21,88)*(1-E(b/g.fade,.25,1))*(.68+.32*cos(g.p+19*b)**6);
       const h=g.size*sizeGain*Math.min(2.3,1/d);
       const speed=arm.reach*arm.rate*(1-f)*g.speed/(d*d)*(1+boost*(1-b/.112));
       const w=h+Math.min(3.7*h,speed*.0036);
       glow(g.tone?ice:pearl,x,y,w,h,light);
       if(g.size>3.38)glow(g.tone?ether:mist,x,y,w*1.68,h*3.46,light*.23);
     }
     c.restore();
   }
   for(const g of dust){
     const a=t-g.lag;if(a<=0||a>=g.life)continue;
     const z=1-exp(-a*6.69),k=1/(1-.86*g.z*z);
     const r=mix(541,455+324*cos(g.a)**2)*g.v*z*k;
     if(r>955)continue;
     const x=r*cos(g.a),y=r*sin(g.a)*(1-.17*wide)+mix(117,88)*a*a;
     const size=g.r*sizeGain*Math.min(2.65,k),power=headroom(r)*E(a,.003,.052)*(1-E(a,.108,g.life))*(.52+.25*cos(g.p+12*a));
     glow(g.z>.70?ice:pearl,x,y,size,size,power);
     if(g.z>.905)glow(ether,x,y,size*2.5,size*2.5,power*.21);
   }
 }
 function lightWorld(t,s,p,scale){
   const m=s.ridge,flash=gate(t,.016,.070,.088,.39);
   if(flash<=0)return;
   c.save();
   c.scale(1/scale,1/scale);
   const k=flash*.78;
   c.globalAlpha=.193*k;c.fillStyle='#ffe2bc';c.fill(m.faces);
   c.lineWidth=1.25;c.strokeStyle='#fff7dd';c.globalAlpha=.68*k;c.stroke(m.crest);
   c.restore();
   const shore=m.shore/scale;
   glow(ether,p.x,shore-16,mix(493,843),mix(168,142),k*.20);
   glow(mist,p.x,shore,mix(311,525),mix(49,42),k*.76);
   for(let i=0;i<53;i++){
     const y=shore+Math.pow(i/53,1.25)*(H-shore);
     const dx=(mix(9,14)+i*mix(.76,1.15))*sin(31*i+5*t),w=mix(6,7)+mix(97,128)*sin(i*8+t*8)**4;
     glow(pearl,p.x+dx,y,w,.94+i*.032,k*.75*(1-i/57));
   }
 }
 function draw(s,t,project){
   if(t<-.72||t>.96)return;
   const scale=s.skyH/H,W=s.skyW/scale,tip=project(0,s.crownY,0);
   const p={x:tip.x/scale,y:tip.y/scale};
   c.save();
   c.scale(scale,scale);
   const dark=lock(t)*.61;
   if(dark>0){
     c.globalCompositeOperation='source-over';c.globalAlpha=dark;c.fillStyle='#020719';c.fillRect(-16,-16,W+32,H+32);
   }
   c.globalCompositeOperation='lighter';
   lightWorld(t,s,p,scale);
   c.translate(p.x,p.y);
   if(t<.07)condense(t);
   if(t>0){
     const first=gate(t,0,.032,.054,.224);
     const width=E(t,0,.081);
     const r=1-exp(-t*7.9);
     const bloom=gate(t,.004,.041,.078,.38);
     glow(ether,0,0,mix(174,229)+mix(369,556)*r,mix(142,124)+mix(416,325)*r,bloom*.24);
     glow(mist,0,0,mix(71,72)+mix(232,277)*r,mix(71,61)+mix(212,175)*r,first*.67);
     glow(pearl,0,0,mix(118,135)+mix(393,648)*width,10+20*width,first*.81);
     glow(ice,0,0,mix(79,109)+mix(505,805)*width,mix(2.5,2.3)+1.6*width,first);
     // Scattered, broken wavefront. The lit areas fan out with depth.
     const wave=gate(t,.019,.087,.115,.40);
     if(wave)for(let i=0;i<152;i++){
       const a=i*T/152;
       const d=mix(546,740)*r*(1+.031*sin(3*a)+.028*cos(7*a));
       const f=.28+.72*cos(2*a+1.2)**4;
       const w=22+mix(.088,.078)*d;
       glow(i%2?ether:mist,d*cos(a),d*sin(a)*mix(1.08,.634),w,w,wave*f*.074);
     }
     ejection(t);
   }
   c.restore();
 }
 return draw;
}
