import {ribs} from './crystal.js';
import {easeBetween as E} from './charge.js';
import {projector} from './wish.js';

const {sin,cos,PI,exp,abs,min,max,sqrt}=Math,T=PI*2;
const gate=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d));
const clip=x=>min(1,max(0,x));
const gather=t=>gate(t,-.455,-.086,-.009,.040);
const tension=t=>gate(t,-.25,-.049,-.006,.051);
const recoil=t=>gate(t,.001,.049,.063,.39);

export function createIce(dialog,compact){
 const front=dialog.querySelector('.sl-wish-light'),c=front.getContext('2d');
 const body=dialog.querySelector('.sl-tree'),rear=dialog.querySelector('.sl-wish-rear');
 const alps=dialog.querySelector('.sl-alps');
 const layers=[body,rear,front,alps,...dialog.querySelectorAll('.sl-sky,.sl-aurora,.sl-snow,.sl-crystals')];
 let drawField,interval=.016,moving=false,dimmed=false,scale=1,wide=0;
 function pose(s,t,dt,span){
   // The tips of the vertical arm need clearance above the lake, even on tablets.
   s.iceLift=Math.min(.05*s.skyH,Math.max(0,.5*s.skyH+.54*span-(s.ridge?.shore??s.skyH*.835)));
   if(!c||!s.motion||t< -1.6||t>1.62){
     if(s.motion&&t> -3.5&&t< -1.6&&dt>0)interval+=(dt-interval)*.08;
     drawField=null;
     return;
   }
   wide=clip((s.skyW/s.skyH-9/16)/(16/9-9/16));
   scale=span/(545-23*wide);
   // Select a stable budget before the tips begin drawing in, never at the peak.
   if(!drawField){
     const slow=interval>.032||body.dataset.renderer==='canvas';
     drawField=makeField(c,slow?.31:interval>.023?.51:compact?.65:.94);
   }
   const pull=gather(t);
   s.unit*=1-.066*pull-.081*tension(t)+.063*gate(t,0,.055,.083,.268);
   s.night=clip(s.night+.33*pull-.29*gate(t,0,.08,.136,.51));
   s.aurora=clip(s.aurora+.55*gate(t,.074,.42,.69,1.62));
 }
 function draw(s,t){
   const live=drawField&&t>=-.58&&t<=.93;
   const prep=live?gate(t,-.55,-.11,-.01,.19):0;
   const k=1+.03*prep+(live?recoil(t)*(.082-.009*wide):0);
   if(k>1){
     const v=gate(t,.001,.025,.035,.193)*(4.2-.67*wide)*scale;
     const transform='translate('+v*sin(84*t)+'px,'+v*cos(73*t)+'px) scale('+k+')';
     for(const layer of layers){
       layer.style.transformOrigin=layer===alps?'50% calc(100% - '+(s.skyH-s.stageY)+'px)':'50% '+s.stageY+'px';
       layer.style.transform=transform;
     }
     moving=true;
   }else if(moving){
     for(const layer of layers)layer.style.transform=layer.style.transformOrigin='';
     moving=false;
   }
   const dark=live?.72*gather(t)+.15*tension(t):0;
   if(dark||dimmed){
     body.style.opacity=rear.style.opacity=dark?String(1-dark):'';
     dimmed=!!dark;
   }
   if(!live)return;
   const project=projector(s);
   c.save();
   if(dark){
     c.globalCompositeOperation='destination-out';
     c.globalAlpha=dark;c.fillStyle='#000';c.fillRect(0,0,s.skyW,s.skyH);
   }
   c.scale(scale,scale);
   drawField(s,t,(x,y,z)=>{
     const p=project(x,y,z);
     return {x:p.x/scale,y:p.y/scale};
   },scale,wide);
   c.restore();
 }
 return {pose,draw};
}
function brush(rgb,cold=false){
 const im=document.createElement('canvas');im.width=im.height=160;
 const g=im.getContext('2d'),r=g.createRadialGradient(80,80,0,80,80,80);
 for(const [k,a] of [[0,1],[.09,.93],[.24,.55],[.43,.21],[.65,.077],[1,0]])
    r.addColorStop(k,'rgba('+(k<.1&&!cold?'255,255,254':rgb)+','+a+')');
 g.fillStyle=r;g.fillRect(0,0,160,160);return im;
}
function makeField(c,density){
 let W,H,X,Y,wide,scale,edge;
 const mix=(a,b)=>a+(b-a)*wide;
 const gain=density**-.30;
 const F=1.03;
 let seed=132481;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const n=()=>rand()+rand()+rand()-1.5;
 const ice=brush('139,215,255'),gold=brush('255,209,139'),silver=brush('197,224,255');
 const violet=brush('115,114,248',true),blue=brush('34,114,244',true),mint=brush('65,217,221',true);
 function dot(img,x,y,w,h,a){
   // Local branch coordinates can be negative before the camera transform.
   if(a<.002||w<=0||h<=0)return;
   c.globalAlpha=clip(a);c.drawImage(img,x-w,y-h,2*w,2*h);
 }
 // Trace the source crystal in its live camera projection, including its six junctions.
 const facets=Array.from({length:6},(_,j)=>ribs.flatMap((rib,k)=>{
   const {a,b,c,d}=rib;
   const count=Math.ceil(111*sqrt(density)*Math.hypot(c-a,d-b)*(k===0?1.55:1));
   return Array.from({length:count},(_,i)=>{
     const f=(i+rand())/count,x=a+(c-a)*f,y=b+(d-b)*f;
     return {x,y,h:Math.hypot(x,y),p:rand(),d:n(),v:rand(),size:.8+rand()**4*2.1,col:rand()<.27?gold:silver};
   });
 }));
 function star(img,x,y,r,k){
   dot(img,x,y,r*2,r*2,k*.47);dot(img,x,y,r*2.4,r*.101,k);dot(img,x,y,r*.105,r*2.58,k);
   dot(silver,x,y,r*.33,r*.33,k);
 }
 function branches(t,s,project,p){
   const u=gate(t,-.565,-.375,-.062,.02),front=1.07-1.16*E(t,-.51,-.042);
   const travel=1.27*(1-exp(-max(0,t)*32));
   const linger=gate(t,.004,.048,.115,.326);
   const out=max(0,t-.035);
   for(let j=0;j<6;j++){
     const a=PI/2+j*PI/3,tip=project(.483*cos(a),0,.483*sin(a));
     const angle=Math.atan2(tip.y-p.y,tip.x-p.x);
     const R=Math.hypot(tip.x-p.x,tip.y-p.y);
     c.save();c.translate(p.x,p.y);c.rotate(angle);
     const tailgate=gate(t,-.50,-.375,-.10,-.016);
     if(tailgate>0){
       const q=clip(front);
       dot(ice,q*R,0,55,14,tailgate*.83);
       star(gold,q*R,0,13,tailgate);
       star(ice,R,0,18,gate(t,-.54,-.43,-.35,-.16));
     }
     for(const f of facets[j]){
       const incoming=u*exp(-(((f.h-front)*9)**2));
       const pulse=t>0?exp(-(((f.h-travel)*5.4)**2)):0;
       const l=incoming+1.40*pulse*(1-E(t,.112,.264))+.86*linger;
       if(l<=.002)continue;
       const scatter=out*out*(17+41*f.v);
       const x=f.x*R*(1+out*(.38+1.4*f.v))+scatter*R*.24*f.d;
       const y=f.y*R+f.d*(.51+scatter*21);
       const r=f.size*sqrt(gain)*(1+.7*pulse+.38*incoming);
       dot(f.col,x,y,r*(1+out*11),r,l*(.43+.57*f.p));
       if(f.p>.94)dot(ice,x,y,4*r,4*r,.26*l);
     }
     if(t>0){
       const punch=gate(t,.003,.035,.052,.146);
       dot(ice,travel*R*.72,0,79,17,punch*.62);
       star(silver,R*(1+.29*out),0,26,gate(t,.037,.079,.095,.22));
     }
     c.restore();
   }
 }
 // Each projected rib sheds two forks. The near spray catches up outside
 // the hexagonal heart, keeping the negative space between the tips clear.
 const lanes=Array.from({length:54},(_,i)=>{
   const j=i%9,spine=j===0,outer=j>=5;
   const axis=PI/2+Math.floor(i/9)*PI/3;
   const offset=[0,-.096,.099,-.197,.196,-.308,.316,-.457,.462][j];
   const a=axis+offset+n()*(spine?.013:outer?.068:.032);
   // Preserve the six axes in screen space. Only the distance and depth of
   // flight vary with the available space to the sides and over the lake.
   const reach=(spine?548:outer?386+rand()*232:372+rand()*128);
   const rate=spine?11.68+rand()*1.96:outer?12.5+rand()*3.85:9.40+rand()*3.53;
   const z=(spine?.62:outer?(j<7?.77+rand()*.1:.41+rand()*.29):rand()*.56);
   const spread=spine?.093:outer?.10+.10*rand():.121;
   const cool=spine||rand()>.29,swirl=n()*(spine?.047:.144);
   const lag=spine?.004*rand():outer?.032+.026*rand():.009+.013*rand();
   const grains=Array.from({length:Math.round((spine?349:outer?111:144)*density)},()=>({
     v:.14+.91*sqrt(rand()),z:z+.185*n(),y:n(),phase:T*rand(),delay:rand()**2*.034,
     hot:rand()>.59,life:.29+rand()*.41,r:.82+rand()**3*2.63,
     img:(rand()<.21?!cool:cool)?ice:gold
   }));
   return {a,reach,rate,spread,lag,grains,swirl,cool,z,spine,outer};
 });
 function plumes(t,p,rotation){
   if(t<=0||t>.81)return;
   for(const arm of lanes){
     const a=arm.a+rotation,age=t-arm.lag;
     const ca=cos(a),sa=sin(a);
     const field=1+max(0,W-1280)/1280*ca*ca+max(0,H-960)/960*sa*sa;
     const reach=arm.reach*mix(1+.21*abs(sa),.81+.84*ca*ca)*field;
     const depth=arm.z*mix(1,.78+.23*ca*ca);
     if(age<=0)continue;
     const fade=gate(age,.004,.062,.094,.34);
     const z=1-exp(-arm.rate*age),head=reach*z/(1-depth*z);
     const width=arm.spread*(.72+E(age,.046,.29)*1.54);
     c.save();c.translate(p.x,p.y);c.rotate(a);
     if(fade)for(let i=1;i<=15;i++){
       const q=.18+.049*i,x=q*head,y=x*arm.swirl*q*z;
       const k=fade*sin(q*PI)**1.8*E(x,24,129)*(arm.outer?.61:1.1)*(1-.83*wide*E(x*sa+y*ca,203,364));
       dot(arm.cool?blue:gold,x,y,head*.23,12+x*width*1.78,k*.084);
       dot(arm.cool?ice:silver,x,y,head*.16,4+x*width*.55,k*.052);
     }
     for(const g of arm.grains){
       const b=age-g.delay;if(b<=0||b>=g.life)continue;
       const r=arm.rate*(.93+.33*g.v),f=1-exp(-b*r),d=1-(depth+g.z-arm.z)*g.v*f;
       if(d<.09)continue;
       const x=reach*f*g.v/d;
       if(x>edge)continue;
       const y=x*(width*(g.y+.17*sin(g.phase+6*b))+arm.swirl*f);
       const strength=arm.outer?E(x,115,273)*(.80+.24*E(b,.06,.18)):arm.spine?1.08:.98;
       const power=(1-.84*wide*E(x*sa+y*ca,223,377))*strength*E(b,.001,.025)*E(x,28,115)*(.49+.51*E(x,51,192))*(1-E(b/g.life,.28,1))*(.43+.57*cos(g.phase+b*17)**6);
       const h=g.r*gain*min(2.92,1/d)*(1+.15*E(x,140,380)),w=h+min(h*4.2,reach*r*(1-f)*g.v*.0044/(d*d));
       dot(g.img,x,y,w,h,power);
       if(g.hot&&g.r>2.45)dot(g.img,x,y,w*2.1,h*3.34,power*.24);
     }
     c.restore();
   }
 }

 // Fragments leave the forks in perspective. At the rim, the faster
 // pieces become soft foreground streaks before passing the camera.
 const splinters=Array.from({length:6},(_,i)=>Array.from({length:Math.ceil(67*density)},(_,j)=>{
   const rib=ribs[1+Math.floor(rand()*(ribs.length-1))];
   const u=rand(),x=rib.a+(rib.c-rib.a)*u,y=rib.b+(rib.d-rib.b)*u;
   return {x,y,lag:.022+.021*x+rand()*.042,v:.64+rand()*.94,
     z:.64+.32*rand(),spin:n()*.32,side:n()*.29,r:1.04+rand()**4*3.95,
     img:rand()>.27?ice:gold,life:.23+.19*rand()};
 }));
 function rim(t,p,rotation){
   if(t<.02||t>.51)return;
   for(let i=0;i<6;i++){
     c.save();c.translate(p.x,p.y);c.rotate(rotation+PI/2+i*PI/3);
     for(const f of splinters[i]){
       const u=t-f.lag;if(u<=0||u>=f.life)continue;
       const v=1-exp(-u*7.8*f.v),d=1-f.z*v;
       const x=(mix(258,251)*f.x+mix(107,147)*v)/d,y=(mix(258,251)*f.y+v*mix(238,254)*f.side)/d;
       const radius=Math.hypot(x,y);
       if(radius>edge)continue;
       const power=E(u,0,.03)*E(radius,105,266)*(1-E(u,.097,f.life))*.78;
       const size=f.r*gain*min(4,1/d),blur=min(4.1,1+.34*f.v/(d*d));
       c.save();c.translate(x,y);c.rotate(Math.atan2(y,x)+f.spin*v);
       dot(f.img,0,0,size*blur,size,power);
       if(f.r>2.7)dot(f.img,0,0,size*blur*1.9,size*3.3,power*.25);
       c.restore();
     }
     c.restore();
   }
 }
 const flurry=Array.from({length:Math.round(273*density)},(_,i)=>({
   a:i*2.399963+n()*.064,offset:rand()*.12,speed:.5+.88*rand(),
   depth:.44+.51*rand(),r:1.3+rand()**4*6.4,spin:n()*16,tilt:rand()*T,
   img:rand()<.72?silver:gold,life:.39+.46*rand()
 }));
 function chips(t,p){
   const limit=Math.round(mix(198,273)*density);
   for(let i=0;i<limit;i++){
     const g=flurry[i];
     const b=t-g.offset;if(b<=0||b>g.life)continue;
     const f=1-exp(-4.2*b),k=1/(1-g.depth*f);
     const r=mix(265,234+214*cos(g.a)**2)*g.speed*f*k;
     if(r>edge)continue;
     const x=p.x+cos(g.a)*r,y=p.y+sin(g.a)*r+mix(80,55)*b*b;
     const size=g.r*gain*min(3.8,k)*(.5+.68*f);
     const a=E(b,.015,.079)*(1-E(b,.16,g.life))*(.23+.61*cos(g.tilt+g.spin*b)**4);
     dot(g.img,x,y,size*2.2,size*2.2,a*.54);
     c.save();c.translate(x,y);c.rotate(g.a+g.spin*b);
     c.scale(size*(.25+.75*abs(cos(g.tilt+g.spin*b))),size);
     c.fillStyle='#daf7ff';c.globalAlpha=.76*a;
     c.beginPath();c.moveTo(0,-1);c.lineTo(.48,-.12);c.lineTo(0,.9);c.lineTo(-.34,.1);c.fill();
     c.fillStyle='#fff1c9';c.globalAlpha=a*.86;c.beginPath();c.moveTo(0,-1);c.lineTo(.48,-.12);c.lineTo(0,.9);c.fill();c.restore();
   }
 }
 function sky(t,s,p){
   const m=s.ridge,k=gate(t,.018,.097,.127,.512)*.89;
   if(k&&m){
     const shore=m.shore/scale;
     c.save();c.scale(1/scale,1/scale);c.globalAlpha=.15*k;c.fillStyle='#b6eaff';c.fill(m.faces);
     c.globalAlpha=.57*k;c.lineWidth=.95;c.strokeStyle='#e8f9ff';c.stroke(m.crest);c.restore();
     dot(ice,X,shore,mix(411,749),mix(105,107),k*mix(.41,.32));dot(gold,X,shore,mix(158,304),mix(30,28),k*mix(.54,.41));
     for(let i=0;i<53;i++){
       const y=shore+(H-shore)*(i/53)**1.3;
       dot(i%3?ice:gold,X+(mix(6,10)+i*mix(.55,.90))*sin(i*47+6*t),y,mix(15,23)+mix(99,179)*cos(i*17+t*6)**4,.62+i*.031,k*mix(.41,.32)*(1-i/55));
     }
   }
   const w=gate(t,.041,.18,.29,.85)*.98;
   const curtains=Math.round(mix(75,133)),samples=Math.round(mix(244,322));
   if(w)for(let i=0;i<curtains;i++){
     const x=i*W/(curtains-1),d=abs(x-X)/X,y=mix(153,122)+mix(108,90)*sin(7*d+1.7*t)+55*sin(i*.138+4*t);
     const l=w*E(d,.04,.7)*(.39+.61*sin(1.16*i+t*4)**4);
     dot(i%4?mint:violet,x,y,mix(9,14)+mix(14,20)*d,mix(156,120)+mix(76,97)*d,l*.168);
   }
   const wave=gate(t,.007,.057,.101,.281);
   if(wave)for(let i=0;i<samples;i++){
     const a=T*i/samples,k=sin(7*a-.46)**2;
     const r=max(mix(709,908),W*.71)*(1-exp(-9.8*t))*(1+.084*cos(6*(a-PI/2))+.045*sin(3*a)+.021*sin(17*a));
     const size=24+.085*r;
     dot(i%4?ice:violet,p.x+r*cos(a),p.y+mix(1,.562)*r*sin(a),size,size,wave*mix(.141,.105)*(.16+.84*k*k));
   }
 }
 return function draw(s,t,project,unitScale,aspect){
   scale=unitScale;wide=aspect;
   W=s.skyW/scale;H=s.skyH/scale;X=s.stageX/scale;Y=s.stageY/scale;
   edge=Math.hypot(X,max(Y,H-Y))+90;
   const p=project(0,0,0),tip=project(0,0,.483);
   const rotation=Math.atan2(tip.y-p.y,tip.x-p.x)-PI/2;
   c.save();c.globalCompositeOperation='lighter';
   const lock=gather(t);
   if(t<.055){
     dot(blue,X,Y,134-80*lock,134-80*lock,lock*.71);
     star(gold,X,Y,33-19*lock-4*tension(t),lock);
     dot(ice,X,Y,87,2,lock*.67);
     for(let i=0;i<mix(342,476)*sqrt(density);i++){
       const u=clip((t+.51-.175*(i*.618%1))/.286);
       if(!u||u>=1)continue;
       const a=i*2.4+.42*u*u,r=(165+191*(i*.7145%1))*(1+.79*wide*cos(a)**2)*(1-u*u);
       const size=1.1+2.4*cos(i*3)**6;
       dot(i%3?ice:gold,X+cos(a)*r,Y+sin(a)*r,size,size,sin(PI*u)*.81);
     }
   }
   if(t>0)sky(t,s,p);
   if(t<.326)branches(t,s,project,p);
   if(t>0){
     plumes(t,p,rotation);rim(t,p,rotation);chips(t,p);
     const first=gate(t,0,.029,.051,.17),veil=gate(t,.003,.046,.077,.316);
     const f=1-exp(-13*t);
     dot(blue,X,Y,mix(157,243)+mix(268,398)*f,mix(183,152)+mix(340,242)*f,veil*.31*F);
     dot(ice,X,Y,49+109*f,49+109*f,first*.61);
     dot(gold,X,Y,50+104*f,50+104*f,first*.72);
     dot(silver,X,Y,mix(88,96)+mix(354,601)*f,3.3+5*f,first*.96);
     dot(ice,X,Y,mix(64,98)+mix(391,728)*f,1.7,first);
     star(gold,X,Y,32+29*f,first);
   }
   c.restore();
 };
}
