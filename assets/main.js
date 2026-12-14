// SK Logistics. Animations use GSAP, ScrollTrigger, MotionPathPlugin and Lenis.
// The page works without them: nothing is hidden until a library is there to show it.
const WHATSAPP_NUMBER = '923110679789';
const $ = id => document.getElementById(id);
const $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const openWhatsApp = text => window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
const on = (id, ev, fn) => $(id) && $(id).addEventListener(ev, fn);

/* header, menu, progress */
const header = document.querySelector('header'), nav = $('nav'), menu = $('menu');
menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
nav.onclick = () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); };
let lastY = 0;
function onScroll() {
  const h = document.documentElement, y = h.scrollTop;
  $('progress').style.transform = `scaleX(${y / Math.max(1, h.scrollHeight - h.clientHeight)})`;
  header.classList.toggle('up', y > 500 && y > lastY && !nav.classList.contains('open'));
  lastY = y;
  $$('nav a[href^="#"]').forEach(a => {
    const r = document.querySelector(a.hash)?.getBoundingClientRect();
    a.classList.toggle('current', !!r && r.top < 200 && r.bottom > 200);
  });
  const float = document.querySelector('.float'), quote = $('quote');
  float && float.classList.toggle('show', y > 700 && (!quote || quote.getBoundingClientRect().top > innerHeight));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* services: expanding panels that advance on their own */
const panels = $$('.panel-s');
if (panels.length) {
  let index = 0, paused = false;
  const box = document.querySelector('.panels');
  const pick = i => { index = i; panels.forEach((p, n) => { p.classList.toggle('on', n === i); p.setAttribute('aria-pressed', n === i); }); };
  panels.forEach((p, i) => ['click', 'mouseenter', 'focus'].forEach(ev => p.addEventListener(ev, () => pick(i))));
  box.addEventListener('mouseenter', () => paused = true);
  box.addEventListener('mouseleave', () => paused = false);
  box.addEventListener('touchstart', () => paused = true, { passive: true });
  if (!still) setInterval(() => {
    const r = box.getBoundingClientRect();
    if (!paused && !document.hidden && r.top < innerHeight && r.bottom > 0) pick((index + 1) % panels.length);
  }, 3000);
}

/* air or sea */
function showView(mode) {
  ['air', 'sea'].forEach(m => {
    $('view-' + m).hidden = m !== mode;
    document.querySelector(`[data-view="${m}"]`).setAttribute('aria-pressed', m === mode);
  });
  if (window.gsap && !still) gsap.from('#view-' + mode + ' > *', { autoAlpha: 0, x: 40, duration: .6, stagger: .12 });
  window.ScrollTrigger && ScrollTrigger.refresh();
}
$$('[data-view]').forEach(b => b.onclick = () => showView(b.dataset.view));
$$('[data-pick]').forEach(a => a.addEventListener('click', () => $('mode').value = a.dataset.pick));

/* route map */
const modes = {
  air: ['10–12 days', 'Urgent, high-value goods', 'Guangzhou or Shenzhen to Lahore.'],
  sea: ['45–60 days', 'Bulk and containers', 'Shanghai, Ningbo or Shenzhen to Karachi or Port Qasim.']
};
let flight;
function fly(mode) {
  if (!window.gsap || !window.MotionPathPlugin || !$('vehicle')) return;
  flight && flight.kill();
  gsap.set('#vehicle', { autoAlpha: 1 });
  flight = gsap.fromTo('#vehicle',
    { motionPath: { path: '#l-' + mode, align: '#l-' + mode, alignOrigin: [.5, .5], autoRotate: true, start: 0, end: 0 } },
    { motionPath: { path: '#l-' + mode, align: '#l-' + mode, alignOrigin: [.5, .5], autoRotate: true }, duration: mode === 'air' ? 4 : 8, ease: 'none', repeat: -1, paused: still });
}
$$('[data-mode]').forEach(btn => btn.onclick = () => {
  const m = btn.dataset.mode;
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b === btn));
  $$('.lane').forEach(l => l.classList.toggle('on', l.id === 'l-' + m));
  [$('f-time').textContent, $('f-best').textContent, $('f-note').textContent] = modes[m];
  fly(m);
});

/* calculator with a live carton */
function calc() {
  const v = id => Math.max(0, parseFloat($(id).value) || 0);
  const l = v('len'), w = v('wid'), h = v('hei');
  const cm3 = l * w * h * v('qty'), kg = v('kg') * v('qty'), cbm = cm3 / 1e6;
  $('cbm').textContent = cbm.toFixed(2) + ' CBM';
  $('air').textContent = Math.ceil(Math.max(kg, cm3 / 6000)) + ' kg';
  $('sea').textContent = Math.max(cbm, kg / 1000).toFixed(2);
  const k = 170 / Math.max(l, w, h, 1), box = $('box');
  box.style.setProperty('--w', Math.max(14, w * k) + 'px');
  box.style.setProperty('--h', Math.max(14, h * k) + 'px');
  box.style.setProperty('--l', Math.max(14, l * k) + 'px');
}
if ($('calc')) { on('calc', 'input', calc); calc(); }

