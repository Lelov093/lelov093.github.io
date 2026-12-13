import { createVoyage } from './voyage.js';
import { giftArt, animateGift } from './gift.js';
import { paintSky, snowCrystals, createAurora } from './sky.js';
import { createTree, clamp, crownHeight } from './tree.js';
import { createSceneLight, wishPhase } from './wish.js';
import { easeBetween, lastArrival, overhead, wishBurst, homecoming, landing, wishDuration } from './charge.js';
import { createKeepsakes } from './keepsakes.js';
import { score, encoreScore } from './score.js';
import { createEruption } from './eruption.js';
import { createNova } from './nova.js';
import { createIce } from './ice.js';
import { createSound } from './sound.js';
import { createPostcard } from './postcard.js';
import { inscription } from './lettering.js';
import { starManager } from './star-manager.js';
import { createWishPicker } from './wish-colors.js';
import { createCollection } from './collection.js';

const copy = {
  en: {
    title:'A gift of starlight', name:'A Starlit Christmas',
    waiting:'A little piece of the night sky, just for you.', open:'Open the gift',
    sound:'Sound', mute:'Mute sound', unmute:'Turn on sound',
    immerse:'Immersive view', back:'Return to greeting', revisit:'Go straight to the tree',
    firstHint:'Tap ✦ for another greeting · Drag to turn',
    pick:'Choose a wish star',welcome:'Your stars remember you',answer:'Three wishes light the treetop. Stars burst across the sky and fall as meteors.',
    close:'Close', skip:'Skip animation', replay:'Replay', wish:'Make a wish',again:'Wish again',collect:'Save this moment',
    words:['Merry','Christmas'],verse:'Tonight, the whole sky shines for you.',
    script:'A little light for you',greeting:'Merry <em>Christmas</em>',
    next:'Another greeting',
    sentScript:'Among the stars',sentTitle:'Your wish <em>shines on</em>',
    hint:'Drag to turn · Tap the stars', wishing:'Your wish is rising…', sent:'Your star is on the tree.',
    keepsake:'Wish star',keptHint:'Drag to turn · Tap a wish star',bloom:'A snowflake unfolds…', light:'The northern lights awaken…',
    gift_idle:'The gift', gift_opening:'Unwrapping', galaxy:'A galaxy is born', spiral_growth:'Raising the star tree',
    stardust_converge:'Gathering stardust', star_ignition:'The first light', tree_charge:'Gathering light', tree_release:'A cascade of light',
    finale:'A sky full of stars',starfall:'A shower of gold',blessing_reveal:'Merry Christmas',interactive:'The starlit tree'
  },
  zh: {
    title:'有一份星光，想送给你', name:'星辰编织的圣诞礼物',
    waiting:'轻触礼盒，拆开属于你的冬夜。', open:'开启礼盒',
    sound:'声音', mute:'静音', unmute:'开启声音',
    immerse:'沉浸模式', back:'返回祝福', revisit:'直接看星树',
    firstHint:'轻触祝福旁的 ✦ 换一句 · 拖动旋转星树',
    pick:'挑一颗愿望星',welcome:'你许下的心愿，正一颗颗醒来',answer:'三颗心愿点亮树顶，漫天星辰绽放，化作流星雨',
    close:'关闭',skip:'跳过动画',replay:'重新播放',wish:'许个愿',again:'再许一个愿',collect:'收藏这一刻',
    words:['圣诞','快乐'],verse:'今夜，整片星空都为你亮起。',
    script:'Merry Christmas',greeting:'圣诞快乐',next:'换一句祝福',
    sentScript:'A Star for You',sentTitle:'愿望成星',
    hint:'拖动旋转 · 轻触星辰', wishing:'心愿正随星光升起……', sent:'你的星星已落在枝头。',
    keepsake:'愿望星辰', keptHint:'拖动旋转 · 点亮愿望星', bloom:'星光凝成一朵雪花……', light:'极光为你亮起……',
    gift_idle:'星光礼盒', gift_opening:'金缎解封', galaxy:'星核绽放', spiral_growth:'星河织树',
    stardust_converge:'星尘汇聚',star_ignition:'树顶初光',tree_charge:'星光汇顶',tree_release:'金光漫流',
    finale:'万星盛典',starfall:'金色星雨',blessing_reveal:'圣诞快乐',interactive:'星辰之树'
  }
};

const stages = [
  [0,'gift_opening'], [score.release,'galaxy'], [score.spiral,'spiral_growth'], [score.gather,'stardust_converge'],
  [score.hush,'tree_charge'], [score.ignition,'star_ignition'], [score.cascade,'tree_release'],
  [score.finale,'finale'], [score.starfall,'starfall'], [score.blessing,'blessing_reveal'], [score.end,'interactive']
];

