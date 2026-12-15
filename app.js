(()=>{
const regions = ['Московская область', 'Тульская область'];
const pipes = [
  { title: 'Сталь Ø133 мм', rates: [3000, 3300] },
  { title: 'Сталь Ø133 мм + ПНД Ø117 мм', rates: [3300, 3600] },
  { title: 'Сталь Ø159 мм', rates: [4000, 4300] },
  { title: 'Сталь Ø159 мм + ПНД Ø125 мм', rates: [4500, 4800] }
];
const jobs = ['Обратный звонок', 'Расчёт бурения', 'Бурение скважин', 'Обустройство скважин', 'Канализация', 'Отопление', 'Выезд инженера', 'Малогабаритное бурение'];
function estimate({ region, pipe, small, depth }) {
  if (![0,1].includes(region) || !Number.isInteger(pipe) || !pipes[pipe] ||
      typeof small !== 'boolean' || (small && pipe > 1) ||
      !Number.isInteger(depth) || depth < 25 || depth > (small ? 160 : 250)) return null;
  const rate = pipes[pipe].rates[region] + (small ? 500 : 0);
  return { region: regions[region], pipe: pipes[pipe].title, rig: small ? 'Малогабаритная' : 'Стандартная', depth, rate, total: rate * depth };
}
// Links contain only the four inputs. Recalculate the total using current rates.
function quoteParams({depth,region,pipe,small}) {
  return new URLSearchParams({depth,region,pipe,rig:small?'small':'standard'});
}
function quoteFromParams(query) {
  const rig=query.get('rig');
  if (!['small','standard'].includes(rig)) return null;
  const options={small:rig==='small'};
  for (const field of ['depth','region','pipe']) {
    if (!/^\d{1,3}$/.test(query.get(field))) return null;
    options[field]=Number(query.get(field));
  }
  return estimate(options) ? options : null;
}



const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const rubles = n => new Intl.NumberFormat('ru-RU').format(n).replaceAll(/\s/g,' ') + ' ₽';

const nav = $('#navigation'), burger = $('.menu-toggle');
const serviceToggle = $('#services-toggle'), serviceMenu = $('#services-menu');
function setServices(open) {
  serviceMenu.hidden = !open;
  serviceToggle.setAttribute('aria-expanded', String(open));
}
function setMenu(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (open) serviceToggle.focus({preventScroll:true});
  else setServices(false);
}
burger.onclick = () => setMenu(!nav.classList.contains('open'));
serviceToggle.onclick = () => setServices(serviceMenu.hidden);
document.addEventListener('focusin', e => {
  if (!e.target.closest('.service-nav')) setServices(false);
  if (nav.classList.contains('open') && !nav.contains(e.target) && e.target!==burger) setMenu(false);
});
document.addEventListener('click', e => {
  if (!e.target.closest('.service-nav')) setServices(false);
  if (!e.target.closest('.site-header') || e.target.closest('a, [data-service], [data-lead]')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!serviceMenu.hidden) {setServices(false); serviceToggle.focus();}
  else if (nav.classList.contains('open')) {setMenu(false); burger.focus();}
});
matchMedia('(max-width: 1000px)').addEventListener('change', () => setMenu(false));

// A cell compares the same depth in each region. Tariffs use the calculator's rates.
function updateTariffs(options) {
  const heading = $('#rate-depth');
  if (!heading) return;
  const valid = meters.validity.valid && meters.value !== '' && meters.getAttribute('aria-invalid') !== 'true';
  heading.textContent = valid ? 'на '+options.depth+' м' : 'за метр';
  for (const link of $$('[data-rate]')) {
    const index = Number(link.dataset.rate);
    const choice = {region:Number(link.dataset.region),small:index>=4,pipe:index%4,depth:options.depth};
    const result = valid ? estimate(choice) : null;
    const exceedsLimit = valid && !result;
    link.hidden = exceedsLimit;
    link.nextElementSibling.hidden = !exceedsLimit;
    const total = result ? 'от '+rubles(result.total) : '';
    link.querySelector('.rate-total').textContent = total;
    const active = result && choice.small===options.small && choice.pipe===options.pipe && choice.region===options.region;
    if (active) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
    link.dataset.name ||= link.getAttribute('aria-label');
    link.setAttribute('aria-label',link.dataset.name+(total?', '+options.depth+' м '+total:''));
  }
}

$$('dialog').forEach(dialog => {
  dialog.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) dialog.close();
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
});

$$('[data-system]').forEach(btn=>btn.onclick=()=>{
  const id=btn.dataset.system;
  $$('[data-system]').forEach(b=>{
    const active=b.dataset.system===id;
    b.setAttribute(b.classList.contains('spot')?'aria-pressed':'aria-expanded',active);
    if(b.getAttribute('aria-controls')) document.getElementById(b.getAttribute('aria-controls')).hidden=!active;
  });
});
function switchPanels(selector) {
  const tabs=$$(selector);
  for (const tab of tabs) tab.onclick=()=>{
    showPanel(tabs,tab);
    if(tab.dataset.territory){
      $('.territory [data-lead]').dataset.detail=tab.dataset.territory==='mo'?'Выезд в Московскую область':'Выезд в Тульскую область';
    }
  };
}
function showPanel(tabs,selected) {
  for (const t of tabs) {
    t.setAttribute('aria-pressed',String(t===selected));
    document.getElementById(t.getAttribute('aria-controls')).hidden=t!==selected;
  }
}
switchPanels('[data-probe]');
switchPanels('[data-option]');
switchPanels('[data-territory]');

const services = ['Бурение скважин','Обустройство скважины','Автономная канализация','Отопление дома','Выезд инженера','Малогабаритное бурение'];
// Reviews keep Yandex's published order until a visitor chooses a sort.
const feed=$('#reviews');
let revealReview;
if(feed){
  const cards=$$('#reviews .review');
  const more=$('#next-reviews'), sort=$('#review-sort');
  const pageSize=6;
  let mode='photos', limit=pageSize;
  function refreshReviews({extend=false,target=null}={}){
    const filtered=cards.filter(row=>mode==='all'||row.dataset.pictures==='true');
    const order=sort.value;
    if(order==='new'||order==='old'){
      filtered.sort((a,b)=>(order==='old'?1:-1)*a.dataset.date.localeCompare(b.dataset.date));
    }
    const start=limit;
    if(extend) limit+=pageSize;
    if(target) limit=Math.max(limit,Math.ceil((filtered.indexOf(target)+1)/pageSize)*pageSize);
    const shown=filtered.slice(0,limit);
    for(const card of cards)card.hidden=!shown.includes(card);
    feed.prepend(...shown);
    more.hidden=shown.length===filtered.length;
    $('#feed-status').textContent='Показано '+shown.length+' из '+filtered.length;
    const active=target||(extend&&shown[start]);
    if(active){
      active.focus({preventScroll:true});
      active.scrollIntoView?.({block:'start'});
    }
  }
  revealReview=target=>refreshReviews({target});
  for(const tab of $$('[data-feed]')){
    tab.onclick=()=>{
      if(mode===tab.dataset.feed)return;
      mode=tab.dataset.feed;
      $$('[data-feed]').forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));
      limit=pageSize;
      refreshReviews();
    };
  }
  sort.onchange=()=>{limit=pageSize;refreshReviews()};
  more.onclick=()=>refreshReviews({extend:true});
  for(const button of $$('.unfold-text')){
    button.onclick=()=>{
      const tail=document.getElementById(button.getAttribute('aria-controls'));
      tail.hidden=!tail.hidden;
      button.previousElementSibling.querySelector('.dots').hidden=!tail.hidden;
      button.setAttribute('aria-expanded',String(!tail.hidden));
      button.textContent=tail.hidden?'Читать полностью':'Свернуть';
      if(tail.hidden && button.getBoundingClientRect().top<0)button.closest('article').scrollIntoView?.();
    };
  }
  refreshReviews();
  function showLinkedReview() {
    const card=cards.find(row=>'#'+row.id===location.hash);
    if (!card) return;
    if (card.dataset.pictures!=='true') $('[data-feed="all"]').click();
    if (card.hidden) refreshReviews({target:card});
    const fold=card.querySelector('.unfold-text[aria-expanded="false"]');
    if (fold) fold.click();
    card.scrollIntoView?.({block:'start',behavior:'instant'});
  }
  showLinkedReview();
  window.addEventListener('hashchange',showLinkedReview);
}