/* forms that open WhatsApp */
on('track', 'submit', e => { e.preventDefault(); openWhatsApp('Shipment status request\nTracking number: ' + $('tn').value); });
on('form', 'submit', e => {
  e.preventDefault();
  openWhatsApp(`Quote request\nName: ${$('name').value}\nPhone: ${$('phone').value}\nFrom: ${$('from').value}\nTo: ${$('to').value}\nMode: ${$('mode').value}\nGoods: ${$('goods').value}`);
});
on('book', 'submit', e => {
  e.preventDefault();
  let text = 'New shipment booking';
  e.target.querySelectorAll('fieldset').forEach(f => {
    text += '\n\n*' + f.dataset.group + '*';
    f.querySelectorAll('[name]').forEach(el => {
      if (el.type === 'checkbox' && !el.checked) return;
      if (el.value.trim()) text += '\n' + el.name + ': ' + el.value.trim();
    });
  });
  openWhatsApp(text);
  $('status').textContent = 'WhatsApp is opening. Press send there to complete your booking.';
});
$('year').textContent = new Date().getFullYear();

/* pointer light on tiles */
$$('.tile').forEach(t => t.addEventListener('pointermove', e => {
  const r = t.getBoundingClientRect();
  t.style.setProperty('--x', e.clientX - r.left + 'px');
  t.style.setProperty('--y', e.clientY - r.top + 'px');
}));

/* WhatsApp popup */
const pop = $('waPop'), waBtn = $('waBtn');
let touched = false;
const showPop = open => { pop.hidden = !open; waBtn.setAttribute('aria-expanded', open); };
waBtn.onclick = () => { touched = true; showPop(pop.hidden); };
$('waClose').onclick = () => { touched = true; showPop(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') showPop(false); });
setTimeout(() => { if (!touched && innerWidth > 1100) { showPop(true); setTimeout(() => { if (!touched) showPop(false); }, 7000); } }, 8000);

/* library animations */
if (window.gsap && window.ScrollTrigger && !still) {
  gsap.registerPlugin(ScrollTrigger);
  window.MotionPathPlugin && gsap.registerPlugin(MotionPathPlugin);

  if (window.Lenis) {
    const lenis = new Lenis({ anchors: { offset: -100 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  if (document.querySelector('.hero')) {
    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .from('.line > span', { yPercent: 110, duration: 1.1, stagger: .13 })
      .from('.hero .sub, .points li, .hero .actions > *', { y: 30, autoAlpha: 0, duration: .7, stagger: .08 }, '-=.6');
    gsap.fromTo('.hero-media img', { scale: 1.15 }, { scale: 1, duration: 2.4, ease: 'power2.out' });
    gsap.to('.hero-media', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.ticker ul', { xPercent: -50, duration: 30, ease: 'none', repeat: -1 });
  }

  const enter = (selector, vars) => $$(selector).forEach(el =>
    gsap.from(el, { autoAlpha: 0, duration: .9, ease: 'power3.out', ...vars, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
  enter('.sec-head', { x: -60 });
  const group = (parent, vars) => $$(parent).forEach(p =>
    gsap.from(p.children, { autoAlpha: 0, duration: .8, ease: 'power3.out', stagger: .1, ...vars, scrollTrigger: { trigger: p, start: 'top 85%', once: true } }));
  group('.facts', { y: 40 });
  group('.bento', { y: 60, scale: .94 });
  group('.why', { y: 40 });
  group('.docs', { y: 50, rotate: 4 });
  group('.faq', { x: 40 });
  group('.foot', { y: 30 });
  enter('.panels', { y: 60 });
  enter('.view', { y: 60 });
  enter('.card, .map', { y: 70 });

  $$('.shot').forEach(shot => {
    gsap.from(shot, { clipPath: 'inset(0 0 0 100%)', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: shot, start: 'top 80%', once: true } });
    gsap.fromTo(shot.querySelector('img'), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: shot, scrub: true } });
  });
  gsap.from('.wordmark', { xPercent: 12, ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* the shipment journey scrolls sideways on wide screens */
  const track = document.querySelector('.track');
  if (track) gsap.matchMedia().add('(min-width: 901px) and (min-height: 620px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
    gsap.timeline({ scrollTrigger: { trigger: '#process', start: 'top top', end: () => '+=' + (distance() + 300), pin: true, scrub: .6, invalidateOnRefresh: true } })
      .to(track, { x: () => -distance(), ease: 'none' }, 0)
      .to('.rail i', { scaleX: 1, ease: 'none' }, 0)
      .to('.rail svg', { x: () => document.querySelector('.rail').clientWidth - 32, ease: 'none' }, 0);
  });

  fly('air');
  addEventListener('load', () => ScrollTrigger.refresh());
}
