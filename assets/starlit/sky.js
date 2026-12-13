// A seeded sky stays in place when the viewport changes.
function randomSource(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
}

export function paintSky(canvas, w, h, scale) {
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);
  const random = randomSource(2512);
  function path(points, fill, stroke) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function glow(x, y, radius, color) {
    const g = ctx.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,color); g.addColorStop(1,'transparent');
    ctx.fillStyle = g; ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  const sky = ctx.createLinearGradient(0,0,w*.2,h);
  sky.addColorStop(0,'#020b19'); sky.addColorStop(.43,'#071b31');
  sky.addColorStop(.76,'#10223d'); sky.addColorStop(1,'#061324');
  ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);
  glow(w*.22,h*.58,w*.44,'rgba(43,84,134,.10)');
  glow(w*.78,h*.46,w*.39,'rgba(36,81,137,.20)');
  // Diffuse, irregular clouds of galactic dust across the sky.
  for (let i=0;i<135;i++) {
    const x=random()*w, y=h*(.64-.46*x/w+.09*Math.sin(7*x/w)+(random()-.5)*.23);
    glow(x,y,(.035+random()*.095)*Math.min(w,h),'rgba(97,151,211,.036)');
  }
  for (let i=0;i<Math.min(1200,w*h/790);i++) {
    const x=random()*w,y=random()*h,r=.25+random()**4*1.05;
    ctx.fillStyle=`rgba(${i%5===0?'249,213,172':'206,226,246'},${.2+random()*.55})`;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    if(r>1.23) {
      glow(x,y,r*6,'rgba(192,224,250,.16)');
      path([[x,y-3.8],[x+.6,y-.6],[x+3.3,y],[x+.6,y+.6],[x,y+3.8],[x-.6,y+.6],[x-3.3,y],[x-.6,y-.6]],'#c7d9e5');
    }
  }
  function constellation(cx,cy,size,points) {
    const coords=points.map(([x,y])=>[cx+x*size,cy+y*size]);
    ctx.lineWidth=.65; path(coords,null,'rgba(221,211,185,.30)');
    for(const [x,y] of coords) {
      glow(x,y,5,'rgba(219,218,202,.22)');
      ctx.fillStyle='#c3c9c8'; ctx.beginPath(); ctx.arc(x,y,1.55,0,Math.PI*2); ctx.fill();
    }
  }
  constellation(w*.12,h*.48,Math.min(w*.095,115),[[0,.1],[.3,-.14],[.67,.08],[.91,-.38],[1.16,-.48],[1.38,-.82]]);
  constellation(w*.76,h*.29,Math.min(w*.085,105),[[0,.35],[.22,.09],[.48,.17],[.87,-.25],[1.04,.12],[.48,.17]]);

  // Silhouette of alpine.png in the same coordinates as the CSS background.
  // Reuse it for the aurora mask and short pulses on the waterline.
  const portrait=w<=h || w<=700 && h>=480;
  const width=portrait?Math.max(1.2064*w,.75*h):1.04*w;
  const height=(portrait?.40:.46)*h;
  const shore=h-.363*height;
  const peaks=[[0,.39],[.024,.375],[.067,.294],[.10,.38],[.14,.42],[.179,.493],
    [.21,.42],[.25,.49],[.29,.46],[.33,.50],[.37,.50],[.4,.535],[.44,.523],
    [.49,.562],[.54,.53],[.61,.485],[.65,.50],[.71,.43],[.75,.48],[.78,.431],
    [.83,.405],[.88,.36],[.93,.294],[.955,.37],[1,.395]];
  const crest=new Path2D();
  for(const [x,y] of peaks) crest.lineTo((w-width)/2+x*width,h-height+y*height);
  const cap=new Path2D(crest),faces=new Path2D(crest);
  cap.lineTo(w+width,0);cap.lineTo(-width,0);cap.closePath();
  faces.lineTo(w+width,shore);faces.lineTo(-width,shore);faces.closePath();
  return {crest,faces,cap,shore,width};
}

