import { lightFor, starName } from './wish-colors.js';

// Use a separate native dialog for focus trapping and Escape. Only an explicit
// click on a removal control edits storage. Ringing a star never deletes it.
export function starManager(scene,stars,trigger,refresh) {
  const zh=scene.lang==='zh';
  const words=zh?{
    title:'愿望星辰',star:'愿望星',done:'完成',listen:'点亮并试听',remove:'移除',
    all:'清空全部',undo:'撤销',cancel:'取消',confirm:'确认清空',empty:'树上暂时没有愿望星。',
    note:'星星保存在此浏览器中。许下新愿望或离开场景前，可以撤销移除。',
    ask:n=>'清空这 '+n+' 颗愿望星？',gone:'已移除愿望星',cleared:'已清空愿望星',restored:'已恢复愿望星',
    local:'浏览器无法保存更改。本次打开期间仍可管理星星。'
  }:{
    title:'Wish stars',star:'Wish star',done:'Done',listen:'Light up and play',remove:'Remove',
    all:'Clear all',undo:'Undo',cancel:'Cancel',confirm:'Clear stars',empty:'No wish stars on the tree yet.',
    note:'Stars stay in this browser. Undo removals before making another wish or leaving the scene.',
    ask:n=>'Remove all '+n+' wish stars?',gone:'Star removed',cleared:'Stars cleared',restored:'Stars restored',
    local:'Changes are available for this visit only. Browser storage is unavailable.'
  };
  const panel=document.createElement('dialog');
  panel.className='sl-books';panel.setAttribute('aria-labelledby','sl-book-title');
  panel.innerHTML=`<h2 id="sl-book-title">${words.title}</h2>
    <p class="sl-local"></p><div class="sl-list"></div><p class="sl-report" role="status"></p>
    <div class="sl-shelf">
      <button type="button" data-edit="all">${words.all}</button>
      <button type="button" data-edit="undo">${words.undo}</button>
      <button type="button" data-edit="done" autofocus>${words.done}</button>
    </div>`;
  scene.append(panel);
  const list=panel.querySelector('.sl-list'),report=panel.querySelector('.sl-report');
  const ctrl=name=>panel.querySelector('[data-edit="'+name+'"]');
  let asking=false;
  function show(message='') {
    panel.querySelector('.sl-local').textContent=stars.persistent?words.note:words.local;
    report.style.color='';
    list.replaceChildren();
    if(asking) list.textContent=words.ask(stars.count);
    else if(!stars.count) list.textContent=words.empty;
    else for(let i=0;i<stars.count;i++) {
      const row=document.createElement('div');
      const star=stars.at(i),tone=lightFor(star);
      const name=words.star+' '+String(stars.number(i)).padStart(2,'0');
      const label=starName(star,scene.lang);
      const detail=name+(star[5]?' · '+star[5]:'');
      row.style.setProperty('--tint',tone.light);
      row.innerHTML=`<button type="button" data-listen="${i}" aria-label="${words.listen} · ${label} · ${detail}">
          <span aria-hidden="true" class="sl-chip">✦</span><span>${label}<small>${detail}</small></span></button>
        <button type="button" data-remove="${i}" aria-label="${words.remove} · ${label} · ${name}">${words.remove}</button>`;
      list.append(row);
    }
    ctrl('all').hidden=!stars.count;
    ctrl('all').textContent=asking?words.confirm:words.all;
    ctrl('undo').hidden=asking || !stars.canUndo;
    ctrl('done').textContent=asking?words.cancel:words.done;
    report.textContent=message;
  }
  function sync(ready) {
    trigger.hidden=!ready || !(stars.count || stars.canUndo);
    trigger.querySelector('span').textContent=stars.count||words.undo;
    trigger.title=words.title;
    trigger.setAttribute('aria-label',words.title+' · '+(stars.count||words.undo));
  }
  trigger.addEventListener('click',()=>{asking=false;show();panel.showModal();});
  function dismiss(e) {
    e.preventDefault();e.stopPropagation();
    if(e.repeat) return;
    if(asking) {asking=false;show();ctrl('done').focus();}
    else panel.close();
  }
  panel.addEventListener('cancel',dismiss);
  panel.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !e.isComposing) dismiss(e);
  });
  panel.addEventListener('click',e=>{
    e.stopPropagation();
    const button=e.target.closest('button');
    if(!button) return;
    const {edit,listen,remove}=button.dataset;
    if(listen!==undefined) {
      const i=Number(listen),tone=lightFor(stars.at(i));
      stars.play(i);
      report.style.color=tone.light;
      report.textContent=tone[scene.lang][2];
      return;
    }
    if(edit==='done' && !asking) {panel.close();return;}
    if(edit==='done' || edit==='all' && !asking) {
      asking=!asking;show();ctrl('done').focus();return;
    }
    if(edit==='all' || edit==='undo' || remove!==undefined) {
      stars.edit(edit||Number(remove));asking=false;
      show(edit==='undo'?words.restored:edit==='all'?words.cleared:words.gone);
      refresh();
      ctrl(stars.canUndo?'undo':'done').focus();
    }
  });
  return {sync};
}
