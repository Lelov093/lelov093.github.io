import { easeBetween as ease } from './charge.js';
import { branchAge, diskOrigin, diskPoint, eject } from './disk.js';
import { score, branchInterval } from './score.js';
import { crystalPoint } from './crystal.js';

const TAU = Math.PI * 2;
const STRIDE = 21;
// Match the selected grains in the GPU, fallback and full-screen light pass.
const fliesOut=seed=>(seed*17)%1<.30;
export const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
const palette = [[.47,.73,1],[.80,.91,1],[.68,.63,.94],[.48,.82,.91],[1,.75,.45]];
const crownGold = [1,.80,.52], crownWhite = [1,.94,.77];
export const crownHeight = .536;
export const coilAngle = (h,filament=0) => h*TAU*3.45+.38+.13*Math.sin(h*13)+filament*.085;
const coilRadius = (h,filament=0) => (1-h)**.88*(.347+filament*.005);
function branchSpread(h) {
  const x=clamp((.79-h)/.54);
  return 1+.20*x*x*(3-2*x);
}
export function threadPosition(h,filament=0) {
  const r=coilRadius(h,filament)*branchSpread(h), a=coilAngle(h,filament);
  return {x:r*Math.cos(a),y:-.43+h*.92,z:r*Math.sin(a)};
}

// Sample the ridges and triangular facets of a five-pointed, double-sided star.
// Each grain follows the last coil to the apex before weaving into its facet.
// Both renderers consume these same positions; only the forming star is updated.
function makeCrown(count) {
  let seed=1225;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rim=Array.from({length:10},(_,i)=>{
    const a=Math.PI/2+i*Math.PI/5, r=i%2 ? .027 : .065;
    return [r*Math.cos(a),r*Math.sin(a),i%2 ? .002 : 0];
  });
  const vertices=new Float32Array(count*STRIDE);
  const grains=[];
  for(let i=0;i<count;i++) {
    const edge=Math.floor(rand()*10), a=rim[edge], b=rim[(edge+1)%10];
    const side=rand()<.5?-1:1, family=rand();
    const radial=family<.34 ? 1 : Math.sqrt(rand());
    const along=family>.69 ? 0 : rand();
    const spread=(rand()-.5)*.0017;
    const x=radial*(a[0]+along*(b[0]-a[0]))+spread;
    const y=radial*(a[1]+along*(b[1]-a[1]))+spread;
    const z=(1-radial)*side*.031 + spread;
    const phase=rand(), start=.78+.19*rand();
    grains.push({x,y,z,start,delay:phase*.22+radial*.11});
    const size=i===0 ? 11 : 1.12+rand()**2*1.7;
    if(i<6) Object.assign(grains[i],{x:x*.11,y:y*.11,z:z*.32,delay:phase*.10});
    vertices.set([0,0,0,0,0,0,4,phase,size,0,...(side>0 && family>.34?crownWhite:crownGold)],i*STRIDE);
  }
  let previous=-1;
  function update(progress) {
    if(progress===previous) return false;
    previous=progress;
    grains.forEach((grain,i)=>{
      const t=clamp((progress-grain.delay)/.67);
      const climb=clamp(t/.67), unfold=clamp((t-.53)/.47);
      const fan=unfold*unfold*(3-2*unfold);
      const h=grain.start+(1-grain.start)*climb;
      const angle=coilAngle(h), radius=coilRadius(h);
      const y=-.43+h*.92+(crownHeight-.49)*climb**4;
      const j=i*STRIDE;
      vertices[j]=Math.cos(angle)*radius+grain.x*fan;
      vertices[j+1]=y+grain.y*fan;
      vertices[j+2]=Math.sin(angle)*radius+grain.z*fan;
      vertices[j+3]=clamp(t*8)*(.52+.48*fan);
    });
    return true;
  }
  return {vertices,update};
}

