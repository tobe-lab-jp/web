/* content/*.json と HTML から、公開用の dist/ を作る
   1) 入力チェック  2) データ JS の生成  3) 画像の縮小  4) HTML の事前生成 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { JSDOM } = require('jsdom');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.env.OUT || path.join(ROOT, 'dist'));
const errors = [];

/* ---------- 読み込みと入力チェック ---------- */
function load(name, isList = true){
  const file = `content/${name}.json`;
  let d;
  try { d = JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')); }
  catch (e) { errors.push(`${file} を読み込めません: ${e.message}`); return isList ? [] : {}; }
  if (isList && !Array.isArray(d)){ errors.push(`${file} は一覧の形ではありません`); return []; }
  return d;
}
const str = v => (v == null ? '' : String(v)).trim();
const bi = v => ({ ja: str(v && v.ja), en: str(v && v.en) });
const filled = v => !!(v && (v.ja || v.en));

function date(v, where){
  const s = str(v).slice(0, 10);
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const iso = m && `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  const d = iso && new Date(iso + 'T00:00:00Z');
  if (!d || isNaN(d) || d.toISOString().slice(0,10) !== iso){ errors.push(`${where}: 日付「${s}」が正しくありません（例 2027-02-27）`); return ''; }
  return iso;
}
function url(v, where){
  const s = str(v);
  if (s && !/^https?:\/\//.test(s)) errors.push(`${where}: URL は https:// から入力してください（入力値: ${s}）`);
  return s;
}
function image(v, where){
  const s = str(v).replace(/^\//, '');
  if (!s) return '';
  const p = path.resolve(ROOT, s);
  if (!p.startsWith(path.join(ROOT, 'assets') + path.sep) || !fs.existsSync(p)) errors.push(`${where}: 画像「${s}」が見つかりません`);
  return s;
}
function need(v, where){ if (!str(v && typeof v === 'object' ? v.ja : v)) errors.push(`${where}: 必須項目が空です`); }
function uniqueIds(list, label){
  const seen = new Set();
  list.forEach(x => { if (seen.has(x.id)) errors.push(`${label}: ID「${x.id}」が重複しています`); seen.add(x.id); });
  return list;
}
const autoId = (v, fallback, where) => {
  const s = str(v) || fallback;
  if (!/^[A-Za-z0-9_-]+$/.test(s)) errors.push(`${where}: ID は半角の英数字とハイフンで入力してください（入力値: ${s}）`);
  return s;
};

function readData(){
  const labels = load('labels', false);
  const s = load('site', false), forms = s.forms || {};
  const gallery = load('gallery').map((g, i) => ({ src: image(g.photo, `写真 ${i+1}件目`), ja: str(g.ja), en: str(g.en), home: !!g.home }));
  const posts = load('instagram').map((p, i) => {
    const w = `インスタの投稿 ${i+1}件目`; need(p.url, w + ' 投稿のURL');
    const u = url(p.url, w + ' URL').replace(/instagram\.com\/[^/]+\/(p|reel|tv)\//, 'instagram.com/$1/');
    if (!/instagram\.com\/(p|reel|tv)\/[\w-]+/.test(u)) throw new Error(w + ' は投稿のURL（instagram.com/p/…）にしてください');
    return { url: u.split('?')[0].replace(/\/?$/, '/'), image: image(p.image, w + ' 画像'), ja: str(p.ja), en: str(p.en) };
  });
  const site = {
    posts,
    email: str(s.email), instagram: url(s.instagram, 'サイト設定 Instagram'), facebook: url(s.facebook, 'サイト設定 Facebook'),
    featured: str(s.featured),
    showEmptyContactIcons: !!s.showEmptyContactIcons, showContactOnHome: s.showContactOnHome !== false,
    gallery: gallery.filter(g => g.home).map(({ src, ja, en }) => ({ src, ja, en })),
    galleryAll: gallery.filter(g => g.src).map(({ src, ja, en }) => ({ src, ja, en })),
    forms: { participant: url(forms.participant, '参加登録フォーム'), presentation: url(forms.presentation, '発表応募フォーム'), staff: url(forms.staff, 'スタッフ応募フォーム'), member: url(forms.member, 'メンバー参加フォーム') }
  };

  const events = uniqueIds(load('events').map((e, i) => {
    const w = `イベント ${i+1}件目`; need(e.title, w + ' タイトル');
    const d = date(e.date, w);
    const o = {
      id: autoId(e.id, 'event-' + (d || i + 1), w), type: str(e.type) || 'symposium', sort: str(e.sort) || d, tbd: !d,
      place: bi(e.place), venue: bi(e.venue), venueUrl: url(e.venueUrl, w + ' 地図URL'), address: str(e.address), title: bi(e.title), theme: bi(e.theme), desc: bi(e.desc), capacity: bi(e.capacity),
      program: (e.program || []).map(p => ({ time: str(p.time), title: bi(p.title), speaker: bi(p.speaker) })),
      photos: (e.photos || []).map(p => ({ src: image(p.src, w + ' 写真'), caption: bi(p.caption) })).filter(p => p.src),
      link: url(e.link, w + ' 申込URL'), linkLabel: bi(e.linkLabel),
      // トップに出すときに使う項目（冒頭・開催概要・前後の予定）
      heroTitle: bi(e.heroTitle), lead: bi(e.lead), venueShort: bi(e.venueShort), fee: bi(e.fee), note: bi(e.note),
      flyer: image(e.flyer, w + ' フライヤー'),
      stats: (e.stats || []).map(x => ({ big: str(x.big), unit: str(x.unit), label: bi(x.label) })).filter(x => x.big),
      around: (e.around || []).map(x => ({ when: str(x.when), text: bi(x.text) })).filter(x => x.when || filled(x.text)),
      aroundNote: bi(e.aroundNote)
    };
    if (d){ o.date = d; o.time = str(e.time); }
    if (filled(bi(e.season))) o.season = bi(e.season);
    if (o.link && !filled(o.linkLabel)) o.linkLabel = { ja: '詳細・申込', en: 'Details' };
    return o;
  }), 'イベント');
  if (site.featured && !events.some(e => e.id === site.featured))
    errors.push(`サイト設定 トップに出すイベントのID「${site.featured}」のイベントがありません（空欄なら自動で選びます）`);

  const deadlines = load('deadlines').map((e, i) => {
    const w = `締切 ${i+1}件目`; need(e.title, w + ' タイトル');
    const d = date(e.date, w);
    const o = { id: autoId(e.id, 'dl-' + (i + 1), w), type: str(e.type) || 'deadline', tbd: !d, sort: str(e.sort) || d,
      title: bi(e.title), place: bi(e.place), desc: bi(e.desc), related: str(e.related) };
    if (d) o.date = d;
    return o;
  });

  const news = uniqueIds(load('news').map((n, i) => {
    const w = `お知らせ ${i+1}件目`; need(n.title, w + ' タイトル'); need(n.date, w + ' 日付');
    const d = date(n.date, w);
    const o = { id: autoId(n.id, `n-${d}-${i+1}`, w), date: d, tag: str(n.tag) || 'notice', title: bi(n.title), link: str(n.link) };
    if (o.link && /^\s*(javascript|data):/i.test(o.link)) errors.push(`${w}: リンクが不正です`);
    if (filled(bi(n.summary))) o.summary = bi(n.summary);
    return o;
  }), 'お知らせ');

  const members = load('members').map((m, i) => {
    const w = `メンバー ${i+1}件目（${str(m.name && m.name.ja)}）`; need(m.name, w + ' 氏名');
    const c = m.contact || {};
    return { core: m.core !== false, alumni: m.alumni === true, presenter: m.presenter === true, name: bi(m.name), role: bi(m.role), field: bi(m.field), country: bi(m.country), inst: bi(m.inst),
      photo: image(m.photo, w), contact: { instagram: url(c.instagram, w + ' Instagram'), facebook: url(c.facebook, w + ' Facebook'),
      linkedin: url(c.linkedin, w + ' LinkedIn'), email: str(c.email), web: url(c.web, w + ' Web') } };
  });

  const presentations = load('presentations').map((x, i) => {
    const w = `発表 ${i+1}件目`; need(x.title, w + ' タイトル');
    return { id: autoId(x.id, 'pres-' + (i + 1), w), group: str(x.group) || 'A', kind: str(x.kind) || 'research', title: bi(x.title), presenter: bi(x.presenter), affiliation: bi(x.affiliation), summary: bi(x.summary) };
  });

  const sponsors = load('sponsors').map((x, i) => {
    const w = `協賛 ${i+1}件目`; need(x.name, w + ' 名称'); need(x.image, w + ' ロゴ画像');
    return { id: autoId(x.id, 'sponsor-' + (i + 1), w), tier: str(x.tier) || 'support', name: bi(x.name), role: bi(x.role), url: url(x.url, w + ' URL'), image: image(x.image, w) };
  });

  const activity = uniqueIds(load('activity').map((x, i) => {
    const w = `募集・企画 ${i+1}件目`; need(x.title, w + ' タイトル');
    const o = { id: autoId(x.id, 'act-' + (i + 1), w), state: str(x.state) || 'ongoing', date: date(x.date, w), until: date(x.until, w),
      title: bi(x.title), summary: bi(x.summary), group: str(x.group), items: (x.items || []).map(i => ({ when: bi(i.when), title: bi(i.title) })), short: bi(x.short), when: bi(x.when), image: image(x.image, w), link: str(x.link), linkLabel: bi(x.linkLabel) };
    if (o.link && /^\s*(javascript|data):/i.test(o.link)) errors.push(`${w}: リンクが不正です`);
    if (o.link && !filled(o.linkLabel)) o.linkLabel = { ja: 'くわしく見る', en: 'Read more' };
    return o;
  }), '募集・企画');

  // トップページの文章（3つの扉・参加する・理念・検索結果に出る説明）
  const h = load('home', false);
  const COLORS = ['y', 'p', 'b'];
  const color = (v, where) => { const c = str(v) || 'y'; if (!COLORS.includes(c)) errors.push(`${where}: 色は y / p / b のどれかです（入力値: ${c}）`); return c; };
  const home = {
    seo: { title: str(h.seo && h.seo.title), description: str(h.seo && h.seo.description) },
    doors: (h.doors || []).map((d, i) => {
      const w = `トップ 3つの扉 ${i+1}件目`; need(d.title, w + ' 見出し');
      return { id: d.id ? autoId(d.id, '', w) : '', color: color(d.color, w), image: image(d.image, w + ' 画像'), title: bi(d.title), text: bi(d.text) };
    }),
    doorsNote: bi(h.doorsNote),
    roles: (h.roles || []).map((r, i) => {
      const w = `トップ 参加する ${i+1}件目`; need(r.title, w + ' 見出し');
      const form = str(r.form);
      if (form && !(form in site.forms)) errors.push(`${w}: フォームの種類「${form}」はありません（participant / presentation / staff / member）`);
      return { color: color(r.color, w), form, title: bi(r.title), short: bi(r.short), button: bi(r.button), more: bi(r.more) };
    }),
    about: { lede: bi(h.about && h.about.lede), sub: bi(h.about && h.about.sub), body: ((h.about && h.about.body) || []).map(bi).filter(filled) }
  };

  const js = (...pairs) => '/* 自動生成。編集は content/ の JSON か Pages CMS で */\n' +
    pairs.map(([n, v]) => `const ${n} = ${JSON.stringify(v, null, 2)};`).join('\n') + '\n';
  return {
    'config.js': js(['SITE', site]),
    'events.js': js(['EVENTS', events], ['DEADLINES', deadlines]),
    'news.js': js(['NEWS_TAGS', labels.newsTags], ['NEWS', news]),
    'members.js': js(['MEMBER_GROUPS', labels.memberGroups], ['MEMBERS', members]),
    'activity.js': js(['ACTIVITIES', activity]),
    'presentations.js': js(['PRESENTATIONS', presentations]),
    'home.js': js(['HOME', home]),
    'sponsors.js': js(['SPONSORS', sponsors]) + fs.readFileSync(path.join(ROOT, 'sponsors-render.js'), 'utf8')
  };
}

/* ---------- 画像（縮小して撮影位置などの情報も落とす） ---------- */
const MAX = [['assets/images/members/', 600], ['assets/images/sponsors/', 800], ['assets/images/logo', 400], ['assets/images/posts/', 900], ['assets/', 1600]];
async function copyAssets(dir){
  for (const ent of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })){
    const rel = dir + '/' + ent.name;
    if (ent.name.startsWith('.') || rel === 'assets/images/logo-original.png') continue;
    if (ent.isDirectory()){ await copyAssets(rel); continue; }
    const src = path.join(ROOT, rel), dst = path.join(OUT, rel), ext = path.extname(rel).toLowerCase();
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (!['.jpg','.jpeg','.png','.webp'].includes(ext) || /favicon|apple-touch/.test(rel)){ fs.copyFileSync(src, dst); continue; }
    const size = MAX.find(([p]) => rel.startsWith(p))[1];
    let img = sharp(src).rotate().resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true });
    if (ext === '.png') img = img.png({ compressionLevel: 9, palette: true, quality: 90 });
    else if (ext === '.webp') img = img.webp({ quality: 82 });
    else img = img.jpeg({ quality: 82, mozjpeg: true });
    await img.toFile(dst);
  }
}

