(() => {
  const section = document.querySelector('#well-section');
  if (!section || !window.Path2D) return;
  const canvas = section.querySelector('#well-flow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = section.querySelector('img');
  const toggle = section.querySelector('.flow-toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // All coordinates follow the same 800 × 1000 cutaway, regardless of CSS size.
  const fissures = [
    'M706 714 C655 744 597 778 551 786 S427 806 383 826 S308 832 240 860',
    'M639 748 Q589 785 521 789 T398 822 T240 854',
    'M581 799 C522 800 483 804 403 839 S326 842 240 887',
    'M442 804 Q399 823 342 819 T240 832',
    'M334 856 C305 862 297 915 240 909',
    'M65 778 C98 797 113 847 172 859',
    'M104 795 Q137 815 172 827',
    'M94 825 Q120 877 172 887'
  ].map(d => new Path2D(d));
  const sand = new Path2D('M41 453L150 506V603L41 546Z M261 507L747 467V562L261 601Z');
  const limestone = new Path2D('M708 708L620 730Q572 766 515 771L476 801L396 804L362 785L259 790V935L288 914L315 870L436 846L504 814L580 813L652 791Z M75 780L150 793V902L111 870Z');
  const water = new Path2D('M173 207Q205 217 239 207V767H173Z');
  const riser = new Path2D('M206 731 C199 566 206 351 205 201V71 Q205 40 235 40 H344');
  const outlet = new Path2D('M346 40H495');
  const direction = new Path2D('M488 30L500 40L488 50');

  function stream(path, color, width, dash = [], offset = 0) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.lineDashOffset = -offset;
    ctx.stroke(path);
  }

  function gradient(x1, y1, x2, y2, colors) {
    const paint = ctx.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((c,i) => paint.addColorStop(i / (colors.length-1), c));
    return paint;
  }

  // Subtle moving light on the two aquifers. Only the limestone feeds this well.
  function glints(mask, y, height, time) {
    ctx.save();
    ctx.clip(mask);
    ctx.globalCompositeOperation = 'lighter';
    for (let i=0; i<48; i++) {
      const x = (97*i + 8*Math.sin(time*Math.PI/2 + i)) % 753;
      const cy = y + (i*37 % height);
      const pulse = (1 + Math.cos(time*Math.PI + i*9)) / 2;
      ctx.fillStyle = 'rgba(177,247,255,' + (.08 + pulse*.67) + ')';
      ctx.beginPath();
      ctx.ellipse(x,cy,1 + 8*pulse,1.7,-.14,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }

  function groundwater(t) {
    glints(sand, 476, 116, t);
    glints(limestone, 720, 185, t);
    fissures.forEach((path, i) => {
      const distance = 124 * (t * (i%2 ? .75 : 1) + i*.27);
      stream(path, '#00b9ff47', 11, [48,76], distance);
      stream(path, '#71f4ffae', 5, [38,86], distance+10);
      stream(path, '#f2ffff', 2.4, [24,100], distance+24);
      stream(path, '#fff', 4, [1,123], distance+47);
    });
  }

  function column(t) {
    ctx.save();
    ctx.clip(water);
    // Faint wall reflections and suspended bubbles in the well casing.
    for (let i = 0; i<54; i++) {
      const y = 767 - 560*((i*.618 + t*(1+i%3)/8)%1);
      const x = 181 + (i%2)*37 + 8*Math.sin(i*31.7+t*Math.PI/2);
      const radius = 1.1 + (i%7)*.34;
      ctx.fillStyle = 'rgba(216,254,255,' + (.22 + (i%5)*.11) + ')';
      ctx.beginPath();
      ctx.ellipse(x,y,radius*.78,radius*1.35,0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    ctx.setLineDash([]);
    for (let i=0; i<2; i++) {
      const phase = (t + i*.5) % 1;
      ctx.strokeStyle = 'rgba(230,255,255,' + (1-phase) + ')';
      ctx.beginPath();
      ctx.ellipse(206,202,32*phase,8*phase,0,0,Math.PI*2);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // A translucent cutaway through the metal elbow makes the bend visible.
    const glass = gradient(194,0,215,0,['#066796','#36e3ff','#00b9e8','#0182b8','#15c9f8']);
    stream(riser,'#004670a0',21);
    stream(riser,glass,17);
    stream(riser,'#66f3ffa8',11,[42,30],144*t);
    stream(riser,'#d7ffffc7',5,[20,52],144*t+22);
    stream(riser,'white',3,[4,68],144*t+38);
    for (let i=0; i<3; i++) {
      ctx.beginPath();
      for (let y=729; y>=72; y-=3) {
        const x = 201 + 4*i + 1.8*Math.sin(.08*y + 4*Math.PI*t + i);
        ctx.lineTo(x,y);
      }
      ctx.setLineDash([22, 38]);
      ctx.lineDashOffset = -150*t - i*21;
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = '#d1ffffa8';
      ctx.stroke();
    }
    ctx.save();
    ctx.clip(water);
    ctx.setLineDash([]);
    for (let i=0; i<4; i++) {
      const y = 736 - (135*i+135*t)%540;
      ctx.globalAlpha = Math.min(1, (736-y)/26, (y-196)/26);
      ctx.beginPath();
      ctx.moveTo(192,y+13);
      ctx.lineTo(205,y);
      ctx.lineTo(218,y+13);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#00709caf';
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'white';
      ctx.stroke();
    }
    ctx.restore();
    const flow = gradient(346,40,492,40,['#00b3e4','#4edafa','#1079bb']);
    stream(outlet,flow,5,[18,12],120*t);
    stream(direction,'#1079bb',5);
  }

  function draw(seconds) {
    ctx.setTransform(canvas.width/800,0,0,canvas.height/1000,0,0);
    ctx.clearRect(0,0,800,1000);
    ctx.lineCap = ctx.lineJoin = 'round';
    groundwater(seconds);
    column(seconds);
  }

  let paused = motion.matches;
  let visible = !('IntersectionObserver' in window);
  let frame = 0, last = null, elapsed = 0;
  function tick(now) {
    if (last !== null) elapsed += Math.min(now - last, 80) / 1000;
    last = now;
    draw(elapsed);
    frame = requestAnimationFrame(tick);
  }
  function update() {
    toggle.dataset.paused = String(paused);
    toggle.setAttribute('aria-label', paused ? 'Запустить движение воды' : 'Приостановить движение воды');
    toggle.querySelector('span').textContent = paused ? 'Запустить' : 'Пауза';
    if (visible && !paused && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
    }
  }
  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(image.clientWidth * scale);
    canvas.height = Math.round(image.clientHeight * scale);
    draw(elapsed);
  }
  function start() {
    if (!image.naturalWidth) return;
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(image);
    else window.addEventListener('resize',resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      }).observe(canvas);
    }
    toggle.addEventListener('click', () => { paused = !paused; update(); });
    motion.addEventListener('change', () => { paused = motion.matches; update(); });
    document.addEventListener('visibilitychange',update);
    update();
    toggle.hidden = false;
  }
  if (image.complete) start();
  else image.addEventListener('load', start, {once:true});
})();