// Destination, disk coordinates, family/phase/diameter/angular travel, RGB, local flex XYZ and delay,
// snow crystal XYZ and the density of the frost at that point.
// Shuffle families through the buffer so quality changes keep every layer.
function makeTree(count) {
  const vertices = new Float32Array(count * STRIDE);
  const tips = [], launches=[];
  // Keep real branch positions grouped by height, azimuth and inner/outer
  // reach. Even the densely sampled lower branches get only their turn.
  const wishSources=Array.from({length:5*8*2},()=>[]);
  let seed = 241225;
  let diskSeed=112512;
  const dust=()=>((diskSeed=Math.imul(diskSeed,1664525)+1013904223>>>0)/4294967296);
  let frostSeed=2512;
  const frost=()=>((frostSeed=Math.imul(frostSeed,1664525)+1013904223>>>0)/4294967296);
  const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
  for (let i=0;i<count;i++) {
    const family = rand(), phase = rand();
    let height, radius, angle, color, size;
    const tier = Math.floor((1-Math.sqrt(rand()))*19);
    const level = tier/19;
    const reach = (1-level)**.86*.355;
    const branches = Math.floor(8+6*(1-level));
    const limb = Math.floor(rand()*branches);
    const twig = rand()**.68;
    // Overlapping whorls and sprays of needles give the cone scalloped edges.
    angle = limb/branches*TAU + tier*2.39 + .17*Math.sin(limb*3.7+tier) + .19*twig;
    angle += (rand()-.5)*(.13+.30*Math.sin(Math.PI*twig));
    radius = reach*twig*(.85+.18*Math.sin(limb*7+tier*4.1));
    height = .065+level*.92 + (1-level)*(.102*(1-twig)**2-.036*Math.sin(twig*Math.PI)) + (rand()-.5)*(.038-.018*level);
    let kind = 0;
    color = palette[Math.floor(rand()*4)];
    size = .68 + rand()**3*2.55;
    if (family < .17) {
      kind = 1;
      height = .035 + rand()*.95;
      const filament = Math.floor(rand()*3);
      angle = coilAngle(height,filament);
      radius = coilRadius(height,filament) + (rand()-.5)*.008;
      height += (rand()-.5)*(.008+filament*.001);
      color = filament===2 ? palette[1] : palette[4]; size = .78+rand()**2*2.2;
    } else if (family < .49) {
      kind = 2;
      if (phase>.75) {
        height = .03+rand()*.91; angle = rand()*TAU;
        radius = (1-height)**.86*(.31+rand()*.10)+.018;
        color = rand()<.55 ? palette[4] : palette[2];
      }
      size = .8+rand()**4*4.2;
    } else if (family>.982) {
      kind = 3; color = phase>.45 ? palette[1] : palette[4]; size = 1.4+rand()*2.7;
    } else if (family>.957) {
      color = palette[4]; size = 2+rand()*4.6;
    }
    // The upper spiral keeps its fine taper; lower whorls fan out in depth too.
    radius *= branchSpread(height);
    const x=Math.cos(angle)*radius, z=Math.sin(angle)*radius, y=-.43+height*.92;
    const [r,phi,depth,travel]=diskOrigin(height,angle,kind===1,phase,dust);
    vertices.set([x,y,z,r,phi,depth,kind,phase,size,travel,...color],i*STRIDE);
    if(kind!==3 && fliesOut(vertices[i*STRIDE+7])) launches.push({x,y,z});
    // Nearby needles share a bending limb. The trunk stays anchored while
    // outer needles tuck, sweep sideways and lift off their resting plane.
    const outer=kind===2 && phase>.75;
    const cluster=kind===0 || (kind===2 && !outer) ? limb*2.42+tier*1.73 : angle*2.4+height*7;
    const tipWeight=clamp(radius/Math.max(.024,(1-height)**.86*.36))**1.55;
    const pull=(outer?.22:.16)*tipWeight;
    const curl=.13*Math.sin(cluster)*tipWeight;
    const bend=[-x*pull-z*curl, radius*(.055+.052*Math.cos(cluster))*tipWeight, -z*pull+x*curl];
    const lag=(outer?-.18:.06)+.32*(.5+.5*Math.sin(cluster+.64));
    vertices.set([...bend,lag],i*STRIDE+13);
    vertices.set(crystalPoint(angle,height,frost),i*STRIDE+17);
    if(i<1900 && kind===0 && twig>.88) tips.push({x,y,z,bend,lag,h:height,r,phi,depth,travel,radius});
    if(kind===0) {
      const band=Math.min(4,Math.floor(clamp(height)*5));
      const sector=Math.floor(((angle%TAU+TAU)%TAU)/TAU*8);
      wishSources[(band*8+sector)*2+Number(twig>.66)].push({x,y,z});
    }
  }
  return {vertices,tips,launches,wishSources:wishSources.filter(group=>group.length)};
}

