import { paintSky, createAurora, lightShore } from './sky.js';
import { clamp, createTree } from './tree.js';
import { createGalaxy } from './galaxy.js';
import { createStarburst } from './starburst.js';
import { lightBrush, projector } from './wish.js';
import { drawJewel } from './keepsakes.js';
import { lightFor } from './wish-colors.js';

// Work in the same optical units as the live scene. Rasterise every layer
// at double density instead of enlarging the visitor's screen.
const density=2;
const sizes={card:[1200,800],desktop:[1280,720],phone:[720,1280]};

function mountains(ctx,img,s) {
  const {skyW:w,skyH:h,ridge,portrait}=s;
  const height=h*(portrait?.40:.46),top=h-height;
  ctx.save();
  ctx.drawImage(img,(w-ridge.width)/2,top,ridge.width,height);
  const mask=ctx.createLinearGradient(0,top,0,top+height*.29);
  mask.addColorStop(0,'transparent');mask.addColorStop(1,'#000');
  ctx.globalCompositeOperation='destination-in';
  ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);
  ctx.restore();
}

function snowfall(ctx,s) {
  let seed=2412;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle='#fff7f1';
  for(let i=0;i<180;i++) {
    const x=rand()*s.skyW,y=rand()*s.skyH,r=rand();
    ctx.globalAlpha=.13+rand()*.43;
    ctx.beginPath();ctx.arc(x,y,.45+1.62*r**6,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
}

export async function preparePrint() {
  const alps=new Image();
  alps.src=new URL('./alpine.png',import.meta.url).href;
  await Promise.all([alps.decode(),...['Sl Ballet','Sl Script','Sl Song','Sl Kai'].map(face=>
    document.fonts.load('32px "'+face+'"'))]);
  return alps;
}

export function createPrintScene(snapshot,alps) {
  const canvas=()=>document.createElement('canvas');
  const base=canvas(),back=canvas(),front=canvas(),curtain=canvas();
  const ctx=base.getContext('2d'),rear=back.getContext('2d'),ink=front.getContext('2d');
  const host=document.createElement('div');
  const tree=createTree(host,false),aurora=createAurora(curtain);
  const spiral=createGalaxy(false),burst=createStarburst(false);
  const {glow,dot}=lightBrush(ink);
  let last='';
  // Memoise just one background. Editing a name never regenerates the stars.
  function draw(format,showText,showBurst) {
    const key=[format,showText,showBurst].join();
    if(key===last) return base;
    const [w,h]=sizes[format],portrait=h>w;
    const side=showText && !portrait;
    const stars=snapshot.stars;
    const unit=portrait?(showText?.91:1.05)*w:(showBurst?.666:.74)*h;
    const stageX=w*(side?.704:.5);
    const stageY=h*(portrait?(showText?.31:.532):showBurst?.496:.46);
    const s={...snapshot.scene,skyW:w,skyH:h,w,h,stageX,stageY,portrait,unit,
      dpr:density,density:density*clamp(unit/375,.76,1.96),
      compact:false,layout:0,hover:0,ripple:1,reflection:portrait && showText?0:1,
      motion:1,flash:0,starFlex:0,squeeze:0,
      encore:showBurst?{colors:snapshot.colors,age:3.08,flash:0}:null};
    s.ridge=paintSky(base,w,h,density);
    s.water=Math.max(s.ridge.shore,stageY+unit*.54);
    for(const brush of [ctx,rear,ink]) {
      if(brush!==ctx) {
        brush.canvas.width=w*density;brush.canvas.height=h*density;
      }
      brush.setTransform(density,0,0,density,0,0);
    }
    mountains(rear,alps,s);
    ctx.drawImage(back,0,0,w,h);
    rear.clearRect(0,0,w,h);
    aurora.resize(w,h,s.ridge);
    aurora.draw(s,showBurst?.77:0);
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(curtain,0,0,w,h);
    ctx.globalCompositeOperation='source-over';
    snowfall(ctx,s);

    const project=projector(s);
    ink.globalCompositeOperation=rear.globalCompositeOperation='lighter';
    if(s.encore) burst(s,ink,rear,project,glow);
    spiral(s,ink,rear,project,glow,dot,1);
    lightShore(s,ink,glow,1);
    for(const star of stars) {
      const p=project(...star);
      drawJewel(ink,p,clamp(unit*.052,18,36),clamp(.81+p.depth*1.3,.57,1),lightFor(star));
    }
    ctx.drawImage(back,0,0,w,h);
    // Composite the WebGL buffer in the same task as draw, before its
    // contents can be discarded. The interactive canvas stays untouched.
    tree.resize(w,h,density,0);
    tree.draw(s);
    ctx.drawImage(host.firstChild,0,0,w,h);
    ctx.drawImage(front,0,0,w,h);
    if(showText) {
      const shade=portrait?ctx.createLinearGradient(0,.51*h,0,h):ctx.createLinearGradient(0,0,.58*w,0);
      const stops=portrait?[[0,'#03112700'],[.32,'#031127b5'],[.7,'#060f22c4'],[1,'#06122770']]:
        [[0,'#020c20a1'],[.52,showBurst?'#030c20df':'#020e2468'],[.74,showBurst?'#050e25ce':'#040f2336'],[1,'#06182b00']];
      for(const [p,color] of stops) shade.addColorStop(p,color);
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    }
    last=key;
    return base;
  }
  function dispose() {
    tree.dispose();
    for(const layer of [base,back,front,curtain]) layer.width=layer.height=0;
  }
  return {draw,dispose};
}
