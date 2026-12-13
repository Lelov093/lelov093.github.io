import { inkFor, pearl } from './lettering.js';

const serif='"Sl Song","Songti SC","SimSun",serif';
const pen='"Sl Kai","Kaiti SC","KaiTi",serif';

function gleam(ctx,x,y,r) {
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#fff2cf';ctx.shadowColor='#ffa172';ctx.shadowBlur=r*1.8;
  ctx.beginPath();ctx.moveTo(0,-r);
  for(let i=0;i<4;i++) {
    ctx.quadraticCurveTo(.085*r,-.07*r,r,0);ctx.rotate(Math.PI/2);
  }
  ctx.fill();ctx.restore();
}

function border(ctx,w,h) {
  ctx.save();
  const pad=26;
  ctx.strokeStyle='#f7d7a66e';ctx.lineWidth=.86;
  for(const x of [pad,w-pad]) for(const y of [pad,h-pad]) {
    ctx.save();ctx.translate(x,y);ctx.scale(x<100?1:-1,y<100?1:-1);
    ctx.beginPath();ctx.moveTo(0,51);ctx.lineTo(0,15);
    ctx.quadraticCurveTo(0,0,15,0);ctx.lineTo(51,0);
    ctx.moveTo(3,32);ctx.quadraticCurveTo(4,4,32,3);
    ctx.stroke();gleam(ctx,9,9,7);
    ctx.restore();
  }
  for(const [side,other] of [[w,h],[h,w]]) {
    const g=ctx.createLinearGradient(pad+51,0,side-pad-51,0);
    g.addColorStop(0,'#f7d7a66e');g.addColorStop(.5,'#f7dbb528');g.addColorStop(1,'#f7d7a66e');
    ctx.fillStyle=g;
    for(const y of [pad,other-pad]) ctx.fillRect(pad+51,y,side-pad*2-102,.86);
    ctx.translate(w,0);ctx.rotate(Math.PI/2);
  }
  ctx.restore();
}

