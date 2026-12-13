/* Al Baraka — interface & motion
   Loaded after the application script. Motion follows the transitions.dev token scale:
   each page enters once, figures count up, the menu marker slides, charts draw once,
   saves and copies confirm with a glass toast and a drawn check. Nothing moves on scroll. */
(() => {
'use strict';
const D = document, root = D.documentElement, Q = (s, r = D) => [...r.querySelectorAll(s)], G = id => D.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HAS = !!window.gsap;
const MO = HAS && !RM;
/* the demo keeps everything in memory; the real app uses this browser's storage */
const DEMO = typeof demoStore !== 'undefined';
const store = DEMO ? demoStore : { getItem: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, setItem: (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} } };

const svg = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  moon: svg('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>'),
  check: svg('<path d="m5 12.5 4.2 4.2L19 7"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>')
};

/* ================= theme ================= */
const themeBtn = G('themeBtn'), meta = D.querySelector('meta[name=theme-color]');
const paint = t => {
  root.dataset.theme = t; store.setItem('ab-theme', t);
  if (meta) meta.content = t === 'dark' ? '#06080C' : '#EEF1F5';
  themeBtn.innerHTML = t === 'dark' ? IC.sun : IC.moon;
  themeBtn.setAttribute('aria-label', t === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre');
  themeBtn.title = themeBtn.getAttribute('aria-label');
};
paint(store.getItem('ab-theme') || 'dark');
themeBtn.onclick = () => paint(root.dataset.theme === 'dark' ? 'light' : 'dark');
const cmd = G('cmdBtn'); if (cmd) cmd.innerHTML = IC.search + '<span>Rechercher…</span><kbd>Ctrl K</kbd>';

window.scrollToEl = sel => { const el = D.querySelector(sel); if (el) el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); };
const box = G('dialogBox');

/* ================= top bar shadow once the page scrolls ================= */
const hdr = D.querySelector('header');
addEventListener('scroll', () => hdr.classList.toggle('is-scrolled', scrollY > 4), { passive: true });

/* ================= auto-hide scrollbars ================= */
const showBar = el => { el.classList.add('is-scrolling'); clearTimeout(el.__sb); el.__sb = setTimeout(() => el.classList.remove('is-scrolling'), 900); };
addEventListener('scroll', e => { const t = e.target === D || e.target === D.body ? root : e.target; if (t instanceof Element) showBar(t); }, { capture: true, passive: true });
if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { if (e.clientX > innerWidth - 22) showBar(root); }, { passive: true });

/* ================= glass toast: rises, draws its check, a light sweeps across ================= */
const toast = D.createElement('div'); toast.id = 'toast'; toast.className = 't-toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
toast.innerHTML = '<span class="t-success-check" data-state="out" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.2 4.2L19 7"/></svg></span><span class="tx"></span><i class="sheen" aria-hidden="true"></i>';
D.body.append(toast);
let tt;
const say = (m, tone) => {
  const c = toast.firstChild, sh = toast.lastChild;
  toast.querySelector('.tx').textContent = m; toast.dataset.tone = tone || 'good';
  c.setAttribute('data-state', 'out'); sh.classList.remove('go'); void toast.offsetWidth;
  toast.classList.add('is-open'); c.setAttribute('data-state', 'in'); sh.classList.add('go');
  clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('is-open'), 3200);
};
window.abSay = say;
const u0 = window.update; window.update = function () { u0(); say(DEMO ? 'Modifications enregistrées dans la démo' : 'Modifications enregistrées'); };

