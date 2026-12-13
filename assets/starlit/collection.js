import { lights } from './wish-colors.js';
import { cardGreetings } from './greetings.js';

const key='starlit.encore.v1';
let unlocked;
function remembered() {
  if(unlocked) return unlocked;
  try {
    const ids=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(ids) && ids.length===3) {
      const colors=ids.map(id=>lights.find(light=>light.id===id));
      if(colors.every(Boolean)) return colors;
    }
  } catch { /* Without storage the palette lasts until reload. */ }
}
function unlock(colors) {
  unlocked=colors;
  try {localStorage.setItem(key,JSON.stringify(colors.map(tone=>tone.id)));} catch { /* Session only. */ }
}

function markup(zh,burst,wishDate) {
  const choices=(name,list)=>list.map(([value,text],i)=>
    `<button type="button" data-${name}="${value}" aria-pressed="${!i}">${text}</button>`).join('');
  const formats=[['card',zh?'明信片':'Postcard'],['desktop',zh?'桌面壁纸':'Desktop'],['phone',zh?'手机壁纸':'Phone']];
  const enlarge=zh?'放大预览':'Enlarge preview';
  return `<div class="sl-proof">
      <button type="button" class="sl-print-frame" aria-label="${enlarge}" aria-haspopup="dialog" data-zoom disabled>
        <canvas aria-hidden="true"></canvas><img hidden alt="${zh?'收藏图片预览':'Image preview'}">
      </button>
      <div class="sl-print-meta"><span role="status">${zh?'正在绘制星空…':'Painting the sky…'}</span>
        <button type="button" data-zoom hidden>${enlarge}</button>
      </div>
    </div>
    <dialog class="sl-enlarged" aria-label="${enlarge}">
      <img alt="${zh?'高清图片预览':'Full image preview'}">
      <button type="button" data-dismiss aria-label="${zh?'返回编辑':'Back to editor'}">×</button>
    </dialog>
    <div class="sl-print-tools">
      <div class="sl-print-top">
        <h2 id="sl-print-name">${zh?'收藏这一刻':'Save this moment'}</h2>
        <button type="button" data-dismiss aria-label="${zh?'关闭':'Close'}" autofocus>×</button>
      </div>
      <div class="sl-formats" role="group" aria-label="${zh?'画幅':'Format'}">${choices('format',formats)}</div>
      ${burst?`<div class="sl-views" role="group" aria-label="${zh?'场景':'Scene'}">
        ${choices('view',[['tree',zh?'当前星树':'My tree'],['burst',zh?'万星绽放':'Starburst']])}</div>`:''}
      <label class="sl-show-copy" hidden><input type="checkbox" name="copy">${zh?'在壁纸上添加祝福':'Add a greeting to the wallpaper'}</label>
      <div class="sl-writing">
        <div class="sl-field-title">
          <label for="sl-greeting">${zh?'祝福语':'Greeting'}</label>
          <button type="button" data-original hidden>${zh?'还原':'Reset'}</button>
          <button type="button" data-another>✧ ${zh?'换一句':'Another'}</button>
        </div>
        <textarea id="sl-greeting" rows="2" maxlength="${zh?64:120}" placeholder="${zh?'写下你想说的话':'Write a message'}"></textarea>
        <div class="sl-names">
          <label>${zh?'收件人':'To'}<input name="recipient" maxlength="24" placeholder="${zh?'选填':'Optional'}" autocomplete="off"></label>
          <label>${zh?'落款':'From'}<input name="signature" maxlength="24" placeholder="${zh?'选填':'Optional'}" autocomplete="off"></label>
        </div>
        <label class="sl-print-date"><input type="checkbox" name="date" ${wishDate?'checked':''}>
          ${wishDate?(zh?'许愿日期':'Wish date'):(zh?'收藏日期':'Today')}<span></span>
        </label>
      </div>
      <div class="sl-print-foot">
        <a class="sl-btn sl-primary" data-save aria-disabled="true">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>
          <span>${zh?'保存图片':'Save image'}</span>
        </a>
        <small>${zh?'图片仅在本机生成':'Created on this device'}</small>
      </div>
    </div>`;
}

