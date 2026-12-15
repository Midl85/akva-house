// Use the logo and contact links from this page, including its deployment path.
window.printEstimate = function printEstimate(q) {
  if (!q) return;
  const money = n => n.toLocaleString('ru-RU') + '\u00a0₽';
  const date = new Date().toLocaleDateString('ru-RU', {
    timeZone:'Europe/Moscow', day:'numeric', month:'long', year:'numeric'
  });
  const sheet = document.createElement('article');
  sheet.className = 'print-sheet estimate-sheet';
  sheet.innerHTML = `
    <div class="estimate-brand"><div>Предварительный расчёт<time></time></div></div>
    <h1>Бурение скважины с обсадкой</h1>
    <dl></dl>
    <div class="estimate-total">
      <div>Стоимость бурения<strong></strong></div>
      <span></span>
    </div>
    <p>В расчёт входят бурение и монтаж обсадной трубы. Итоговая стоимость зависит от фактической глубины скважины и условий на участке.</p>
    <p>Насос, автоматику и подвод воды к дому рассчитываем отдельно.</p>
    <div class="estimate-contact">
      <h2>Как уточнить смету</h2>
      <p>Назовите инженеру населённый пункт и опишите подъезд к месту бурения.</p>
      <div></div>
    </div>`;
  const logo = document.querySelector('.site-header .brand img');
  sheet.querySelector('.estimate-brand').prepend(logo.cloneNode());
  sheet.querySelector('time').textContent = date;
  const specs = sheet.querySelector('dl');
  for (const [label, value] of [
    ['Регион', q.region], ['Буровая установка', q.rig], ['Обсадная труба', q.pipe],
    ['Глубина скважины', q.depth + ' м'], ['Цена за метр', 'от ' + money(q.rate)]
  ]) {
    const term = document.createElement('dt'), description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    specs.append(term, description);
  }
  sheet.querySelector('.estimate-total strong').textContent = 'от ' + money(q.total);
  sheet.querySelector('.estimate-total span').textContent = q.depth + ' м × ' + money(q.rate) + '/м';
  const contacts = sheet.querySelector('.estimate-contact div');
  for (const link of document.querySelectorAll('footer a[href^="tel:"], footer a[href^="mailto:"]')) {
    contacts.append(link.cloneNode(true));
  }

  // Some browsers return from print() before the user closes the print dialog.
  document.querySelector('.estimate-sheet')?.remove();
  document.body.append(sheet);
  const cleanup = () => sheet.remove();
  window.addEventListener('afterprint', cleanup, {once:true});
  try {
    window.print();
  } catch (error) {
    window.removeEventListener('afterprint', cleanup);
    cleanup();
    throw error;
  }
};
