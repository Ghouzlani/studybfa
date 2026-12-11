/* Al Baraka — motion & interface
   Loaded after the application script. Same motion vocabulary as the founder's portfolio:
   Lenis smooth scrolling, GSAP + ScrollTrigger reveals, SplitText line rises, expo.out easing,
   a paper crumple when switching between light and dark. */
(() => {
'use strict';
const D = document, root = D.documentElement, Q = (s, r = D) => [...r.querySelectorAll(s)], G = id => D.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const HAS = !!(window.gsap && window.ScrollTrigger);
const MO = HAS && !RM;
/* the demo keeps everything in memory; the real app uses this browser's storage */
const DEMO = typeof demoStore !== 'undefined';
const store = DEMO ? demoStore : { getItem: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, setItem: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} } };
if (HAS) { gsap.registerPlugin(ScrollTrigger); if (window.SplitText) gsap.registerPlugin(SplitText); }
if (MO) root.classList.add('anim');

const svg = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  moon: svg('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>'),
  check: svg('<path d="m5 12.5 4.2 4.2L19 7"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>')
};
window.abIcon = IC;

/* ================= theme: the page crumples and opens out in the other mode ================= */
const themeBtn = G('themeBtn'), meta = D.querySelector('meta[name=theme-color]');
const paint = t => {
  root.dataset.theme = t; store.setItem('ab-theme', t);
  if (meta) meta.content = t === 'dark' ? '#13110F' : '#F3EDE2';
  themeBtn.innerHTML = t === 'dark' ? IC.sun : IC.moon;
  themeBtn.setAttribute('aria-label', t === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
  themeBtn.title = themeBtn.getAttribute('aria-label');
};
paint(store.getItem('ab-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
themeBtn.onclick = () => { const n = root.dataset.theme === 'dark' ? 'light' : 'dark'; window.HGPaper ? HGPaper.theme(() => paint(n)) : paint(n); };
const cmd = G('cmdBtn'); if (cmd) cmd.innerHTML = IC.search + '<span>Rechercher</span><kbd>Ctrl K</kbd>';

/* ================= smooth scroll ================= */
let lenis = null;
if (MO && window.Lenis) {
  lenis = new Lenis({ duration: 1.1, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
}
const toTop = () => { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else scrollTo(0, 0); };
window.scrollToEl = sel => { const el = D.querySelector(sel); if (!el) return; if (lenis) lenis.scrollTo(el, { offset: -110 }); else el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); };
/* a dialog holds the page still underneath it */
const box = G('dialogBox');
new MutationObserver(() => { if (lenis) box.hidden ? lenis.start() : lenis.stop(); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });

/* ================= header, reading progress ================= */
const hdr = D.querySelector('header'), bar = D.createElement('div');
bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true'); D.body.prepend(bar);
let lastY = 0, maxY = 1;
const measure = () => { maxY = Math.max(1, root.scrollHeight - innerHeight); };
measure(); addEventListener('resize', measure);
if ('ResizeObserver' in window) new ResizeObserver(measure).observe(D.body);
addEventListener('scroll', () => {
  const y = scrollY;
  hdr.classList.toggle('is-scrolled', y > 12);
  hdr.classList.toggle('is-hidden', y > lastY && y > 420);
  lastY = y;
  bar.style.transform = `scaleX(${Math.min(1, y / maxY)})`;
}, { passive: true });

/* ================= auto-hide scrollbars ================= */
const showBar = el => { el.classList.add('is-scrolling'); clearTimeout(el.__sb); el.__sb = setTimeout(() => el.classList.remove('is-scrolling'), 900); };
addEventListener('scroll', e => { const t = e.target === D || e.target === D.body ? root : e.target; if (t instanceof Element) showBar(t); }, { capture: true, passive: true });
/* reaching for the right edge of the window reveals the page scrollbar too */
if (FINE) addEventListener('pointermove', e => { if (e.clientX > innerWidth - 22) showBar(root); }, { passive: true });

/* ================= toast after each save ================= */
const toast = D.createElement('div'); toast.id = 'toast'; toast.setAttribute('role', 'status'); D.body.append(toast);
let tt;
const say = m => { toast.innerHTML = IC.check + '<span></span>'; toast.lastChild.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2400); };
const u0 = window.update; window.update = function () { u0(); say(DEMO ? 'Modifications enregistrées dans la démo' : 'Modifications enregistrées'); };

/* ================= animated figures ================= */
function count(host) {
  const el = host.querySelector('.mg') || host, final = el.textContent;
  const m = final.match(/-?\d[\d.\s  ]*(?:,\d+)?/);
  if (!m || !MO) return;
  const raw = m[0].trim(), comma = raw.includes(',');
  const clean = comma ? raw.replace(/[.\s  ]/g, '').replace(',', '.') : raw.replace(/[\s  ]/g, '');
  const end = parseFloat(clean); if (!isFinite(end) || Math.abs(end) < 1) return;
  const dec = (clean.split('.')[1] || '').length, grouped = comma || /[\s  ]/.test(raw);
  const pre = final.slice(0, m.index), post = final.slice(m.index + m[0].length - (m[0].length - m[0].trimEnd().length));
  const fmt = v => grouped ? v.toLocaleString('fr-MA', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
  const o = { v: 0 };
  gsap.to(o, { v: end, duration: 1.6, ease: 'expo.out', onUpdate: () => { el.textContent = pre + fmt(o.v) + post; }, onComplete: () => { el.textContent = final; } });
}

/* ================= reveals ================= */
const splits = [];
function rise(el, delay = 0) {
  if (!el) return null;
  if (!MO || !window.SplitText) { el.style.visibility = 'visible'; return null; }
  const sp = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'sl' }); splits.push(sp);
  gsap.set(el, { visibility: 'visible' });
  return gsap.from(sp.lines, { yPercent: 115, duration: 1.4, stagger: .1, ease: 'expo.out', delay, onComplete: () => sp.revert() });
}
let triggers = [], lastKey = null;
function settle() {
  /* everything shown at once: used without motion and when the same page is drawn again after a save */
  Q('#app .chart').forEach(c => c.classList.add('in'));
  Q('#app h1').forEach(h => h.style.visibility = 'visible');
}
function enter() {
  if (!account) return;
  triggers.forEach(t => t.kill()); triggers = [];
  splits.splice(0).forEach(s => s.revert());
  const app = G('app'), key = account.user + '|' + page;
  const fresh = key !== lastKey; lastKey = key;
  if (!MO || !fresh) { settle(); if (HAS) ScrollTrigger.refresh(); return; }
  gsap.set(app, { opacity: 1, y: 0 });
  const head = app.querySelector('.hero-dash,.dashboard-intro');
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  if (head) {
    tl.fromTo(head.querySelector('.eyebrow'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, 0);
    const r = rise(head.querySelector('h1'), .05); if (r) tl.add(r, 0);
    tl.fromTo(Q('p,.hero-actions', head), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1, stagger: .08 }, .35);
  }
  /* headline figures arrive together and count up */
  const firstStats = Q('#app .stats .card').filter(c => c.getBoundingClientRect().top < innerHeight);
  if (firstStats.length) {
    tl.fromTo(firstStats, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.2, stagger: .06 }, head ? .45 : 0);
    tl.call(() => firstStats.forEach(c => Q('.metric', c).forEach(count)), null, head ? .55 : .1);
  }
  /* section titles rise line by line, their rule draws across */
  Q('#app .sectiontitle').forEach(el => {
    gsap.set(el, { '--k': 0 });
    el.style.visibility = 'hidden';
    triggers.push(ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => {
      rise(el);
      gsap.to(el, { '--k': 1, duration: 1.4, ease: 'expo.inOut' });
    } }));
  });
  /* leaves of paper slide in as they come into view */
  const leaves = Q('#app .card,#app .toolbar,#app .quicklinks,#app .note,#app .notice,#app > p').filter(el => !firstStats.includes(el) && !el.closest('.hero-dash'));
  gsap.set(leaves, { opacity: 0, y: 34 });
  triggers.push(...ScrollTrigger.batch(leaves, {
    start: 'top 92%', once: true,
    onEnter: els => {
      gsap.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .07, ease: 'expo.out', overwrite: true });
      els.forEach(el => {
        if (el.classList.contains('chart')) setTimeout(() => el.classList.add('in'), 150);
        Q('.metric', el).forEach(count);
        Q('.bar span', el).forEach(b => gsap.from(b, { width: 0, duration: 1.6, ease: 'expo.out', delay: .2 }));
        const rows = Q('tbody tr', el).slice(0, 14);
        if (rows.length > 1) gsap.from(rows, { opacity: 0, y: 12, duration: .8, stagger: .035, ease: 'expo.out', delay: .15 });
      });
    }
  }));
  requestAnimationFrame(() => ScrollTrigger.refresh());
}
new MutationObserver(enter).observe(G('app'), { childList: true });