const sparkle = '<path d="m12 2 1.9 7.9L21 12l-7.1 2.1L12 22l-1.9-7.9L3 12l7.1-2.1z"/>';
const openedKey='starlit.opened.v1';
const icons = {
  sound:'<path d="M3 9h4l5-4v14l-5-4H3z"/><path class="sl-waves" d="M15.4 8.3a5 5 0 0 1 0 7.4M18.1 5.6a8.7 8.7 0 0 1 0 12.8"/><path class="sl-muted" d="m16 9 6 6m0-6-6 6"/>',
  open:'<path d="M3 10h18v4H3zm2 4v7h14v-7M12 9v12"/><path d="M12 10C3 10 5 2 9 5l3 5c0-6 5-8 6-5 1 3-3 5-6 5z"/>',
  skip:'<path d="m6 5 9 7-9 7zm12 0v14"/>', wish:sparkle,
  replay:'<path d="M4 9a8 8 0 1 1 0 6M4 3v6h6"/>',
  revisit:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  collect:'<path d="M12 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M3 17l5-5 4 4 3-3 6 5m-4-16 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>',
  immerse:'<path class="sl-expand" d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><path class="sl-contract" d="M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v-5h5"/><g transform="translate(6 6) scale(.5)" fill="currentColor">'+sparkle+'</g>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
const glyph=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round">${path}</svg>`;

export function openExperience(entry) {
  if(document.querySelector('.sl-scene')) return;
  const lang=document.documentElement.lang.startsWith('zh')?'zh':'en', c=copy[lang];
  const dialog=document.createElement('dialog');
  dialog.className='sl-scene'; dialog.lang=lang; dialog.setAttribute('aria-label',c.name);
  const button=(action,primary=false)=>`<button type="button" class="sl-btn ${primary?'sl-primary':''}" data-action="${action}" hidden>${glyph(icons[action])}<span>${c[action]}</span></button>`;
  const tool=action=>`<button type="button" class="sl-btn sl-${action}" data-action="${action}" aria-label="${c[action]}" title="${c[action]}" hidden>${glyph(icons[action])}</button>`;
  dialog.innerHTML=`<canvas class="sl-sky" aria-hidden="true"></canvas><div class="sl-alps"></div>
    <canvas class="sl-aurora" aria-hidden="true"></canvas>
    <div class="sl-night"></div><div class="sl-snow"></div>${snowCrystals()}
    <canvas class="sl-wish-rear" aria-hidden="true"></canvas>
    <div class="sl-frame">
      <header class="sl-header"><span class="sl-signature">Lelov</span>
        <button type="button" class="sl-btn sl-manage" data-action="manage" hidden>${glyph(sparkle)}<span></span></button>
        ${tool('sound')}${tool('replay')}${tool('immerse')}${tool('close')}</header>
      <div class="sl-heading sl-intro">
        <div class="sl-script" lang="en">A Starlit Christmas</div>
        <h2>${c.title}</h2><p class="sl-caption">${c.waiting}</p>
      </div>
      <div class="sl-reveal" aria-hidden="true">
        <span class="sl-word">${inscription(c.words[0])}</span><span class="sl-word">${inscription(c.words[1])}</span>
        <p>${c.verse}</p>
      </div>
      <div class="sl-heading sl-blessing" aria-hidden="true">
        <div class="sl-script" lang="en">${c.script}</div>
        <h2>${inscription(c.greeting)}</h2>
        <p class="sl-caption">
          <span class="sl-lines" aria-live="polite" aria-atomic="true"></span>
          <button type="button" class="sl-next" data-action="next" aria-label="${c.next}" title="${c.next}">${glyph(sparkle)}</button>
        </p>
        <div class="sl-wish-controls">${button('wish',true)}
          <button type="button" class="sl-pick" data-action="pick" aria-haspopup="dialog" aria-label="${c.pick}" title="${c.pick}">
            ${glyph(sparkle+'<path d="m18 2 .6 2.4L21 5l-2.4.6L18 8l-.6-2.4L15 5l2.4-.6z"/>')}
          </button>
          <button type="button" class="sl-btn sl-collect" aria-label="${c.collect}" title="${c.collect}" aria-haspopup="dialog">
            ${glyph(icons.collect)}<span>${c.collect}</span>
          </button>
        </div>
      </div>
      <div class="sl-stage">
        <div class="sl-tree" aria-hidden="true"></div>
        <div class="sl-orbit" aria-hidden="true"><i></i><i></i><b>✧</b></div>
        <button type="button" class="sl-gift" data-action="unwrap" aria-label="${c.open}"><span>${giftArt}</span></button>
        <div class="sl-wave" aria-hidden="true"></div>
      </div>
      <div class="sl-controls">${button('open',true)}${button('revisit')}${button('skip')}</div>
      <span class="sl-status" role="status"></span><span class="sl-hint" aria-live="polite"></span>
    </div><canvas class="sl-wish-light" aria-hidden="true"></canvas>`;
  const $=sel=>dialog.querySelector(sel);
  const stage=$('.sl-stage'), sky=$('.sl-sky'), gift=$('.sl-gift'), orbit=$('.sl-orbit');
  const status=$('.sl-status[role=status]'),hint=$('.sl-hint');
  const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const signalController=new AbortController(), opts={signal:signalController.signal};
  const priorOverflow=document.documentElement.style.overflow;
  const scroll={left:scrollX,top:scrollY};
  document.documentElement.style.overflow='hidden'; document.body.append(dialog);
  $('[data-action=close]').hidden=false;
  dialog.showModal();

  const tree=createTree($('.sl-tree'),compact);
  const aurora=createAurora($('.sl-aurora')), night=$('.sl-night');
  const picker=createWishPicker(dialog,(tone,manual,origin)=>{
    if(manual) startWish(tone,false,origin);
    else keepsakes.choose(tone,origin,wishTime);
  });
  const keepsakes=createKeepsakes(stage,tree.tips,c.keepsake,wake,(star,gain)=>{
    const [x,,z,i]=star;
    sound.star(i,2*(x*Math.cos(scene.viewYaw)+z*Math.sin(scene.viewYaw)),gain);
  },(star,shower)=>{
    if(shower) {
      collection.unlock(shower.colors);
      picker.forget();
      status.textContent=c.answer;
      if(!immersive && !scene.view && scene.motion) postcard.dissolve();
    } else if(!scene.encore) picker.remember(star,false);
  });
  const postcard=createPostcard(dialog,c);
  const light=createSceneLight($('.sl-wish-light'),$('.sl-wish-rear'),tree,compact,keepsakes,postcard);
  const eruption=createEruption(dialog,tree,compact);
  const drawNova=createNova(dialog,compact);
  const ice=createIce(dialog,compact);
  const sound=createSound($('[data-action=sound]'),c,light.comets);
  const voyage=createVoyage(dialog,stage,keepsakes,sound,wake,opts,tree);
  const manager=starManager(dialog,keepsakes,$('.sl-manage'),()=>{syncLetter();wake();});
  const poseGift=animateGift(gift);
  const wishButton=$('[data-action=wish]'),viewButton=$('.sl-immerse');
  const otherTools=dialog.querySelectorAll('.sl-header > :not(.sl-immerse)');
  const scene={
    w:1,h:1,unit:1,dpr:1,density:1,clock:0,motion:1,yaw:.36,pitch:.035,compact,sky,view:0,feather:true,
    mx:8,my:8,tx:8,ty:8,hover:0,ripple:1,dimming:0,flash:0,growth:0
  };
  let state='closed', time=0, previous=null, frame=0, slow=0;
  let drag=null,velocity=0,pitchTarget=.035,hoverTarget=0,auto=1,wishTime=wishDuration;
  let replayPending=false,freePitch=.035;
  let completed=false,immersive=false,hideTimer=0,lastInput=performance.now();
  let opened=keepsakes.count>0;
  try { opened ||= localStorage.getItem(openedKey)==='1'; } catch { /* Session only. */ }
  let firstHint=!opened,returning=keepsakes.count>0;
  const collection=createCollection(dialog,()=>{
    voyage.reset();drag=null;
    cancelAnimationFrame(frame);frame=0;
    return {
      scene:{...scene},...postcard.snapshot(),
      stars:Array.from({length:keepsakes.count},(_,i)=>keepsakes.at(i))
    };
  },()=>{previous=null;wake();});
  function activity() {
    lastInput=performance.now();
    if(!immersive) return;
    dialog.classList.add('sl-awake');
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>dialog.classList.remove('sl-awake'),3000);
  }
  function toggleView() {
    if(state!=='interactive' || wishTime!==wishDuration) return;
    if(immersive && scene.encore) keepsakes.stopShow();
    immersive=!immersive;
    picker.forget();
    if(immersive && !scene.view) postcard.dissolve();
    dialog.classList.toggle('sl-immersive',immersive);
    viewButton.title=immersive?c.back:c.immerse;
    viewButton.setAttribute('aria-label',viewButton.title);
    viewButton.focus({preventScroll:true});
    for(const el of otherTools) el.inert=immersive;
    status.textContent=immersive?c.immerse:c.interactive;
    clearTimeout(hideTimer);
    dialog.classList.remove('sl-awake');
    activity();
    syncLetter();
    wake();
  }
  function syncLetter() {
    const ready=state==='interactive' && wishTime===wishDuration;
    const available=ready && !immersive && !scene.view && !(scene.encore && scene.motion);
    const letter=$('.sl-blessing');
    viewButton.hidden=!ready;
    letter.inert=!available;
    letter.setAttribute('aria-hidden',String(!available));
    wishButton.hidden=false;
    if(available) wishButton.removeAttribute('aria-disabled');
    else wishButton.setAttribute('aria-disabled','true');
    manager.sync(ready);
    if(available) {
      postcard.message(completed && keepsakes.count>0);
      hint.textContent=returning?c.welcome:firstHint?c.firstHint:keepsakes.count?c.keptHint:c.hint;
      firstHint=false;
      if(document.activeElement===document.body || document.activeElement===dialog || document.activeElement?.hidden)
        wishButton.focus({preventScroll:true});
    }
  }
  function change(next) {
    if(next===state) return;
    state=next;dialog.dataset.state=next;
    if(next==='closing'||next==='closed') return;
    const idle=next==='gift_idle',ready=next==='interactive';
    if(ready) {
      if(!opened) {
        opened=true;
        try { localStorage.setItem(openedKey,'1'); } catch { /* Session only. */ }
      }
      activity();
      sound.play('room');
    }
    gift.disabled=!idle;
    $('[data-action=open]').hidden=!idle;
    $('[data-action=revisit]').hidden=!idle || !opened;
    $('[data-action=skip]').hidden=idle||ready;
    $('[data-action=replay]').hidden=!ready;
    $('.sl-intro').setAttribute('aria-hidden',String(!idle));
    status.textContent=c[next];hint.textContent='';
    syncLetter();
    if(ready && returning) {keepsakes.remember();returning=false;}
  }
  function resize() {
    const bounds=stage.getBoundingClientRect();
    if(!bounds.width || !bounds.height) return;
    scene.w=bounds.width; scene.h=bounds.height;
    scene.treeUnit=Math.min(scene.w*1.015,scene.h*.855);
    scene.skyW=dialog.clientWidth;scene.skyH=dialog.clientHeight;
    scene.dpr=Math.min(devicePixelRatio||1, compact?1.45:1.75);
    // The front of the expanding star field can cross the top and bottom
    // of the stage. Keep its optical centre aligned with the two light layers.
    scene.stageX=scene.skyW/2;
    scene.stageY=bounds.top+bounds.height/2;
    scene.portrait=matchMedia('(max-aspect-ratio: 1/1), (max-width:700px) and (min-height:480px)').matches;
    postcard.resize();
    tree.resize(scene.skyW,scene.skyH,scene.dpr,bounds.top);
    light.resize(dialog.clientWidth,dialog.clientHeight,bounds,scene.dpr);
    scene.ridge=paintSky(sky,scene.skyW,scene.skyH,Math.min(scene.dpr,1.35));
    aurora.resize(scene.skyW,scene.skyH,scene.ridge);
    render();
  }
  function reset() {
    voyage.reset();
    picker.hide();picker.forget();
    keepsakes.reset();freePitch=.035;completed=false;
    postcard.reset();
    time=0; wishTime=wishDuration; velocity=0; pitchTarget=.035; auto=1; drag=null; hoverTarget=0;
    Object.assign(scene,{yaw:.36,pitch:.035,clock:0,view:0,hover:0,ripple:1,mx:8,my:8,tx:8,ty:8});
    $('.sl-wave').classList.remove('sl-pulse');
    change('gift_idle');
  }
  function start() {
    if(state!=='gift_idle') return;
    time=0; change('gift_opening');
    sound.play('opening',motionQuery.matches);
    $('[data-action=skip]').focus({preventScroll:true});
    wake();
  }
  function startWish(tone,offer,origin) {
    if(state!=='interactive' || wishTime!==wishDuration || immersive || scene.view) return;
    sound.unlock();
    sound.play('wish',motionQuery.matches,light.startWish(scene));
    keepsakes.start(tone,origin);
    completed=false;
    postcard.dissolve();
    dialog.focus({preventScroll:true});
    wishTime=0;hint.textContent=c.wishing;
    picker.forget();
    if(offer) picker.show(false);
    syncLetter();
    drag=null;hoverTarget=0;
    wake();
  }
  function close() {
    if(state==='closed'||state==='closing') return;
    change('closing'); cancelAnimationFrame(frame); clearTimeout(hideTimer); observer.disconnect(); signalController.abort();
    picker.hide();picker.forget();keepsakes.reset();
    collection.dispose();sound.close(); tree.dispose(); dialog.close(); dialog.remove(); change('closed');
    document.documentElement.style.overflow=priorOverflow;
    window.scrollTo({...scroll,behavior:'instant'}); entry.focus({preventScroll:true});
  }
  function directWish(s,t,dt) {
    // Preserve the user's viewing angle and return to it after the overhead shot.
    const open=easeBetween(t,lastArrival,overhead)*(1-easeBetween(t,wishBurst+(s.motion?.38:.13),homecoming));
    s.crystal=s.motion?open:Number(open>.5);
    const turn=Math.PI/3;
    const alignment=Math.round(s.yaw/turn)*turn-s.yaw;
    s.viewYaw=s.yaw+s.crystal*(alignment+s.motion*.12*Math.sin((t-overhead-.9)*.74));
    s.pitch=freePitch+(-Math.PI/2-freePitch)*s.crystal;
    s.crownY=crownHeight*(1-s.crystal*s.crystal);
    const span=s.motion?Math.min(s.skyW*1.01,s.skyH*.725):Math.min(s.w*1.01,s.h*.91);
    s.unit=s.treeUnit+(span-s.treeUnit)*s.crystal;
    s.centerY=.085*s.growth*(1-s.crystal);
    s.energy=-.22+1.51*easeBetween(t,overhead-.08,overhead+1.33);
    s.breakup=s.motion*easeBetween(t,wishBurst,wishBurst+.294)*(1-easeBetween(t,wishBurst+.294,homecoming));
    // Leave room for the near side of the skirt as it fans towards the viewer.
    s.unit*=1-.07*s.breakup*easeBetween(t,wishBurst+.24,wishBurst+.83)-.12*Math.sin(s.crystal*Math.PI);
    const pass=s.clock%20;
    s.lead=s.motion?(pass%10-.7)/5.8:-1;
    s.twin=s.motion && pass>10?(pass-12.14)/4.48:-1;
    const shade=easeBetween(t,lastArrival-.68,overhead-.24)*(1-easeBetween(t,wishBurst,wishBurst+.95));
    s.night=Math.max(shade,s.night);
    const tide=s.motion*(.036*Math.sin(s.clock*.21)+.027*Math.cos(s.clock*.117));
    const afterglow=.66+tide;
    const ambient=(keepsakes.count?afterglow:.24+tide)+(keepsakes.count?.09:.22)*easeBetween(s.view,0,1);
    const dawn=easeBetween(time,score.starfall,score.calm+.85);
    const lit=dawn*(.63+(ambient-.63)*easeBetween(time,score.pan,score.end));
    const pulse=easeBetween(t,wishBurst+.12,wishBurst+1.45);
    s.aurora=t===wishDuration?lit:lit*(1-shade)*(1-pulse)+pulse*(1-(1-afterglow)*easeBetween(t,landing-.3,wishDuration));
    ice.pose(s,t-wishBurst,dt,span);
    let wave=easeBetween(t,wishBurst+.033,wishBurst+.83);
    if(s.encore && s.motion) {
      const age=s.encore.age;
      wave=easeBetween(age,encoreScore.burst+.10,encoreScore.burst+1.22);
      s.aurora+=(1-lit)*wave*(1-easeBetween(age,encoreScore.rain,encoreScore.settle));
    }
    aurora.draw(s,s.motion && wave<1?wave:0);
  }
  const snowfall=Array.from(dialog.querySelectorAll('.sl-snow,.sl-crystals svg'));
  const crystals=$('.sl-crystals');
  let snowDirection=1;
  function directOpening(s,t) {
    const age=t-score.release,nova=t-score.nova;
    const impulse=nova>=0?nova:age;
    const impact=s.motion*(compact?.4:1)*(nova>=0?.68:1);
    if(impulse>=0 && impulse<.74 && impact) {
      const shake=impact*3.4*(1-easeBetween(impulse,0,.16));
      s.kickX=shake*Math.sin(impulse*123);
      s.kickY=shake*Math.sin(impulse*97+.45);
      s.unit*=1-.055*impact*easeBetween(impulse,0,.09)*(1-easeBetween(impulse,.09,.74));
    }
    const disk=1-easeBetween(t,score.spiral,7.07);
    const launch=easeBetween(t,4.73,5.18)*(1-easeBetween(t,5.18,6.48))*s.motion;
    s.lift=easeBetween(t,5.08,5.95);
    s.unit*=1-.062*launch;
    const radius=Math.min(s.skyW*(compact?.46:.42)/s.treeUnit,.94);
    const expand=s.motion?1-(1-clamp(age/.80))**3.7:easeBetween(age,0,1.15);
    s.diskRadius=radius*expand*(1-.30*launch);
    s.spin=((t-4.4)*1.16+1.17*easeBetween(t,4.48,5.49))*s.motion;
    s.pitch=(-.45-.51*clamp(1-radius/.91))*disk+freePitch*(1-disk);
    s.roll=.225*disk;
    s.viewYaw-=.92*(1-easeBetween(t,score.spiral,score.apex))*s.motion;
    const y=(-.18+.155*easeBetween(age,0,.83))*s.h/s.unit;
    s.centerY=y*disk+.085*(1-disk);
    s.lead=s.twin=-1;
    if(t>=score.hush-.9 && t<score.nova && s.motion) {
      const rise=easeBetween(t,score.hush-.9,score.nova);
      s.lead=rise;s.twin=easeBetween(t,score.hush-.5,score.nova);
      s.unit*=1+.028*Math.sin(rise*Math.PI);
    }
    if(t>=score.valley && s.motion) {
      const beat=t-score.finale;
      // Two fast glints run up the coil. Ease the camera back to leave room
      // for the two large crowns, then settle into the interactive view.
      if(beat<.14) {
        s.lead=((t-score.valley)/.62)**1.65;
        s.twin=clamp((t-score.valley-.16)/.53)**1.60;
      }
      const wide=easeBetween(beat,0,.49)*(1-easeBetween(t,score.starfall,score.calm+.45));
      s.unit*=1-(compact?.19:.125)*wide-.033*s.squeeze;
    }
  }
  function render(dt=0) {
    let s=scene,reduced=motionQuery.matches;
    s.motion=reduced?0:1;
    s.growth=.93*easeBetween(time,5.19,6.66)+.07*easeBetween(time,6.66,score.apex);
    s.front=time-score.gather;
    s.cascade=1.06-1.12*easeBetween(time,score.cascade,score.valley);
    const hush=easeBetween(time,score.hush,10.16);
    s.blackout=(reduced?.48:.94)*hush*(1-easeBetween(time,score.valley,score.valley+.40));
    const unseal=easeBetween(time,0,.91)*(1-easeBetween(time,6.32,9.45));
    const collapse=easeBetween(time,1.84,2.30)*(1-easeBetween(time,score.release,2.69))*s.motion;
    const finale=time-score.finale;
    s.squeeze=easeBetween(time,score.valley,score.finale-.04)*(1-easeBetween(finale,0,.18))*s.motion;
    s.away=easeBetween(finale,0,.095)*(1-easeBetween(finale,1.42,3.48))*s.motion;
    const twilight=.84*easeBetween(time,score.valley,score.finale-.05)*(1-easeBetween(time,score.finale,score.finale+.51))
      +.44*easeBetween(finale,.10,.75)*(1-easeBetween(time,score.starfall,score.end));
    s.night=(.66*unseal+.34*collapse+hush*(1-easeBetween(time,score.nova,score.valley))+twilight)*s.motion;
    night.style.backgroundColor=collapse?'rgba(0,3,13,'+collapse*.82+')':'';
    snowfall[0].style.opacity=crystals.style.opacity=collapse?'0':'';
    const phase=wishPhase(wishTime);
    if(dialog.dataset.wish!==phase) {
      dialog.dataset.wish=phase;
      if(phase==='crystal') hint.textContent=c.bloom;
      if(phase==='radiating') hint.textContent=c.light;
      if(phase==='afterglow') hint.textContent=c.sent;
    }
    if(picker.passing && wishTime>=lastArrival-.65) {
      picker.fade(easeBetween(wishTime,lastArrival-.65,lastArrival-.24));
    }
    keepsakes.update(s,wishTime);
    if(s.encore) {
      const {pull,focus,age}=s.encore;
      s.night=Math.max(s.night,.94*pull,.39*focus*(1-easeBetween(age,3.35,5.1)));
      s.squeeze+=.24*pull;
    }
    const playing=Boolean(s.encore && !reduced);
    if(playing!==dialog.classList.contains('sl-encore')) {
      dialog.classList.toggle('sl-encore',playing);
      syncLetter();
    }
    if(!voyage.flying) sound.follow(state==='interactive'?wishTime:time,reduced,playing?s.encore.age:null);
    if(wishTime>=landing && wishTime<wishDuration && !completed) {
      picker.remember(keepsakes.latest,true);
      completed=true;postcard.message(true);
    }
    directWish(s,wishTime,dt);
    const risingContrast=easeBetween(wishTime,0,.38)*(1-easeBetween(wishTime,lastArrival-.65,lastArrival));
    s.stored ??= new Float32Array(4);
    s.influx=light.sampleCharge(wishTime,s.stored);
    s.dimming=Math.min(.60,.36*risingContrast+s.stored[0]*.48);
    s.weave=clamp((time-score.ignition)/.62);
    const tuck=s.stored[0]*(1-easeBetween(wishTime,wishBurst-.65,wishBurst-.32));
    const bloom=easeBetween(wishTime,wishBurst,wishBurst+.25)*(1-easeBetween(wishTime,wishBurst+.25,wishBurst+.92));
    const nova=easeBetween(time,score.nova-.04,score.nova+.13)*(1-easeBetween(time,score.nova+.13,score.nova+.65));
    s.starFlex=(bloom*.24-tuck*.095)*(reduced?.2:1)+nova*s.motion*(compact?.25:.42);
    const landingLight=easeBetween(time,score.valley-.27,score.valley+.03)*(1-easeBetween(time,score.valley+.03,score.finale));
    s.flash=landingLight*(reduced?.15:.52)+s.squeeze*(compact?.76:.98)+.32*s.away;
    if(s.encore) {
      s.flash+=s.encore.flash*.32;
      s.starFlex+=s.encore.pull*.24+s.encore.flash*.61;
    }
    s.opening=time;
    s.scattering=(1-easeBetween(time,score.release+.09,score.release+1.09))*s.motion;
    // The box recedes independently of the rising pendant and disk.
    const travel=easeBetween(time,score.release,3.24);
    const cover=Math.min(s.w*.72,s.h*.57,388);
    s.giftSize=cover*(1-travel)+s.unit*.16*travel;
    s.giftY=s.h*(.043+.355*travel);
    s.roll=s.diskRadius=s.spin=s.kickX=s.kickY=0;
    if(time<score.end) directOpening(s,time);
    eruption.pose(s,finale,dt);
    s=voyage.frame(s,dt);
    postcard.compose(s,wishTime);
    voyage.prepare(s,state==='interactive' && wishTime===wishDuration && scene.view===Number(immersive));
    night.style.opacity=String(s.night);
    const reverse=!reduced && time>=score.gather && time<score.hush;
    const still=time>=score.valley && time<score.finale;
    const direction=reverse?-2.2:!reduced && still?0:
      !reduced && time>=score.hush && time<score.cascade?.24:1;
    if(direction!==snowDirection) {
      for(const flake of snowfall) for(const effect of flake.getAnimations()) {
        if(effect.animationName!=='sl-drift' && effect.animationName!=='sl-snowfall') continue;
        // A gift opened immediately may have less than one reverse pass
        // of playback time. Move a whole cycle ahead without a visible jump.
        if(direction<0 && effect.currentTime<8000) effect.currentTime+=effect.effect.getTiming().duration;
        effect.updatePlaybackRate(direction);
      }
      snowDirection=direction;
    }
    tree.draw(voyage.lens(s));
    if(!voyage.inside) light.draw(s,wishTime);
    eruption.draw(s,finale);
    ice.draw(s,wishTime-wishBurst);
    drawNova(s,dt);
    voyage.draw(s);
    poseGift(time);
    gift.style.width=s.giftSize+'px';
    gift.style.top=(s.h*.5+s.giftY)+'px';
    gift.style.opacity=String((1-.88*easeBetween(time,2,2.32)*s.motion)*(1-easeBetween(time,2.50,2.81)));
    orbit.style.opacity=String(1-easeBetween(time,.3,1.52));
  }
  function tick(now) {
    frame=0;
    const elapsed=previous===null?0:(now-previous)/1000;
    // After a long rest, draw fewer frames without slowing the scene clock.
    const resting=!voyage.active && state==='interactive' && wishTime===wishDuration && !drag && now-lastInput>20000;
    if(resting && previous!==null && elapsed<.032) {wake();return;}
    const dt=Math.min(elapsed,.1);
    previous=now;
    if(!motionQuery.matches) scene.clock+=dt;
    if(replayPending) { replayPending=false; start(); }
    if(state!=='gift_idle' && state!=='interactive') {
      time=Math.min(score.end,time+dt*(motionQuery.matches?8:1));
      if(motionQuery.matches && time>=score.valley+.40 && time<score.blessing) time=score.blessing;
      for(let i=stages.length-1;i>=0;i--) if(time>=stages[i][0]) {change(stages[i][1]);break;}
    }
    if(state==='interactive') {
      if(scene.view!==Number(immersive)) {
        scene.view=motionQuery.matches?Number(immersive):clamp(scene.view+(immersive?1:-1)*dt/1.65);
        if(!scene.view) syncLetter();
      }
      if(wishTime<wishDuration) {
        wishTime=Math.min(wishDuration,wishTime+dt*(motionQuery.matches?1.8:1));
        if(wishTime===wishDuration) {
          sound.play('room');
          syncLetter();
          if(document.activeElement===dialog || document.activeElement===document.body) wishButton.focus({preventScroll:true});
        }
      }
      scene.ripple=clamp(scene.ripple+dt*1.28);
      scene.hover+=(hoverTarget-scene.hover)*(1-Math.exp(-7*dt));
      if(!voyage.flying && !drag && (wishTime<lastArrival || wishTime>=homecoming)) {
        scene.yaw+=velocity*dt; velocity*=Math.exp(-4.8*dt);
        auto+=(1-auto)*(1-Math.exp(-dt*.8));
        const drift=1-.77*easeBetween(wishTime,0,.52)*(1-easeBetween(wishTime,wishBurst,wishBurst+1));
        if(!motionQuery.matches) scene.yaw+=dt*.075*auto*drift;
      }
      freePitch+=(pitchTarget-freePitch)*(1-Math.exp(-8*dt));
    }
    if(!resting && elapsed>.043 && elapsed<.25) slow++; else slow=Math.max(0,slow-1);
    if(!voyage.flying && slow>=18) { tree.lowerQuality(); slow=0; }
    render(dt);
    const animating=state!=='interactive' && state!=='gift_idle';
    if(!motionQuery.matches || animating || voyage.active || replayPending || wishTime<wishDuration || Math.abs(freePitch-pitchTarget)>.001) wake();
    else previous=null;
  }
  function wake() {
    if(!frame && !collection.open && !document.hidden && state!=='closed' && state!=='closing') frame=requestAnimationFrame(tick);
  }
  function visibility() {
    if(!voyage.flying) voyage.reset();
    drag=null;
    cancelAnimationFrame(frame); frame=0; previous=null;
    dialog.classList.toggle('sl-paused',document.hidden);
    sound.visibility();
    wake();
  }

  // Successive native dialog cancels can become non-cancelable. Handle
  // keyboard dismissal before the browser closes the entire scene.
  dialog.addEventListener('keydown',e=>{
    if(e.key!=='Escape' || e.isComposing || e.defaultPrevented) return;
    e.preventDefault();
    if(e.repeat) return;
    if(voyage.flying){voyage.skip();wake();return;}
    if(picker.passing) picker.hide();
    else if(immersive) toggleView();
    else close();
  },opts);
  dialog.addEventListener('cancel',e=>{
    e.preventDefault();
    if(voyage.flying){voyage.skip();wake();return;}
    if(immersive && e.cancelable) toggleView();
    else close();
  },opts);
  for(const event of ['pointerdown','pointermove','keydown']) dialog.addEventListener(event,activity,opts);
  dialog.addEventListener('click',e=>{
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(action==='immerse') {toggleView();return;}
    if(action==='close') close();
    if(action==='sound') sound.toggle();
    if(['open','unwrap','skip','revisit','replay'].includes(action)) sound.unlock();
    if(action==='open'||action==='unwrap') start();
    if(action==='skip'||action==='revisit') {
      sound.cut();time=score.end;change('interactive');render();wishButton.focus({preventScroll:true});wake();
    }
    if(action==='replay') {reset();render();void gift.offsetWidth;replayPending=true;wake();}
    if(action==='next' && state==='interactive' && wishTime===wishDuration && postcard.next(scene)) {
      completed=false;
      sound.chime();
      wake();
    }
    if(action==='pick' && state==='interactive' && wishTime===wishDuration) picker.show(true);
    if(action==='wish') startWish(null,true);
  },opts);
  function pointer(e) {
    scene.mx=(e.clientX-scene.stageX)/scene.unit;
    scene.my=(scene.stageY-e.clientY)/scene.unit;
  }
  stage.addEventListener('pointerdown',e=>{
    if(state!=='interactive'||!e.isPrimary||e.button!==0||wishTime<wishDuration||e.target.closest('.sl-kept')) return;
    pointer(e); stage.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dist:0,last:e.timeStamp};
    velocity=0;auto=0;
    if(voyage.contains(e.target)) {drag.north=true;voyage.begin(e.pointerId);}
  },opts);
  stage.addEventListener('pointermove',e=>{
    if(voyage.flying||state!=='interactive'||!e.isPrimary||wishTime<wishDuration) return;
    pointer(e); hoverTarget=motionQuery.matches||e.target.closest('.sl-kept')?0:1;
    if(!drag) return;
    if(drag.north){
      if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<12)return;
      voyage.cancel();drag.north=false;
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const angle=dx*3/scene.unit;
    scene.yaw+=angle;pitchTarget=clamp(pitchTarget+dy*1.1/scene.unit,-.26,.26);
    velocity=motionQuery.matches?0:clamp(angle/Math.max(.012,(e.timeStamp-drag.last)/1000),-3,3);
    wake();
    drag.dist=Math.max(drag.dist,Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY));
    drag.x=e.clientX;drag.y=e.clientY;drag.last=e.timeStamp;
  },opts);
  stage.addEventListener('pointerleave',()=>{hoverTarget=0;},opts);
  stage.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary) return;
    if(drag.north){
      voyage.releaseKey(e.pointerId);drag=null;hoverTarget=0;return;
    }
    if(drag.dist<6) {
      pointer(e);scene.tx=scene.mx;scene.ty=scene.my;scene.ripple=motionQuery.matches?1:0;
      sound.ripple(scene.tx,scene.ty);
      const wave=$('.sl-wave');wave.style.left=e.clientX+'px';wave.style.top=(e.clientY-stage.getBoundingClientRect().top)+'px';
      wave.classList.remove('sl-pulse');void wave.offsetWidth;wave.classList.add('sl-pulse');
    }
    if(e.timeStamp-drag.last>100) velocity=0;
    drag=null;hoverTarget=0;
  },opts);
  stage.addEventListener('lostpointercapture',()=>{drag=null;},opts);
  document.addEventListener('visibilitychange',visibility,opts);
  motionQuery.addEventListener('change',()=>{ if(motionQuery.matches) {velocity=0;scene.hover=0;hoverTarget=0;} wake(); },opts);
  window.addEventListener('pagehide',close,opts);
  const observer=new ResizeObserver(resize);
  reset();resize();observer.observe(stage);visibility();
  gift.focus({preventScroll:true});
}
