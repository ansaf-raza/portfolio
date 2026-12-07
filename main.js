// Portfolio interactions. Everything degrades: no JS / no CDN / reduced motion all leave a fully readable page.
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
const motion = !!(gsap && ScrollTrigger) && !reduce;

/* ---------- basics (always on) ---------- */
$('#yr').textContent = new Date().getFullYear();
const clock = $('#clock');
const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }).format(new Date()); };
tick(); setInterval(tick, 30000);

/* ---------- smooth scroll ---------- */
let lenis = null;
if (motion && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToTarget = (target) => {
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
  else (typeof target === 'number' ? window.scrollTo({ top: 0 }) : target.scrollIntoView());
};
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  const t = id === '#top' ? 0 : $(id);
  if (t === null) return;
  e.preventDefault();
  closeMenu();
  scrollToTarget(t);
  if (t && t.focus) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
}));
$('#toTop').addEventListener('click', () => scrollToTarget(0));

/* ---------- mobile menu ---------- */
const tog = $('#navToggle'), menu = $('#mmenu');
function closeMenu() {
  if (!menu.classList.contains('open')) return;
  menu.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); tog.setAttribute('aria-label', 'Open menu');
  lenis && lenis.start();
}
tog.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  tog.setAttribute('aria-expanded', open); tog.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  lenis && (open ? lenis.stop() : lenis.start());
  if (open) $('a', menu).focus();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { closeMenu(); tog.focus(); } });

/* ---------- case studies: numbering, filter, dialog ---------- */
const cards = $$('.work .cs');
cards.forEach((c, i) => {
  const s = $('summary', c);
  s.insertAdjacentHTML('beforeend', `<span class="idx" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="more">Read case <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7"/></svg></span>`);
  s.dataset.cursor = 'Read';
});
const chips = $$('.chip'), ind = $('.chip-ind');
const moveInd = () => {
  const on = chips.find(c => c.getAttribute('aria-pressed') === 'true');
  ind.style.width = on.offsetWidth + 'px'; ind.style.height = on.offsetHeight + 'px';
  ind.style.transform = `translate(${on.offsetLeft}px,${on.offsetTop}px)`;
};
moveInd(); addEventListener('resize', moveInd); document.fonts && document.fonts.ready.then(moveInd);
chips.forEach(c => c.addEventListener('click', () => {
  chips.forEach(x => x.setAttribute('aria-pressed', 'false'));
  c.setAttribute('aria-pressed', 'true'); moveInd();
  const f = c.dataset.filter;
  const shown = cards.filter(card => { const on = f === 'all' || card.dataset.cat === f; card.classList.toggle('is-hidden', !on); return on; });
  if (motion) gsap.fromTo(shown, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, stagger: .04, ease: 'power3.out', overwrite: true });
  ScrollTrigger && ScrollTrigger.refresh();
}));