/* leaving a page: the sheet lifts away before the next one is laid down */
const go0 = window.go;
window.go = function (p) {
  if (!account || p === page || !MO) { go0(p); if (p !== page) toTop(); return; }
  gsap.to('#app', { opacity: 0, y: -14, duration: .22, ease: 'power2.in', overwrite: true, onComplete: () => { go0(p); toTop(); gsap.set('#app', { opacity: 1, y: 0 }); } });
};
const lo0 = window.logout;
window.logout = function () { lastKey = null; lo0(); toTop(); };

/* ================= login sheet ================= */
const login = G('login');
function loginIn() {
  if (login.hidden) return;
  const h = login.querySelector('h1');
  if (!MO) { h.style.visibility = 'visible'; return; }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo(login.querySelector('.eyebrow'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1 }, .1);
  const r = rise(h, .1); if (r) tl.add(r, .1);
  tl.fromTo(login.querySelector('.login-copy p'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.1 }, .5)
    .fromTo(login.querySelector('.card'), { opacity: 0, y: 70, rotate: -1.5 }, { opacity: 1, y: 0, rotate: 0, duration: 1.5 }, .25)
    .fromTo(Q('.card label,.card form>button', login), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .9, stagger: .07 }, .6);
}
new MutationObserver(loginIn).observe(login, { attributes: true, attributeFilter: ['hidden'] });
loginIn();
/* the ink sheet leans toward the pointer */
if (MO && FINE) {
  const card = login.querySelector('.card');
  const rx = gsap.quickTo(card, 'rotationX', { duration: 1, ease: 'power3.out' }), ry = gsap.quickTo(card, 'rotationY', { duration: 1, ease: 'power3.out' });
  gsap.set(card, { transformPerspective: 1400 });
  login.addEventListener('pointermove', e => { const r = card.getBoundingClientRect(); rx(((e.clientY - r.top) / r.height - .5) * -5); ry(((e.clientX - r.left) / r.width - .5) * 6); });
  login.addEventListener('pointerleave', () => { rx(0); ry(0); });
}

