import { score, branchInterval, encoreScore, echoes } from './score.js';
import { show } from './fireworks.js';
import { overhead, homecoming, wishBurst, starFlights } from './charge.js';

// The four-note signature is first wound up on the box, then echoed in
// the orchestra, and finally played quietly on the piano.
const theme=[72,79,76,74];
const order=(a,b)=>a.at-b.at;
function phrase() {
  const events=[];
  const add=(at,voice,...args)=>events.push({at,voice,args});
  function notes(at,keys,spacing,kind,length,level,pan=0,end=pan) {
    keys.forEach((key,i)=>add(at+i*spacing,'tone',kind,key,length,level*(i%2?.82:1),
      pan+(end-pan)*i/Math.max(1,keys.length-1)));
  }
  return {events,add,notes};
}

export function openingMusic(reduced,comets=[],portrait=false) {
  const {events,add,notes}=phrase();
  if(reduced) {
    // The shortened cut jumps over the finale. Give it a quiet cadence.
    notes(0,[72,79,76],3.25,'box',1.18,.082,-.25,.25);
    add(score.nova,'pad',[48,55,64],1.74,.052);
    add(score.blessing,'tone','piano',72,1.9,.11);
    return events.sort(order);
  }
  notes(0,theme,.39,'box',2.05,.115,-.26,.24);
  notes(.18,[48,55,60],.40,'harp',1.51,.072,-.37,.23);
  add(.15,'wind',2600,5700,.65,.021,-.13,.23);
  add(.71,'wind',4900,1150,.96,.031,-.85,.85);
  add(.88,'wind',4200,2100,.95,.024,.91,-.88);
  add(1.16,'tone','piano',48,1.02,.12);
  add(1.48,'wind',145,2350,.84,.35,-.5,0,.86);
  add(1.69,'wind',6300,280,.63,.098,.68,0,.79);
  add(1.62,'pad',[45,52,59,64],.71,.11);
  add(score.release-.30,'hush');

  // The disk opens with a wide sweep over a low A and a minor ninth.
  add(score.release,'impact',49,.63);
  add(score.release,'pad',[33,45,52,60,64,71],3.36,.102);
  notes(score.release+.04,[81,88,96,91,88,84],.093,'glass',1.18,.062,-.84,.88);
  add(2.57,'wind',3100,195,1.65,.29,-.33,.96,.14);
  add(2.78,'wind',6200,740,1.65,.11,.85,-.95,.18);
  notes(3.16,[57,64,69,71,72,76],.245,'harp',1.7,.078,.72,-.72);
  add(4.48,'wind',270,4100,.97,.176,-.63,.54,.72);
  add(score.spiral,'impact',65.41,.28);
  notes(score.spiral,[48,55,60,64,67,72,76,79,84],.091,'harp',1.46,.098,-.26,.26);
  add(4.94,'pad',[41,48,57,60,67],2.83,.102);
  add(6.97,'pad',[43,50,55,62,69,72],2.79,.10);
  notes(score.gather+.09,[60,64,67,69,74,79,81,86],branchInterval,'box',1.49,.103,-.54,.54);
  notes(score.gather+.20,[41,48,43,50],2*branchInterval,'piano',1.43,.123,.24,-.24);
  comets.forEach(({delay,life,pan},i)=>{
    if(i%3) return;
    const start=score.gather+delay;
    add(start,'wind',3350,580,life,.069,pan,0,.59);
    add(start+life,'tone','glass',[79,86,81,74,79][i/3%5],1.03,.041,pan*.28);
  });
  notes(8.52,[79,74,67],.31,'piano',1.5,.09,.33,-.33);

  // One pulse in the dark. Five facets, a bell and a descending glissando.
  add(score.hush+.22,'impact',55,.14);
  notes(score.ignition+.035,[72,76,79,84,88],.061,'glass',1.08,.068,-.45,.45);
  add(score.nova,'tone','bell',60,4.05,.235);
  add(score.nova,'impact',65.41,.32);
  add(score.nova,'pad',[48,55,60,64,67,76],3.22,.124,true);
  add(score.nova,'wind',5500,850,1.52,.12,.51,-.52,.10);
  const cascade=[91,88,84,79,76,72,67,64,60,55,52,48];
  cascade.forEach((key,i)=>{
    const k=i/(cascade.length-1);
    add(score.cascade+k*(score.valley-score.cascade),'tone','harp',key,1.27,.109,Math.sin(k*21)*.57);
  });
  add(score.valley,'tone','piano',36,1.53,.22);
  add(score.valley,'wind',160,2350,.61,.41,0,0,.91);
  add(score.valley,'pad',[43,50,62,67],.70,.105);
  notes(score.valley,[55,62,67,74,79],.106,'box',.86,.078);

  // Full tree release. Use each bloom's actual flight endpoint for the pan.
  add(score.finale,'impact',65.41,.63);
  add(score.finale,'pad',[36,43,52,55,64,67],3.09,.153);
  add(score.finale,'pad',[60,64,67,74],3.34,.103,true);
  notes(score.finale,theme,.45,'piano',2.18,.177,-.15,.18);
  notes(score.finale,[48,55,60,64,67,72,76,79,84],.217,'harp',1.26,.093,.48,-.48);
  for(const side of [-1,1]) add(score.finale,'wind',495,4900,.93,.136,0,side,.27);
  show.forEach(({at,shape,grand,wide,tall})=>{
    const pan=((portrait?tall:wide)[0]-.5)*1.92,t=score.finale+at;
    add(t-.50,'wind',430,2700,.49,.077,0,pan,.75);
    add(t,'impact',grand?73.42:shape==='frost'?130.81:98,grand?.32:.20,pan);
    const pitches={willow:[76,79,84,88],frost:[86,91,96],ring:[74,81,86],puff:[79,83,86]};
    notes(t+.027,pitches[shape],.058,shape==='willow'?'box':'glass',1.22,grand?.069:.049,pan*.81,pan);
    if(shape==='willow' || grand) {
      for(let i=0;i<12;i++) add(t+.08+.039*i+.021*Math.sin(i*6.7),'wind',
        5400,1600,.078,.046*(1-i/16),pan*.87+.12*Math.sin(i));
    }
    if(grand) add(t,'tone','bell',pan<0?60:67,3.09,.10,pan);
  });
  notes(score.starfall,[91,88,84,79,76],.193,'glass',1.34,.036,.78,-.78);
  add(score.starfall,'pad',[48,55,64,72],3.19,.064);
  notes(score.blessing,theme,.301,'piano',2.34,.101,-.16,.16);
  notes(score.pan,[79,76,74,72],.20,'harp',1.7,.062,.54,-.63);
  add(score.end-.23,'tone','box',72,2.37,.089);
  return events.sort(order);
}