// Each column of the curtain is a separate ray hanging from a folded
// sheet. Bake the rays once, then move the two sheets independently.
function curtain(w,h,far) {
  const texture=document.createElement('canvas');
  texture.width=Math.ceil(w*1.25);texture.height=h;
  const ctx=texture.getContext('2d'),random=randomSource(far?1224:1225);
  const sin=Math.sin,cos=Math.cos;
  const stops=far
    ? [[0,'#a174ff00'],[.48,'#a469ff66'],[.77,'#516ef7a4'],[.91,'#629effb9'],[1,'#6adfff00']]
    : [[0,'#cc73ff00'],[.24,'#bc74f73c'],[.49,'#486bf477'],[.72,'#2ca8d7a4'],
       [.88,'#2aefbadb'],[.94,'#62ffccff'],[1,'#62ffbe00']];
  const beam=ctx.createLinearGradient(0,-1,0,0);
  for(const [offset,color] of stops) beam.addColorStop(offset,color);
  ctx.fillStyle=beam;ctx.globalCompositeOperation='lighter';
  for(let i=-.26*w;i<w*1.26;i+=.42) {
    const t=i/w;
    const x=far?t+.023*cos(23*t+.7):t+.029*sin(17*t+.6)+.009*sin(33*t+1.5)+.002*cos(66*t);
    const hem=far?.39+.103*cos(10*t+.55)-.062*sin(19*t):
      .35-.10*cos(8.2*t-.9)+.09*sin(t*14+.4)+.022*sin(32*t);
    const foot=hem+.003*sin(t*92)+.001*sin(182*t)+.004*random();
    const height=(.41+.057*sin(t*20)+.11*random()+.045*sin(t*41.4))*(far?.86:1);
    const power=.38+.18*sin(t*46)+.09*cos(t*101)+.24*random()**3;
    ctx.globalAlpha=(far?.111:.141)*(.25+power)*(.51+random()*.69);
    ctx.setTransform(1,0,(.5-x)*w*.18,height*h,(x+.125)*w,foot*h);
    ctx.fillRect(0,-1,1.65,1);
  }
  ctx.resetTransform();
  ctx.globalAlpha=.92;
  ctx.filter='blur('+Math.max(8,w*.021)+'px)';
  ctx.drawImage(texture,0,0);
  return texture;
}

