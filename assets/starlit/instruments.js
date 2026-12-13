// Small Web Audio ensemble. All pitches are MIDI notes; every time passed
// to an instrument is on the audio context clock, including the release.
const hz=n=>440*2**((n-69)/12);
const timbres={
  // [frequency multiplier, relative gain, relative decay]
  piano:[[1,1,1],[1.002,.22,.79],[2.003,.44,.65],[3.008,.24,.45],[4.012,.18,.29],[6.03,.08,.117]],
  harp:[[1,1,1],[2,.48,.62],[3,.21,.32],[5,.12,.19]],
  box:[[1,.94,1],[2.008,.21,.53],[3.015,.18,.39],[5.41,.27,.18],[8.72,.095,.067]],
  glass:[[1,.85,1],[1.003,.17,.76],[2.71,.32,.57],[4.09,.17,.24],[6.82,.075,.18]],
  bell:[[.5,.28,1],[1,1,.96],[1.195,.065,.49],[2.004,.37,.75],[2.69,.16,.32],[4.13,.095,.19]]
};

// A short, stereo room response with a darker late tail. The same seeded
// noise is reused by the filtered wind, silk, impacts and distant crackles.
function textures(ctx) {
  let seed=251224;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  const rate=ctx.sampleRate,length=Math.ceil(rate*2.7);
  const noise=ctx.createBuffer(1,length,rate),samples=noise.getChannelData(0);
  const room=ctx.createBuffer(2,length,rate);
  for(let i=0;i<length;i++) samples[i]=rand();
  for(let c=0;c<2;c++) {
    const data=room.getChannelData(c);
    let low=0;
    for(let i=Math.round(rate*.026);i<length;i++) {
      const t=i/rate;
      low+=(rand()-low)*(.065+.48*Math.exp(-t*4));
      data[i]=low*Math.exp(-t*2.45);
    }
    for(const time of [.031,.053,.081,.137]) data[Math.floor(rate*(time+c*.006))]+=3;
  }
  return {noise,room};
}