const gallery=$('#gallery'), thumbs=$('.thumbnails');
const shots=$$('[data-gallery]'), customerShots=$$('[data-customer-shot]');
let photo=0, slides=[];
function showPhoto(index){
  if(!slides.length)return;
  photo=(index+slides.length)%slides.length;
  const shot=slides[photo], image=shot.querySelector('img');
  const {title,story,job}=shot.dataset;
  const action=$('#photo-order');
  const storyPhoto=shot.hasAttribute('data-story-photo');
  $('#gallery-photo').src=feed||storyPhoto?shot.href:image.src;
  $('#gallery-photo').alt=feed||storyPhoto?image.alt:title;
  $('#photo-caption').textContent=title;
  $('#photo-story').textContent=feed||storyPhoto?image.alt:story;
  $('#photo-count').textContent=(photo+1)+' / '+slides.length;
  action.firstChild.textContent=feed||storyPhoto?'К отзыву автора ':'Обсудить похожую работу ';
  action.onclick=()=>{
    gallery.close();
    if(storyPhoto)location.assign($('[data-story-link]').href);
    else if(feed)revealReview(shot.closest('.review'));
    else openLead(Number(job),'По примеру работы «'+title+'»');
  };
  $('.prev').hidden=$('.next').hidden=slides.length<2;
  thumbs.hidden=slides.length<2||slides.length>6;
  [...thumbs.children].forEach((el,i)=>{
    el.setAttribute('aria-current',String(i===photo));
  });
}
function openPhotos(list,selected){
  if(!selected)return;
  slides=list;
  thumbs.replaceChildren();
  if(slides.length<=6){
    for(const [index,shot] of slides.entries()){
      const button=document.createElement('button');
      const img=shot.querySelector('img').cloneNode();
      if(!img.alt)img.alt=shot.dataset.title;
      button.append(img);
      button.onclick=()=>showPhoto(index);
      thumbs.append(button);
    }
  }
  showPhoto(slides.indexOf(selected));
  gallery.showModal();
  gallery.scrollTop=0;
}
$$('[data-filter]').forEach(btn=>btn.onclick=()=>{
  const group=btn.dataset.filter;
  $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  shots.forEach(s=>s.hidden=group!=='all' && group!==s.dataset.group);
  $('.project-grid').classList.toggle('filtered',group!=='all');
  const hash=group==='all'?'':'#work-'+group;
  if (location.hash!==hash && location.protocol!=='file:') {
    history.replaceState(history.state,'',location.pathname+location.search+hash);
  }
});
function filterProjectsFromLink(){
  const tab=$$('[data-filter]').find(button=>'#work-'+button.dataset.filter===location.hash);
  if(tab)tab.click();
}
filterProjectsFromLink();
window.addEventListener('hashchange',filterProjectsFromLink);
shots.forEach(b=>b.onclick=()=>openPhotos(shots.filter(s=>!s.hidden),b));
const storyPhotos=$$('[data-story-photo]');
for (const photoLink of storyPhotos) photoLink.onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  openPhotos(storyPhotos,photoLink);
};
for(const a of [...customerShots,...$$('[data-album]')]){
  a.onclick=e=>{
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
    e.preventDefault();
    if(a.dataset.album){
      openPhotos(customerShots,customerShots.find(s=>s.dataset.customerShot===a.dataset.album));
    }else{
      openPhotos(customerShots.filter(s=>s.parentElement===a.parentElement),a);
    }
  };
}
$('.prev').onclick = () => showPhoto(photo-1);
$('.next').onclick = () => showPhoto(photo+1);
gallery.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showPhoto(photo-1);
  if (e.key === 'ArrowRight') showPhoto(photo+1);
});
let touchStart;
gallery.addEventListener('touchstart', e => { touchStart = e.touches[0].clientX; },{passive:true});
gallery.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStart;
  if (Math.abs(dx) > 60) showPhoto(photo + (dx > 0 ? -1 : 1));
},{passive:true});