const dlg = $('#csd');
let cur = 0;
const visible = () => cards.filter(c => !c.classList.contains('is-hidden'));
function fillDialog(card) {
  const list = visible(); cur = list.indexOf(card);
  dlg.style.setProperty('--c', getComputedStyle(card).getPropertyValue('--c'));
  $('.csd-cat', dlg).textContent = $('.cat', card).textContent;
  $('#csd-title').textContent = $('h3', card).textContent;
  $('.csd-teaser', dlg).textContent = $('.teaser', card).textContent;
  $('.csd-body', dlg).innerHTML = $('.cs-body', card).innerHTML;
  $('.csd-count', dlg).textContent = `${String(cur + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  $('.csd-in', dlg).scrollTop = 0;
  if (motion) gsap.fromTo($$('.csd-cat, #csd-title, .csd-teaser, .csd-body .blk', dlg), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .5, stagger: .05, ease: 'power3.out' });
}
if (dlg.showModal) {
  cards.forEach(card => $('summary', card).addEventListener('click', e => {
    e.preventDefault();
    fillDialog(card);
    dlg.showModal(); lenis && lenis.stop();
    if (motion) gsap.fromTo(dlg, { opacity: 0, y: 40, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: 'expo.out' });
  }));
  $$('[data-step]', dlg).forEach(b => b.addEventListener('click', () => {
    const list = visible(); fillDialog(list[(cur + +b.dataset.step + list.length) % list.length]);
  }));
  $('.csd-x', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => lenis && lenis.start());
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape' && dlg.open) dlg.close(); }); // backup for webviews that swallow the native cancel
  addEventListener('keydown', e => { if (dlg.open && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) $(`[data-step="${e.key === 'ArrowRight' ? 1 : -1}"]`, dlg).click(); });
}

/* ---------- contact form (Web3Forms) ---------- */
const cf = $('#contactForm'), ty = $('#thankYou'), fw = $('#formWrap'), sendBtn = $('#sendBtn'), formMsg = $('#formMsg');
const setBtn = (t, dis) => { sendBtn.disabled = dis; $('span', sendBtn).textContent = t; };
const fail = msg => { setBtn('Send message', false); formMsg.className = 'form-msg err'; formMsg.textContent = msg; };
function showForm() { fw.hidden = false; ty.hidden = true; setBtn('Send message', false); formMsg.className = 'form-msg'; formMsg.textContent = ''; }
showForm();
addEventListener('pageshow', e => { if (e.persisted) showForm(); });
$('#again').addEventListener('click', () => { showForm(); $('#n').focus(); });
cf.addEventListener('submit', ev => {
  ev.preventDefault();
  formMsg.className = 'form-msg'; formMsg.textContent = '';
  if (cf.reportValidity && !cf.reportValidity()) return;
  const name = $('#n').value.trim();
  $('#subj').value = `Portfolio enquiry (${$('#topic').value}) from ${name}`;
  setBtn('Sending…', true);
  fetch('https://api.web3forms.com/submit', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(cf).entries()))
  }).then(r => r.json()).then(res => {
    if (res && res.success) {
      $('#tyName').textContent = name.split(' ')[0];
      cf.reset(); fw.hidden = true; ty.hidden = false;
      if (motion) gsap.from(ty, { opacity: 0, y: 20, duration: .6, ease: 'power3.out' });
    } else fail('Something went wrong. Please email me directly at socialansaf@gmail.com.');
  }).catch(() => fail('Network error. Please email me directly at socialansaf@gmail.com.'));
});

/* ---------- 3D centerpiece (lazy, capable devices only) ---------- */
let orb = null, introDone = false;
const canGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const lowPower = (navigator.hardwareConcurrency || 8) <= 2 || (navigator.connection && navigator.connection.saveData);
if (canGL && !reduce && !lowPower) {
  import('./orb.js').then(m => m.createOrb($('.orb'))).then(o => { orb = o; wireOrb(); }).catch(() => {});
}

/* ---------- everything below needs GSAP ---------- */
const loader = $('.loader');
if (!motion) {
  loader && loader.remove();
} else {
  root.classList.add('anim');
  gsap.registerPlugin(ScrollTrigger);
  runLoader().then(heroIntro);
  initReveals();
  initManifesto();
  initHello();
  init360();
  initCounters();
  initExperience();
  initNav();
  initBigCta();
  if (finePointer) { initCursor(); initMagnetic(); initTilt(); }
  initTerminal();
  addEventListener('load', () => ScrollTrigger.refresh());
}

function runLoader() {
  return new Promise(resolve => {
    if (!loader) return resolve();
    lenis && lenis.stop();
    const count = $('.ld-count', loader), o = { v: 0 };
    const fonts = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]);
    const tl = gsap.timeline();
    tl.from($$('.ld-name i', loader), { yPercent: 110, duration: .9, stagger: .1, ease: 'expo.out' })
      .to(o, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => count.textContent = Math.round(o.v) }, 0)
      .to($('.ld-bar', loader), { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0);
    Promise.all([fonts, tl.then()]).then(() => {
      // re-apply a #hash deep link: the browser jumped there before fonts and layout settled
      const deep = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      const jump = () => { if (!deep) return; ScrollTrigger.refresh(); lenis ? lenis.scrollTo(deep, { immediate: true }) : deep.scrollIntoView(); };
      gsap.timeline({ onComplete: () => { loader.remove(); lenis && lenis.start(); jump(); } })
        .to($$('.ld-name i, .ld-top, .ld-foot', loader), { yPercent: -110, opacity: 0, duration: .5, stagger: .03, ease: 'power3.in' })
        .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut' }, '-=.15')
        .add(resolve, '-=.55');
    });
  });
}

function heroIntro() {
  gsap.timeline()
    .to('.hero .li', { y: 0, duration: 1.3, stagger: .1, ease: 'expo.out' })
    .to('.hero-fade', { opacity: 1, duration: 1, stagger: .1, ease: 'power2.out' }, .4);
  introDone = true;
  orb && orb.intro();
}

function initReveals() {
  ScrollTrigger.batch('.rv', {
    start: 'top 88%', once: true,
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .09, ease: 'expo.out', overwrite: true })
  });
  // case cards are visible by default (filters toggle them); animate them in on first view
  ScrollTrigger.batch('.work .cs', {
    start: 'top 92%', once: true,
    onEnter: els => gsap.from(els, { opacity: 0, y: 50, rotateX: -8, duration: 1, stagger: .06, ease: 'expo.out' })
  });
  // headings drift (parallax)
  $$('.sec-title:not(#xp-title)').forEach(h => gsap.fromTo(h, { y: 40 }, { y: -20, ease: 'none', scrollTrigger: { trigger: h, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

function splitWords(el) {
  const frag = document.createDocumentFragment();
  [...el.childNodes].forEach(node => {
    const isEl = node.nodeType === 1;
    node.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) return frag.append(part);
      const w = document.createElement(isEl ? node.tagName.toLowerCase() : 'span');
      w.className = 'w'; w.textContent = part; frag.append(w);
    });
  });
  el.replaceChildren(frag);
  return $$('.w', el);
}

function initManifesto() {
  const words = splitWords($('#mfText'));
  gsap.fromTo(words, { opacity: .14 }, {
    opacity: 1, stagger: .1, ease: 'none',
    scrollTrigger: { trigger: '#mfText', start: 'top 80%', end: 'bottom 45%', scrub: true }
  });
}

function initHello() {
  const hp = $('.hp');
  // photo rises out of a mask and settles; chips drift at different depths
  gsap.fromTo('.hp-frame', { clipPath: 'inset(30% 10% 30% 10% round 32px)', scale: 1.15 }, {
    clipPath: 'inset(0% 0% 0% 0% round 32px)', scale: 1, ease: 'none',
    scrollTrigger: { trigger: hp, start: 'top 95%', end: 'center 55%', scrub: true }
  });
  $$('.hp-chip', hp).forEach(c => gsap.fromTo(c, { y: 60 * +c.dataset.depth, opacity: 0 }, {
    y: -30 * +c.dataset.depth, opacity: 1, ease: 'none',
    scrollTrigger: { trigger: hp, start: 'top 90%', end: 'bottom 30%', scrub: true }
  }));
}

function init360() {
  const sec = $('#all-round'), items = $$('.sx-item', sec), labels = $('.dial-labels', sec);
  const n = items.length, step = 360 / n, prog = $('.prog', sec), count = $('#sxCount');
  items.forEach((it, i) => {
    const s = document.createElement('span');
    s.style.setProperty('--a', i * step + 'deg');
    s.innerHTML = `<b>${it.dataset.label}</b>`;
    labels.append(s);
  });
  const marks = $$('span', labels);
  const setR = () => labels.style.setProperty('--r', labels.offsetWidth * .4 + 'px');
  setR(); addEventListener('resize', setR);
  let cur = -1;
  const show = i => {
    if (i === cur) return; cur = i;
    items.forEach((it, k) => it.classList.toggle('on', k === i));
    marks.forEach((m, k) => m.classList.toggle('on', k === i));
    labels.style.setProperty('--dial', -i * step + 'deg'); // active label rotates to the top
    prog.style.strokeDashoffset = 100 - (i + 1) * (100 / n);
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  };
  show(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: s => show(Math.min(n - 1, Math.floor(s.progress * n))) });
}

function initCounters() {
  $$('[data-count]').forEach(n => {
    const end = +n.dataset.count, suf = n.dataset.suffix || '', o = { v: 0 };
    n.textContent = '0' + suf;
    ScrollTrigger.create({ trigger: n, start: 'top 85%', once: true, onEnter: () =>
      gsap.to(o, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => n.textContent = Math.round(o.v) + suf }) });
  });
}

function initExperience() {
  const sec = $('#experience'), track = $('.xp-track', sec), bar = $('.xp-progress i', sec);
  gsap.matchMedia().add('(min-width: 1024px) and (min-height: 680px)', () => {
    sec.classList.add('xp-h');
    gsap.set($$('.job', sec), { opacity: 1, y: 0 });
    const dist = () => Math.max(0, track.scrollWidth - root.clientWidth);
    const tw = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: sec, pin: true, start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true,
        onUpdate: s => bar.style.transform = `scaleX(${s.progress})` }
    });
    return () => { tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); gsap.set(track, { clearProps: 'x' }); sec.classList.remove('xp-h'); };
  });
}

function initNav() {
  const nav = $('.nav'), links = $$('.nav-links a:not(.nav-cta)');
  ScrollTrigger.create({ start: 'top top', end: 'max', onUpdate: s => nav.classList.toggle('hide', s.direction === 1 && s.scroll() > 400 && !menu.classList.contains('open')) });
  links.forEach(a => {
    const sec = $(a.getAttribute('href'));
    sec && ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => a.classList.toggle('active', s.isActive) });
  });
}

function initBigCta() {
  const h = $('.big-cta');
  $$('.split-ch', h).forEach(part => {
    const chars = [...part.textContent];
    part.textContent = '';
    chars.forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; part.append(s); });
  });
  const chars = $$('.ch', h);
  h.setAttribute('aria-label', "Let's talk.");
  gsap.from(chars, { yPercent: 100, opacity: 0, rotate: 8, duration: 1.2, stagger: .04, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
  if (finePointer) chars.forEach(c => c.addEventListener('mouseenter', () => gsap.fromTo(c, { y: 0 }, { y: -24, duration: .25, yoyo: true, repeat: 1, ease: 'power2.out' })));
}

function initCursor() {
  root.classList.add('has-cursor');
  const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring'), label = $('span', ring);
  const dx = gsap.quickTo(dot, 'x', { duration: .08 }), dy = gsap.quickTo(dot, 'y', { duration: .08 });
  const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
  addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', e => {
    const t = e.target;
    const lab = t.closest('[data-cursor]');
    cur.classList.toggle('label', !!lab);
    label.textContent = lab ? lab.dataset.cursor : '';
    cur.classList.toggle('text', !lab && !!t.closest('input, textarea'));
    cur.classList.toggle('hover', !lab && !!t.closest('a, button, select, .tag'));
  });
  document.addEventListener('pointerleave', () => gsap.to(cur, { opacity: 0, duration: .2 }));
  document.addEventListener('pointerenter', () => gsap.to(cur, { opacity: 1, duration: .2 }));
}

function initMagnetic() {
  $$('.magnetic').forEach(el => {
    const inner = el.firstElementChild;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      gsap.to(el, { x: x * .3, y: y * .4, duration: .5, ease: 'power3.out' });
      inner && gsap.to(inner, { x: x * .12, y: y * .15, duration: .5, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => gsap.to([el, inner], { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,.35)' }));
  });
}

function initTilt() {
  $$('.tilt, .glass').forEach(el => {
    const tilt = el.classList.contains('tilt');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
      if (tilt) gsap.to(el, { rotateY: (px - .5) * 7, rotateX: (.5 - py) * 7, transformPerspective: 1000, duration: .6, ease: 'power3.out' });
    });
    if (tilt) el.addEventListener('pointerleave', () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 1, ease: 'elastic.out(1,.5)' }));
  });
}

function initTerminal() {
  const lines = $$('#term > div');
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 2.5, paused: true });
  tl.set(lines, { opacity: 0 }).to(lines, { opacity: 1, duration: .01, stagger: .9 });
  ScrollTrigger.create({ trigger: '#term', start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? tl.play() : tl.pause() });
}

function wireOrb() {
  if (!motion || introDone) orb.intro(); // orb may finish loading after the hero intro already ran
  if (!motion) return;
  // scroll story: rings converge into one sphere through "The mix", then fade before the content-heavy sections
  // dim behind the story, then converge into one sphere on "one person who has done all five", fade before the 360 dial
  ScrollTrigger.create({ trigger: '#story', start: 'top 80%', end: 'top 20%', scrub: true, onUpdate: s => orb.set({ dim: s.progress }) });
  ScrollTrigger.create({ trigger: '#team', start: 'top bottom', end: 'center center', scrub: true, onUpdate: s => orb.set({ converge: s.progress }) });
  ScrollTrigger.create({ trigger: '#all-round', start: 'top 90%', end: 'top 10%', scrub: true, onUpdate: s => orb.set({ fade: 1 - s.progress }) });
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: s => orb.set({ shift: s.progress }) });
}
