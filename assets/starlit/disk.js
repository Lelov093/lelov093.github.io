import { easeBetween as ease } from './charge.js';
import { branchInterval } from './score.js';

// Each particle starts in one of two arms. The inner disk feeds the top
// of the tree, while the rim is pulled into the lowest whorls.
const tau=Math.PI*2;
export const diskAngle=(r,arm)=>.53-7.28*r+arm*Math.PI;
export function diskOrigin(height,angle,thread,seed,rand) {
  const arm=seed>.5?1:0;
  const scatter=thread?.026:rand()<.72?.29:1.95;
  const r=thread?1-height:Math.max(.006,(1-height)**1.62*(.95+.16*rand()));
  const phi=diskAngle(r,arm)+scatter*(rand()+rand()+rand()-1.5);
  const depth=(rand()+rand()-1)*(.015+.045*scatter);
  const delta=angle-phi;
  // The gold filaments have continuous winding numbers. Individual
  // needles take the shorter arc into their final branch.
  return [r,phi,depth,delta-tau*(thread?2:Math.round(delta/tau))];
}

// Also used by the gas between the stars and by the Canvas renderer.
// Match the cylindrical interpolation in the tree vertex shader.
export function diskPoint(s,h,r,phi,depth,delta,radius,fan=1) {
  const lift=ease(s.growth,.22*(1-h),1-.29*h);
  const a=phi+s.spin*(1-lift)+delta*lift;
  const reach=r*s.diskRadius*(1-lift)+radius*lift*fan;
  return {x:reach*Math.cos(a),y:depth*(1-lift)+(.92*h-.43)*lift,z:reach*Math.sin(a),lift};
}

// Launch a three-dimensional cloud and wind it down onto the two arms.
// Mirror the shader here for Canvas-only devices.
export function eject(s,r,phi,depth,seed) {
  const v=seed*113.7%1*2-1;
  const speed=.24+.84*(seed*37.1%1);
  const spread=s.scattering;
  const a=phi+s.spin+spread*(seed*51.29%1-.5)*5.9;
  const d=s.diskRadius*(r+(Math.sqrt(1-v*v)*speed-r)*spread);
  return {x:d*Math.cos(a),y:depth*(1-spread)+s.diskRadius*v*speed*spread,z:d*Math.sin(a),lift:0};
}

// Fire eight whorls from the base up, staggering the tips of each spray.
export function branchAge(s,h,weight,lag) {
  const level=Math.min(7.999,Math.max(0,h*8));
  return s.front-branchInterval*Math.floor(level)-.068*(level%1)-weight*.102-(lag-.2)*.14;
}

// Use the same moving branch end for the comet landing and the glint
// running along the needles, even before the lower rings are in place.
export function branchPoint(s,tip) {
  const {h,r,phi,depth,travel,radius,lag,bend}=tip;
  const weight=Math.min(1,radius/Math.max(.02,(1-h)*.39));
  const age=branchAge(s,h,weight,lag);
  const flex=Math.exp(-(((age-.045)*13)**2))*weight*s.motion;
  const fan=.43+.57*ease(age,-.13,.06)+flex*.10;
  const p=diskPoint(s,h,r,phi,depth,travel,radius,fan);
  return {x:p.x-bend[0]*flex,y:p.y-bend[1]*flex,z:p.z-bend[2]*flex,lift:p.lift,age};
}