export function createCollection(dialog,capture,resume) {
  const zh=dialog.lang==='zh',trigger=dialog.querySelector('.sl-collect');
  let sheet=null;
  trigger.addEventListener('click',()=>{
    if(sheet || trigger.closest('[inert]')) return;
    const snapshot=capture();
    snapshot.colors=remembered();
    const panel=document.createElement('dialog');
    panel.className='sl-prints';panel.setAttribute('aria-labelledby','sl-print-name');
    const wishDate=snapshot.stars.at(-1)?.[5];
    const now=new Date();
    const date=wishDate || [now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
    panel.innerHTML=markup(zh,snapshot.colors,wishDate);
    dialog.append(panel);
    const find=selector=>panel.querySelector(selector);
    const canvas=find('canvas'),preview=find('.sl-print-frame img'),meta=find('.sl-print-meta span'),save=find('[data-save]');
    const zoom=find('.sl-enlarged'),zoomLink=find('.sl-print-meta button'),frame=find('.sl-print-frame');
    const show=find('[name=copy]'),message=find('textarea'),original=find('[data-original]');
    const greetings=cardGreetings(dialog.lang,snapshot.sent);
    let format='card',burst=false,version=0,timer=0,url,scene,paint;
    find('.sl-print-date span').textContent=date;
    message.value=snapshot.text;

    function dispose() {
      clearTimeout(timer);
      version++;
      if(zoom.open) zoom.close();
      if(url) URL.revokeObjectURL(url);
      scene?.dispose();canvas.width=canvas.height=0;
      panel.remove();sheet=null;
    }
    function dismiss() {
      if(!panel.isConnected) return;
      if(zoom.open) {zoom.close();return;}
      panel.close();dispose();trigger.focus({preventScroll:true});resume();
    }
    function fail() {
      meta.textContent=zh?'图片生成失败，请关闭后重试。':'Could not render the image. Please reopen the preview.';
    }
    function render(delay=0) {
      original.hidden=message.value===snapshot.text;
      const card=format==='card',showText=card || show.checked;
      find('.sl-show-copy').hidden=card;
      find('.sl-writing').hidden=!showText;
      if(!scene) return;
      const token=++version;
      clearTimeout(timer);
      save.removeAttribute('href');save.setAttribute('aria-disabled','true');
      preview.hidden=frame.disabled=zoomLink.hidden=true;
      const text=message.value.trim();
      try {
        const background=scene.draw(format,showText,burst);
        const fits=paint(canvas,background,{
          zh,sent:snapshot.sent,showText,card,text,
          date:find('[name=date]').checked?date:'',
          recipient:find('[name=recipient]').value.trim(),signature:find('[name=signature]').value.trim()
        });
        if(!fits || (showText && !text)) {
          meta.textContent=!fits?(zh?'文字太长了，请减少字数或换行。':'Shorten the greeting or use fewer lines.') :
            (zh?'请写一段祝福，或点「换一句」。':'Write a greeting or choose another.');
          return;
        }
        meta.textContent=canvas.width+' × '+canvas.height+'  ·  PNG';
        timer=setTimeout(()=>canvas.toBlob(blob=>{
          if(version!==token) return;
          if(!blob) {fail();return;}
          if(url) URL.revokeObjectURL(url);
          url=URL.createObjectURL(blob);
          preview.src=url;preview.hidden=frame.disabled=zoomLink.hidden=false;
          save.download='starlit-'+format+(burst?'-starburst':'')+'.png';
          save.href=url;save.removeAttribute('aria-disabled');
        },'image/png'),delay);
      } catch { fail(); }
    }
    panel.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();dismiss();});
    zoom.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();zoom.close();});
    panel.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape' && !e.isComposing) {e.preventDefault();if(!e.repeat) dismiss();}
    });
    panel.addEventListener('input',e=>render(e.target.type==='checkbox'?0:185));
    panel.addEventListener('click',e=>{
      e.stopPropagation();
      if(zoom.open) {zoom.close();return;}
      const button=e.target.closest('button');
      if(!button) return;
      const action=button.dataset;
      if('zoom' in action) {
        zoom.querySelector('img').src=url;
        zoom.showModal();return;
      }
      if('dismiss' in action) {dismiss();return;}
      if('format' in action || 'view' in action) {
        for(const other of button.parentElement.children) other.setAttribute('aria-pressed',String(button===other));
        if(action.format) format=action.format;
        else burst=action.view==='burst';
      }
      if('original' in action) message.value=snapshot.text;
      if('another' in action) {
        const pool=greetings.filter(line=>line!==message.value);
        message.value=pool[Math.floor(Math.random()*pool.length)];
      }
      render();
    });
    sheet={dispose};panel.showModal();
    Promise.all([import('./print-scene.js'),import('./print-text.js')]).then(async ([art,type])=>{
      const alps=await art.preparePrint();
      if(!panel.isConnected) return;
      scene=art.createPrintScene(snapshot,alps);paint=type.printCard;
      render();
    }).catch(fail);
  });
  return {unlock,get open(){return Boolean(sheet);},dispose(){sheet?.dispose();}};
}