/* ================= navigation: the gold marker slides to the active page ================= */
let pillAt = null;
function pill() {
  const n = G('nav'), a = n.querySelector('button.active'); if (!a || n.querySelector('.nav-pill')) return;
  const row = getComputedStyle(n).flexDirection === 'row';
  const p = D.createElement('span'); p.className = 'nav-pill'; p.setAttribute('aria-hidden', 'true'); n.prepend(p);
  const to = row ? { left: a.offsetLeft, top: a.offsetTop, width: a.offsetWidth, height: a.offsetHeight, right: 'auto' } : { top: a.offsetTop, height: a.offsetHeight };
  if (MO && pillAt && pillAt.row === row) { gsap.set(p, pillAt.v); gsap.to(p, { ...to, duration: .7, ease: 'expo.out' }); }
  else Object.keys(to).forEach(k => { p.style[k] = typeof to[k] === 'number' ? to[k] + 'px' : to[k]; });
  pillAt = { row, v: to };
  if (row) n.scrollTo({ left: a.offsetLeft - 20, behavior: MO ? 'smooth' : 'auto' });
}
new MutationObserver(pill).observe(G('nav'), { childList: true });
addEventListener('resize', () => { const o = G('nav').querySelector('.nav-pill'); if (o) o.remove(); pillAt = null; pill(); });

/* ================= light that follows the pointer on paper ================= */
if (FINE) D.addEventListener('pointermove', e => {
  const c = e.target.closest && e.target.closest('.card'); if (!c) return;
  const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
}, { passive: true });

/* ================= command palette (Ctrl/⌘ + K) ================= */
const pal = D.createElement('div'); pal.id = 'pal'; pal.hidden = true;
pal.innerHTML = '<div class="pal-box" role="dialog" aria-label="Recherche rapide"><input id="palq" placeholder="Aller à une page, un client, une commande…" autocomplete="off"><ul id="pall" data-lenis-prevent></ul></div>';
D.body.append(pal);
const nz = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); let sel = 0, cur = [];
const all = () => {
  if (!account) return [];
  const it = menus[account.role].map(([p, n]) => ({ t: n, s: 'Page', f: () => go(p) }));
  state.clients.filter(canClient).forEach(c => it.push({ t: c.name, s: 'Client', f: () => clientDetails(c.id) }));
  visibleOrders().slice().sort((a, b) => b.id - a.id).forEach(o => it.push({ t: 'Commande #' + o.id + ' · ' + o.clientName, s: 'Commande', f: () => detailsOrder(o.id) }));
  it.push({ t: 'Changer le thème', s: 'Action', f: () => themeBtn.click() }, { t: 'Se déconnecter', s: 'Action', f: () => logout() });
  return it;
};
const draw = () => {
  const q = nz(G('palq').value.trim()); cur = all().filter(x => nz(x.t + ' ' + x.s).includes(q)).slice(0, 8); sel = Math.min(sel, Math.max(0, cur.length - 1));
  G('pall').innerHTML = cur.map((x, i) => `<li class="${i === sel ? 'on' : ''}" data-i="${i}"><span>${x.t.replace(/</g, '&lt;')}</span><small>${x.s}</small></li>`).join('') || '<li><span>Aucun résultat</span></li>';
};
const open = () => { if (!account) return; pal.hidden = false; lenis && lenis.stop(); G('palq').value = ''; sel = 0; draw(); G('palq').focus(); };
const shut = () => { pal.hidden = true; if (lenis && box.hidden) lenis.start(); };
const run = i => { const x = cur[i]; shut(); if (x) x.f(); };
if (cmd) cmd.onclick = open;
G('palq').oninput = () => { sel = 0; draw(); };
pal.onclick = e => { if (e.target === pal) shut(); const li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); };
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? open() : shut(); return; }
  if (pal.hidden) { if (e.key === 'Escape' && !box.hidden) closeDialog(); return; }
  if (e.key === 'Escape') shut();
  else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, cur.length); draw(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + cur.length) % Math.max(1, cur.length); draw(); }
  else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
});
box.addEventListener('click', e => { if (e.target === box) closeDialog(); });
})();
