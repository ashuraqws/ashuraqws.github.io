import { PROJELER, HESAP, KOK } from './projeler.js';
import { sahneKur } from './sahne.js';
const $ = s => document.querySelector(s), sakin = matchMedia('(prefers-reduced-motion:reduce)').matches, bekle = ms => new Promise(r => setTimeout(r, ms));
const el = (ad, oz = {}, ...ic) => { const e = document.createElement(ad); for (const k in oz) k in e && k !== 'list' ? e[k] = oz[k] : e.setAttribute(k, oz[k]); e.append(...ic); return e; };
const acilan = new Map(PROJELER.map(p => [p.id, p]));

/* ---------- Sayfa ---------- */
const menu = $('#derinlik ol'), duraklar = [...PROJELER]; let bolumler = [$('#zirve')], bag = [];
const menuEkle = (id, ad) => { const a = el('a', { href: '#' + id }, el('span', {}, ad)); menu.append(el('li', {}, a)); bag.push(a); };
function durakEkle(p, i) {
  const ana = p.git ? el('a', { className: 'ana', href: p.git, target: '_blank', rel: 'noopener' }, "GitHub'da gör")
    : el('button', { type: 'button', className: 'ana', 'data-ac': encodeURIComponent(p.id), 'aria-label': `${p.ad}: ${p.dugme}` }, ...(p.cisim ? [el('img', { src: `varlik/${p.id}.webp`, alt: '', width: 72, height: 45 })] : []), p.dugme);
  const alt = el('div', { className: 'dugmeler' }, ana); if (p.panel) alt.append(el('button', { type: 'button', className: 'cam', 'data-ac': p.id + '/panel', 'aria-label': `${p.ad} paneline gir` }, 'Panele gir'));
  const not = (p.not || '') + (p.panel ? ' Panel kullanıcı adı ve şifre ister.' : ''), b = el('section', { id: p.id, className: 'durak' + (i % 2 ? '' : ' sagda') }, el('div', { className: 'ic' }, el('h2', {}, p.ad), el('p', {}, p.yazi || ''), ...(not ? [el('p', { className: 'not' }, not)] : []), alt));
  $('#projeler').append(b); bolumler.push(b); menuEkle(p.id, p.ad);
}
menuEkle('zirve', 'Gökyüzü'); PROJELER.forEach(durakEkle);

/* Başlık: harfler rüzgarda gibi genişler */
const baslik = $('#baslik'); let harfler = [];
function baslikYaz(n) {
  const say = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on'][n] || n; baslik.setAttribute('aria-label', `Bulutların ardında ${say} proje var`);
  baslik.replaceChildren(...['Bulutların', `ardında ${say}`, 'proje var'].map(s => el('span', { className: 's', 'aria-hidden': 'true' }, ...[...s].map(c => el('i', {}, c === ' ' ? '\u00a0' : c))))); harfler = [...baslik.querySelectorAll('i')].map(e => ({ e, w: 96 })); olc();
}
function olc() { harfler.forEach(h => { const r = h.e.getBoundingClientRect(); h.x = r.left + r.width / 2; h.y = r.top + scrollY + r.height / 2; }); }
baslikYaz(PROJELER.length); document.fonts?.ready.then(() => { olc(); kaydi(); }); addEventListener('resize', olc);

