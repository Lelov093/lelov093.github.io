import { clamp, threadPosition } from './tree.js';
import { rays } from './formation.js';
import { easeBetween } from './charge.js';

// Trace the same helix as the tree's gold particles. Group the strokes by
// depth instead of painting a flat, uniformly bright coil across the needles.
export function createGalaxy(compact) {
  const steps=compact?152:228;
  const coil=Array.from({length:steps+1},(_,i)=>{
    const h=.018+.982*i/steps, p=threadPosition(h,.6);
    return {...p,h,phase:h*36,spread:.013*(1-h)**.55};
  });
  const threads=[
    {offset:0,width:1.35,tint:'#ffdd96'},
    {offset:1,width:.72,tint:'#b5e1ff'},
    {offset:-1,width:.62,tint:'#ffbf71'}
  ];
  function draw(s,ctx,rear,project,glow,dot,alpha) {
    alpha*=1-.16*s.blackout;
    if(alpha<.005) return;
    const scale=clamp(s.unit/525,.76,1.45);
    const radial=1-.116*s.squeeze;
    for(const {offset,width,tint} of threads) {
      const paths=[new Path2D(),new Path2D(),new Path2D(),new Path2D()];
      let last;
      for(const point of coil) {
        const {x,y,z,h,phase,spread}=point;
        const drift=offset*spread*Math.sin(phase+s.clock*.74+offset*.8)*easeBetween(h,.018,.054);
        const p=project(x*radial+drift*.53,y+drift,z*radial-drift*.56);
        const ratio=p.depth/Math.max(.05,.4*(1-h));
        const layer=h<.035 || ratio<-.34?0:h<.05 || ratio<0?1:h<.063 || ratio<.35?2:3;
        if(last) {
          if(last.layer!==layer) paths[layer].moveTo(last.x,last.y);
          paths[layer].lineTo(p.x,p.y);
        } else paths[layer].moveTo(p.x,p.y);
        p.layer=layer;
        last=p;
      }
      paths.forEach((path,i)=>{
        const brush=(i<2 && rear)||ctx;
        const light=alpha*[.13,.24,.46,.74][i];
        if(!offset) {
          brush.lineWidth=scale*8;brush.strokeStyle='#ffab45';
          brush.globalAlpha=light*.085;brush.stroke(path);
          brush.lineWidth=scale*3;brush.globalAlpha=light*.21;brush.stroke(path);
        }
        brush.lineWidth=width*scale;brush.strokeStyle=tint;
        brush.globalAlpha=light*(offset?.72:1);brush.stroke(path);
      });
    }
    for(const head of [s.lead,s.twin]) {
      if(head<=0 || head>1.07) continue;
      const warm=head===s.lead;
      let last;
      for(let i=0;i<=26;i++) {
        const h=head-i*.0035;
        if(h<0) break;
        const {x,y,z}=threadPosition(Math.min(1,h),warm?.4:1.55);
        const p=project(x*radial,y+Math.max(0,h-1)*.65,z*radial);
        const visible=alpha*(1-easeBetween(head,1.015,1.07))*(.25+.75*easeBetween(p.depth,-.11,.04));
        const brush=(p.depth<0 && rear)||ctx;
        if(last) {
          const tail=(1-i/27)**1.65*visible;
          brush.globalAlpha=tail;brush.lineWidth=scale*(.5+2.5*tail);
          brush.strokeStyle=warm?'#fff2bb':'#cfeeff';
          brush.beginPath();brush.moveTo(last.x,last.y);brush.lineTo(p.x,p.y);brush.stroke();
          if(i%3===0) glow(p,s.unit*.046,tail*.61,warm,brush);
        } else {
          glow(p,s.unit*.127,visible,warm,brush);
          rays(ctx,p,s.unit*.048,visible,.10);
          dot(p,scale*2.3,visible,warm);
        }
        last=p;
      }
    }
  }
  return draw;
}