const pipe = $('#pipe'), depth = $('#depth'), meters = $('#depth-number');
const quickRegion = $('#quick-region');
function selection() {
  const region = quickRegion || $('[name=region]:checked');
  return { region: Number(region.value), pipe: Number(pipe.value), depth: Number(depth.value), small: $('[name=rig]:checked').value === 'small' };
}

function quoteLink(options) {
  if (!['https:','http:'].includes(location.protocol)) return '';
  const url = new URL('ceny.html',location.href);
  url.search = quoteParams(options);
  url.hash = 'prices';
  return url.href;
}

async function copyCalculation(status, text, link) {
  if (link) text+='\n'+link;
  try {
    await navigator.clipboard.writeText(text);
    status.textContent=link?'Смета и ссылка на расчёт скопированы':'Смета скопирована';
  } catch {
    const area=document.createElement('textarea');
    area.readOnly=true;
    area.value=text;
    area.setAttribute('aria-label','Текст сметы для копирования');
    status.replaceChildren('Скопируйте выделенный текст',area);
    area.select();
  }
}

if (pipe) {
  const scale = $('.scale');
  const steppers = $$('[data-meters]');
  const adjust = $('.adjust');
  const feedback = $('#depth-feedback');
  const quoteActions = $$('[data-lead="1"], #copy-quote, #print-quote');
  const tabs = $$('[data-option]');
  const compactPage = $('[name=rig][value=small]').defaultChecked;
  const storageKey = 'akva-house:drilling:v1';
  const shared = $('#tariffs') && quoteFromParams(new URLSearchParams(location.search));
  // Keep the original depth and pipe for a switch back from a compact rig.
  let requestedDepth = Number(depth.defaultValue), requestedPipe = 0, lastQuote;

  function remember(options) {
    const snapshot = JSON.stringify({...options,requestedDepth,requestedPipe});
    if ((shared || lastQuote !== undefined) && lastQuote !== snapshot) {
      try { sessionStorage.setItem(storageKey,snapshot); } catch { /* Storage is optional. */ }
      if (shared && lastQuote !== undefined && location.protocol!=='file:') {
        const url = new URL(location.href);
        for (const [k,v] of quoteParams(options)) url.searchParams.set(k,v);
        history.replaceState(history.state,'',url);
      }
    }
    lastQuote = snapshot;
  }

  function restore() {
    let saved=shared && quoteFromParams(new URLSearchParams(location.search));
    if (!saved) {
      try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch { /* Use page defaults. */ }
    }
    if (saved && estimate(saved)) {
      if (quickRegion) quickRegion.value = String(saved.region);
      else $('[name=region][value="'+saved.region+'"]').checked = true;
      const standard = {...saved,small:false,depth:saved.requestedDepth,pipe:saved.requestedPipe};
      const original = estimate(standard) ? standard : saved;
      requestedDepth = original.depth;
      requestedPipe = original.pipe;
      $('[name=rig][value='+(compactPage || saved.small ? 'small' : 'standard')+']').checked = true;
      meters.removeAttribute('aria-invalid');
    }
    // Visiting another page must not overwrite the visitor's last selection.
    lastQuote = undefined;
    configureRig();
  }

  function renderScale() {
    const low=Number(depth.min), high=Number(depth.max);
    const marks=[];
    for (let m=low; m<=high; m+=5) {
      const tick=document.createElement('span');
      tick.style.left=100*(m-low)/(high-low)+'%';
      const label=m===low || m===high || (high===250 ? m%50===0 : m%25===0 && m<150);
      if (label) {
        tick.className='graduation';
        tick.textContent=m;
      } else if (m%25===0) tick.className='half-step';
      marks.push(tick);
    }
    scale.replaceChildren(...marks);
  }

  function update() {
    $('#copy-status').textContent='';
    const options = selection();
    const result = estimate(options);
    const valid = meters.validity.valid;
    for (const action of quoteActions) action.disabled = !valid;
    if (valid) {
      meters.removeAttribute('aria-invalid');
      remember(options);
    } else {
      meters.setAttribute('aria-invalid','true');
    }
    let message = '';
    if (!valid) message = 'Введите целое число от '+depth.min+' до '+depth.max+' м.';
    else if (options.depth < requestedDepth) message = 'На '+requestedDepth+' м нужна стандартная установка. Компактная бурит до 160 м с трубой Ø133 мм.';
    else if (options.pipe !== requestedPipe) message = 'Для трубы Ø159 мм выберите стандартную установку.';
    if (feedback.textContent !== message) feedback.textContent = message;
    depth.setAttribute('aria-valuetext',result.depth+' м');
    $('#formula').textContent = valid ? result.depth + ' м × ' + rubles(result.rate) + '/м' : 'Уточните глубину';
    const progress=(result.depth-depth.min)/(depth.max-depth.min);
    scale.parentElement.style.setProperty('--reading',100*progress+'%');
    for(const b of steppers) b.disabled=Number(b.dataset.meters)<0 ? progress===0 : progress===1;
    if (adjust) {
      adjust.querySelector('span').textContent=options.small || options.pipe!==0
        ? (options.small?'Компактная':'Стандартная')+' · '+result.pipe.split(' ')[1]+(result.pipe.includes('ПНД')?' + ПНД':'')
        : 'Труба и установка';
    } else {
      const y=Math.round(36+progress*61);
      $('#bore-line').setAttribute('d','M156 9V'+y);
      $('#bore-mark').setAttribute('transform','translate(156 '+y+')');
      $('#bore-reading').textContent=valid ? result.depth+' м' : '…';
    }
    $('#total').textContent = valid ? 'от '+rubles(result.total) : '…';
    updateTariffs(options);
  }

  function setDepth(value) {
    depth.value=String(value);
    meters.value=depth.value;
    requestedDepth=depth.valueAsNumber;
    update();
  }

  function readNumber() {
    if (meters.validity.valid) {
      depth.value = meters.value;
      requestedDepth = depth.valueAsNumber;
    }
    update();
  }

  function syncVariant() {
    if (!tabs.length) return;
    const small = $('[name=rig]:checked').value==='small';
    const preset = compactPage ? Number(pipe.value)+1 : Number(small);
    const selected = tabs.find(tab=>document.getElementById(tab.getAttribute('aria-controls')).querySelector('[data-config="'+preset+'"]'));
    if (selected && selected.getAttribute('aria-pressed')!=='true') showPanel(tabs,selected);
  }

  function configureRig() {
    const small=$('[name=rig]:checked').value==='small';
    const available = pipes.slice(0, small ? 2 : 4);
    pipe.replaceChildren(...available.map((item, i) => new Option(item.title, String(i))));
    pipe.value = String(requestedPipe % available.length);
    meters.max = depth.max = small ? '160' : '250';
    depth.value = String(Math.min(requestedDepth, Number(depth.max)));
    renderScale();
    syncVariant();
    if (meters.hasAttribute('aria-invalid')) {
      readNumber();
    } else {
      meters.value = depth.value;
      update();
    }
  }

  if (adjust) {
    adjust.onclick=()=>{
      const specs=$('#specs');
      specs.hidden=!specs.hidden;
      adjust.setAttribute('aria-expanded',String(!specs.hidden));
      if (!specs.hidden) $('#prices').scrollIntoView?.({block:'nearest'});
    };
  }
  $$('[name=rig]').forEach(input => input.onchange = configureRig);
  $$('[name=region]').forEach(input => input.onchange = update);
  pipe.onchange = () => {
    requestedPipe = Number(pipe.value);
    syncVariant();
    update();
  };
  depth.oninput = () => setDepth(depth.valueAsNumber);
  steppers.forEach(btn=>btn.onclick=()=>setDepth(Number(depth.value)+Number(btn.dataset.meters)));
  meters.oninput = meters.onchange = readNumber;
  meters.onkeydown = e => { if(e.key === 'Enter') meters.blur(); };
  restore();
  window.addEventListener('pageshow', event=>{ if (event.persisted) restore(); });

  function applyPreset(preset) {
    $('[name=rig][value='+(preset==='0'?'standard':'small')+']').checked=true;
    if (compactPage) requestedPipe=preset==='2'?1:0;
    configureRig();
  }
  for (const tab of tabs) {
    const link=document.getElementById(tab.getAttribute('aria-controls')).querySelector('[data-config]');
    if (link) {
      tab.addEventListener('click',()=>applyPreset(link.dataset.config));
      link.onclick=()=>applyPreset(link.dataset.config);
    }
  }
  $$('[data-rate]').forEach(cell=>cell.onclick=event=>{
    const index=Number(cell.dataset.rate);
    if (!meters.validity.valid || (index>3 && meters.valueAsNumber>160)) {
      event?.preventDefault();
      if (!meters.validity.valid) meters.focus();
      return;
    }
    $('[name=region][value="'+cell.dataset.region+'"]').checked=true;
    $('[name=rig][value='+(index>3?'small':'standard')+']').checked=true;
    requestedPipe=index%4;
    configureRig();
    $('#prices').setAttribute('tabindex','-1');
    $('#prices').focus({preventScroll:true});
  });
  function quoteText(){
    const q=estimate(selection());
    return ['AquaHouse · Предварительная стоимость бурения',q.region,q.rig+' установка',q.pipe,q.depth+' м × '+rubles(q.rate)+'/м = от '+rubles(q.total),'Без оборудования и подвода воды в дом.','+7 (926) 050-76-73'].join('\n');
  }
  $('#copy-quote').onclick=()=>copyCalculation($('#copy-status'),quoteText(),quoteLink(selection()));
  $('#print-quote').onclick=()=>{
    if (meters.validity.valid) window.printEstimate(estimate(selection()));
  };
}