export function wishMusic(reduced,pans=[]) {
  const {events,add,notes}=phrase();
  add(0,'tone','glass',79,1.86,.147);
  add(.04,'pad',[41,48,57,60,67],4.36,.066);
  starFlights.forEach(({depart,flight},i)=>{
    if(i%(reduced?22:11)) return;
    const pan=pans[i]??0;
    const key=[60,64,67,69,72,76,79,81,84,88][i/11];
    if(!reduced) add(depart,'wind',750,3900,flight,.021,pan,0,.52);
    add(depart+flight,'tone','box',key,1.24,.068,pan*.3,0);
  });
  add(3.66,'pad',[43,50,57,62,67],3.93,.089,true);
  if(!reduced) add(4.02,'wind',270,1850,1.8,.085,-.58,.51,.72);
  [62,67,69,74,79,86].forEach((key,i)=>{
    add(overhead+.15+i*.212,'tone','glass',key,1.57,.084,Math.sin(i*Math.PI/3)*.72);
  });
  if(!reduced) {
    [79,84,91,96,100,103].forEach((key,i)=>{
      const lead=.57-i*.038,pan=.84*Math.sin(i*2.4);
      add(wishBurst-lead,'frost',key,lead,pan);
      add(wishBurst+.004+.012*(i%3),'frost',key,0,pan);
    });
    add(wishBurst,'frostTap');
    add(wishBurst-.54,'wind',550,4000,.59,.12,0,0,.86);
    add(wishBurst,'impact',65.41,.34);
    add(wishBurst,'wind',5400,310,1.73,.17,.78,-.79,.075);
  }
  add(wishBurst,'tone','bell',72,2.57,.12);
  add(wishBurst,'pad',[48,55,64,67,74],reduced?1.55:2.73,.108,true);
  notes(wishBurst+.16,[84,88,91,96],.156,'glass',1.72,.048,-.82,.83);
  notes(homecoming-.23,[79,76,74],.20,'harp',.92,.056,.29,-.12);
  notes(wishBurst+4.08,[76,74,72],.24,'harp',1.38,.043,.28,-.4);
  return events.sort(order);
}