const vertex = `
precision highp float;
attribute vec3 target, origin, tint;
attribute vec4 detail;
attribute vec4 bend;
attribute vec4 ice;
uniform vec2 tracers, lake;
uniform vec4 bloom;
uniform vec2 viewport, rotation, pointer, tap, offset;
uniform float starFlex, cascade, blackout, roll, diskRadius, spin, scattering;
uniform float squeeze, away;
uniform vec4 stored;
uniform vec4 voyageEye;
uniform vec2 voyageLens;
uniform float front, crownY;
uniform float unit, density, growth, clock, motion, hover, ripple, dimming, flash, opening, centerY;
varying vec3 vColor;
varying float vAlpha, vSpark, vCore;
void main(){
  vCore=0.;
  float seed=detail.y;
  bool spark=detail.x==3., crown=detail.x==4.;
  float h=(target.y+.43)/.92;
  float lift=1., limb=0., fire=0.;
  vec3 p=target;
  float age=opening-${score.release};
  if((crown && origin.x==0.) || (!crown && age<0.) || (spark && growth>=1.)){
    gl_Position=vec4(2.,2.,0.,1.); gl_PointSize=1.; return;
  }
  if(!crown) {
    float tip=clamp(length(target.xz)/max(.02,(1.-h)*.39),0.,1.);
    float level=clamp(h*8.,0.,7.999);
    float reach=front-${branchInterval}*floor(level)-.068*fract(level)-tip*.102-(bend.w-.2)*.14;
    limb=exp(-pow(abs(reach-.045)*13.,2.))*tip*motion;
    float fan=detail.x==1.?1.:.43+.57*smoothstep(-.13,.06,reach)+limb*.10;
    if(scattering>0.) {
      lift=0.;
      float v=fract(seed*113.7)*2.-1.;
      float speed=.24+.84*fract(seed*37.1);
      float a=origin.y+spin+scattering*(fract(seed*51.29)-.5)*5.9;
      float d=diskRadius*mix(origin.x,sqrt(1.-v*v)*speed,scattering);
      p=vec3(d*cos(a),mix(origin.z,diskRadius*v*speed,scattering),d*sin(a));
    } else if(growth<1.) {
      lift=smoothstep(.22*(1.-h),1.-.29*h,growth);
      float a=origin.y+spin*(1.-lift)+detail.w*lift;
      float distanceToAxis=mix(origin.x*diskRadius,length(target.xz)*fan,lift);
      p=vec3(cos(a)*distanceToAxis,mix(origin.z,target.y,lift),sin(a)*distanceToAxis);
    } else {
      p.xz*=fan;
    }
    fire=exp(-pow(abs(h-cascade)*16.,2.))*blackout*motion;
    p-=bend.xyz*(limb+fire*.58);
    p.xz*=1.-.116*squeeze;
  }
  float armLight=0.;
  if(crown) {
    vec3 local=target-vec3(0.,${crownHeight},0.);
    float r=clamp(length(local.xy)/.065,0.,1.);
    float band=r*3.;
    armLight=mix(mix(stored.x,stored.y,clamp(band,0.,1.)),stored.z,clamp(band-1.,0.,1.));
    armLight=mix(armLight,stored.w,clamp(band-2.,0.,1.));
    p=vec3(0.,crownY,0.);
  }
  float frost=bloom.x;
  if(frost>0. && !spark && !crown) {
    p.xz=mix(p.xz,ice.xz,1.-pow(1.-frost,2.55));
    p.y=mix(p.y,ice.y,frost*frost);
    float spread=bloom.z*(.12+.88*seed);
    float turn=spread*(seed-.28)*.59;
    p.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xz*(1.+spread*.79);
    p.y+=spread*(fract(seed*43.)-.5)*.52;
  }
  p.xy+=vec2(.0016*sin(clock*.6+seed*30.),.002*cos(clock*.48+seed*19.))*motion*(crown?.22:1.);
  p-=voyageEye.xyz;
  vec2 sc=vec2(sin(rotation.x),cos(rotation.x));
  p.xz=mat2(sc.y,-sc.x,sc.x,sc.y)*p.xz;
  sc=vec2(sin(rotation.y),cos(rotation.y));
  p.yz=mat2(sc.y,-sc.x,sc.x,sc.y)*p.yz;
  // Only the centre orbits with the tree. Keep the cut faces of the
  // pendant visible even when a drag turns the branches edge-on.
  if(crown) {
    vec3 local=target-vec3(0.,${crownHeight},0.);
    float spin=.40*sin(rotation.x);
    local.xz=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*local.xz;
    p+=local*(1.+starFlex*clamp(length(local.xy)/.065,0.,1.))*(1.-frost*.87);
  }
  // Express camera-space depth in units of the resting focal distance.
  float visibility=1.;
  if(voyageLens.x>0.) {
    p.z+=voyageEye.w;
    float distanceToEye=voyageLens.x-p.z;
    if(distanceToEye<.02){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
    visibility=smoothstep(.02,.1,distanceToEye);
    if(!crown) visibility*=1.-.993*smoothstep(.05,.57,voyageLens.y-.38*clamp(h,0.,1.));
    p.z*=2.7/voyageLens.x;
  }
  float perspective=2.7/(2.7-p.z);
  vec2 xy=p.xy*perspective;
  if(roll!=0.) xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*xy;
  xy.y-=centerY;
  vec2 d=xy-pointer;
  xy+=d*exp(-dot(d,d)*125.)*.44*hover*(1.-frost);
  d=xy-tap;
  xy+=normalize(d+vec2(.00001))*exp(-pow((length(d)-ripple*.42)*18.,2.))*.029*(1.-ripple);
  gl_Position=vec4((xy*unit+offset)*2./viewport,0.,1.);
  vSpark=smoothstep(3.6,5.8,detail.z);
  gl_PointSize=clamp(detail.z*density*perspective*(1.18+vSpark*2.65+flash*.28),1.,56.);
  if(lift==1. && !crown) gl_PointSize*=1.+.16*(1.-frost);
  if(crown && detail.z>9.) {
    vCore=1.;
    gl_PointSize=min(96.,density*(28.+flash*13.));
  }
  float twinkle=.88+.12*sin(clock*(.55+seed)+seed*38.)*motion;
  vAlpha=(.49+.65*clamp(.50+p.z*2.4,0.,1.))*twinkle*(1.+flash*.48)*(1.-dimming);
  if(crown) vAlpha=origin.x*(.9+.1*seed)*twinkle*(1.+flash*.8+armLight*.62);
  float thread=1.-step(.1,abs(detail.x-1.));
  vAlpha*=1.+thread*.22*sin(target.y*30.-clock*1.2)*motion;
  vColor=tint;
  if(crown) {
    vAlpha*=1.-.94*frost;
    gl_PointSize*=1.+armLight*(vCore>.5?.60:.46);
    vColor=mix(tint,vec3(1.,.95,.71),armLight*.84);
  }
  if(!crown) {
    float rim=clamp(length(target.xz)/max(.024,(1.-h)*.38),0.,1.);
    float nearSide=smoothstep(-.19,.12,p.z);
    float separation=.58+.38*rim+.18*nearSide;
    vAlpha*=mix(separation,.24+nearSide*.76,thread);
    vColor=mix(tint,vec3(.38,.86,1.),bloom.w*.38*rim*(1.-thread)*(1.-vSpark));
    vec2 pass=(vec2(h)-tracers)*vec2(29.,35.);
    vec2 trace=exp(-pass*pass);
    float wake=(trace.x+.8*trace.y)*rim*motion*(.33+.67*thread);
    vAlpha*=1.+wake*1.18;
    gl_PointSize*=1.+wake*.48;
    vColor=mix(vColor,vec3(1.,.83,.50),trace.x*.48*rim*motion);
    if(frost>0.) {
      float radius=length(ice.xz)*2.07;
      float wave=exp(-pow(abs(radius-bloom.y)*7.,2.));
      float gild=1.-smoothstep(bloom.y-.09,bloom.y+.04,radius);
      float gold=gild*(.16+.65*step(.76,seed)+.45*(1.-smoothstep(.06,.42,radius)));
      vec3 blue=mix(vec3(.27,.70,1.),vec3(.85,.97,1.),seed*seed);
      vec3 color=mix(blue,vec3(1.,.66,.24),min(1.,gold+wave));
      float size=(.88+2.45*pow(fract(seed*133.),3.))*(1.+.29*wave);
      vSpark=mix(vSpark,step(.974,seed),frost);
      gl_PointSize=mix(gl_PointSize,density*size*(1.42+vSpark*6.1),frost);
      vColor=mix(vColor,color,frost);
      vAlpha=mix(vAlpha,ice.w*(.60+.34*seed+wave*.48)*twinkle,frost);
    }
    if(lift<1.) {
      float appear=smoothstep(.08*seed,mix(.89,.17,motion)+.08*seed,age);
      vec3 dust=mix(vec3(.43,.57,1.),vec3(.83,.66,1.),seed);
      vec3 sun=mix(vec3(1.,.57,.24),vec3(1.,.93,.74),seed);
      vec3 color=mix(sun,dust,smoothstep(.13,.69,origin.x));
      if(detail.x==1.) color=vec3(1.,.78,.49);
      color=mix(color,mix(dust,sun,step(.76,seed)),scattering);
      vColor=mix(color,vColor,lift);
      float amount=.47+.69*smoothstep(.04,.68,origin.x);
      vAlpha=mix(amount*appear*twinkle*(.39+.55*seed),vAlpha,lift);
      gl_PointSize*=mix(.65+.34*smoothstep(.06,.75,origin.x)+.23*scattering,1.,lift);
    }
    if(spark) vAlpha*=1.-lift;
    float lit=limb+fire;
    // The tree is complete before the crown opens. The downward ripple
    // gilds the existing needles, keeping their silhouettes at all times.
    float ahead=1.-smoothstep(cascade-.04,cascade+.012,h);
    vAlpha*=1.-.297*blackout*ahead;
    if(frost==0. && lift==1. && !spark) {
      vec3 iceTint=mix(vec3(.35,.67,1.),vec3(.90,.97,1.),seed);
      vColor=mix(vColor,iceTint,.61*ahead*(1.-thread));
      vColor=mix(vColor,vec3(1.,.81,.52),(.17+.19*step(.74,seed))*(1.-ahead));
    }
    vColor=mix(vColor,vec3(1.,.78,.36),min(.91,fire+limb*.48));
    vAlpha*=1.+lit*1.42;
    gl_PointSize*=1.+lit*.46;
    if(squeeze>0.) {
      vColor=mix(vColor,vec3(1.,.85,.54),squeeze*.89);
      vAlpha*=1.+squeeze*(.32+.32*sin(41.*opening+seed*4.));
    }
    if(fract(seed*17.)<.30) vAlpha*=1.-away;
  }
  vAlpha*=visibility;
  // Mirror the projected tree in a shallow, rippled strip of water. Keep
  // this in the same GPU buffer to avoid reading the canvas back per frame.
  if(lake.x>0.) {
    float dist=lake.x-(.5-.5*gl_Position.y)*viewport.y;
    float q=dist*.41/max(1.,viewport.y-lake.x);
    if(q<0. || q>1.) { gl_Position=vec4(2.,2.,0.,1.); return; }
    float wavelet=sin(dist*1.9+clock*1.3)+sin(dist*.34-clock*1.68+gl_Position.x*11.);
    gl_Position.x+=wavelet*(.003+.024*q);
    gl_Position.y=1.-2.*(lake.x+dist*.41)/viewport.y;
    gl_PointSize*=1.55+.63*q;
    vAlpha*=lake.y*pow(1.-q,1.55)*(.31+.12*wavelet);
    vColor=mix(vColor,vec3(.52,.75,1.),.23);
  }
}`;
const fragment = `
precision mediump float;
uniform highp vec2 lake;
varying vec3 vColor;
varying float vAlpha, vSpark, vCore;
void main(){
  vec2 uv=abs(gl_PointCoord*2.-1.);
  if(lake.x>0.) uv.y*=2.45;
  float r=length(uv);
  float core=exp(-mix(4.,68.,vSpark)*r*r);
  float rays=exp(-33.*min(uv.x,uv.y))*pow(max(0.,1.-r),2.)*vSpark;
  float halo=.21*exp(-4.*r*r)*vSpark;
  if(vCore>.5) {
    core=exp(-100.*r*r);
    rays=.65*exp(-45.*min(uv.x,uv.y))*exp(-3.5*r);
    halo=.46*exp(-6.*r*r);
  }
  gl_FragColor=vec4(mix(vColor,vec3(1.),core*.28),vAlpha*(core+halo+.78*rays));
}`;