/* ================= figures count up ================= */
function count(host) {
  const el = host.querySelector('.mg') || host, final = el.textContent;
  if (el.querySelector && el.querySelector('*') && el !== host.querySelector('.mg')) return;
  const m = final.match(/-?\d[\d.\s  ]*(?:,\d+)?/);
  if (!m || !MO) return;
  const raw = m[0].trim(), comma = raw.includes(',');
  const clean = comma ? raw.replace(/[.\s  ]/g, '').replace(',', '.') : raw.replace(/[\s  ]/g, '');
  const end = parseFloat(clean); if (!isFinite(end) || Math.abs(end) < 1) return;
  const dec = (clean.split('.')[1] || '').length, grouped = comma || /[\s  ]/.test(raw);
  const pre = final.slice(0, m.index), post = final.slice(m.index + m[0].trimEnd().length);
  const fmt = v => grouped ? v.toLocaleString('fr-MA', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
  const o = { v: 0 };
  gsap.to(o, { v: end, duration: .9, ease: 'power3.out', onUpdate: () => { el.textContent = pre + fmt(o.v) + post; }, onComplete: () => { el.textContent = final; } });
}

/* ================= page entrance: once per page, never tied to scrolling ================= */
let lastKey = null;
function enter() {
  if (!account) return;
  const key = account.user + '|' + page, fresh = key !== lastKey; lastKey = key;
  const app = G('app');
  if (!MO || !fresh) return;
  /* charts draw once on page entry; the class goes away so later re-renders stay still */
  app.classList.add('anim'); clearTimeout(app.__anim); app.__anim = setTimeout(() => app.classList.remove('anim'), 1500);
  const head = Q('#app .hero-dash,#app .dashboard-intro');
  const tiles = Q('#app .kpi').filter(c => c.getBoundingClientRect().top < innerHeight);
  gsap.fromTo(head, { opacity: 0, y: 8, filter: 'blur(3px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .4, ease: 'power3.out', clearProps: 'filter' });
  if (tiles.length) {
    gsap.fromTo(tiles, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, stagger: .04, ease: 'power3.out', delay: .06, clearProps: 'transform' });
    tiles.forEach(c => Q('.metric', c).forEach(count));
  }
}
new MutationObserver(enter).observe(G('app'), { childList: true });

const go0 = window.go;
window.go = function (p) {
  if (!account || p === page || !MO) { go0(p); return; }
  gsap.to('#app', { opacity: 0, duration: .12, ease: 'power1.in', overwrite: true, onComplete: () => { go0(p); scrollTo(0, 0); gsap.to('#app', { opacity: 1, duration: .15 }); } });
};
const lo0 = window.logout;
window.logout = function () { lastKey = null; lo0(); };

/* ================= login ================= */
const login = G('login');
function loginIn() {
  if (login.hidden || !MO) return;
  gsap.fromTo(login, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out' });
  gsap.fromTo(Q('.login-copy > *, .card > *', login), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .35, stagger: .04, delay: .1, ease: 'power2.out' });
}
new MutationObserver(loginIn).observe(login, { attributes: true, attributeFilter: ['hidden'] });
loginIn();

/* ================= navigation: the active marker slides to the selected page ================= */
let pillAt = null;
function pill() {
  const n = G('nav'), a = n.querySelector('button.active'); if (!a || n.querySelector('.nav-pill')) return;
  const row = getComputedStyle(n).flexDirection === 'row';
  const p = D.createElement('span'); p.className = 'nav-pill'; p.setAttribute('aria-hidden', 'true'); n.prepend(p);
  const to = row ? { left: a.offsetLeft, top: a.offsetTop, width: a.offsetWidth, height: a.offsetHeight, right: 'auto' } : { top: a.offsetTop, height: a.offsetHeight };
  if (MO && pillAt && pillAt.row === row) { gsap.set(p, pillAt.v); gsap.to(p, { ...to, duration: .3, ease: 'power3.out' }); }
  else Object.keys(to).forEach(k => { p.style[k] = typeof to[k] === 'number' ? to[k] + 'px' : to[k]; });
  pillAt = { row, v: to };
  if (row) n.scrollTo({ left: a.offsetLeft - 16, behavior: MO ? 'smooth' : 'auto' });
}
new MutationObserver(pill).observe(G('nav'), { childList: true });
addEventListener('resize', () => { const o = G('nav').querySelector('.nav-pill'); if (o) o.remove(); pillAt = null; pill(); });

/* ================= command palette (Ctrl/⌘ + K) ================= */
const pal = D.createElement('div'); pal.id = 'pal'; pal.hidden = true;
pal.innerHTML = '<div class="pal-box" role="dialog" aria-label="Recherche rapide"><input id="palq" placeholder="Aller à une page, un client, une commande…" autocomplete="off" aria-label="Rechercher"><ul id="pall"></ul></div>';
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
const open = () => { if (!account) return; pal.hidden = false; G('palq').value = ''; sel = 0; draw(); G('palq').focus(); };
const shut = () => { pal.hidden = true; };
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