/* ---------- Gökyüzü ---------- */
let gok = null;
try { gok = sahneKur($('#gok'), { sakin, duraklar: [{}, ...PROJELER] }); } catch (e) { console.warn('3D açılamadı', e); document.documentElement.classList.add('yedek'); $('#gok').replaceWith($('#gok').cloneNode()); }
const konum = () => { const o = scrollY + innerHeight / 2, m = bolumler.map(b => b.offsetTop + b.offsetHeight / 2); if (o <= m[0]) return 0; for (let i = 1; i < m.length; i++) if (o < m[i]) { const k = (o - m[i - 1]) / (m[i] - m[i - 1]), e = k * k * (3 - 2 * k); return i - 1 + e; } return m.length - 1; };
let secili = -1, imX = -999, imY = -999;
function kaydi() {
  const p = konum(); gok?.git(p); $('#metre').textContent = `${(Math.round((bolumler.length - p) * 100) * 10).toLocaleString('tr-TR')} m`; const s = Math.round(p);
  if (s !== secili) { secili = s; bag.forEach((a, i) => i === s ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  // yazı da cisimle birlikte bulutun içinden çıkar
  if (gok) { bolumler.forEach((b, i) => { b.firstElementChild.style.opacity = Math.max(0, Math.min(1, (.46 - Math.abs(p - i)) / .26)).toFixed(2); }); gok.yaziAlani(bolumler[s].firstElementChild.getBoundingClientRect()); }
  bolumler.forEach((b, i) => { if (i && Math.abs(p - i) < 1.1) b.querySelector('h2').style.setProperty('--w', ((duraklar[i - 1].ad.length > 10 ? 84 : 116) - Math.min(1, Math.abs(p - i)) * 34).toFixed(1) + '%'); });
}
addEventListener('scroll', kaydi, { passive: true }); addEventListener('resize', kaydi); kaydi(); gok?.atla(konum()); gok?.basla();
let bas = performance.now();
(function dalga(z) { // yalnız en üstteyken
  requestAnimationFrame(dalga); if (scrollY > innerHeight || !$('#acik').hidden || document.hidden) return; const g = ((z || 0) - bas) / 1000;
  for (const h of harfler) { const d = Math.hypot(h.x - imX, (h.y - scrollY - imY) * 1.4), hed = 92 + 34 * Math.exp(-d * d / 16000) + (sakin ? 0 : 24 * Math.exp(-Math.pow((h.x / innerWidth - g * .7 + .25) * 5, 2))); h.w += (hed - h.w) * .12; const y = h.w.toFixed(1) + '%'; if (y !== h.y0) h.e.style.setProperty('--w', h.y0 = y); }
})();
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { imX = e.clientX; imY = e.clientY; } gok?.imlec(e.clientX, e.clientY); document.documentElement.style.setProperty('--aci', (e.clientX / innerWidth * 220 + e.clientY / innerHeight * 80 + 150).toFixed(0) + 'deg');
  if (e.pointerType === 'mouse') document.body.style.cursor = !e.target.closest('a,button') && cisimNo(e) >= 0 ? 'pointer' : ''; }, { passive: true });
const cisimNo = e => { const i = gok?.altinda(e.clientX, e.clientY) ?? -1; return i > 0 && i <= duraklar.length ? i : -1; };

