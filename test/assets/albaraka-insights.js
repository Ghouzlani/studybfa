/* Al Baraka — analyses
   KPI with month-over-month deltas and sparklines, the 6-month trend with a month-end projection,
   targets by zone, order pipeline, receivables aging, product and sector mix, written findings,
   copy-to-clipboard with a drawn check, and one tooltip for every chart mark.
   Reads the application's globals (state, period, account, calc, money…) and replaces the dashboard renderer. */
(() => {
'use strict';
const D = document;
const MN = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const MF = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const ym = (m, k) => { const [y, mo] = m.split('-').map(Number), t = new Date(y, mo - 1 + k, 1); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
const mShort = m => MN[+m.slice(5) - 1], mLong = m => MF[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const live = () => period === monthNow(), dayNow = () => +today().slice(8);
const daysIn = m => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
const del = () => delivered().filter(canSee);
const inMonth = (m, maxDay) => del().filter(o => o.delivered.slice(0, 7) === m && (!maxDay || +o.delivered.slice(8) <= maxDay));
const agg = a => { const ca = sum(a, o => calc(o).net), m = sum(a, o => calc(o).margin), cost = sum(a, o => calc(o).cost); return { a, ca, m, cost, ttc: sum(a, o => calc(o).ttc), disc: sum(a, o => calc(o).discount), n: a.length, rate: cost ? m / cost * 100 : null, mark: ca ? m / ca * 100 : null, basket: a.length ? ca / a.length : null }; };
const n0 = n => Number(n || 0).toLocaleString('fr-MA', { maximumFractionDigits: 0 });
const n1 = n => Number(n || 0).toLocaleString('fr-MA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const kfmt = n => Math.abs(n) >= 1000 ? (n / 1000).toLocaleString('fr-MA', { maximumFractionDigits: 1 }) + ' k' : n0(n);
const share = (v, t) => t ? v / t * 100 : 0;
const attr = s => esc(s);
const ZC = i => `var(--z${i})`;

const sv = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = {
  up: sv('<path d="M7 17 17 7M9 7h8v8"/>'), down: sv('<path d="M7 7l10 10M17 9v8H9"/>'), flat: sv('<path d="M5 12h14"/>'),
  ok: sv('<path d="m5 12.5 4.2 4.2L19 7"/>'), warn: sv('<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4M12 17.2v.1"/>'),
  info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>'), spark: sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>'),
  trend: sv('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'), coin: sv('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'),
  clock: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), user: sv('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/>')
};

/* ---------- small marks ---------- */
function delta(cur, prev, o = {}) {
  if (cur == null || prev == null || !Number.isFinite(cur) || !Number.isFinite(prev)) return '<span class="dl" data-tone="flat">—</span>';
  let d, txt;
  if (o.pts) { d = cur - prev; txt = n1(Math.abs(d)) + ' pts'; }
  else { if (!prev) return cur ? '<span class="dl" data-tone="good">' + IC.up + 'nouveau</span>' : '<span class="dl" data-tone="flat">—</span>'; d = (cur - prev) / Math.abs(prev) * 100; txt = n1(Math.abs(d)) + ' %'; }
  const dir = Math.abs(d) < 0.05 ? 'flat' : d > 0 ? 'up' : 'down';
  const tone = dir === 'flat' ? 'flat' : (dir === 'up') !== !!o.inverse ? 'good' : 'bad';
  return `<span class="dl" data-tone="${tone}" title="${dir === 'up' ? 'Hausse' : dir === 'down' ? 'Baisse' : 'Stable'}">${IC[dir]}${dir === 'up' ? '+' : dir === 'down' ? '−' : ''}${txt}</span>`;
}

function spark(vals, labels, f) {
  const W = 132, H = 40, n = vals.length, ok = vals.filter(v => v != null);
  if (n < 2 || !ok.length) return '';
  const mx = Math.max(...ok), mn = Math.min(0, ...ok), X = i => 2 + i * (W - 4) / (n - 1), Y = v => H - 3 - ((v - mn) / ((mx - mn) || 1)) * (H - 8);
  const pts = vals.map((v, i) => [X(i), Y(v ?? 0)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const hits = vals.map((v, i) => `<rect class="hit" x="${(X(i) - W / n / 2).toFixed(1)}" y="0" width="${(W / n).toFixed(1)}" height="${H}" data-tip="${attr(`<b>${labels[i]}</b>${f(v)}`)}"/>`).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="sp-a" d="${d}L${X(n - 1)},${H}L${X(0)},${H}Z"/><path class="sp-l" pathLength="1" d="${d}"/><path class="sp-d" d="M${pts[n - 1][0].toFixed(1)},${pts[n - 1][1].toFixed(1)}h0"/>${hits}</svg>`;
}

function kpi(o) {
  return `<article class="kpi card${o.wide ? ' kpi-hero' : ''}"${o.tone ? ` data-tone="${o.tone}"` : ''}>
    <header><span class="kpi-ic" aria-hidden="true">${o.icon || ''}</span><span class="kpi-l">${o.label}</span>${o.copy ? `<button type="button" class="cp" data-copy="${attr(o.copy)}" aria-label="Copier : ${attr(o.label)}" title="Copier"></button>` : ''}</header>
    <div class="metric kpi-v">${o.value}</div>
    <div class="kpi-d">${o.delta || ''}<span class="kpi-c">${o.cmp || ''}</span></div>
    ${o.sub ? `<p class="kpi-sub">${o.sub}</p>` : ''}${o.meter != null ? `<div class="meter" role="img" aria-label="${n0(o.meter)} %"><i style="width:${Math.min(100, Math.max(0, o.meter)).toFixed(1)}%"></i></div>` : ''}${o.spark ? `<div class="kpi-s">${o.spark}</div>` : ''}
  </article>`;
}

const panel = (title, sub, body, cls = '', tools = '') => `<section class="card panel ${cls}"><header class="panel-h"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${tools}</header>${body}</section>`;
const legend = items => `<ul class="lg">${items.map(i => `<li><i style="background:${i.c}"${i.line ? ' class="ln"' : ''}></i>${i.l}${i.v != null ? `<b>${i.v}</b>` : ''}</li>`).join('')}</ul>`;

/* ---------- trend: 6 months, CA area + margin line, month-end projection ---------- */
function trend(rows, proj, showM = true) {
  const W = 760, H = 300, L = 52, R = 18, T = 16, B = 34, n = rows.length;
  const top = Math.max(1, ...rows.map(r => r.ca), proj || 0), step = niceStep(top / 4), mx = step * Math.ceil(top / step);
  const X = i => L + i * (W - L - R) / (n - 1), Y = v => T + (H - T - B) * (1 - v / mx);
  let g = '';
  for (let v = 0; v <= mx + 1e-6; v += step) g += `<line class="gr" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="tk" x="${L - 10}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${kfmt(v)}</text>`;
  const pc = rows.map((r, i) => [X(i), Y(r.ca)]), pm = rows.map((r, i) => [X(i), Y(r.m)]);
  const path = p => p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('');
  const dc = path(pc), dm = path(pm), last = pc[n - 1];
  const projM = proj && proj > rows[n - 1].ca ? `<path class="pj" d="M${last[0].toFixed(1)},${last[1].toFixed(1)}L${last[0].toFixed(1)},${Y(proj).toFixed(1)}"/><circle class="pj-d" cx="${last[0].toFixed(1)}" cy="${Y(proj).toFixed(1)}" r="5"/><text class="pj-t" x="${(last[0] - 10).toFixed(1)}" y="${(Y(proj) + 4).toFixed(1)}" text-anchor="end">fin de mois ≈ ${kfmt(proj)}</text>` : '';
  const xl = rows.map((r, i) => `<text class="tk" x="${X(i).toFixed(1)}" y="${H - 10}" text-anchor="middle">${mShort(r.mo)}${r.mo === monthNow() ? ' ·' : ''}</text>`).join('');
  const hits = rows.map((r, i) => { const w = (W - L - R) / (n - 1), x0 = Math.max(L, X(i) - w / 2), x1 = Math.min(W - R, X(i) + w / 2); return `<rect class="hit" x="${x0.toFixed(1)}" y="${T}" width="${(x1 - x0).toFixed(1)}" height="${H - T - B}" data-x="${X(i).toFixed(1)}" data-tip="${attr(`<b>${mLong(r.mo)}${r.mo === monthNow() ? ' · en cours' : ''}</b><span><i style="background:var(--accent)"></i>CA HT<em>${money(r.ca)}</em></span>${showM ? `<span><i style="background:var(--gold)"></i>Marge brute<em>${money(r.m)}</em></span><span><i></i>Taux de marge<em>${pct(r.rate)}</em></span>` : ''}<span><i></i>${showM ? 'Livraisons' : 'Commandes livrées'}<em>${r.n}</em></span>`)}"/>`; }).join('');
  const dots = pc.map((p, i) => `<circle class="tc-d" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === n - 1 ? 5 : 3.2}"/>`).join('') + (showM ? pm.map(p => `<circle class="tm-d" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3"/>`).join('') : '');
  const endLbl = `<text class="end-l" x="${(last[0] - 10).toFixed(1)}" y="${(last[1] + 20).toFixed(1)}" text-anchor="end">${kfmt(rows[n - 1].ca)}</text>`;
  return `<div class="trend"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${showM ? 'Chiffre d’affaires HT et marge brute sur six mois' : 'Montant HT livré sur six mois'}">
    <defs><linearGradient id="tcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g0"/><stop offset="1" class="g1"/></linearGradient></defs>
    ${g}<line class="base" x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}"/>
    <path class="tc-a" d="${dc}L${last[0].toFixed(1)},${Y(0)}L${L},${Y(0)}Z"/><path class="tc-l" pathLength="1" d="${dc}"/>${showM ? `<path class="tm-l" pathLength="1" d="${dm}"/>` : ''}
    ${projM}${dots}${endLbl}${xl}<line class="xh" x1="0" x2="0" y1="${T}" y2="${H - B}"/>${hits}</svg></div>`;
}
function trendSum(rows, showM = true) {
  const closed = rows.filter(r => r.mo !== monthNow()), best = [...closed].sort((x, y) => y.ca - x.ca)[0];
  const g = []; for (let i = 1; i < closed.length; i++) if (closed[i - 1].ca) g.push((closed[i].ca - closed[i - 1].ca) / closed[i - 1].ca * 100);
  const avg = g.length ? g.reduce((s, x) => s + x, 0) / g.length : null, ca = sum(rows, r => r.ca), m = sum(rows, r => r.m);
  const cell = (l, v, e) => `<div><span>${l}</span><strong>${v}</strong>${e ? `<em>${e}</em>` : ''}</div>`;
  return `<div class="trend-sum">${cell('Cumul 6 mois', kfmt(ca) + ' DH', sum(rows, r => r.n) + ' livraisons')}${showM ? cell('Marge cumulée', kfmt(m) + ' DH', 'taux de marque ' + pct(ca ? m / ca * 100 : null)) : cell('Panier moyen', kfmt(sum(rows, r => r.n) ? ca / sum(rows, r => r.n) : 0) + ' DH', 'par commande livrée')}${cell('Meilleur mois', best ? mShort(best.mo) : '—', best ? money(best.ca) : '')}${showM ? cell('Croissance mensuelle', avg == null ? '—' : (avg >= 0 ? '+' : '−') + n1(Math.abs(avg)) + ' %', 'moyenne des mois clos') : cell('Mois avec achats', rows.filter(r => r.n).length + ' / ' + rows.length, 'sur six mois')}</div>`;
}
function niceStep(v) { const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1)))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }

/* ---------- segmented bar (part of a whole, ≤ 6 parts) ---------- */
function segbar(parts, fmt) {
  const t = parts.reduce((s, p) => s + p.v, 0);
  if (!t) return '<p class="empty">Aucune donnée pour cette période.</p>';
  return `<div class="seg" role="img" aria-label="${attr(parts.map(p => p.l + ' ' + fmt(p.v)).join(', '))}">${parts.filter(p => p.v > 0).map(p => `<i style="flex:${p.v};background:${p.c}" data-tip="${attr(`<b>${p.l}</b><span><i style="background:${p.c}"></i>${fmt(p.v)}<em>${n1(share(p.v, t))} %</em></span>`)}"></i>`).join('')}</div>` +
    `<ul class="seg-lg">${parts.map(p => `<li><i style="background:${p.c}"></i><span>${p.l}</span><b>${fmt(p.v)}</b><em>${n0(share(p.v, t))} %</em></li>`).join('')}</ul>`;
}

/* ---------- targets by zone (bullet bars) ---------- */
function objectives(a, zs) {
  const t = targets(), p = live() ? daysIn(period) / Math.max(1, dayNow()) : 1;
  const rows = zs.map(i => { const ca = sum(a.filter(o => o.zone === i), o => calc(o).net); return { i, ca, t: t[i] || 0, proj: ca * p }; });
  const scale = Math.max(1, ...rows.map(r => Math.max(r.t, r.ca, live() ? r.proj : 0))) * 1.08;
  return `<div class="obj">${rows.map(r => {
    const done = r.t ? r.ca / r.t * 100 : null, paceOk = r.t ? r.proj >= r.t : null;
    const badge = done == null ? '<span class="pill" data-tone="flat">Non fixé</span>' : done >= 100 ? `<span class="pill" data-tone="good">${IC.ok}${n0(done)} %</span>` : `<span class="pill" data-tone="${live() ? (paceOk ? 'good' : 'warn') : 'bad'}">${live() ? (paceOk ? IC.trend : IC.warn) : IC.warn}${n0(done)} %</span>`;
    return `<div class="obj-r"><div class="obj-h"><span class="sw" style="background:${ZC(r.i)}"></span><strong>${zones[r.i]}</strong><span class="muted">Commercial ${r.i + 1}</span>${badge}</div>
      <div class="obj-t" data-tip="${attr(`<b>${zones[r.i]}</b><span><i style="background:${ZC(r.i)}"></i>CA HT<em>${money(r.ca)}</em></span><span><i></i>Objectif<em>${r.t ? money(r.t) : 'non fixé'}</em></span>${live() ? `<span><i></i>Projection fin de mois<em>${money(r.proj)}</em></span>` : ''}`)}">
        <i class="obj-f" style="width:${(r.ca / scale * 100).toFixed(1)}%;background:${ZC(r.i)}"></i>${live() && r.proj > r.ca ? `<i class="obj-p" style="left:${(r.ca / scale * 100).toFixed(1)}%;width:${((r.proj - r.ca) / scale * 100).toFixed(1)}%;--c:${ZC(r.i)}"></i>` : ''}${r.t ? `<em class="obj-k" style="left:${(r.t / scale * 100).toFixed(1)}%"></em>` : ''}</div>
      <div class="obj-n"><span>${money(r.ca)}</span><span class="muted">${r.t ? 'objectif ' + money(r.t) : ''}</span></div></div>`;
  }).join('')}</div>${live() ? '<p class="foot"><i class="obj-p-s"></i>Projection au rythme actuel · <i class="obj-k-s"></i>Objectif</p>' : '<p class="foot"><i class="obj-k-s"></i>Objectif du mois</p>'}`;
}

/* ---------- order pipeline for the month ---------- */
function pipeline() {
  const a = visibleOrders().filter(o => o.date.slice(0, 7) === period), st = ['en_attente', 'validee', 'affectee', 'livree'];
  const rows = st.map(k => { const x = a.filter(o => o.status === k); return { k, n: x.length, v: sum(x, o => calc(o).ttc) }; }), mx = Math.max(1, ...rows.map(r => r.n));
  const refused = a.filter(o => o.status === 'refusee').length, decided = a.filter(o => o.status !== 'en_attente').length;
  return `<div class="pipe">${rows.map((r, i) => `<div class="pipe-r" data-tip="${attr(`<b>${statusLabel[r.k]}</b><span><i></i>Commandes<em>${r.n}</em></span><span><i></i>Montant TTC<em>${money(r.v)}</em></span>`)}"><span class="pipe-i">${i + 1}</span><span class="pipe-l">${statusLabel[r.k]}</span><div class="pipe-b"><i style="width:${Math.max(r.n ? 4 : 0, r.n / mx * 100).toFixed(1)}%" data-status="${r.k}"></i></div><b>${r.n}</b><span class="pipe-v">${kfmt(r.v)} DH</span></div>`).join('')}</div>
    <div class="pipe-f"><div><span>Validées</span><strong>${decided ? n0((decided - refused) / decided * 100) + ' %' : '—'}</strong></div><div><span>Refusées</span><strong>${refused}</strong></div><div><span>En retard</span><strong>${visibleOrders().filter(late).length}</strong></div></div>`;
}

/* ---------- receivables aging ---------- */
function aging() {
  const open = visibleOrders().filter(o => balance(o) > 0), now = new Date(today() + 'T12:00:00');
  const age = o => Math.round((now - new Date(o.invoice.date + 'T12:00:00')) / 864e5);
  const B = [['0 – 30 j', 0, 30, 'var(--a1)'], ['31 – 60 j', 31, 60, 'var(--a2)'], ['61 – 90 j', 61, 90, 'var(--a3)'], ['+ 90 j', 91, 1e9, 'var(--a4)']];
  const parts = B.map(b => ({ l: b[0], c: b[3], v: sum(open.filter(o => age(o) >= b[1] && age(o) <= b[2]), balance) }));
  const total = sum(open, balance), byClient = {};
  open.forEach(o => { byClient[o.clientId] = (byClient[o.clientId] || 0) + balance(o); });
  const top = Object.entries(byClient).sort((x, y) => y[1] - x[1]).slice(0, 3);
  return `<div class="ag-h"><span>Encours total</span><strong>${money(total)}</strong><em>${open.length} facture${open.length > 1 ? 's' : ''}</em></div>${segbar(parts, money)}
    ${top.length ? `<ul class="debtors">${top.map(([id, v]) => { const c = client(id); return `<li><button type="button" class="link" onclick="clientDetails(${+id})">${esc(c?.name || '—')}</button><span class="muted">${c ? zones[c.zone] : ''}</span><b>${money(v)}</b><em>${n0(share(v, total))} %</em></li>`; }).join('')}</ul>` : ''}`;
}

/* ---------- top products ---------- */
function products(a) {
  const rows = state.products.map(p => { const l = a.flatMap(o => o.items).filter(x => x.productId === p.id), ca = sum(l, x => x.net), cost = sum(l, x => x.cost); return { p, ca, q: sum(l, x => x.qty), r: cost ? (ca - cost) / cost * 100 : null }; }).filter(x => x.ca > 0).sort((x, y) => y.ca - x.ca).slice(0, 6);
  if (!rows.length) return '<p class="empty">Aucune vente livrée sur la période.</p>';
  const mx = rows[0].ca, t = sum(a, o => calc(o).net);
  return `<ol class="rank">${rows.map((x, i) => `<li data-tip="${attr(`<b>${esc(x.p.name)}</b><span><i></i>CA HT<em>${money(x.ca)}</em></span><span><i></i>Quantité<em>${x.q}</em></span><span><i></i>Part du CA<em>${n1(share(x.ca, t))} %</em></span>`)}"><span class="rk">${i + 1}</span><span class="rn">${esc(x.p.name)}</span><div class="rb"><i style="width:${(x.ca / mx * 100).toFixed(1)}%"></i></div><b>${money(x.ca)}</b>${mg(x.r)}</li>`).join('')}</ol>`;
}

/* ---------- written findings, computed ---------- */
function findings(cur, prev, pm, zs, proj) {
  const out = [], push = (tone, html) => out.push({ tone, html }), T = sum(zs, i => targets()[i] || 0);
  if (prev.ca) { const d = (cur.ca - prev.ca) / prev.ca * 100; push(d >= 0 ? 'good' : 'warn', `Le CA HT ${d >= 0 ? 'progresse' : 'recule'} de <b>${n1(Math.abs(d))} %</b> par rapport à ${mShort(pm)}${live() ? ' à la même date' : ''}.`); }
  if (live() && T) { const r = proj / T * 100; push(r >= 100 ? 'good' : 'warn', `Au rythme actuel, le mois finirait vers <b>${money(proj)}</b>, soit <b>${n0(r)} %</b> de l’objectif.`); }
  if (zs.length > 1 && cur.ca) { const zc = zs.map(i => ({ i, v: sum(cur.a.filter(o => o.zone === i), o => calc(o).net) })).sort((x, y) => y.v - x.v); push('info', `<b>${zones[zc[0].i]}</b> mène avec ${money(zc[0].v)}, soit ${n0(share(zc[0].v, cur.ca))} % du CA ; ${zones[zc.at(-1).i]} ferme la marche.`); }
  const pr = state.products.map(p => { const l = cur.a.flatMap(o => o.items).filter(x => x.productId === p.id), ca = sum(l, x => x.net), cost = sum(l, x => x.cost); return { p, ca, r: cost ? (ca - cost) / cost * 100 : null }; }).filter(x => x.ca > 0);
  const weak = pr.filter(x => x.r != null && x.r < 25).sort((x, y) => x.r - y.r)[0];
  if (weak) push(weak.r < 10 ? 'bad' : 'warn', `<b>${esc(weak.p.name)}</b> a la marge la plus faible du mois : ${pct(weak.r)}. À surveiller avant toute remise.`);
  if (cur.disc > 0) push('info', `Les remises ont réduit la marge de <b>${money(cur.disc)}</b> ce mois-ci.`);
  const open = visibleOrders().filter(o => balance(o) > 0), old = open.filter(o => (new Date(today()) - new Date(o.invoice.date)) / 864e5 > 30);
  if (old.length) push('bad', `<b>${old.length} facture${old.length > 1 ? 's' : ''}</b> impayée${old.length > 1 ? 's' : ''} depuis plus de 30 jours, pour ${money(sum(old, balance))}.`);
  const wait = visibleOrders().filter(o => o.status === 'en_attente').length, lt = visibleOrders().filter(late).length;
  if (wait || lt) push(lt ? 'warn' : 'info', `${wait} commande${wait > 1 ? 's' : ''} en attente de validation${lt ? ` et <b>${lt} livraison${lt > 1 ? 's' : ''} en retard</b>` : ''}.`);
  if (!out.length) push('good', 'Aucun point d’attention pour cette période.');
  const icon = { good: IC.ok, warn: IC.warn, bad: IC.warn, info: IC.info };
  return `<ul class="finds">${out.slice(0, 6).map(f => `<li data-tone="${f.tone}"><span class="fi">${icon[f.tone]}</span><p>${f.html}</p></li>`).join('')}</ul>`;
}

/* ---------- executive dashboard: patron and commercial ---------- */
function exec() {
  const commercial = is('commercial'), zs = commercial ? [account.zone] : [0, 1, 2, 3];
  const cur = agg(monthOrders()), pm = ym(period, -1), prev = agg(inMonth(pm, live() ? dayNow() : 0));
  const cmp = `vs ${mShort(pm)}${live() ? ' à date' : ''}`;
  const ms = Array.from({ length: 6 }, (_, i) => ym(period, i - 5)), series = ms.map(mo => ({ ...agg(inMonth(mo)), mo }));
  const lab = ms.map(mLong), proj = live() ? cur.ca / Math.max(1, dayNow()) * daysIn(period) : 0, T = sum(zs, i => targets()[i] || 0);
  const clients = state.clients.filter(canClient), debtTotal = sum(clients, debt), openInv = visibleOrders().filter(o => balance(o) > 0).length;
  const billed = cur.ttc, collected = sum(cur.a, o => paid(o)), rec = billed ? collected / billed * 100 : null;
  const prevRec = prev.ttc ? sum(prev.a, o => paid(o)) / prev.ttc * 100 : null;
  const comm = commission(delivered().filter(canSee), period), commPrev = commission(delivered().filter(canSee), pm);
  const per = mLong(period), name = commercial ? 'Mes résultats · ' + zones[account.zone] : 'Vue d’ensemble';
  const tone = cur.rate == null ? '' : mBand(cur.rate) === 'high' ? 'good' : mBand(cur.rate) === 'mid' ? 'warn' : 'bad';

  const k1 = kpi({ wide: 1, icon: IC.coin, label: 'Chiffre d’affaires HT', value: money(cur.ca), copy: `Chiffre d’affaires HT · ${per} : ${money(cur.ca)}`, delta: delta(cur.ca, prev.ca), cmp, spark: spark(series.map(s => s.ca), lab, money), sub: T ? `Objectif ${money(T)} · <b>${n0(share(cur.ca, T))} %</b> atteint${live() ? ` · fin de mois estimée ${money(proj)}` : ''}` : 'Objectif non fixé', meter: T ? share(cur.ca, T) : null });
  const k2 = kpi({ icon: IC.trend, label: 'Marge brute', value: money(cur.m), copy: `Marge brute · ${per} : ${money(cur.m)}`, delta: delta(cur.m, prev.m), cmp, spark: spark(series.map(s => s.m), lab, money), sub: `Taux de marque ${pct(cur.mark)}` });
  const k3 = kpi({ icon: IC.spark, tone, label: 'Taux de marge', value: mg(cur.rate), copy: `Taux de marge · ${per} : ${pct(cur.rate)}`, delta: delta(cur.rate, prev.rate, { pts: 1 }), cmp, spark: spark(series.map(s => s.rate), lab, pct), sub: `Remises accordées ${money(cur.disc)}` });
  const k4 = kpi({ icon: IC.ok, label: 'Livraisons du mois', value: String(cur.n), copy: `Livraisons · ${per} : ${cur.n}`, delta: delta(cur.n, prev.n), cmp, spark: spark(series.map(s => s.n), lab, v => v + ' livraisons'), sub: `Panier moyen ${cur.basket == null ? '—' : money(cur.basket)}` });
  const k5 = kpi({ label: 'Panier moyen HT', value: cur.basket == null ? '—' : money(cur.basket), copy: `Panier moyen HT · ${per} : ${cur.basket == null ? '—' : money(cur.basket)}`, delta: delta(cur.basket, prev.basket), cmp });
  const k6 = kpi({ label: 'Factures du mois encaissées', value: rec == null ? '—' : n1(rec) + ' %', copy: `Factures du mois encaissées : ${rec == null ? '—' : n1(rec) + ' %'}`, delta: delta(rec, prevRec, { pts: 1 }), cmp, meter: rec });
  const k7 = kpi({ label: 'Créances TTC · tous mois', value: money(debtTotal), copy: `Créances TTC : ${money(debtTotal)}`, cmp: `${openInv} facture${openInv > 1 ? 's' : ''} ouvertes · ${clients.filter(x => risk(x) === 'Élevé').length} client(s) à risque élevé` });
  const k8 = kpi({ label: 'Commissions du mois', value: money(comm), copy: `Commissions · ${per} : ${money(comm)}`, delta: delta(comm, commPrev), cmp: `vs ${mShort(pm)} · 2 % des encaissements HT` });

  const sectors = state.sectors.map((s, i) => ({ l: esc(s.name), c: `var(--s${i % 4 + 1})`, v: sum(cur.a.filter(o => client(o.clientId)?.sectorId === s.id), o => calc(o).net) }));
  const pays = ['especes', 'cheque', 'credit'].map((k, i) => ({ l: methodLabel[k], c: ['var(--s1)', 'var(--s3)', 'var(--s4)'][i], v: sum(cur.a.filter(o => o.payment === k), o => calc(o).ttc) }));
  const tools = `<div class="seg-tabs" role="group" aria-label="Séries">${legend([{ l: 'CA HT', c: 'var(--accent)' }, { l: 'Marge brute', c: 'var(--gold)', line: 1 }])}</div>`;

  return heading(name, commercial ? 'Suivez vos ventes, objectifs et clients.' : 'Situation financière et commerciale du grossiste.') + periodControl() +
    `<div class="kpis kpis-1">${k1}${k2}${k3}${k4}</div><div class="kpis kpis-2">${k5}${k6}${k7}${k8}</div>
    <div class="grid g-trend">${panel('Chiffre d’affaires et marge', `Six derniers mois · ${live() ? 'mois en cours projeté' : 'mois clos'}`, trend(series, proj) + trendSum(series), 'span-2', tools)}${panel('Analyse du mois', per, findings(cur, prev, pm, zs, proj), 'finds-p')}</div>
    <div class="grid g-3">${panel(commercial ? 'Mon objectif' : 'Objectifs par zone', 'CA HT livré face à l’objectif', objectives(cur.a, zs))}${panel('Pipeline des commandes', 'Commandes saisies ce mois', pipeline())}${panel('Encours clients', 'Ancienneté des factures impayées', aging())}</div>
    <div class="grid g-2">${panel('Meilleures ventes', 'Produits classés par CA HT, taux de marge à droite', products(cur.a))}${panel('Ventes par secteur', 'Part du CA HT livré du mois', segbar(sectors, money) + `<h4 class="sub-h">Mode de paiement à la livraison</h4>` + segbar(pays, money))}</div>
    <div class="quicklinks">${commercial ? quick('Nouvelle commande', 'new') + quick('Mes clients', 'clients') : quick('Objectifs mensuels', 'targets') + quick('Clients & créances', 'clients') + quick('Classement ABC', 'abc')}</div>
    <h2 class="sectiontitle">Performance commerciale & zones</h2>${zonePerformance(cur.a, zs)}<h2 class="sectiontitle">Ventes et marges par produit</h2>${productPerformance(cur.a)}<h2 class="sectiontitle">Clients et créances</h2>${table(['Client', 'Zone', 'Encours TTC', 'Risque'], clients.filter(x => debt(x) > 0).sort((x, y) => debt(y) - debt(x)).map(x => [esc(x.name), zones[x.zone], money(debt(x)), `<span class="tag" data-status="${risk(x) === 'Élevé' ? 'refusee' : risk(x) === 'Moyen' ? 'en_attente' : 'livree'}">${risk(x)}</span>`]))}<h2 class="sectiontitle">Factures impayées</h2>${unpaidTable()}<h2 class="sectiontitle">Classement ABC</h2>${abcBlock(cur.a)}`;
}

/* ---------- analytics for the operational roles ---------- */
function opsBlock() {
  const r = account.role, out = [];
  const ms = Array.from({ length: 6 }, (_, i) => ym(period, i - 5)), series = ms.map(mo => ({ ...agg(inMonth(mo)), mo }));
  if (r === 'superviseur' || r === 'manager') {
    const cur = agg(monthOrders()), proj = live() ? cur.ca / Math.max(1, dayNow()) * daysIn(period) : 0;
    out.push(`<div class="grid g-trend">${panel('Chiffre d’affaires et marge', 'Six derniers mois', trend(series, proj) + trendSum(series), 'span-2', legend([{ l: 'CA HT', c: 'var(--accent)' }, { l: 'Marge brute', c: 'var(--gold)', line: 1 }]))}${panel('Pipeline des commandes', 'Commandes saisies ce mois', pipeline())}</div>`);
    out.push(`<div class="grid g-2">${panel('Objectifs par zone', 'CA HT livré face à l’objectif', objectives(cur.a, [0, 1, 2, 3]))}${panel('Encours clients', 'Ancienneté des factures impayées', aging())}</div>`);
  } else if (r === 'livreur') {
    const mine = visibleOrders(), todo = mine.filter(o => o.status === 'affectee'), done = mine.filter(o => o.status === 'livree' && o.delivered.slice(0, 7) === period);
    const st = [{ l: 'À livrer, à l’heure', c: 'var(--s1)', v: todo.filter(o => !late(o)).length }, { l: 'En retard', c: 'var(--bad)', v: todo.filter(late).length }, { l: 'Livrées ce mois', c: 'var(--good)', v: done.length }];
    const pay = ['especes', 'cheque'].map((k, i) => ({ l: methodLabel[k], c: ['var(--s1)', 'var(--s3)'][i], v: sum(mine.flatMap(o => o.payments).filter(p => p.method === k && p.date.slice(0, 7) === period), p => p.amount) }));
    pay.push({ l: 'Reste à encaisser', c: 'var(--s4)', v: sum(mine, balance) });
    out.push(`<div class="grid g-2">${panel('Ma tournée', 'Commandes affectées et livrées', segbar(st, v => v + ' cmd'))}${panel('Encaissements', 'Montants TTC reçus ce mois et solde ouvert', segbar(pay, money))}</div>`);
  } else if (r === 'client') {
    const mine = visibleOrders(), months = ms.map(mo => ({ ...agg(mine.filter(o => o.status === 'livree' && o.delivered.slice(0, 7) === mo)), mo }));
    const st = ['en_attente', 'validee', 'affectee', 'livree', 'refusee'].map((k, i) => ({ l: statusLabel[k], c: ['var(--warn)', 'var(--s1)', 'var(--s3)', 'var(--good)', 'var(--bad)'][i], v: mine.filter(o => o.status === k).length }));
    out.push(`<div class="grid g-trend">${panel('Mes achats', 'Montant HT livré, six derniers mois', trend(months, 0, false) + trendSum(months, false), 'span-2', legend([{ l: 'Achats HT', c: 'var(--accent)' }]))}${panel('Mes commandes', 'Par état', segbar(st, v => v + ' cmd'))}</div>`);
  }
  return out.length ? `<h2 class="sectiontitle">Analyse visuelle</h2>${out.join('')}` : '';
}

/* ---------- renderers ---------- */
const base = window.dashboard;
window.dashboard = function () {
  if (!account) return '';
  if (is('patron') || is('commercial')) return exec();
  const h = base(), i = h.indexOf('<div class="quicklinks">');
  return i < 0 ? h + opsBlock() : h.slice(0, i) + opsBlock() + h.slice(i);
};
/* simple count tiles on the operational pages */
window.stat = (t, v) => `<article class="kpi card kpi-mini"><header><span class="kpi-l">${t}</span></header><div class="metric kpi-v">${v}</div></article>`;

/* ---------- one tooltip for every chart mark ---------- */
const tip = D.createElement('div'); tip.id = 'vt'; tip.setAttribute('role', 'tooltip'); D.body.append(tip);
let tipOn = null;
const place = e => { const w = tip.offsetWidth, h = tip.offsetHeight; let x = e.clientX + 16, y = e.clientY + 16; if (x + w > innerWidth - 8) x = e.clientX - w - 16; if (y + h > innerHeight - 8) y = e.clientY - h - 16; tip.style.transform = `translate(${x}px,${y}px)`; };
D.addEventListener('pointerover', e => {
  const t = e.target.closest?.('[data-tip]'); if (!t || t === tipOn) return;
  tipOn = t; tip.innerHTML = t.getAttribute('data-tip'); tip.classList.add('on'); place(e);
  const svg = t.closest('svg'), xh = svg?.querySelector('.xh');
  if (xh && t.dataset.x) { xh.setAttribute('x1', t.dataset.x); xh.setAttribute('x2', t.dataset.x); xh.classList.add('on'); }
});
D.addEventListener('pointermove', e => { if (tipOn) place(e); }, { passive: true });
D.addEventListener('pointerout', e => {
  if (!tipOn) return; const to = e.relatedTarget; if (to && tipOn.contains(to)) return;
  const xh = tipOn.closest('svg')?.querySelector('.xh'); if (xh) xh.classList.remove('on');
  tipOn = null; tip.classList.remove('on');
});

/* ---------- copy with a drawn check ---------- */
const CHECK = '<span class="t-success-check" data-state="out" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="m5 12.5 4.2 4.2L19 7"/></svg></span>';
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {
    const a = D.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; D.body.append(a); a.select();
    let ok = false; try { ok = D.execCommand('copy'); } catch (e2) {} a.remove(); return ok;
  }
}
D.addEventListener('click', async e => {
  const b = e.target.closest('.cp'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const t = b.dataset.copy || '', ok = await copyText(t);
  if (!ok) { window.abSay && window.abSay('Copie impossible dans ce navigateur', 'bad'); return; }
  clearTimeout(b._t); b.classList.add('done'); b.innerHTML = CHECK;
  const c = b.firstChild; void c.offsetWidth; c.setAttribute('data-state', 'in');
  b.setAttribute('aria-label', 'Copié'); b._t = setTimeout(() => { b.classList.remove('done'); b.innerHTML = ''; b.setAttribute('aria-label', 'Copier'); }, 1800);
  window.abSay && window.abSay('Copié · ' + (t.length > 60 ? t.slice(0, 58) + '…' : t));
}, true);
})();