// Leave rests for the visitor. The idle phrase cycles independently of the
// render loop so it still works with an entirely static reduced-motion tree.
export const roomPeriod=32;
export function roomMusic() {
  const {events,add,notes}=phrase();
  [[48,55,64,74],[45,52,60,67],[41,48,57,64],[43,50,60,67]].forEach((keys,i)=>{
    add(i*8,'pad',keys,9.05,.034,true);
  });
  notes(2.14,[60,67,64,62],.86,'piano',3.58,.062,-.28,.24);
  notes(10.17,[69,72,76],1.04,'box',2.95,.035,.38,-.28);
  add(6.23,'wind',290,710,5.34,.024,-.65,.26,.52);
  add(14.55,'tone','bell',67,4.28,.028,.53);
  notes(17.22,[53,60,64,69,67],.92,'piano',3.62,.052,-.27,.29);
  add(22.35,'wind',640,225,6.10,.022,.57,-.52,.37);
  notes(26.64,[62,67,72],1.19,'harp',3.58,.051,.31,-.23);
  return events.sort(order);
}

// A short counter-melody over the existing room ambience. Keep the
// downbeat, the second sweep and the echoes locked to the visual cues.
export function encoreMusic() {
  const {events,add,notes}=phrase();
  const {burst,rain}=encoreScore;
  for(const side of [-1,1]) {
    add(.16,'wind',280,3800,burst-.38,.085,side*.92,0,.83);
    add(burst,'wind',4300,320,1.57,.11,0,side,.075);
    add(burst+(side<0?.32:.51),'wind',5400,510,.68,.12,0,side,.36);
    add(rain+.18,'wind',2250,490,1.8,.058,side,.18*side,.18);
  }
  notes(.26,[64,71,76,83,88],.35,'glass',.83,.065,-.61,.61);
  add(burst-.30,'hush');
  add(burst,'impact',65.41,.51);
  add(burst,'pad',[36,43,55,64,71,74],3.64,.121);
  add(burst+.045,'pad',[60,67,76,79],3.44,.092,true);
  add(burst+.08,'tone','bell',72,3.75,.114);
  notes(burst+.19,[60,67,71,76,79,83,88],.114,'harp',1.73,.081,-.87,.87);
  add(echoes[0].at,'impact',98,.21);
  const keys=[76,79,83,86,91,88,84];
  echoes.forEach(({at,x},i)=>{
    add(at,'tone',i<2?'bell':'glass',keys[i],1.76,.071,x*2-1);
  });
  add(rain,'tone','bell',79,2.7,.066);
  notes(rain+.12,[91,86,83,79,76,74],.195,'glass',1.89,.049,.88,-.87);
  notes(rain+1.43,[60,67,72],.32,'piano',2.68,.072,-.32,.34);
  return events.sort(order);
}

export function starNote(i) {
  // The keepsake retains its original voice when earlier stars are removed.
  const keys=[72,76,79,81,84,74,86,67,69,88];
  const colors=['glass','box','harp','glass','bell'];
  return [colors[(i+Math.floor(i/keys.length))%colors.length],keys[i%keys.length],2.72,.133];
}