/* ---------- Proje açma ---------- */
const pencere = $('#acik'), cerceve = $('#cerceve'), yazi = $('#yukleniyor'); let acikNo = null, sira = 0, donus = null;
const adres = (p, panel) => p.url || KOK + (panel ? p.panel : p.id + '/');
function coz() { const m = location.hash.match(/^#\/([^/]+)(\/panel)?$/), p = m && acilan.get(decodeURIComponent(m[1])); return p && (!m[2] || p.panel) ? { p, panel: !!m[2] } : null; }
async function goster({ p, panel }, hemen) {
  const no = ++sira, i = duraklar.indexOf(p) + 1, kapali = pencere.hidden; acikNo = p.id;
  cerceve.querySelector('iframe')?.remove(); $('#acikAd').textContent = p.ad; document.title = `${p.ad}${panel ? ' paneli' : ''} · qws`;
  const g = $('#gecis'); g.hidden = !p.panel; g.textContent = panel ? p.dugme : 'Panele gir'; g.dataset.ac = panel ? p.id : p.id + '/panel';
  yazi.textContent = `${p.ad}${panel ? ' paneli' : ''} yükleniyor${p.boyut && !panel ? ` (${p.boyut})` : ''}`;
  const f = el('iframe', { title: p.ad + (panel ? ' paneli' : ''), allow: 'fullscreen; gamepad; autoplay; accelerometer; gyroscope; clipboard-write; screen-wake-lock' }); f.src = adres(p, panel);
  const gec = setTimeout(() => { if (no === sira) yazi.replaceChildren('Beklenenden uzun sürdü. İnternetini kontrol et ya da ', el('a', { href: f.src, target: '_blank', rel: 'noopener' }, 'yeni sekmede aç')); }, 25000);
  f.onload = () => { clearTimeout(gec); if (no !== sira) return; f.classList.add('hazir'); f.focus(); };
  if (kapali) { document.body.classList.add('dalis', 'kilit'); $('#sayfa').inert = $('#derinlik').inert = true; if (gok && !hemen) { gok.dal(i); await bekle(sakin ? 220 : 950); if (no !== sira) return; } pencere.hidden = false; pencere.offsetWidth; }
  cerceve.append(f); pencere.classList.add('gor'); $('#geri').focus({ preventScroll: true });
  setTimeout(() => { if (no === sira) gok?.dur(); }, 400);
}
async function gizle() {
  const no = ++sira; acikNo = null; document.title = 'qws · Projeler'; if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  gok?.basla(); gok?.cik(); pencere.classList.remove('gor'); document.body.classList.remove('dalis', 'kilit'); $('#sayfa').inert = $('#derinlik').inert = false; donus?.focus({ preventScroll: true });
  await bekle(350); if (no !== sira) return; cerceve.querySelector('iframe')?.remove(); pencere.hidden = true;
}
const esle = hemen => { const c = coz(); c ? goster(c, hemen) : acikNo && gizle(); };
function ac(yol) { const degis = acikNo !== null; if (!degis) donus = document.activeElement; history[degis ? 'replaceState' : 'pushState']({ ic: 1 }, '', '#/' + yol); esle(); }
addEventListener('popstate', () => esle());
$('#geri').onclick = () => { if (history.state?.ic) history.back(); else { history.replaceState(null, '', location.pathname); gizle(); } };
$('#tam').onclick = () => document.fullscreenElement ? document.exitFullscreen() : pencere.requestFullscreen?.().catch(() => {});
if (!pencere.requestFullscreen) $('#tam').hidden = true; document.addEventListener('fullscreenchange', () => { $('#tam').textContent = document.fullscreenElement ? 'Küçült' : 'Tam ekran'; });
addEventListener('keydown', e => { if (e.key === 'Escape' && acikNo && !document.fullscreenElement) $('#geri').click(); });
addEventListener('click', e => {
  const b = e.target.closest('[data-ac]'); if (b) return ac(b.dataset.ac);
  const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); const h = document.getElementById(a.hash.slice(1)); h.scrollIntoView({ behavior: sakin ? 'auto' : 'smooth', block: h.id === 'zirve' ? 'start' : 'center' }); if (e.detail === 0) { h.tabIndex = -1; h.focus({ preventScroll: true }); } return; }
  if (e.target.closest('a,button,#acik')) return; gok?.dokun(e.clientX, e.clientY); const i = cisimNo(e); if (i > 0) { gok.vur(i); const p = duraklar[i - 1]; p.git ? open(p.git, '_blank', 'noopener') : ac(encodeURIComponent(p.id)); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) gok?.dur(); else if (!acikNo) gok?.basla(); });

/* ---------- GitHub'daki yeni projeler ---------- */
async function yeniler() {
  let l; try { l = JSON.parse(sessionStorage.getItem('qws-repolar')); } catch {}
  if (!l) { const c = await fetch(`https://api.github.com/users/${HESAP}/repos?per_page=100&sort=created`); if (!c.ok) return; l = (await c.json()).filter(r => !r.fork && !r.archived).map(r => ({ id: r.name, yazi: r.description, sayfa: r.has_pages, git: r.html_url })); try { sessionStorage.setItem('qws-repolar', JSON.stringify(l)); } catch {} }
  const yeni = l.filter(r => !PROJELER.some(p => p.id === r.id) && r.id.toLowerCase() !== `${HESAP}.github.io` && r.id !== HESAP); if (!yeni.length) return;
  yeni.forEach(r => { const p = { id: r.id, ad: r.id, yazi: r.yazi, dugme: 'Aç', git: r.sayfa ? '' : r.git }; if (r.sayfa) acilan.set(r.id, p); duraklar.push(p); durakEkle(p, duraklar.length - 1); gok?.yildizEkle(duraklar.length); });
  baslikYaz(duraklar.length); kaydi();
}
esle(true); yeniler().catch(() => {}).finally(() => { if (!acikNo) esle(true); });
if (location.hash.length > 1 && !location.hash.startsWith('#/')) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'auto', block: 'center' });
window.__gok = { gok, konum };
