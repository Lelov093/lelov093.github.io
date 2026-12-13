// One radial sector in (distance along the stem, distance across it).
// A fork never crosses the bisector between two arms. The negative spaces
// between the forks keep the silhouette legible even on small screens.
const sector=Math.PI/3;
export const ribs=[];
let length=0;
function line(a,b,c,d,weight=1) {
  length+=Math.hypot(a-c,b-d)*weight;
  ribs.push({a,b,c,d,until:length});
}
line(.015,0,1,0,2.6);
for(const side of [-1,1]) {
  const vein=(a,b,c,d,w)=>line(a,side*b,c,side*d,w);
  // Hexagonal heart, nested spearheads and long, forked side branches.
  vein(.115,0,.078,.045,1.6);
  vein(.115,0,.245,.076);
  vein(.245,.076,.405,0);
  vein(.155,.0895,.245,.076);
  vein(.228,.132,.405,0,1.3);
  vein(.228,.132,.327,.189);
  vein(.327,.189,.515,0,1.2);
  vein(.316,.182,.356,.112,.75);
  vein(.457,0,.662,.322,1.55);
  vein(.528,.112,.657,.114);
  vein(.581,.194,.715,.201);
  vein(.614,.246,.701,.251);
  vein(.572,.18,.548,.263);
  vein(.59,0,.746,.249,1.25);
  vein(.714,0,.836,.181,1.4);
  vein(.766,.077,.848,.076);
  vein(.80,0,.928,.105,.95);
  vein(.84,0,.913,.037);
  vein(.913,.037,1,0);
}

// Keep every needle close to its original azimuth. This is a second 3D
// pose of the tree, reached as the camera pitches through a quarter turn.
export function crystalPoint(angle,height,random) {
  const axis=Math.round((angle-Math.PI/2)/sector)*sector+Math.PI/2;
  // Upper branches become the heart, the broad skirt becomes the tips.
  // Match within a small set of uniformly sampled points to keep the
  // needles in their tiers as the viewer starts looking down the trunk.
  let best=Infinity,a=0,b=0;
  for(let i=0;i<5;i++) {
    const along=random(),pick=length*random();
    const rib=ribs.find(r=>r.until>pick);
    const x=rib.a+(rib.c-rib.a)*along,y=rib.b+(rib.d-rib.b)*along;
    const delta=Math.abs(x-.93*(1-height));
    if(delta<best) {a=x;b=y;best=delta;}
  }
  const haze=random(), spread=haze<.08?.17:haze<.28?.035:.007;
  a+=(random()-.5)*spread;b+=(random()-.5)*spread;
  const radius=.483;
  return [radius*(a*Math.cos(axis)-b*Math.sin(axis)),(height-.5)*.036,
    radius*(a*Math.sin(axis)+b*Math.cos(axis)),haze<.08?.32:haze<.28?.66:1];
}

// Ice facets catch light at the junctions of the real, projected branches.
// A radial wash travels through the frost from the centre to the six tips.
export function lightCrystal(s,ctx,project,glow,rays) {
  if(s.crystal>0 && s.crystal<1 && s.breakup===0) {
    // Follow the crown down the axis of the tree. Six travelling traces
    // bridge the gap between the last turn of the helix and the new tips.
    const head=Math.min(1,s.crystal*1.13);
    const brightness=Math.sin(s.crystal*Math.PI);
    for(let i=0;i<6;i++) {
      const axis=Math.PI/2+i*sector;
      let last=project(0,s.crownY,0);
      for(let k=1;k<=32;k++) {
        const r=k/32*head;
        const a=axis+(1-s.crystal)*(.57*Math.sin(4*r)-.14);
        const radius=r*(.35+.133*s.crystal);
        const p=project(radius*Math.cos(a),s.crownY*(1-1.73*r),radius*Math.sin(a));
        ctx.strokeStyle=i%2?'#9bddff':'#ffcb77';
        ctx.globalAlpha=brightness*(.26+.74*(k/32)**3);
        ctx.lineWidth=.7+s.unit*.0015*(k/32);
        ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
        last=p;
      }
      glow(last,s.unit*.11,brightness,i%2===0);
      rays(ctx,last,s.unit*.039,brightness,.08);
    }
  }
  const opacity=s.crystal**5*(1-s.breakup);
  if(opacity<.005) return;
  const origin=project(0,0,0),u=s.unit, radius=u*.483;
  const at=(x,y)=>project(x*.483,0,y*.483);
  const halo=ctx.createRadialGradient(origin.x,origin.y,0,origin.x,origin.y,radius*1.22);
  halo.addColorStop(0,'#a2eaff32'); halo.addColorStop(.42,'#448aff1a');halo.addColorStop(1,'#1763d600');
  ctx.fillStyle=halo;ctx.globalAlpha=opacity;
  ctx.fillRect(origin.x-u*.63,origin.y-u*.63,u*1.26,u*1.26);
  const pulse=r=>Math.exp(-(((r-s.energy)*7)**2));
  for(let i=0;i<6;i++) {
    const a=Math.PI/2+i*sector,c=Math.cos(a),d=Math.sin(a);
    const point=(x,y)=>at(x*c-y*d,x*d+y*c);
    const end=point(1,0);
    const frost=ctx.createLinearGradient(origin.x,origin.y,end.x,end.y);
    for(let j=0;j<=12;j++) {
      const f=j/12;
      frost.addColorStop(f,pulse(f)>.35?'#ffda89':f<s.energy?'#fedaae':'#93dcff');
    }
    ctx.beginPath();
    for(const rib of ribs) {
      const a=point(rib.a,rib.b),b=point(rib.c,rib.d);
      ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    }
    ctx.strokeStyle=frost;
    ctx.lineWidth=u*.012;ctx.globalAlpha=.055*opacity;ctx.stroke();
    ctx.lineWidth=Math.max(.65,u*.00145);ctx.globalAlpha=.50*opacity;ctx.stroke();
    for(const [x,y] of [[.405,0],[.662,.322],[.662,-.322],[.327,.189],[.836,.181],[.836,-.181],[1,0]]) {
      const r=Math.hypot(x,y),p=point(x,y),lit=pulse(r);
      glow(p,u*((x===1?.112:.061)+lit*.09),opacity*(.54+.44*lit),r<s.energy);
      if(x===1 || x===.405) rays(ctx,p,u*(.029+.035*lit),opacity*(.65+.35*lit),.08);
    }
  }
  glow(origin,u*(.23+.15*pulse(.1)),opacity,true);
  rays(ctx,origin,u*.13,.94*opacity,.02);
}
