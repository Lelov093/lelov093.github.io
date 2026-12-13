import {easeBetween as E} from './charge.js';
import {threadPosition,crownHeight,clamp} from './tree.js';
const {sin,cos,PI,min,max,hypot,exp}=Math;
const tau=PI*2,gate=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d));
export function apex(c,dots,fog,wide){
  const width=wide?1280:540,height=wide?720:960;
  let state=8427;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const jitter=()=>rand()+rand()+rand()-1.5;
  const line=Array.from({length:10},(_,i)=>{
    const a=PI/2+i*PI/5,r=i%2?.027:.065;
    return [r*cos(a),r*sin(a)];
  });
  const facets=Array.from({length:1660},()=>{
    const j=rand()*10|0,f=rand(),p=line[j],q=line[(j+1)%10];
    const k=rand()<.54?1:rand()**.52;
    const w=.00076*jitter();
    return {x:(p[0]*(1-f)+q[0]*f)*k+w,y:(p[1]*(1-f)+q[1]*f)*k+w,z:(1-k)*jitter()*.02,
      edge:k===1,phase:tau*rand(),size:.25+rand()**4};
  });
  const motes=[];
  for(let i=0;i<2100;i++){
    const a=tau*rand(),r=.03+rand()**1.7*.65;
    motes.push({x:r*cos(a),y:crownHeight+jitter()*.57,z:r*sin(a),
      k:rand()<.45?1:rand()<.45?3:5,s:.00052+rand()**4*.00166,int:.24+.59*rand(),phase:tau*rand()});
  }
  for(let i=0;i<1100;i++){
    const h=.69+.31*rand(),p=threadPosition(h,.6);
    const spread=.01+.043*rand()**3;
    motes.push({x:p.x+jitter()*spread,y:p.y+jitter()*spread,z:p.z+jitter()*spread,
      k:rand()<.72?1:2,s:.00025+rand()**4*.00113,int:.43+.51*rand(),phase:tau*rand()});
  }
  const drift=Array.from({length:wide?820:670},()=>{
    const a=tau*rand(),q=rand()**1.8;
    return {a,dx:cos(a),dy:sin(a),size:rand()**3,delay:rand()*.105,vel:.23+1.13*q,phase:rand()*tau,kind:rand()<.18?3:rand()<.5?1:2};
  });
  const rays=Array.from({length:71},()=>({a:rand()*tau,w:.008+rand()**3*.1,s:.34+rand()*.81}));
  function spot(tex,x,y,r,alpha,ry=r){
    if(alpha<.002||r<=0)return;
    c.globalAlpha=clamp(alpha);
    c.drawImage(tex,x-r,y-ry,2*r,2*ry);
  }
  return function draw(t,cam){
    const {eye,b,right,up,x:cx,y:cy,focal:f}=cam;
    const depth=eye[0]*b[0]+(eye[1]-crownHeight)*b[1]+eye[2]*b[2];
    const approach=gate(t,24.29,24.95,26.57,27.93);
    const time=t-26.10;
    const hush=gate(t,25.67,26.025,26.025,26.13);
    const flash=exp(-((time/.076)**2));
    const glow=gate(t,25.84,26.11,26.11,26.55);
    for(const p of motes){
      const x=p.x-eye[0],y=p.y-eye[1],z=p.z-eye[2],d=-x*b[0]-y*b[1]-z*b[2];
      if(d<.013)continue;
      const k=f/d,X=cx+k*(x*right[0]+y*right[1]+z*right[2]),Y=cy-k*(x*up[0]+y*up[1]+z*up[2]);
      if(X< -60||X>width+60||Y< -60||Y>height+60)continue;
      const r=min(62,max(1,p.s*k)),a=approach*(1-.49*hush)*p.int*E(d,.013,.07)*(.73+.27*sin(p.phase+4*t));
      const rush=gate(t,24.82,25.58,25.9,26.09)*(1-E(d,.05,.22));
      if(rush>.01){
        c.save();c.translate(X,Y);c.rotate(wide?Math.atan2(Y-cy,X-cx):Math.atan2(Y-(373+107*E(t,25.42,25.92)),X-270));
        spot(fog[p.k],-r,0,r*(1.7+2.25*rush),a*.31*rush,r*.9);
        c.restore();
      }
      spot(dots[p.k],X,Y,r*(1+.42*rush),a);
      if(p.phase>6.13)spot(fog[p.k],X,Y,r*4,a*.3);
    }
    if(depth<.025||t<24.82)return;
    const ox=cx+f/depth*(-eye[0]*right[0]+(crownHeight-eye[1])*right[1]-eye[2]*right[2]);
    const oy=cy-f/depth*(-eye[0]*up[0]+(crownHeight-eye[1])*up[1]-eye[2]*up[2]);
    const lum=gate(t,24.82,25.32,26.83,28.12);
    const sr=.065*f/depth;
    const rad=min(335,sr);
    // Sparse embers continue up from the last turn into the base of the star.
    const tip=gate(t,25.18,25.53,25.73,26.03)+gate(t,26.65,27.02,27.48,28.02);
    if(tip>0){
      for(let j=0;j<120;j++){
        const p=drift[j],h=(j/120+t*.86)%1;
        const w=rad*(.037+.085*h)*sin(p.phase+h*4.2);
        const y=oy+rad*(.775-.54*h);
        spot(dots[j%3],ox+w,y,1.1+rad*.024*p.size,tip*(.26+.38*p.vel)*sin(PI*h));
      }
      spot(fog[1],ox,oy+rad*.59,rad*.26,tip*.29,rad*.47);
    }
    spot(fog[3],ox,oy,rad*3.7,.24*lum);
    spot(fog[0],ox,oy,rad*1.73,(.26+.04*glow-.08*hush)*lum);
    spot(fog[1],ox,oy,rad*.84,(.27+.05*glow+.06*hush)*lum);
    const spin=.4*sin(Math.atan2(-b[0],b[2])),cr=cos(cam.roll),sn=sin(cam.roll);
    for(const p of facets){
      const x=p.x*cos(spin)+p.z*sin(spin),y=p.y,z=p.z*cos(spin)-p.x*sin(spin),k=f/max(.034,depth-z);
      const X=ox+k*(x*cr-y*sn),Y=oy-k*(x*sn+y*cr);
      const size=min(11,.79+k*p.size*.00183);
      const alpha=lum*(p.edge?.59+.22*hush:.27)*(.77+.23*sin(4*t+p.phase));
      spot(dots[p.edge?2:1],X,Y,size,alpha);
      if(p.phase>6.08)spot(fog[1],X,Y,size*5,alpha*.33);
    }
    spot(dots[2],ox,oy,rad*.32,.89*lum);
    spot(fog[2],ox,oy,rad*1.39,.67*lum,1+rad*.026);
    spot(fog[1],ox,oy,1+rad*.026,.88*lum,rad*.99);
    if(t<25.53)return;
    // The flare follows the same star as the facets and the WebGL crown.
    const ax=ox,ay=oy;
    const peak=flash*.81+.19*glow;
    c.save();c.translate(ax,ay);
    for(const p of rays){
      c.save();c.rotate(p.a+time*.19);
      const r=(256+696*E(time,-.09,.14))*p.s;
      spot(fog[p.s>.83?2:1],.63*r,0,r*.56,peak*(.071+.064*p.s),r*p.w);
      c.restore();
    }
    c.restore();
    spot(fog[0],ax,ay,728,peak*.44);
    spot(fog[2],ax,ay,336,peak*.41);
    spot(fog[1],ax,ay,wide?940:615,peak*.70,3+peak*8);
    spot(fog[2],ax,ay,90,peak*.8);
    if(time<-.38||time>1.44)return;
    for(const p of drift){
      if(hush>0 && p.size>.52){
        const radius=rad*(.25+p.vel*.9)+(1-hush)*310;
        const ang=p.a+.24*hush;
        spot(dots[p.kind],ox+cos(ang)*radius,oy+sin(ang)*radius,2+p.size*3,hush*.74);
      }
      const age=time+.042-p.delay;
      if(age<=0)continue;
      const travel=1-exp(-age*4.45),r=rad*.45+travel*(wide?948:825)*p.vel;
      const x=width/2+p.dx*r,y=height/2+p.dy*r+age*age*124;
      if(x< -85||x>width+85||y< -85||y>height+85)continue;
      const a=E(age,0,.045)*(1-E(age,.12,.86+.51*p.size))*(.73+.27*sin(age*12+p.phase));
      const size=(1.7+p.size*6)*(1+travel*p.vel);
      c.save();c.translate(x,y);c.rotate(p.a);
      spot(fog[p.kind],-size,0,size*(1.6+5.2*(1-travel)),a*.34,size*.91);
      spot(dots[p.kind],0,0,size,a*.87);
      c.restore();
    }
  };
}