export function createEnsemble(ctx,destination) {
  const {noise,room}=textures(ctx);
  const input=ctx.createGain(),hall=ctx.createConvolver(),wet=ctx.createGain();
  const limit=ctx.createDynamicsCompressor(),gate=ctx.createGain();
  hall.buffer=room;wet.gain.value=.36;
  limit.threshold.value=-15;limit.knee.value=12;limit.ratio.value=5;
  limit.attack.value=.005;limit.release.value=.28;
  gate.gain.value=.91;
  input.connect(limit);input.connect(hall);hall.connect(wet);wet.connect(limit);
  limit.connect(gate);gate.connect(destination);
  const active=new Set();
  const waves=new Map();

  function place(t,duration,left,right=left) {
    const pan=ctx.createStereoPanner();
    pan.pan.setValueAtTime(left,t);
    if(left!==right) pan.pan.linearRampToValueAtTime(right,t+duration);
    pan.connect(input);
    return pan;
  }
  function run(node,t,length,offset=0) {
    active.add(node);
    node.onended=()=>active.delete(node);
    if(offset) node.start(t,offset); else node.start(t);
    node.stop(t+length+.012);
  }
  function envelope(to,t,length,peak,attack,held=false) {
    const gain=ctx.createGain(),v=gain.gain;
    v.setValueAtTime(0,t);
    v.linearRampToValueAtTime(peak,t+attack);
    if(held) {
      v.linearRampToValueAtTime(peak*.80,t+length*.65);
      v.setTargetAtTime(0,t+length*.66,length*.088);
    } else {
      v.exponentialRampToValueAtTime(peak*.003,t+length);
    }
    v.linearRampToValueAtTime(0,t+length+.008);
    gain.connect(to);
    return gain;
  }
  function tone(t,kind,key,length,level,pan=0,end=pan) {
    const to=place(t,length,pan,end),base=hz(key);
    // A short hammer transient, then the longer, beating resonances.
    if(kind==='piano' || kind==='box') wind(t,kind==='piano'?820:3400,560,.047,level*.68,pan,pan,.045);
    for(const [ratio,strength,decay] of timbres[kind]) {
      const pitch=base*ratio;
      if(pitch>Math.min(11500,ctx.sampleRate*.45)) continue;
      const osc=ctx.createOscillator(),life=length*decay;
      osc.frequency.setValueAtTime(pitch*1.002,t);
      osc.frequency.exponentialRampToValueAtTime(pitch,t+Math.min(.032,life));
      const attack=Math.min(life*.25,kind==='bell'?.016:kind==='glass'?.004:.003);
      osc.connect(envelope(to,t,life,level*strength,attack));
      run(osc,t,life);
    }
  }

  // Detuned bow voices and a vowel with fixed resonances as the pitch moves.
  function wave(key,choir) {
    const id=choir?key:'strings';
    if(!waves.has(id)) {
      const partials=Float32Array.from({length:22},(_,n)=>{
        if(!n) return 0;
        if(!choir) return (n%2?1:.74)/n**1.35;
        const f=n*hz(key);
        const formant=(center,width)=>Math.exp(-(((f-center)/width)**2));
        return (.36+1.9*formant(580,160)+.97*formant(1080,170)+.52*formant(2380,240))/n;
      });
      waves.set(id,ctx.createPeriodicWave(new Float32Array(partials.length),partials));
    }
    return waves.get(id);
  }
  function pad(t,keys,length,level,choir=false) {
    keys.forEach((key,i)=>{
      const base=hz(key),voice=wave(key,choir);
      for(const side of [-1,1]) {
        const osc=ctx.createOscillator(),start=t+i*.012;
        osc.setPeriodicWave(voice);
        osc.frequency.value=base;
        for(let j=0;j<=8;j++) {
          const detune=side*(4.2+i%4)+2.5*Math.sin(j*1.77+key);
          osc.detune.linearRampToValueAtTime(detune,start+length*j/8);
        }
        const pan=place(start,length,side*(.29+.15*(i%4)));
        const amp=envelope(pan,start,length,level*.50,Math.min(.88,length*.26),true);
        const filter=ctx.createBiquadFilter();
        filter.frequency.setValueAtTime(choir?880:480,start);
        filter.frequency.exponentialRampToValueAtTime(choir?2500:1780,start+length*.43);
        filter.frequency.exponentialRampToValueAtTime(620,start+length);
        osc.connect(filter);filter.connect(amp);run(osc,start,length);
      }
    });
  }
  function wind(t,from,to,length,level,pan=0,end=pan,rise=.42) {
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    source.buffer=noise;source.loop=true;
    filter.type='bandpass';filter.Q.value=.86;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+length);
    source.connect(filter);
    filter.connect(envelope(place(t,length,pan,end),t,length,level,rise*length));
    run(source,t,length,(t*1.53)%2.62);
  }
  function impact(t,floor,level,pan=0) {
    const out=place(t,1.4,pan);
    for(const ratio of [1,2.01]) {
      const osc=ctx.createOscillator();
      osc.frequency.setValueAtTime(floor*ratio*2.63,t);
      osc.frequency.exponentialRampToValueAtTime(floor*ratio,t+.17);
      osc.connect(envelope(out,t,1.32/ratio,level*(ratio===1?1:.28),.012));
      run(osc,t,1.32/ratio);
    }
    wind(t,1060,85,1.14,level*1.19,pan,pan,.034);
    wind(t,4700,680,.38,level*.24,pan,pan,.032);
  }
  // Inward glissandi and the six resonances of the wish crystal.
  function frost(t,key,lead,pan) {
    const f=hz(key);
    if(lead) {
      const osc=ctx.createOscillator();
      const gain=ctx.createGain();
      const curve=Float32Array.from({length:41},(_,i)=>
        .012*Math.sin(Math.PI*i/40)**2*(1-1.37*lead*(1-i/40)));
      gain.gain.setValueCurveAtTime(curve,t,lead);
      osc.frequency.setValueAtTime(f*(1-.036*lead),t);
      osc.frequency.linearRampToValueAtTime(f,t+lead);
      osc.connect(gain);gain.connect(place(t,lead,pan,0));
      run(osc,t,lead);
      return;
    }
    const duration=1.92-(key-79)*.024;
    const out=place(t,duration,pan);
    for(const ratio of [1,2.017]) {
      const osc=ctx.createOscillator();
      osc.frequency.value=f*ratio;
      osc.connect(envelope(out,t,duration,ratio===1?.022:.004,.006));
      run(osc,t,duration);
    }
  }
  function frostTap(t) {
    const osc=ctx.createOscillator();
    osc.frequency.setValueAtTime(333.5,t);
    osc.frequency.setTargetAtTime(95,t,1/45);
    osc.connect(envelope(input,t,.31,.065,.003));
    run(osc,t,.31);
  }
  function hush(t) {
    const g=gate.gain;
    g.setValueAtTime(.91,t);g.linearRampToValueAtTime(0,t+.095);
    g.setValueAtTime(0,t+.282);g.linearRampToValueAtTime(.91,t+.299);
  }
  function stop(fade=.05) {
    const now=ctx.currentTime,g=gate.gain;
    g.cancelScheduledValues(now);g.setTargetAtTime(0,now,fade/5);
    for(const source of active) source.stop(now+fade);
    window.setTimeout(()=>gate.disconnect(),Math.ceil(1000*fade)+30);
  }
  return {tone,pad,wind,impact,frost,frostTap,hush,stop};
}