function gpuRenderer(gl, data) {
  const shaders=[], program=gl.createProgram(), buffer=gl.createBuffer();
  function dispose() {
    gl.deleteBuffer(buffer); gl.deleteProgram(program);
    shaders.forEach(shader=>gl.deleteShader(shader));
  }
  try {
    for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type); shaders.push(shader);
      gl.shaderSource(shader,code); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    for(const [name,size,offset] of [['target',3,0],['origin',3,3],['detail',4,6],['tint',3,10],['bend',4,13],['ice',4,17]]) {
      const attr=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(attr); gl.vertexAttribPointer(attr,size,gl.FLOAT,false,STRIDE*4,offset*4);
    }
  } catch(error) { dispose(); throw error; }
  const uniforms={};
  const scalars='unit density growth clock motion hover ripple dimming flash opening centerY starFlex cascade blackout roll diskRadius spin scattering front crownY squeeze away'.split(' ');
  for(const name of ['viewport','offset','rotation','pointer','tap','voyageEye','voyageLens',...scalars]) uniforms[name]=gl.getUniformLocation(program,name);
  const stillEye=new Float32Array(4);
  uniforms.stored=gl.getUniformLocation(program,'stored');
  uniforms.bloom=gl.getUniformLocation(program,'bloom');
  uniforms.tracers=gl.getUniformLocation(program,'tracers');
  uniforms.lake=gl.getUniformLocation(program,'lake');
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return {
    dispose,
    draw(s,n,crownUpdate) {
      if(crownUpdate) gl.bufferSubData(gl.ARRAY_BUFFER,0,crownUpdate);
      gl.viewport(0,0,gl.canvas.width,gl.canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.viewport,s.skyW,s.skyH); gl.uniform2f(uniforms.rotation,s.viewYaw,s.pitch);
      gl.uniform2f(uniforms.offset,s.stageX-s.skyW/2+s.kickX,s.skyH/2-s.stageY-s.kickY);
      gl.uniform2f(uniforms.tracers,s.lead,s.twin);
      gl.uniform4fv(uniforms.voyageEye,s.voyageLens && s.eye || stillEye);
      gl.uniform2f(uniforms.voyageLens,s.voyageLens?s.focusDistance:0,s.voyageLens?s.veil:0);
      gl.uniform2f(uniforms.lake,0,0);
      gl.uniform4f(uniforms.bloom,s.crystal,s.energy,s.breakup,s.aurora);
      gl.uniform2f(uniforms.pointer,s.mx,s.my); gl.uniform2f(uniforms.tap,s.tx,s.ty);
      gl.uniform4fv(uniforms.stored,s.stored);
      for(const name of scalars) gl.uniform1f(uniforms[name],s[name]);
      gl.drawArrays(gl.POINTS,0,n);
      if(s.reflection>0) {
        gl.uniform2f(uniforms.lake,s.water,s.reflection);
        gl.drawArrays(gl.POINTS,0,n);
      }
    }
  };
}