export function createAurora(canvas) {
  const ctx=canvas.getContext('2d');
  const lake=document.createElement('canvas'),water=lake.getContext('2d');
  let near,far,ridge,w,h,scale,mask,last=-1;
  function resize(width,height,paths) {
    ridge=paths;w=width;h=height;scale=Math.min(1.25,1600/w,1100/h);
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    lake.width=Math.ceil(canvas.width*.30);lake.height=w<700?20:32;
    near=far=null;last=-1;
    if(ctx) {
      mask=ctx.createLinearGradient(0,0,w,0);
      const portrait=w<h;
      for(const [x,alpha] of [[0,1],[.15,1],[.33,portrait?.31:.65],[.48,.10],[.57,.13],[.75,portrait?.55:1],[1,1]]) {
        mask.addColorStop(x,'rgba(0,0,0,'+alpha+')');
      }
    }
  }
  function draw(s,wave) {
    if(!ridge || !ctx) return;
    if(s.aurora<=0) {
      if(last>=0) ctx.clearRect(0,0,w,h);
      last=-1;
      return;
    }
    if(s.motion && last>=0 && s.clock>=last && s.clock-last<1/24 && !wave) return;
    last=s.clock;
    near??=curtain(canvas.width,canvas.height,false);
    far??=curtain(canvas.width,canvas.height,true);
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
    const t=s.clock,light=s.aurora;
    ctx.save();ctx.clip(ridge.cap);
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=light*.88;
    ctx.drawImage(far,w*(-.125+.08*Math.cos(t*.12)),h*(-.09+.026*Math.sin(t*.21)),w*1.25,h*1.22);
    ctx.globalAlpha=light;
    ctx.transform(1,.045*h/w*Math.cos(t*.18),.032*Math.sin(t*.23),1,0,0);
    ctx.drawImage(near,w*(-.125+.058*Math.sin(t*.144)),h*(-.096+.032*Math.cos(t*.28)),w*1.25,h*1.30);
    ctx.restore();
    ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);
    ctx.restore();
    // Sample the masked curtains in a small strip before lighting the ridge.
    // Each row reflects a different altitude, broken up by two slow swells.
    if(water) {
      water.globalCompositeOperation='copy';
      water.drawImage(canvas,0,0,canvas.width,canvas.height*.62,0,0,lake.width,lake.height);
      const depth=h-ridge.shore;
      ctx.save();
      for(let i=0;i<lake.height;i++) {
        const q=i/lake.height;
        const wobble=Math.sin(i*11.73+t*1.14)+.64*Math.sin(i*1.34-t*.69);
        const dx=(.002+q*.014)*w*wobble;
        ctx.globalAlpha=(.25+.08*wobble)*(1-q*.79);
        ctx.drawImage(lake,0,lake.height-1-i,lake.width,1,dx-w*.03,ridge.shore+q*depth,
          w*1.06,depth/lake.height+.45);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha=light*.068;ctx.fillStyle='#70d7e4';ctx.fill(ridge.faces);
    ctx.globalAlpha=light*.10;ctx.strokeStyle='#92eaff';ctx.lineWidth=.84;ctx.stroke(ridge.crest);
    if(wave>0 && wave<1) {
      // A rim of warm light sweeps from the valley to the highest peaks.
      const shine=ctx.createRadialGradient(w*.5,h*.82,0,w*.5,h*.82,w*.82);
      for(const [offset,c] of [[-.24,'#ffaf4a00'],[-.09,'#ffd6859c'],[0,'#fff4cb'],[.1,'#fff0c000']]) {
        shine.addColorStop(Math.max(0,Math.min(1,wave+offset)),c);
      }
      ctx.globalAlpha=.26*Math.min(1,wave*9);ctx.fillStyle=shine;ctx.fill(ridge.faces);
      ctx.strokeStyle=shine;ctx.lineWidth=1.7;ctx.stroke(ridge.crest);
    }
    ctx.restore();
  }
  return {resize,draw};
}

// The two cottages sit on the painted shoreline. Their windows and
// reflections follow the same parallax as the mountain panorama.
export function lightShore(s,ctx,glow,shine) {
  if(!s.ridge || shine<=0) return;
  const w=s.skyW,h=s.skyH,t=s.clock;
  for(const side of [-1,1]) {
    const x=w*(.5-.017*s.layout)+side*s.ridge.width*.32;
    const y=s.ridge.shore-h*.004;
    const windowLight=(.5+.5*Math.cos(t*(side<0?.39:.31)+side*2.1))**6;
    const power=shine*(.54+.39*windowLight+.07*Math.sin(t*2.4+side));
    glow({x,y},Math.min(57,w*.06),power*.91);
    const dx=side*Math.min(11,s.ridge.width*.008);
    glow({x:x+dx,y:y-1},25,windowLight*shine*.83);
    ctx.fillStyle='#ffc072';
    for(let i=0;i<11;i++) {
      const wave=Math.sin(i*14.7+t*1.3);
      ctx.globalAlpha=.31*power*(1-i/12);
      ctx.fillRect(x+wave*2-3,y+(i+1)*h*.0065,6+wave*5,.87);
      ctx.globalAlpha*=windowLight;
      ctx.fillRect(x+dx-wave*3-2,y+(i+1)*h*.005,4-wave*3,.8);
    }
  }
}

// Put a few snowflakes well in front of the focus plane. Leave long gaps
// between meteors and keep their paths clear of the lettering.
export function createWinter() {
  const flakes=[[.064,11,.3,31],[.93,15,.74,23],[.29,13,.57,17],[.81,10,.16,37],[.15,16,.86,22],[.65,14,.43,19]];
  let next=0,flight;
  return function winter(s,ctx,glow,dot,quiet) {
    const w=s.skyW,h=s.skyH,t=s.clock;
    if(!s.motion || !quiet) {next=0;flight=null;return;}
    if(!next) next=t+9+Math.random()*8;
    for(let i=0;i<(s.compact?3:flakes.length);i++) {
      const [x,period,offset,size]=flakes[i];
      const f=(t/period+offset)%1;
      const px=w*(x+.048*Math.sin(f*4.6+i*7)+f*.04);
      const py=h*(1.36*f-.21);
      if(py< -size || py>h+size) continue;
      const radius=size*(.82+.22*Math.sin(t*.68+i));
      const power=.21+.09*Math.cos(11*f+i);
      glow({x:px,y:py},radius,power,false);
    }
    if(t>=next) {
      flight={start:t,left:Math.random()<.5,span:.23+.13*Math.random()};
      next=t+18+Math.random()*17;
    }
    if(!flight) return;
    const {start,left,span}=flight;
    const p=(t-start)/1.35;
    if(p>=1) { flight=null;return; }
    const dx=-w*span,dy=Math.min(h*(left?.126:.23),w*.15);
    const x=w*(left?.42:.99)+p*dx,y=h*(left?.013:.075)+p*dy;
    const alpha=Math.sin(p*Math.PI)**1.6;
    const trail=ctx.createLinearGradient(x-dx*.46,y-dy*.46,x,y);
    trail.addColorStop(0,'#95cfff00');trail.addColorStop(.78,'#b3ddff88');trail.addColorStop(1,'#fff9dc');
    ctx.strokeStyle=trail;ctx.globalAlpha=alpha;ctx.lineWidth=1.05;
    ctx.beginPath();ctx.moveTo(x-dx*.46,y-dy*.46);ctx.lineTo(x,y);ctx.stroke();
    glow({x,y},24,alpha*.88,false);dot({x,y},1.4,alpha,true);
  };
}

// A small near layer has distinct six-armed crystals above the distant snow.
export function snowCrystals() {
  const arm='M0 0V-10 M-3-7 0-4 3-7 M-2-9 0-7 2-9';
  const arms=Array.from({length:6},(_,i)=>`<path d="${arm}" transform="rotate(${i*60})"/>`).join('');
  const tracks=[[10,16,31,-13],[77,12,35,-5],[31,11,40,-27],[91,17,32,-20],
    [20,10,38,-4],[69,15,36,-16],[84,10,45,-35],[41,13,43,-7]];
  return `<div class="sl-crystals" aria-hidden="true">${tracks.map(([x,size,period,delay])=>
    `<svg viewBox="-12 -12 24 24" style="left:${x}%;width:${size}px;--period:${period}s;--delay:${delay}s">${arms}</svg>`
  ).join('')}</div>`;
}
