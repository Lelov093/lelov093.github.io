// Times are relative to the end of the hold. Film clock starts at 19.50.
export function journeyScore(){
  const events=[],add=(at,voice,...args)=>events.push({at,voice,args});
  const note=(at,k,d,v,p=0,voice='harp')=>add(at,'tone',voice,k,d,v,p);
  add(0,'pad',[45,52,59,64],2.6,.06);
  [88,83,81,76,71,69,64].forEach((k,i)=>note(.03+i*.18,k,1.5,.047,.46*Math.sin(i*1.7),'glass'));
  add(.18,'wind',4400,650,1.68,.082,.19,-.54);
  add(1.44,'wind',220,3250,1.51,.21,-.6,.45,.7);
  add(2.42,'impact',55,.30);
  add(2.42,'wind',3500,390,1.46,.173,.48,-.83,.18);
  add(2.44,'pad',[41,48,55,64,69],2.52,.088);
  add(3.57,'wind',740,4800,1.48,.114,-.82,.74);
  add(4.58,'pad',[43,50,57,62,71],2.15,.089);
  [57,60,64,67,72,76,79,81,83,86,88].forEach((k,i)=>note(2.67+i*.32,k,1.48,.054,.55*Math.sin(i*1.3)));
  add(5.06,'wind',270,2500,1.55,.167,.63,0,.79);
  add(6.60,'impact',65.41,.46);
  add(6.60,'pad',[36,48,55,64,71,74],3.86,.099,true);
  add(6.60,'wind',5250,410,2.22,.15,-.4,.5,.08);
  [72,79,86,88,91].forEach((k,i)=>note(6.6+i*.036,k,2.7,.067,(i-2)*.28,'glass'));
  [79,76,72,67].forEach((k,i)=>note(7.48+i*.33,k,2.15,.049,.28-i*.17));
  add(9.06,'pad',[41,48,60,64,69],3.5,.046);
  [69,72,76,74,67,72].forEach((k,i)=>note([9.18,9.8,10.18,11.25,11.87,12.35][i],k,2,.051));
  return events.sort((a,b)=>a.at-b.at);
}
