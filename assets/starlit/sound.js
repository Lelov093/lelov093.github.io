import { journeyScore } from './voyage-score.js';
import { createEnsemble } from './instruments.js';
import { openingMusic, wishMusic, roomMusic, roomPeriod, starNote, encoreMusic } from './music.js';

const preference='starlit.sound.v1';

export function createSound(button,labels,comets) {
  const Context=window.AudioContext || window.webkitAudioContext;
  let enabled=true;
  try { enabled=localStorage.getItem(preference)!=='off'; } catch { /* Session only. */ }
  let ctx=null,band=null,unavailable=!Context,hidden=document.hidden,suspendTimer=0;
  let mode='',events=[],cursor=0,position=0,rate=1,paths=[],roomStart=0,timer=0;
  const encore=encoreMusic();
  let encoreCursor=0;

  function label() {
    button.hidden=unavailable;
    button.setAttribute('aria-pressed',String(enabled));
    button.title=enabled?labels.mute:labels.unmute;
  }
  label();

  function cut(seconds=.046) {
    if(band) band.stop(seconds);
    band=null;
  }
  function close() {
    clearInterval(timer);
    clearTimeout(suspendTimer);
    mode='';events=[];
    cut(.072);
    const closing=ctx;
    ctx=null;
    if(closing) window.setTimeout(()=>closing.close().catch(()=>{}),95);
  }
  function failed() {
    unavailable=true;label();close();
  }
  function resume() {
    if(ctx && !hidden && enabled && ctx.state!=='running') {
      const current=ctx;
      ctx.resume().catch(()=>{if(ctx===current) failed();});
    }
  }
  // Called directly by gift, replay, wish and speaker gestures. Opening the
  // dialog or switching a preference before unwrapping never starts music.
  function unlock() {
    if(!enabled || unavailable) return;
    try {
      ctx??=new Context();
      resume();
    } catch { failed(); }
  }

  // Queue only the next fraction of a second. Anchor to the visual clock
  // every frame, so slow devices never build up an audio/animation offset.
  function schedule() {
    if(!ctx || hidden || !enabled || !mode) return;
    try {
      band??=createEnsemble(ctx,ctx.destination);
      const now=ctx.currentTime,loop=mode==='room';
      if(loop) {
        position=now-roomStart;
        if(position>=roomPeriod) {
          roomStart+=roomPeriod;position-=roomPeriod;cursor=0;
        }
      }
      const until=position+rate*(loop?.32:.098);
      while(cursor<events.length && events[cursor].at<=until) {
        const {at,voice,args}=events[cursor++];
        const delay=(at-position)/rate;
        if(delay>=-.11) band[voice](now+Math.max(0,delay),...args);
      }
    } catch { failed(); }
  }
  function play(next,reduced=false,panorama=[],t=0) {
    clearInterval(timer);
    // Let a final piano or wish note decay into the quiet background.
    if(next!=='room') cut(next==='wish'?.35:.05);
    mode=next;position=t;cursor=0;paths=panorama;
    rate=reduced?(mode==='opening'?8:1.8):1;
    if(mode==='opening') events=openingMusic(reduced,comets,innerWidth<innerHeight);
    if(mode==='voyage')events=journeyScore();
    if(mode==='wish') events=wishMusic(reduced,paths);
    if(mode==='room') {
      events=roomMusic();
      roomStart=ctx?.currentTime??0;
      if(ctx && enabled) timer=window.setInterval(schedule,150);
    }
    schedule();
  }
  function follow(t,reduced,age) {
    if(age==null) encoreCursor=0;
    else while(encoreCursor<encore.length && encore[encoreCursor].at<=age+.055) {
      const {at,voice,args}=encore[encoreCursor++];
      if(!enabled || !ctx || !band || hidden || at<age-.12) continue;
      try { band[voice](ctx.currentTime+Math.max(0,at-age),...args); }
      catch {failed();break;}
    }
    if(mode!=='opening' && mode!=='wish' && mode!=='voyage') return;
    if(reduced!==(rate!==1)) {play(mode,reduced,paths,t);return;}
    position=t;schedule();
  }
  function toggle() {
    enabled=!enabled;
    try { localStorage.setItem(preference,enabled?'on':'off'); } catch { /* Session only. */ }
    label();
    clearTimeout(suspendTimer);
    if(!enabled) {
      clearInterval(timer);cut();
      suspendTimer=window.setTimeout(()=>ctx?.suspend().catch(()=>{}),80);
      return;
    }
    if(!mode) return;
    unlock();
    if(mode==='room') play('room');
    else schedule();
  }
  function visibility() {
    hidden=document.hidden;
    if(hidden && ctx) ctx.suspend().catch(()=>{});
    else resume();
  }
  function note(args,pan) {
    if(!enabled || unavailable || hidden) return;
    unlock();
    if(!ctx) return;
    try {
      band??=createEnsemble(ctx,ctx.destination);
      band.tone(ctx.currentTime,...args,Math.min(.88,Math.max(-.88,pan)));
    } catch { failed(); }
  }
  return {unlock,play,follow,toggle,visibility,close,cut,
    star(i,pan,gain=1) {
      const voice=starNote(i);
      voice[3]*=gain;
      note(voice,pan);
    },
    chime() {note(['glass',88,1.46,.063],-.18);},
    ripple(x,y) {
      const key=[60,64,67,69,72,76,79,81][Math.max(0,Math.min(7,Math.floor(4+y*7)))];
      note(['harp',key,1.05,.077],x*1.84);
    }
  };
}