/* ---------- 構造化データ（検索エンジン向けの団体・開催情報） ---------- */
const BASE = 'https://tobe-lab-jp.github.io/web/';
function structuredData(){
  const read = n => JSON.parse(fs.readFileSync(path.join(ROOT, `content/${n}.json`), 'utf8'));
  const s = read('site');
  const org = { '@type': 'Organization', '@id': BASE + '#org', name: 'とびらぼ', alternateName: ['To be. Lab', 'To be Lab'], url: BASE,
    logo: BASE + 'assets/images/logo.png', email: s.email || undefined, sameAs: [s.instagram, s.facebook].filter(Boolean) };
  const graph = [org, { '@type': 'WebSite', '@id': BASE + '#site', url: BASE, name: 'とびらぼ（To be. Lab）', inLanguage: 'ja', publisher: { '@id': org['@id'] } }];
  const today = new Date().toISOString().slice(0, 10);
  const offset = d => new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Zurich', timeZoneName: 'longOffset' })
    .formatToParts(new Date(d + 'T12:00:00Z')).find(p => p.type === 'timeZoneName').value.replace('GMT', '') || '+00:00';
  for (const e of read('events')){
    const d = str(e.date).slice(0, 10);
    if (!d || d < today || !str(e.address)) continue;     // 日付と住所があるこれからの開催だけ
    const tm = str(e.time).match(/(\d{1,2}):(\d{2})\s*[-–〜~]\s*(\d{1,2}):(\d{2})/);
    const at = (h, m) => `${d}T${h.padStart(2, '0')}:${m}:00${offset(d)}`;
    graph.push({ '@type': 'Event', name: bi(e.title).ja, description: bi(e.desc).ja,
      startDate: tm ? at(tm[1], tm[2]) : d, endDate: tm ? at(tm[3], tm[4]) : undefined,
      eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: { '@type': 'Place', name: bi(e.venue).en || bi(e.venue).ja, address: str(e.address) },
      image: [BASE + 'assets/images/festival/flyer.jpg'], organizer: { '@id': org['@id'] },
      isAccessibleForFree: /無料/.test(bi(e.capacity).ja) || undefined, url: BASE + '#festival' });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

/* ---------- HTML の事前生成（検索エンジンが最初から本文を読めるように） ---------- */
async function prerender(file){
  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, file), 'utf8'),
    { url: 'https://tobe-lab-jp.github.io/web/' + file, runScripts: 'outside-only' });
  const { window } = dom, doc = window.document;
  window.matchMedia = q => ({ matches: /reduced-motion|min-width/.test(q), addEventListener(){}, addListener(){} });
  window.IntersectionObserver = class { constructor(cb){ this.cb = cb; } observe(el){ this.cb([{ isIntersecting: true, target: el }]); } unobserve(){} disconnect(){} };
  window.requestAnimationFrame = () => 0;
  let current = null;
  Object.defineProperty(doc, 'currentScript', { configurable: true, get: () => current });
  const ctx = dom.getInternalVMContext();
  for (const el of Array.from(doc.querySelectorAll('script[src]'))){
    const src = el.getAttribute('src');
    if (/^https?:/.test(src)) continue;
    current = el;
    new vm.Script(fs.readFileSync(path.join(OUT, src), 'utf8'), { filename: src }).runInContext(ctx);
  }
  current = null;
  await new Promise(r => window.setTimeout(r, 30));   // DOMContentLoaded（協賛の描画）を待つ
  if (file === 'index.html'){
    const ld = doc.createElement('script'); ld.type = 'application/ld+json'; ld.textContent = structuredData();
    doc.head.appendChild(ld);
    // 検索結果・SNS に出るタイトルと説明（content/home.json の seo。空なら HTML のまま）
    // const で作った HOME は window のプロパティにならないので、同じ実行環境の中で読む
    const seo = new vm.Script('typeof HOME !== "undefined" && HOME.seo || {}').runInContext(ctx);
    const setMeta = (sel, v) => { const m = doc.querySelector(sel); if (m && v) m.setAttribute('content', v); };
    if (seo.title){ doc.title = seo.title; setMeta('meta[property="og:title"]', seo.title); }
    setMeta('meta[name="description"]', seo.description);
    setMeta('meta[property="og:description"]', seo.description);
  }
  fs.writeFileSync(path.join(OUT, file), dom.serialize() + '\n');
  window.close();
}

(async () => {
  const data = readData();
  if (errors.length){
    console.error('\n入力に誤りがあるため、公開を中止しました（公開中のサイトは変わりません）:\n' + errors.map(e => '  ・' + e).join('\n') + '\n');
    process.exit(1);
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, body] of Object.entries(data)) fs.writeFileSync(path.join(OUT, name), body);
  for (const f of ['styles.css','layout.js','site.js','robots.txt','sitemap.xml']) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  for (const f of fs.readdirSync(ROOT).filter(f => /^google.*\.html$/.test(f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  await copyAssets('assets');
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && !/^google/.test(f));
  for (const f of pages) await prerender(f);
  console.log(`完成: ${pages.length} ページを ${OUT} に作成しました`);
})().catch(e => { console.error('生成に失敗しました:', e); process.exit(1); });