// Fit the actual swashes, including the flourishes outside the typographic box.
function script(ctx,text,face,x,y,width,height) {
  ctx.save();
  ctx.font='120px "'+face+'", Georgia, serif';
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  const m=ctx.measureText(text);
  const scale=Math.min(width/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),
    height/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
  ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle='#fff4f9';ctx.shadowColor='#ffb6e9a6';ctx.shadowBlur=16;
  ctx.fillText(text,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  ctx.restore();
}

function title(ctx,x,y,width,sent) {
  ctx.save();ctx.translate(x-width/2,y-width*75/520);ctx.scale(width/520,width/520);
  const ink=ctx.createLinearGradient(0,0,435,-135);
  for(const [at,color] of pearl) ink.addColorStop(at,color);
  const letters=new Path2D(inkFor(sent?'愿望成星':'圣诞快乐'));
  ctx.translate(0,135);ctx.transform(1,0,-Math.tan(Math.PI/45),1,0,0);
  ctx.scale(1,1.055);ctx.translate(0,-135);
  ctx.fillStyle=ink;ctx.shadowBlur=22;ctx.shadowColor='#ffabcbad';
  ctx.fill(letters);ctx.restore();
}

function divide(ctx,x,y,width) {
  ctx.save();ctx.translate(x,y);
  const gradient=ctx.createLinearGradient(-width/2,0,width/2,0);
  gradient.addColorStop(0,'#f0ba8600');gradient.addColorStop(.5,'#ffdbad');gradient.addColorStop(1,'#e5c4ff00');
  ctx.strokeStyle=gradient;ctx.lineWidth=.9;
  ctx.beginPath();ctx.moveTo(-width/2,2);
  ctx.bezierCurveTo(-width*.2,-12,width*.2,12,width/2,-2);ctx.stroke();
  gleam(ctx,0,0,9);gleam(ctx,-22,-1,3);gleam(ctx,22,1,3);
  ctx.restore();
}

// Honour line breaks, keep short Latin words intact and fit long names
// or unspaced writing without clipping the edges of the card.
function wrap(ctx,text,width) {
  const lines=[];
  for(const paragraph of text.trim().split(/\r?\n/)) {
    let line='';
    const tokens=paragraph.match(/[\p{Script=Latin}\d’'-]+|./gu)||[];
    for(const token of tokens) {
      const pieces=ctx.measureText(token).width>width?[...token]:[token];
      for(const piece of pieces) {
        if(line && ctx.measureText(line+piece).width>width && !/^[，。！？、,.!?]$/.test(piece)) {
          lines.push(line.trim());line='';
        }
        line+=piece;
      }
    }
    if(line.trim()) lines.push(line.trim());
  }
  return lines;
}

function note(ctx,w,h,copy) {
  const {zh,sent,recipient,signature,text,date}=copy;
  const tall=h>w,cx=tall?w*.5:w*.264;
  const width=tall?w*.77:w*.37;
  const scale=tall?.84:h/800;
  const maxHeight=(tall?.363:.743)*h;
  const header=(zh?239:175)*scale;
  const tags=((recipient?52:0)+(signature?58:0))*scale;
  const space=maxHeight-header-tags;
  let font=(tall?31:26)*scale,lines;
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  do {
    ctx.font=font+'px '+serif;
    ctx.letterSpacing=(zh?.065:.014)*font+'px';
    lines=wrap(ctx,text,width);
    if(lines.length*font*1.6<=space) break;
    font--;
  } while(font>=16);
  if(lines.length*font*1.6>space || font<16) {ctx.restore();return false;}
  ctx.letterSpacing='0px';
  const lineHeight=font*1.6;
  let y=h*(tall?.757:.457)-(header+tags+lines.length*lineHeight)/2;
  ctx.shadowColor='#04132b';ctx.shadowBlur=8;
  if(recipient) {
    ctx.font=zh?'24px '+pen:'italic 24px Georgia,serif';
    ctx.fillStyle='#ffe5c9';
    ctx.fillText((zh?'致  ':'To ')+recipient,cx,y+14*scale,width);
    y+=52*scale;
  }
  if(zh) {
    script(ctx,sent?'A Star for You':'Merry Christmas',sent?'Sl Script':'Sl Ballet',
      cx,y+46*scale,width*.97,88*scale);
    title(ctx,cx,y+144*scale,Math.min(width*.94,424*scale),sent);
  } else {
    ctx.font='italic 22px Georgia,serif';ctx.fillStyle='#ffddca';
    ctx.fillText(sent?'Among the stars':'A little light for you',cx,y+11*scale,width);
    script(ctx,sent?'Your wish shines on':'Merry Christmas',sent?'Sl Script':'Sl Ballet',
      cx,y+86*scale,width*1.08,104*scale);
  }
  y+=header;divide(ctx,cx,y-22*scale,width*.86);
  ctx.fillStyle='#fff6ee';ctx.font=font+'px '+serif;
  ctx.letterSpacing=(zh?.065:.014)*font+'px';
  for(const line of lines) {
    ctx.fillText(line,cx,y+lineHeight*.5,width+12);
    y+=lineHeight;
  }
  ctx.letterSpacing='0px';
  if(signature) {
    if(/^[\p{Script=Latin} .’'-]+$/u.test(signature)) {
      script(ctx,signature,'Sl Script',cx,y+39*scale,width*.78,51*scale);
    } else {
      ctx.fillStyle='#ffdec0';ctx.font='24px '+pen;
      ctx.fillText('—  '+signature,cx,y+34*scale,width);
    }
  }
  if(date) {
    ctx.font='16px Georgia,serif';ctx.letterSpacing='3px';
    ctx.fillStyle='#ffe8cfe6';ctx.fillText(date.replaceAll('.',' . '),cx,h*(tall?.964:.896));
  }
  ctx.restore();
  return true;
}

export function printCard(canvas,background,copy) {
  if(canvas.width!==background.width || canvas.height!==background.height) {
    canvas.width=background.width;canvas.height=background.height;
  }
  const ctx=canvas.getContext('2d'),w=canvas.width/2,h=canvas.height/2;
  ctx.setTransform(2,0,0,2,0,0);
  ctx.drawImage(background,0,0,w,h);
  if(copy.card) border(ctx,w,h);
  return !copy.showText || note(ctx,w,h,copy);
}