function canvasRenderer(canvas,data) {
  const ctx=canvas.getContext('2d');
  const swatches=[...palette,crownGold,crownWhite];
  const colors=swatches.map(c=>'rgb('+c.map(v=>Math.round(v*255)).join(',')+')');
  const colorAt=Array.from({length:data.length/STRIDE},(_,i)=>{
    const offset=i*STRIDE+10;
    return colors[swatches.findIndex(c=>Math.abs(c[0]-data[offset])<.001 && Math.abs(c[1]-data[offset+1])<.001)];
  });
  const glow=document.createElement('canvas');
  glow.width=glow.height=64;
  const brush=glow.getContext('2d');
  if(brush) {
    const light=brush.createRadialGradient(32,32,0,32,32,32);
    light.addColorStop(0,'#fff5d8'); light.addColorStop(.14,'#ffdea4cf');
    light.addColorStop(.48,'#e9ac5540'); light.addColorStop(1,'transparent');
    brush.fillStyle=light; brush.fillRect(0,0,64,64);
  }
  return {dispose(){},draw(s,n) {
    if(!ctx) return;
    ctx.setTransform(s.dpr,0,0,s.dpr,0,0); ctx.clearRect(0,0,s.skyW,s.skyH);
    ctx.translate(s.stageX-s.skyW/2+s.kickX,s.stageY+s.kickY-s.h/2);
    const cy=Math.cos(s.viewYaw),sy=Math.sin(s.viewYaw),cp=Math.cos(s.pitch),sp=Math.sin(s.pitch);
    const turn=.40*sy,cos=Math.cos(turn),sin=Math.sin(turn);
    for(let i=0;i<Math.min(n,2500);i++) {
      const j=i*STRIDE, kind=data[j+6], seed=data[j+7], crown=kind===4;
      if(crown?!data[j+3]:s.opening<score.release || (kind===3 && s.growth===1)) continue;
      let x=data[j],y=data[j+1],z=data[j+2],lift=1,lit=0;
      const h=(y+.43)/.92;
      let armLight=0;
      if(crown) {
        const dy=data[j+1]-crownHeight,r=clamp(Math.hypot(data[j],dy)/.065);
        const scale=(1+s.starFlex*r)*(1-s.crystal*.87);
        x=(data[j]*cos+data[j+2]*sin)*scale;
        y=s.crownY*cp+dy*scale;
        z=-s.crownY*sp+(data[j+2]*cos-data[j]*sin)*scale;
        const band=r*3,lo=Math.min(2,Math.floor(band));
        armLight=s.stored[lo]+(s.stored[lo+1]-s.stored[lo])*(band-lo);
      } else if(s.opening<score.valley+.4) {
        const radius=Math.hypot(x,z),tip=clamp(radius/Math.max(.02,(1-h)*.39));
        const reach=branchAge(s,h,tip,data[j+16]);
        const limb=Math.exp(-(((reach-.045)*13)**2))*tip*s.motion;
        const fan=kind===1?1:.43+.57*ease(reach,-.13,.06)+limb*.10;
        if(s.growth<1) {
          const p=s.scattering?eject(s,data[j+3],data[j+4],data[j+5],seed):
            diskPoint(s,h,data[j+3],data[j+4],data[j+5],data[j+9],radius,fan);
          x=p.x;y=p.y;z=p.z;lift=p.lift;
        } else { x*=fan;z*=fan; }
        const fire=Math.exp(-(((h-s.cascade)*16)**2))*s.blackout*s.motion;
        lit=limb+fire;
        const bend=limb+fire*.58;
        x-=data[j+13]*bend;y-=data[j+14]*bend;z-=data[j+15]*bend;
      }
      if(!crown && s.squeeze) { x*=1-.116*s.squeeze;z*=1-.116*s.squeeze; }
      if(!crown && s.crystal>0) {
        const f=s.crystal;
        const spread=1-(1-f)**2.55;
        x+=(data[j+17]-x)*spread;y+=(data[j+18]-y)*f*f;z+=(data[j+19]-z)*spread;
        if(s.breakup) {
          const drift=s.breakup*(.12+.88*seed),angle=drift*(seed-.28)*.59;
          const a=Math.cos(angle),b=Math.sin(angle),r=1+drift*.79,orig=x;
          x=(orig*a+z*b)*r;z=(z*a-orig*b)*r;
          y+=drift*((seed*43)%1-.5)*.52;
        }
      }
      const eye=s.voyageLens && s.eye;
      if(eye){
        if(crown){
          const along=eye[2]*cy-eye[0]*sy;
          x-=eye[0]*cy+eye[2]*sy;y-=eye[1]*cp+along*sp;z-=along*cp-eye[1]*sp;
        }else{x-=eye[0];y-=eye[1];z-=eye[2];}
      }
      const f=s.voyageLens?s.focusDistance:2.7;
      const depth=z*cy-x*sy, distance=f-(crown?z:depth*cp-y*sp)-(eye?eye[3]:0);
      if(distance<.02)continue;
      const perspective=f/distance;
      let px=(crown?x:x*cy+z*sy)*perspective, py=(crown?y:y*cp+depth*sp)*perspective;
      if(s.roll) {
        const a=px;
        px=a*Math.cos(s.roll)-py*Math.sin(s.roll);
        py=a*Math.sin(s.roll)+py*Math.cos(s.roll);
      }
      py-=s.centerY;
      const dx=px-s.mx,dy=py-s.my,push=Math.exp(-(dx*dx+dy*dy)*125)*s.hover*.44*(1-s.crystal);
      px+=dx*push; py+=dy*push;
      if(s.ripple<1) {
        const dx=px-s.tx,dy=py-s.ty,len=Math.hypot(dx,dy)||1;
        const wave=Math.exp(-(((len-s.ripple*.42)*18)**2))*.029*(1-s.ripple)/len;
        px+=dx*wave; py+=dy*wave;
      }
      const appear=ease(s.opening-score.release,.08*seed,(s.motion?.17:.89)+.08*seed);
      const brightness=clamp(.72+.15*Math.sin(s.clock*.7+seed*38)*s.motion+s.flash*.35);
      ctx.globalAlpha=appear*brightness*(1-s.dimming)*(1-.297*s.blackout*(1-ease(h,s.cascade-.04,s.cascade+.012)));
      if(kind===3) ctx.globalAlpha*=1-lift;
      if(crown) ctx.globalAlpha=clamp(data[j+3]*(.72+.23*seed+s.flash*.36+armLight*.62))*(1-.94*s.crystal);
      if(s.voyageLens)ctx.globalAlpha*=ease(distance,.02,.1)*(crown?1:1-.993*ease(s.veil-.38*clamp(h),.05,.57));
      ctx.fillStyle=armLight>.45?'#fff2bc':colorAt[i];
      if(!crown && h>=s.cascade && seed>.74) ctx.fillStyle='#ffda92';
      let size=data[j+8]*s.density/s.dpr*.85*(1+.46*armLight);
      if(!crown && s.crystal>0) {
        const d=s.energy-Math.hypot(data[j+17],data[j+19])*2.07;
        if(s.crystal>seed) ctx.fillStyle=(d>0 && (d<.14 || seed>.76))?'#ffd48a':'#ace6ff';
        ctx.globalAlpha+=(data[j+20]*.91-ctx.globalAlpha)*s.crystal;
      }
      if(lift<.6) ctx.fillStyle=data[j+3]<.36 || kind===1?'#ffdd99':'#a5beff';
      if(lit>.32) {ctx.fillStyle='#ffe4b4';ctx.globalAlpha=clamp(ctx.globalAlpha*(1+lit));size*=1+lit*.5;}
      if(!crown && s.squeeze>seed) ctx.fillStyle='#ffe7ad';
      if(!crown && s.away && fliesOut(seed)) ctx.globalAlpha*=1-s.away;
      if(crown && data[j+8]>9) {
        const halo=(28+s.flash*13)*(1+.60*armLight)*s.density/s.dpr;
        ctx.drawImage(glow,s.skyW/2+px*s.unit-halo/2,s.h/2-py*s.unit-halo/2,halo,halo);
        continue;
      }
      ctx.beginPath(); ctx.arc(s.skyW/2+px*s.unit,s.h/2-py*s.unit,Math.max(.55,size*.52),0,TAU); ctx.fill();
      if(s.reflection>0 && i%2===0) {
        const dist=s.water-s.stageY+py*s.unit;
        const q=dist*.41/Math.max(1,s.skyH-s.water);
        if(q>0 && q<1) {
          const ripple=Math.sin(dist*1.9+s.clock*1.3)+Math.sin(dist*.34-s.clock*1.68+px*11);
          ctx.globalAlpha*=s.reflection*(.34+.13*ripple)*(1-q)**1.55;
          ctx.fillRect(s.skyW/2+px*s.unit+ripple*(2+11*q)-size*1.5,s.h/2+s.water-s.stageY+dist*.41,3*size,.87);
        }
      }
    }
    ctx.globalAlpha=1;
  }};
}