// GitHub Pages serves a static demo. Only explicit tel: and mailto: actions leave the site.
const order = $('#order'), copy = $('#estimate-copy'), email = $('#demo-email');
const notice=$('#estimate-notice'), tools=$('#demo-save'), statusLine=$('#demo-status');
function openLead(type, choice, question=false) {
  const block = $('.choice-block');
  let detail = choice || (block && type===Number(block.dataset.job)
    ? $('.variant:not([hidden]) h3')?.textContent : '');
  if(type===0 && block) detail=block.dataset.service;
  if (question && type>1) detail=services[type-2];
  const title = question ? 'Вопрос инженеру' : type===0 ? 'Связаться с нами' :
    type===1 ? 'Предварительная смета' : services[type-2];
  $('#form-title').textContent=title;
  const hint=$('#demo-hint');
  hint.hidden = type===1;
  hint.textContent = question ? 'Задайте вопрос по телефону или напишите инженеру.' :
    type===6 ? 'Назовите населённый пункт и расскажите, как можно подъехать к участку. Инженер согласует время бесплатного выезда.' :
    'Позвоните, чтобы обсудить работы на участке, или напишите на почту.';
  if(choice==='Помочь определить глубину скважины') {
    $('#form-title').textContent='Как оценить глубину';
    hint.textContent='Сообщите инженеру населённый пункт и глубину соседних скважин, если знаете. Он оценит возможную глубину и стоимость бурения.';
  }
  statusLine.replaceChildren();
  tools.hidden = notice.hidden = type!==1;
  copy.classList.toggle('calc-breakdown',type===1);
  copy.textContent=detail || '';
  if (type===1) {
    const options=selection(), q=estimate(options);
    if (!q || !meters.validity.valid) return;
    const items=[['Регион',q.region],['Установка',q.rig],['Обсадка',q.pipe],['Бурение',q.depth+' м × '+rubles(q.rate)+'/м'],['Итого','от '+rubles(q.total)]];
    const list = document.createElement('dl');
    for (const [label,value] of items) {
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=label;
      dd.textContent=value;
      list.append(dt,dd);
    }
    copy.replaceChildren(list);
    detail=items.map(([name,value])=>name+' — '+value).join('\n')+'\n'+notice.textContent;
    $('#demo-print').onclick=()=>window.printEstimate(q);
    const text='Аква Хаус · '+title+'\n'+detail+'\n+7 (926) 050-76-73';
    $('#demo-copy').onclick=()=>copyCalculation(statusLine,text,quoteLink(options));
  }
  copy.hidden=!detail;
  const subject = question ? 'Вопрос инженеру' : jobs[type];
  email.href='mailto:info@gk-aquahouse.ru?subject='+encodeURIComponent(subject)+'&body='+
    encodeURIComponent(['Здравствуйте!',subject,detail].filter(Boolean).join('\n'));
  email.textContent=type===1?'Обсудить смету по почте':'Написать на почту';
  order.showModal();
  order.scrollTop=0;
}
$$('[data-lead]').forEach(b=>b.onclick=()=>openLead(Number(b.dataset.lead), b.dataset.detail, b.hasAttribute('data-question')));
$$('[data-policy]').forEach(b=>b.onclick=()=>$('#policy').showModal());

})();
