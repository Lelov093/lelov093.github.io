// Emission builds to a dense crest, then tapers. A flight is an emitting
// branch, and its train is the interval between its first and last grains.
function makeFlights() {
  const flights=[],window=3.10;
  for(let depart=.13;depart<window;) {
    const i=flights.length,crest=Math.sin(Math.PI*depart/window);
    flights.push({
      depart,flight:.65+.105*Math.sin(i*2.13),
      train:.26+.08*Math.cos(i*1.31)
    });
    depart+=(.065-.044*crest)*.86;
  }
  return flights;
}
export const starFlights=makeFlights();
const arrival=cue=>cue.depart+cue.flight;
const armTravel=.56;
export const wishCharge=Math.min(...starFlights.map(arrival));
export const lastArrival=Math.max(...starFlights.map(cue=>arrival(cue)+cue.train));
// Finish the incoming flights before orbiting over the tree. Leave a full
// second to read the six arms after the travelling gold front reaches them.
export const overhead=lastArrival+1.65;
export const wishBurst=overhead+2.08;
export const homecoming=wishBurst+1.96;
export const landing=homecoming+.86;
export const returnToLetter=landing+1.22;
export const wishDuration=returnToLetter+1.72;

export function easeBetween(t, a, b) {
  const x = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return x*x*(3-2*x);
}
// The exact flight endpoint is independent of lateral scatter and slip.
export function createChargeSampler(trains) {
  const times=trains.flatMap((train,i)=>train.map(p=>arrival(starFlights[i])+p.lag*starFlights[i].train)).sort((a,b)=>a-b);
  const window=.16;
  let peak=1,first=0;
  for(let i=0;i<times.length;i++) {
    while(times[i]-times[first]>window) first++;
    peak=Math.max(peak,i-first+1);
  }
  function arrived(t) {
    let lo=0,hi=times.length;
    while(lo<hi) {
      const mid=(lo+hi)>>>1;
      if(times[mid]<=t) lo=mid+1; else hi=mid;
    }
    return lo;
  }
  return function sample(t,levels) {
    if(t<wishCharge || t>=wishBurst+.95) {levels.fill(0);return 0;}
    const total=arrived(t),fade=1-easeBetween(t,wishBurst+.14,wishBurst+.95);
    levels[0]=total/times.length*fade;
    for(let i=1;i<levels.length;i++) {
      const r=i/(levels.length-1),energy=arrived(t-armTravel*r)/times.length;
      // The gold front reaches inner facets before the ends of the arms.
      levels[i]=energy*(.20+.80*easeBetween(energy,.48*r,.48*r+.52))*fade;
    }
    return (total-arrived(t-window))/peak;
  };
}