export function createTree(host, compact) {
  let canvas=document.createElement('canvas'); host.prepend(canvas);
  const count=compact ? 5200 : 13600;
  const crown=makeCrown(compact?300:490);
  const crownCount=crown.vertices.length/STRIDE;
  const data=new Float32Array((count+crownCount)*STRIDE);
  const body=makeTree(count);
  data.set(crown.vertices); data.set(body.vertices,crown.vertices.length);
  let gl,renderer,limit=count;
  function fallback() {
    const replacement=document.createElement('canvas');
    replacement.width=canvas.width; replacement.height=canvas.height;
    canvas.replaceWith(replacement); canvas=replacement;
    renderer=canvasRenderer(canvas,data); host.dataset.renderer='canvas';
  }
  try {
    gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl) throw Error('WebGL unavailable');
    renderer=gpuRenderer(gl,data); host.dataset.renderer='webgl';
    canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); if(canvas.isConnected) fallback(); },{once:true});
  } catch { fallback(); }
  return {
    tips:body.tips,launches:body.launches,wishSources:body.wishSources,
    resize(w,h,dpr,top) {
      host.style.top=-top+'px';host.style.height=h+'px';
      canvas.width=Math.max(1,Math.round(w*dpr)); canvas.height=Math.max(1,Math.round(h*dpr));
    },
    draw(s) {
      const updated=crown.update(s.weave);
      if(updated) data.set(crown.vertices);
      renderer.draw(s,limit+crownCount,updated?crown.vertices:null);
    },
    lowerQuality() { limit=Math.max(compact?3000:6400,Math.floor(limit*.78)); },
    dispose() {
      renderer.dispose();
      if(gl && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      host.replaceChildren();
    }
  };
}
