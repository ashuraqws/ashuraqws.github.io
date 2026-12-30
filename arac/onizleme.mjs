// Artifact önizlemesi: arac/cikti/onizleme klasörüne kopya çıkarır. Artifact başka siteyi içinde açamaz, projeler orada bağlantı olarak görünür.
import fs from 'node:fs'; import { buildSync } from 'esbuild';
const hedef = 'arac/cikti/onizleme', gecici = 'kaynak/.onizleme.js'; fs.mkdirSync(hedef, { recursive: true });
let s = fs.readFileSync('kaynak/ana.js', 'utf8'); const d = (a, b) => { if (s.split(a).length !== 2) throw new Error('bulunamadı: ' + a); s = s.replace(a, () => b); };
d('const m = location.hash.match(', "const m = (self.__yol || '').match(");
d("history[degis ? 'replaceState' : 'pushState']({ ic: 1 }, '', '#/' + yol); esle();", "self.__yol = '#/' + yol; esle();");
d("if (history.state?.ic) history.back(); else { history.replaceState(null, '', location.pathname); gizle(); }", "self.__yol = ''; gizle();");
d('cerceve.append(f);', "clearTimeout(gec); yazi.replaceChildren('Bu önizlemede projeler içeride açılmaz. Yayındaki sitede burada açılacak. ', el('a', { href: f.src, target: '_blank', rel: 'noopener' }, 'Yeni sekmede aç'));");
fs.writeFileSync(gecici, s); try { buildSync({ entryPoints: [gecici], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: hedef + '/ana.js' }); } finally { fs.unlinkSync(gecici); }
fs.writeFileSync(hedef + '/index.html', fs.readFileSync('index.html', 'utf8').replace('</title>', '</title>\n<meta name="claude:search" content="Proje sitesinin deneme sürümü. Gökyüzü temalı, 3B bulutların arkasından çıkan krom Q ve üç proje: F3P Salon, F3P Ekran, Element Çarkı. Aşağı kaydırarak gezilir.">'));
fs.copyFileSync('stil.css', hedef + '/stil.css'); fs.cpSync('varlik', hedef + '/varlik', { recursive: true });
