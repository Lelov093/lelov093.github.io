// Uncoloured wishes always use champagne gold, independent of picker order.
export const hopeLight={id:'gold',light:'#ffda82',shade:'#cc7122',
  zh:['希望','香槟金','愿明天有件好事，刚好落在你身上。'],
  en:['Hope','Champagne','May tomorrow bring a little good news.']};

export const lights=[
  {id:'rose',light:'#ff9dbd',shade:'#e34073',
    zh:['爱意','蔷薇粉','愿你喜欢的人，恰好也喜欢你。'],
    en:['Love','Rose','May the love you give find its way back.']},
  {id:'blue',light:'#86dfff',shade:'#2779eb',
    zh:['平安','月光蓝','愿你走过的每一条路，都有灯等你。'],
    en:['Peace','Moonlight','May a light be waiting on your way home.']},
  hopeLight,
  {id:'mint',light:'#73f5d4',shade:'#138b73',
    zh:['勇气','极光绿','愿你有勇气，推开向往已久的那扇门。'],
    en:['Courage','Aurora','May you knock on the door of your dreams.']},
  {id:'lilac',light:'#d0afff',shade:'#9144e8',
    zh:['思念','丁香紫','愿你想念的人，也正抬头看星星。'],
    en:['Longing','Lilac','May the one you miss see these stars, too.']}
];

export const lightFor=star=>lights.find(tone=>tone.id===star?.[4])??hopeLight;

export function starName(star,lang) {
  const [meaning,color]=lightFor(star)[lang];
  return color+' · '+meaning;
}

// The same five stars can wait indefinitely before a wish or float past
// during the opening seconds of a one-tap wish. Neither path writes storage.
export function createWishPicker(scene,choose) {
  const lang=scene.lang,zh=lang==='zh';
  const title=zh?'选一颗星，许一个愿':'Choose a star for your wish';
  const invitation=zh?'轻触一颗星，或让星树为你挑选':'Tap a star or let the tree choose';
  const picker=document.createElement('dialog');
  picker.className='sl-choices';
  picker.setAttribute('aria-labelledby','sl-choice-title');
  picker.innerHTML=`<div class="sl-arc">
    <button type="button" class="sl-unpick" aria-label="${zh?'返回祝福':'Back to greeting'}">×</button>
    <h3 id="sl-choice-title"></h3>
    <div class="sl-tones">
      <svg class="sl-string" viewBox="0 0 500 64" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 57 Q250 -43 500 57" stroke="currentColor" stroke-width=".7" fill="none"/>
      </svg>
      ${lights.map(({id,light,shade,[lang]:[meaning,color,verse]},i)=>
        `<button type="button" data-tone="${id}" style="--tint:${light};--shade:${shade};--step:${i};--drop:${(i-2)**2}"
          aria-label="${color} · ${meaning}" aria-description="${verse}">
          <svg viewBox="-32 -32 64 64" aria-hidden="true">
            <path fill="var(--shade)" stroke="currentColor" d="M0-28 6-6 22 0 6 6 0 28-6 6-22 0-6-6Z"/>
            <path fill="currentColor" d="M0-28 0 0 6-6ZM22 0 0 0 6 6ZM0 28 0 0-6 6ZM-22 0 0 0-6-6Z"/>
            <path fill="#fffdf4" d="M0-16 3-3 13 0 3 3 0 16-3 3-13 0-3-3Z"/>
            <path fill="currentColor" d="M17-23 18-19 22-18 18-17 17-13 16-17 12-18 16-19Z"/>
          </svg>
          <span>${meaning}</span>
        </button>`).join('')}
    </div>
    <p class="sl-meaning"></p>
    <button type="button" class="sl-surprise">${zh?'交给星树挑选':'Let the tree choose'} <span aria-hidden="true">✧</span></button>
  </div>`;
  const memory=document.createElement('div');
  memory.className='sl-memory';memory.hidden=true;memory.setAttribute('role','status');
  memory.innerHTML='<strong></strong><span></span>';
  scene.append(picker,memory);
  const meaning=picker.querySelector('.sl-meaning');
  let manual=false,clearTimer;
  function forget() {
    clearTimeout(clearTimer);
    memory.hidden=true;
  }
  function remember(star,landed) {
    forget();
    const tone=lightFor(star);
    memory.style.setProperty('--tint',tone.light);
    memory.classList.toggle('sl-landed',landed);
    const date=star[5] && !landed?star[5]+'　':'';
    memory.querySelector('strong').textContent=date+'✦  '+starName(star,lang);
    memory.querySelector('span').textContent=landed?tone[lang][2]:'';
    memory.hidden=false;
    for(const animation of memory.getAnimations()) animation.currentTime=0;
    clearTimer=setTimeout(forget,landed?2850:3200);
  }
  function hide() {
    if(picker.open) picker.close();
    scene.classList.remove('sl-choosing');
  }
  function show(wait) {
    forget();
    manual=wait;
    picker.style.opacity='';
    picker.classList.toggle('sl-wait',wait);
    picker.querySelector('h3').textContent=wait?title:invitation;
    meaning.style.color='';
    meaning.textContent=zh?'把心愿默念一遍，再轻触星光。':'Hold a wish in your heart, then touch a star.';
    scene.classList.add('sl-choosing');
    if(wait) picker.showModal();
    else picker.open=true;
  }
  function describe(event) {
    const button=event.target.closest('[data-tone]');
    if(!manual || !button) return;
    const tone=lights.find(t=>t.id===button.dataset.tone);
    meaning.style.color=tone.light;
    meaning.textContent=tone[lang][1]+' · '+tone[lang][2];
  }
  picker.addEventListener('pointerover',describe);
  picker.addEventListener('focusin',describe);
  picker.addEventListener('click',event=>{
    event.stopPropagation();
    const button=event.target.closest('button');
    if(event.target===picker || button?.classList.contains('sl-unpick')) {hide();return;}
    if(!button) return;
    const box=button.querySelector('svg')?.getBoundingClientRect();
    const origin=box && {x:(box.left+box.width/2)/scene.clientWidth,y:(box.top+box.height/2)/scene.clientHeight};
    hide();
    choose(button.dataset.tone,manual,origin);
  });
  function dismiss(event) {
    event.preventDefault();event.stopPropagation();
    hide();
  }
  picker.addEventListener('cancel',dismiss);
  picker.addEventListener('keydown',e=>{if(e.key==='Escape') dismiss(e);});
  function fade(amount) {
    if(amount>=1) hide();
    else picker.style.opacity=String(1-amount);
  }
  return {show,hide,remember,forget,fade,get passing(){return picker.open && !manual;}};
}
