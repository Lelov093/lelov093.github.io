import {threadPosition,coilAngle,clamp,crownHeight} from './tree.js';
import {apex} from './voyage-apex.js';
import {easeBetween as E} from './charge.js';
const {sin,cos,hypot,min,max,PI}=Math,TAU=PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const gate=(t,a,b,c,d)=>E(t,a,b)*(1-E(t,c,d));
const blend=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u));
const unit=v=>v.map(x=>x/hypot(...v));
const diff=(a,b)=>a.map((x,i)=>x-b[i]);
function path(h,radial=0,rise=0){
  const {x,y,z}=threadPosition(h,.6),a=coilAngle(h,.6);
  return [x+radial*cos(a),y+rise,z+radial*sin(a)];
}
// Cubic Hermite track in time, radius, unwrapped azimuth and altitude.
// The upper arc eases into an eye-level view of the crown.
function track(t,keys){
  const j=keys.findIndex(k=>k[0]>=t);
  if(j<=0)return keys[j===0?0:keys.length-1].slice(1,4);
  const l=keys[j-1],r=keys[j],d=r[0]-l[0],z=(t-l[0])/d;
  return [1,2,3].map(i=>mix(l[i],r[i],z*z*(3-2*z))+d*z*(1-z)*((1-z)*l[i+3]-z*r[i+3]));
}
const ascent=[
 [24.43,.137,14.57,.187,-.055,4.6,.21],
 [24.72,.157,15.90,.269,.134,3.9,.22],
 [25.14,.208,16.67,.348,.02,.78,.155],
 [25.56,.164,16.87,.416,-.196,.38,.195],
 [25.86,.132,17.035,.496,-.015,.54,.148],
 [26.19,.131,17.19,.531,0,.42,.023],
 [26.71,.136,17.40,.536,.009,.38,0],
 [27.94,.144,17.81,.536,0,.17,0]
];
function camera(t,s){
  const wide=s.wide;
  const a=s.viewYaw,p=s.pitch,d=s.focusDistance;
  const exterior=[-sin(a)*cos(p)*d,-sin(p)*d,cos(a)*cos(p)*d];
  const u=gate(t,21.83,22.34,27.88,27.95);
  const v=t-22.24;
  const h=clamp(.176+.202*v+.033*E(t,23.6,24.65),.04,.81);
  const skim=gate(t,23.22,23.52,23.58,23.89);
  const climb=E(t,24.43,24.86),crest=E(t,24.5,25.31),release=E(t,26.61,27.94);
  const bank=wide?
    mix(.235*sin(v*3.72-.32)-.148*E(t,23.27,23.9),-.103+.151*E(t,25.2,25.65)-.048*E(t,25.65,26.16),crest):
    mix(.34*sin(v*3.72-.32)-.25*E(t,23.27,23.9),-.15+.206*E(t,25.2,25.65)-.056*E(t,25.65,26.16),crest);
  const [rad,angle,alt]=track(t,ascent);
  const pass=[rad*cos(angle),alt,rad*sin(angle)];
  // Sweep across the lower third as the camera clears the second turn.
  const follow=wide?
    path(h,.041*cos(4.15*v)-.017*skim,.028+.011*sin(4.6*v+.4)-.009*skim):
    path(h,.031*cos(4.15*v)-.012*skim,.032+.012*sin(4.6*v+.4)-.011*skim);
  const lock=E(t,25.42,25.92), exit=E(t,26.70,27.88);
  const look=wide?
    path(h+.046+.008*E(t,23.68,24.48),.004,.020+.008*sin(v*4.9)):
    path(h+.039+.009*E(t,23.68,24.48),.006,.022+.012*sin(v*4.9));
  const aim=[0,crownHeight,0];
  const start=blend(exterior,blend(follow,pass,climb),u);
  const target=blend([0,0,0],blend(look,aim,crest),u);
  // Match the actual projected tip in both cameras. Change scale in log space
  // so the crown travels smoothly even when the camera is very close.
  const b=unit(blend(unit(diff(start,target)),unit(exterior),exit));
  const r=unit([b[2],0,-b[0]]),up=[b[1]*r[2],hypot(b[0],b[2]),-b[1]*r[0]];
  const roll=mix(s.roll,bank,u),right=r.map((x,i)=>x*cos(roll)-up[i]*sin(roll));
  const vertical=up.map((x,i)=>x*cos(roll)+r[i]*sin(roll));
  const lens=wide?
    mix(508+43*sin(4*v),356,crest):
    mix(350+48*sin(4*v),361,crest);
  const focal=mix(mix(d*s.unit,lens,u),d*s.unit,exit);
  const driftX=(50+66*sin(3.47*v+.24))*(1-crest)-92*crest*(1-lock);
  let eye=start,x=mix(s.stageX+s.kickX,wide?640+driftX:270,u);
  let y=mix(s.stageY+s.kickY+s.centerY*s.unit,wide?341+19*crest-81*crest*(1-lock):480-109*crest*(1-lock),u);
  if(t>26.61){
    const endDepth=d+crownHeight*sin(p);
    const zoom=Math.exp(mix(Math.log(lens/hypot(rad,alt-crownHeight)),Math.log(d*s.unit/endDepth),release));
    const depth=focal/zoom;
    const delta=crownHeight*exit;
    eye=b.map((q,i)=>q*(depth+delta*b[1])+(i===1?crownHeight-delta:0));
    const home=s.homeY;
    x=(wide?640:270)-zoom*delta*right[1];
    y=mix(wide?360:480,home,release)+zoom*delta*vertical[1];
  }
  return {eye,b,roll,right,up:vertical,x,y,focal,u};
}
export function treeView(t,s){
  const {eye,b,x,y,roll,u,focal}=camera(t,s);
  if(!u)return s;
  const focusDistance=focal/s.unit;
  return {...s,eye:[...eye,focusDistance],viewYaw:Math.atan2(-b[0],b[2]),pitch:-Math.asin(b[1]),roll,
    stageX:x,stageY:y,centerY:0,focusDistance,reflection:0,kickX:0,kickY:0,
    density:s.density*(1-.37*gate(t,24.87,25.35,26.79,27.48))*(1-.24*gate(t,26.95,27.32,27.38,27.87))};
}
function sprite(color,kind){
  const el=document.createElement('canvas');el.width=el.height=256;
  const c=el.getContext('2d');c.scale(2,2);const g=c.createRadialGradient(64,64,0,64,64,64);
  const stops=kind===0?[[0,'#fff'],[.115,'#fff'],[.24,color],[.37,color+'77'],[.58,color+'32'],[1,color+'00']]:
    [[0,color],[.16,color+'bf'],[.4,color+'59'],[.7,color+'14'],[1,color+'00']];
  for(const [f,k] of stops)g.addColorStop(f,k);
  c.fillStyle=g;c.fillRect(0,0,128,128);return el;
}
export function flight(c,tree,wide){
  const width=wide?1280:540,height=wide?720:960;
  let state=46258;
  const ran=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const scatter=()=>ran()+ran()+ran()-1.5;
  const palette=['#ffb656','#ffda8c','#fff1ce','#8dcaff','#79a5ff','#b79bee','#55dcff'];
  const dots=palette.map(k=>sprite(k,0)),fog=palette.map(k=>sprite(k,1));
  const layers=[[],[],[]];
  function add(layer,[x,y,z],color,size,light,shine=false){
    layers[layer].push({x,y,z,color,size,light,shine,seed:ran()*TAU});
  }
  const cool=()=>3+Math.floor(ran()*4),warm=()=>Math.floor(ran()*3);
  for(const p of tree.launches.concat(tree.tips).filter((_,i)=>i%3===0)){
    add(1,[p.x,p.y,p.z],ran()<.17?warm():cool(),.0006+.0019*ran()**3,.42+ran()*.55,ran()<.018);
  }
  // Distant facets of the tree behind the turns. A dark gap between two
  // branches keeps the receding ribbon legible against the blue particles.
  for(let i=0;i<3200;i++){
    const h=ran(),a=ran()*TAU,r=.38*(1-h)**.86*Math.sqrt(ran());
    const y=-.43+h*.92+.021*sin(18*a+17*h);
    const xyz=[r*cos(a),y,r*sin(a)];
    if(i%13===0)add(0,xyz,cool(),.015+ran()*.073,.009+ran()*.026);
    add(1,xyz,ran()<.13?warm():cool(),.00032+.0017*ran()**4,.25+ran()*.62,ran()<.012);
  }
  for(let i=0;i<5250;i++){
    const h=.01+ran()*.945,phase=h*116+(i%4)*1.52;
    const width=.002+.038*ran()**3;
    const r=.0055*sin(phase)+scatter()*width,y=.0055*cos(phase)+scatter()*width;
    const xyz=path(h,r,y);
    if(i%11===0)add(0,xyz,ran()<.5?0:1,.018+ran()*.052,.015+.034*ran());
    add(2,xyz,warm(),.00045+.00145*ran()**4,(.48+ran()*.51)*E(h,.01,.067),ran()<.018);
  }
  // A much wider outer envelope gives the foreground its parallax.
  for(let i=0;i<3200;i++){
    const h=ran()*.81+.06;
    const xyz=path(h,scatter()*.17,scatter()*.21);
    const col=ran()<.33?warm():cool();
    if(i%15===0)add(0,xyz,col<3?4:col,.037+ran()*.12,.012+.022*ran());
    add(1,xyz,col,.00048+.0018*ran()**4,.38+ran()*.53,ran()<.026);
  }
  // Extend the cool outer branch into the open side of a bank. Keep these
  // grains in world coordinates, behind the fast, warm filament.
  if(wide)for(let i=0;i<1650;i++){
    const h=.075+ran()*.79;
    const xyz=path(h,.22+scatter()*.29,scatter()*.48);
    const col=cool();
    if(i%12===0)add(0,xyz,col,.085+.09*ran(),.013+.012*ran());
    add(1,xyz,col,.00054+.0014*ran()**3,.25+.48*ran(),ran()<.009);
  }
  const threads=Array.from({length:6},(_,j)=>Array.from({length:820},(_,i)=>{
    const h=.003+i/826,a=h*(67+4*j)+j*2.4,w=(.002+j*.00136)*(1+.68*E(.09-h,0,.09));
    return path(h,w*cos(a),w*sin(a));
  }));
  const crownLight=apex(c,dots,fog,wide);
  return (t,s,inside)=>{
    const cam=camera(t,s),{eye,b,right,up,x:cx,y:cy,focal:f,u}=cam;
    const prev=camera(t-.0055,s);
    const arrival=gate(t,21.44,22.02,27.57,28.23)*(1-.36*gate(t,24.82,25.32,27.34,28.08))*(1-.995*gate(t,25.65,26.1,26.64,27.24));
    const body=inside*(.41+.59*u)*(1-.74*E(t,24.91,25.62))*(1-.93*s.veil);
    c.save();
    c.fillStyle='#020a1c';c.globalAlpha=.9*u*(1-E(t,24.74,25.38));c.fillRect(-1600,-1600,4400,4400);
    c.globalCompositeOperation='lighter';
    for(let l=0;l<3;l++){
      const alpha=l===2?arrival:body;
      if(alpha<=.001)continue;
      for(const p of layers[l]){
        const x=p.x-eye[0],y=p.y-eye[1],z=p.z-eye[2];
        const depth=-(x*b[0]+y*b[1]+z*b[2]);
        if(depth<=.012)continue;
        const k=f/depth;
        const X=cx+k*(x*right[0]+y*right[1]+z*right[2]);
        const radius=min(l?68:420,p.size*k);
        if(X< -radius-s.ex||X>width+radius+s.ex)continue;
        const Y=cy-k*(x*up[0]+y*up[1]+z*up[2]);
        if(Y< -radius-s.ey||Y>height+radius+s.ey)continue;
        const thin=1-(l===0?.984:.45)*E(p.y,.16,.4);
        const opacity=alpha*p.light*E(depth,.012,.055)*(1-.78*E(depth,.42,1.35))*thin;
        if(l===0){
          c.globalAlpha=min(1,opacity*1.7);c.drawImage(fog[p.color],X-radius,Y-radius,2*radius,2*radius);continue;
        }
        const pulse=.8+.2*sin(t*5+p.seed);
        const intensity=opacity*pulse;
        const r=max(1.12,radius*1.23);
        c.globalAlpha=intensity;
        const star=dots[p.color];
        if(depth<.29&&u>.05){
          const x=p.x-prev.eye[0],y=p.y-prev.eye[1],z=p.z-prev.eye[2];
          const k=-prev.focal/(x*prev.b[0]+y*prev.b[1]+z*prev.b[2]);
          const dx=prev.x+k*(x*prev.right[0]+y*prev.right[1]+z*prev.right[2])-X;
          const dy=prev.y-k*(x*prev.up[0]+y*prev.up[1]+z*prev.up[2])-Y;
          const len=min(48,hypot(dx,dy))*(l===2?.92:.68)*E(u,.05,.65)*(1-E(depth,.2,.29));
          if(len>.45){
            const a=E(len/r,0,2);
            c.save();c.translate(X,Y);c.rotate(Math.atan2(dy,dx));
            c.globalAlpha=intensity*((l===2?.45:.32)*a);
            c.drawImage(fog[p.color],-r-.2*len,-r,r*2+len*1.65,r*2);
            c.restore();c.globalAlpha=intensity*(1-.36*a);
          }
        }
        c.drawImage(star,X-r,Y-r,r*2,r*2);
        if(p.shine&&r>1){
          const size=min(58,r*5)*(.58+.42*sin(t*4+p.seed)**8);
          c.globalAlpha=intensity*.47;
          c.drawImage(fog[p.color],X-size,Y-size,size*2,size*2);
          c.globalAlpha=intensity;
          c.drawImage(star,X-size,Y-r*.51,size*2,r*1.02);
          c.drawImage(star,X-r*.51,Y-size,r*1.02,size*2);
        }
      }
    }
    // Fine filaments inside the volume, clipped at the near plane.
    for(const [i,line] of threads.entries()){
      c.beginPath();let on=false;
      let start=0;
      const stroke=weight=>{
        c.strokeStyle=i%3?'#ffc164':'#ffebbd';
        c.globalAlpha=arrival*(.33-i*.031)*weight;c.lineWidth=.82+.38*u;c.stroke();
        c.globalAlpha=arrival*(.06-i*.005)*weight;c.lineWidth=5+6*u;c.stroke();
      };
      for(const v of line){
        if(start<120&&++start%8===0){
          stroke(E(start,3,113));c.beginPath();on=false;
        }
        const x=v[0]-eye[0],y=v[1]-eye[1],z=v[2]-eye[2],depth=-(x*b[0]+y*b[1]+z*b[2]);
        if(depth<.025){on=false;continue}
        const k=f/depth,X=cx+k*(x*right[0]+y*right[1]+z*right[2]),Y=cy-k*(x*up[0]+y*up[1]+z*up[2]);
        if(X< -140-s.ex||X>width+140+s.ex||Y< -140-s.ey||Y>height+140+s.ey){on=false;continue}
        if(on)c.lineTo(X,Y);else c.moveTo(X,Y);on=true;
      }
      stroke(1);
    }
    if(t>24.29)crownLight(t,cam);
    c.restore();
  };
}
