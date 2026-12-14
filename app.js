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
  if (!open) setServices(false);
}
burger.onclick = () => setMenu(!nav.classList.contains('open'));
serviceToggle.onclick = () => setServices(serviceMenu.hidden);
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
    for (const t of tabs) {
      t.setAttribute('aria-pressed',String(t===tab));
      document.getElementById(t.getAttribute('aria-controls')).hidden=t!==tab;
    }
    if(tab.dataset.territory){
      $('.territory [data-lead]').dataset.detail=tab.dataset.territory==='mo'?'Выезд в Московскую область':'Выезд в Тульскую область';
    }
  };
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
  $('#gallery-photo').src=feed?shot.href:image.src;
  $('#gallery-photo').alt=feed?image.alt:title;
  $('#photo-caption').textContent=title;
  $('#photo-story').textContent=feed?image.alt:story;
  $('#photo-count').textContent=(photo+1)+' / '+slides.length;
  if(feed)action.firstChild.textContent='К отзыву автора ';
  action.onclick=()=>{
    gallery.close();
    if(feed)revealReview(shot.closest('.review'));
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
});
shots.forEach(b=>b.onclick=()=>openPhotos(shots.filter(s=>!s.hidden),b));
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

if (pipe) {
  const scale = $('.scale');
  const steppers = $$('[data-meters]');
  const adjust = $('.adjust');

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
    depth.setAttribute('aria-valuetext',result.depth+' м');
    $('#formula').textContent = result.depth + ' м × ' + rubles(result.rate) + '/м';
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
      $('#bore-reading').textContent=result.depth+' м';
    }
    $('#total').textContent='от '+rubles(result.total);
  }

  function setDepth(value) {
    // Let the range control enforce the current rig's depth limits and step size.
    if (Number.isFinite(value)) depth.value=String(value);
    meters.value=depth.value;
    update();
  }

  function configureRig() {
    const old = pipe.value;
    const small=$('[name=rig]:checked').value==='small';
    const available = pipes.slice(0, small ? 2 : 4);
    pipe.replaceChildren(...available.map((item, i) => new Option(item.title, String(i))));
    if (old && available[old]) pipe.value = old;
    meters.max = depth.max = small ? '160' : '250';
    renderScale();
    setDepth(Number(depth.value));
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
  pipe.onchange = update;
  depth.oninput = () => setDepth(depth.valueAsNumber);
  steppers.forEach(btn=>btn.onclick=()=>setDepth(Number(depth.value)+Number(btn.dataset.meters)));
  meters.oninput = () => {
    if (meters.value && meters.validity.valid) {
      depth.value = meters.value;
      update();
    }
  };
  meters.onchange = meters.onblur = () => setDepth(meters.valueAsNumber);
  meters.onkeydown = e => { if(e.key === 'Enter') meters.blur(); };
  configureRig();

  $$('[data-config]').forEach(b=>b.onclick=()=>{
    const preset=b.dataset.config;
    $('[name=rig][value='+(preset==='0'?'standard':'small')+']').checked=true;
    configureRig();
    pipe.value=preset==='2'?'1':'0';
    update();
  });
  $$('[data-rate]').forEach(cell=>cell.onclick=()=>{
    const index=Number(cell.dataset.rate);
    $('[name=region][value="'+cell.dataset.region+'"]').checked=true;
    $('[name=rig][value='+(index>3?'small':'standard')+']').checked=true;
    configureRig();
    pipe.value=String(index%4);
    update();
    $('#prices').setAttribute('tabindex','-1');
    $('#prices').focus({preventScroll:true});
  });
  function quoteText(){
    const q=estimate(selection());
    return ['AquaHouse · Предварительная стоимость бурения',q.region,q.rig+' установка',q.pipe,q.depth+' м × '+rubles(q.rate)+'/м = от '+rubles(q.total),'Без оборудования и подвода воды в дом.','+7 (926) 050-76-73'].join('\n');
  }
  $('#copy-quote').onclick=async()=>{
    const msg=$('#copy-status'), text=quoteText();
    try{
      await navigator.clipboard.writeText(text);
      msg.textContent='Расчёт скопирован';
    }catch{
      const area=document.createElement('textarea');
      area.readOnly=true;
      area.value=text;
      area.setAttribute('aria-label','Текст расчёта');
      msg.replaceChildren('Выделите и скопируйте расчёт',area);
      area.select();
    }
  };
  $('#print-quote').onclick=()=>{
    const target=document.createElement('pre');
    target.className='print-sheet';
    target.textContent=quoteText();
    document.body.append(target);
    window.print();
    target.remove();
  };
}


const order = $('#order'), copy = $('#estimate-copy'), email = $('#demo-email');
function openLead(type, choice, question=false) {
  const block = $('.choice-block');
  let detail = choice || (block && type===Number(block.dataset.job)
    ? $('.variant:not([hidden]) h3')?.textContent : '');
  if(type===0 && block) detail=$('.choice-block .kicker').textContent;
  const title = question ? 'Вопрос инженеру' : type===0 ? 'Связаться с нами' :
    type===1 ? 'Предварительная смета' : services[type-2];
  $('#form-title').textContent=title;
  if (type===1) {
    const q=estimate(selection());
    detail=[q.region, q.rig+' установка', q.pipe, q.depth+' м × '+rubles(q.rate)+'/м = от '+rubles(q.total)].join(' · ');
  }
  copy.textContent=detail || '';
  copy.hidden=!detail;
  const subject = question ? 'Вопрос инженеру' : jobs[type];
  email.href='mailto:info@gk-aquahouse.ru?subject='+encodeURIComponent(subject)+'&body='+
    encodeURIComponent(['Здравствуйте!',subject,detail].filter(Boolean).join('\n'));
  order.showModal();
  order.scrollTop=0;
}
$$('[data-lead]').forEach(b=>b.onclick=()=>openLead(Number(b.dataset.lead), b.dataset.detail, b.hasAttribute('data-question')));
$$('[data-policy]').forEach(b=>b.onclick=()=>$('#policy').showModal());

})();
