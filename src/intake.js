import '../assets/index-Cz0EaA6h.js';

const el = id => document.getElementById(id);
const ask = document.createElement('button');
ask.type = 'button';
ask.id = 'choose-recording';
ask.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" aria-hidden="true"><path d="M8 32v5c0 2 1 3 3 3h26c2 0 3-1 3-3v-5M24 31V7m-9 9 9-9 9 9"/></svg><strong>Choose video or audio</strong><small>Or drop a recording here</small>`;
ask.onclick = e => {e.stopPropagation();el('file').click()};
el('source-frame').append(ask);
const sync = () => {
  const ready = !el('export').disabled;
  ask.hidden = ready;
  if (!ready) el('crop-empty').textContent='Waiting for video';
};
new MutationObserver(sync).observe(el('export'),{attributes:true,attributeFilter:['disabled']});
sync();
const drag = e => {if(e.dataTransfer?.types.includes('Files'))ask.classList.add('drag')};
document.addEventListener('dragover',drag);
for(const name of ['dragleave','drop','dragend'])document.addEventListener(name,()=>ask.classList.remove('drag'));
