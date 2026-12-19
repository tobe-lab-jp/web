/* ============================================================
   To be. Lab — 共通スクリプト（言語切り替え・データの描画・動き）
   ふだんは編集不要です。内容は content/*.json（Pages CMS）で編集します。
   トップの題字・日付・会場・回答期限は content/events.json と deadlines.json、
   3つの扉・参加する・理念の文章は content/home.json から作ります。
   ============================================================ */
(function(){
  'use strict';

  // ---------- 小さな道具 ----------
  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  const t = o => o ? `<span data-ja="${esc(o.ja)}" data-en="${esc(o.en != null && o.en !== '' ? o.en : o.ja)}">${o.ja || ''}</span>` : '';
  const b = (ja, en) => `<span data-ja="${esc(ja)}" data-en="${esc(en)}">${ja}</span>`;
  const has = o => o && (o.ja || o.en);
  const igHandle = u => { const m = String(u || '').match(/instagram\.com\/([^/?#]+)/); return m ? '@' + m[1] : ''; };   // URL → @アカウント名
  const na = '<span class="na">—</span>';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const fmtDate = d => String(d).replace(/-/g, '.');
  const today = new Date(); today.setHours(0,0,0,0);

  const EV = (typeof EVENTS !== 'undefined') ? EVENTS : [];
  const DL = (typeof DEADLINES !== 'undefined') ? DEADLINES : [];
  const NW = (typeof NEWS !== 'undefined') ? NEWS : [];
  const MB = (typeof MEMBERS !== 'undefined') ? MEMBERS : [];
  const TAGS = (typeof NEWS_TAGS !== 'undefined') ? NEWS_TAGS : {};
  const TYPE = {
    symposium: { ja: 'フェスティバル', en: 'Festival' },
    deadline:  { ja: '締切・予定',   en: 'Deadline' },
    workshop:  { ja: 'ワークショップ', en: 'Workshop' }
  };

  // ---------- イベント・締切（カレンダー） ----------
  const key = e => String(e.sort || e.date || '');
  const cal = [...EV.map(e => Object.assign({ type: 'symposium' }, e)), ...DL].sort((a, b2) => key(a).localeCompare(key(b2)));
  const isPast = e => !e.tbd && e.date && new Date(e.date) < today;
  const upcoming = cal.filter(e => !isPast(e));
  const pastEv = cal.filter(isPast).reverse();

  // ---------- 日付の書き方（2027-02-27 → 2027年2月27日（土） / Saturday, 27 February 2027） ----------
  const WD_JA = '日月火水木金土';
  const WD_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MON_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dparts = d => { const [y, m, dd] = String(d).split('-').map(Number); return { y, m, d: dd, w: new Date(Date.UTC(y, m - 1, dd)).getUTCDay() }; };
  const timeJa = s => String(s || '').replace(/\s*[-–〜~]\s*/, '〜');
  const timeEn = s => String(s || '').replace(/\s*[-–〜~]\s*/, '–');
  const longDate = (d, time) => { const p = dparts(d); return {
    ja: `${p.y}年${p.m}月${p.d}日（${WD_JA[p.w]}）` + (time ? timeJa(time) : ''),
    en: `${WD_EN[p.w]}, ${p.d} ${MON_EN[p.m - 1]} ${p.y}` + (time ? ', ' + timeEn(time) : '') }; };
  const nl = o => o ? { ja: String(o.ja || '').replace(/\n/g, '<br>'), en: String(o.en || '').replace(/\n/g, '<br>') } : o;   // 入力の改行 → <br>

  // ---------- トップに出すイベント ----------
  // 1) サイト設定の「トップに出すイベントのID」があればそれ
  // 2) 空なら、日付が決まっていて、まだ終わっていない一番近い開催
  // 3) それも無ければ（次回が日程未定のあいだ）、最後に終わった開催を「終了しました」として出し続ける
  const FEST = (() => {
    const list = EV.filter(e => (e.type || 'symposium') === 'symposium').sort((a, b2) => key(a).localeCompare(key(b2)));
    const want = (typeof SITE !== 'undefined' && SITE.featured) || '';
    const dated = list.filter(e => e.date);
    return (want && list.find(e => e.id === want))
      || dated.find(e => !isPast(e))
      || dated.filter(isPast).pop()
      || list[0] || null;
  })();
  const FEST_ENDED = !!(FEST && isPast(FEST));
  // 回答期限：トップのイベントに関連づけた締切のうち、まだ過ぎていない一番近いもの（過ぎたら自動で消える）
  const DUE = (FEST && DL.filter(x => x.related === FEST.id && x.date && !isPast(x)).sort((a, b2) => a.date.localeCompare(b2.date))[0]) || null;

  function dateBlock(e){
    if (e.tbd || !e.date)
      return `<div class="ev-date ev-date-tbd"><span class="ev-tbd" data-ja="日程" data-en="Date">日程</span><span class="ev-tbd-main" data-ja="未定" data-en="TBD">未定</span></div>`;
    const x = new Date(e.date);
    return `<div class="ev-date"><span class="ev-mon">${x.toLocaleString('en',{month:'short'})}</span><span class="ev-day">${x.getDate()}</span><span class="ev-year">${x.getFullYear()}</span></div>`;
  }
  const whenText = e => e.date ? (fmtDate(e.date) + (e.time ? ' ・ ' + e.time : '')) : (e.season ? t(e.season) : b('未定','TBA'));
  const typeChip = e => `<span class="type-chip tc-${esc(e.type || 'symposium')}">${t(TYPE[e.type || 'symposium'])}</span>`;

  function calRow(e){
    const past = isPast(e);
    const more = e.type === 'symposium'
      ? `<a class="ev-link" href="activities.html#${esc(e.id)}">${b('詳細・写真 →','Details & photos →')}</a>`
      : (e.related ? `<a class="ev-link" href="activities.html#${esc(e.related)}">${b('関連イベント →','Related event →')}</a>` : '');
    const reg = e.link ? `<a class="ev-link" href="${esc(e.link)}" target="_blank" rel="noopener">${t(e.linkLabel)} →</a>` : '';
    return `<article class="ev-card cal-row${past ? ' is-past' : ''}" data-type="${esc(e.type || 'symposium')}" data-text="${esc(((e.title||{}).ja||'') + ' ' + ((e.title||{}).en||'') + ' ' + ((e.place||{}).ja||'') + ' ' + ((e.place||{}).en||''))}">
      ${dateBlock(e)}
      <div class="ev-body">
        <div class="ev-meta">${typeChip(e)}<span class="ev-place">${e.place ? t(e.place) : ''}${e.tbd || e.date ? ' ・ ' + whenText(e) : ''}</span></div>
        <h3 class="ev-title">${t(e.title)}</h3>${has(e.theme) ? `<p class="ev-theme">${t(e.theme)}</p>` : ''}
        <p class="ev-desc">${t(e.desc)}</p>
        <div class="ev-links">${more}${reg}</div>
      </div>
    </article>`;
  }
  const emptyMsg = '<p class="ev-empty" data-ja="該当する予定はありません。" data-en="Nothing to show.">該当する予定はありません。</p>';

  const calHome = $('#calHome');
  if (calHome) calHome.innerHTML = upcoming.slice(0, 5).map(calRow).join('') || emptyMsg;
  const calAll = $('#calAll');
  if (calAll) calAll.innerHTML = upcoming.map(calRow).join('') || emptyMsg;
  const calPast = $('#calPast');
  if (calPast){
    if (pastEv.length) calPast.innerHTML = pastEv.map(calRow).join('');
    else { const blk = calPast.closest('.events-block'); if (blk) blk.style.display = 'none'; }
  }

  // Important Dates（DEADLINES と各開催の日程から自動で作成）
  const dt = $('#datesTable');
  if (dt){
    const rows = [...DL, ...EV].sort((a, b2) => key(a).localeCompare(key(b2))).map(e => {
      const label = e.type === 'deadline' || !e.type ? e.title : { ja: e.title.ja + '（' + e.place.ja + '）', en: e.title.en + ' (' + e.place.en + ')' };
      return `<tr><th scope="row">${t(label)}</th><td>${e.date ? fmtDate(e.date) + (e.time ? ' ・ ' + e.time : '') : (e.season ? t(e.season) + ' <span class="na">' + b('（日程調整中）', ' (date TBA)') + '</span>' : b('未定','TBA'))}</td></tr>`;
    });
    dt.innerHTML = `<tbody>${rows.join('')}</tbody>`;
  }

  // ---------- お知らせ ----------
  const newsSorted = [...NW].sort((a, b2) => String(b2.date).localeCompare(String(a.date)));
  const tagChip = n => `<span class="type-chip nt-${esc(n.tag)}">${t(TAGS[n.tag] || { ja: n.tag, en: n.tag })}</span>`;
  const newsMore = n => n.link ? `<a class="ev-link" href="${esc(n.link)}">${b('詳しく見る →','Read more →')}</a>` : '';
  function newsRow(n){
    return `<article class="news-row" data-tag="${esc(n.tag)}">
      <div class="news-meta">${tagChip(n)}<time>${fmtDate(n.date)}</time></div>
      <h3 class="news-title">${t(n.title)}</h3>
      ${n.summary ? `<p class="news-sum">${t(n.summary)}</p>` : ''}
      ${newsMore(n)}
    </article>`;
  }
  const newsHome = $('#newsHome');
  if (newsHome){
    const [first, ...rest] = newsSorted.slice(0, 5);
    newsHome.innerHTML = first ? `
      <article class="news-feature">
        <div class="news-feature-body">
          <div class="news-meta">${tagChip(first)}<time>${fmtDate(first.date)}</time></div>
          <h3 class="news-feature-title">${t(first.title)}</h3>
          ${first.summary ? `<p class="news-sum">${t(first.summary)}</p>` : ''}
          ${newsMore(first)}
        </div>
      </article>
      <div class="news-list">${rest.map(newsRow).join('')}</div>` : '<p class="ev-empty">—</p>';
  }
  const newsAll = $('#newsAll');
  if (newsAll) newsAll.innerHTML = newsSorted.map(newsRow).join('') || emptyMsg;

  // ---------- 運営メンバー ----------
  const cell = o => has(o) ? t(o) : na;
  const GROUPS = (typeof MEMBER_GROUPS !== 'undefined') ? MEMBER_GROUPS : { core: { ja: 'コアメンバー', en: 'Core members' }, other: { ja: 'メンバー', en: 'Members' } };
  const S0 = (typeof SITE !== 'undefined') ? SITE : {};
  const showEmptyIcons = S0.showEmptyContactIcons !== false;

  // 連絡先アイコン（押すと飛ぶ）
  const ICON = {
    instagram: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/></svg>',
    linkedin:  '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 11-.01 5.01A2.5 2.5 0 014.98 3.5zM3 9.75h4v11.25H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-4.95c0-1.18-.02-2.7-1.65-2.7-1.65 0-1.9 1.29-1.9 2.62V21h-4z"/></svg>',
    facebook:  '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.6v3h2.7V21z"/></svg>',
    email:     '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>',
    web:       '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9S14.6 18.3 12 21c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/></svg>'
  };
  const ICON_LABEL = { instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', email: 'Email', web: 'Web' };
  function contactIcons(c){
    c = c || {};
    const kinds = ['instagram', 'facebook', 'linkedin', 'email'].concat(c.web ? ['web'] : []);
    const out = kinds.map(k => {
      const v = (c[k] || '').trim();
      if (!v) return showEmptyIcons ? `<span class="ci is-empty" title="${ICON_LABEL[k]}（未登録）" aria-hidden="true">${ICON[k]}</span>` : '';
      const href = k === 'email' ? (v.startsWith('mailto:') ? v : 'mailto:' + v) : v;
      const ext = k === 'email' ? '' : ' target="_blank" rel="noopener"';
      return `<a class="ci" href="${esc(href)}"${ext} aria-label="${ICON_LABEL[k]}" title="${ICON_LABEL[k]}">${ICON[k]}</a>`;
    }).join('');
    return `<span class="ci-row">${out}</span>`;
  }
  const initialOf = m => (m.name.ja || '?').charAt(0);
  const avatarOf = (m, cls) => m.photo ? `<img class="avatar ${cls || ''}" src="${esc(m.photo)}" alt="">` : `<span class="avatar avatar-i ${cls || ''}" aria-hidden="true">${initialOf(m)}</span>`;
  const splitGroups = () => [
    { key: 'core',  list: MB.filter(m => !m.alumni && !m.presenter && m.core !== false) },
    { key: 'other', list: MB.filter(m => !m.alumni && !m.presenter && m.core === false) },
    { key: 'presenter', list: MB.filter(m => !m.alumni && m.presenter) },
    { key: 'alumni', list: MB.filter(m => m.alumni) }
  ].filter(g => g.list.length || g.key === 'other' || g.key === 'presenter');   // 「メンバー」「発表者」の枠は、空でも見せる
  const emptyBody = g => g.key === 'presenter'
    ? `<p class="prog-empty">${b('発表者は、決まり次第ここに掲載します。','Presenters will be listed here once confirmed.')}</p>`
    : placeholders();
  // 空の枠（参加してくれた方が入る場所）
  const placeholders = () => `<div class="mstrips">${Array.from({ length: 3 }, () => `<div class="mstrip mstrip-ph">
      <span class="ph-plus" aria-hidden="true">＋</span>
      <span class="ph-t">${b('あなたの名前が<br>ここに入ります','Your name<br>could be here')}</span>
    </div>`).join('')}</div>`;

  // 一覧ページ（表）
  function memberRow(m){
    const hay = [m.name.ja, m.name.en, m.role.ja, m.role.en, m.field.ja, m.field.en, m.country.ja, m.country.en, m.inst.ja, m.inst.en].join(' ');
    return `<tr data-country="${esc(m.country.ja)}" data-text="${esc(hay)}">
      <td class="c-name" data-label-ja="氏名" data-label-en="Name">${avatarOf(m)}<span class="c-name-t">${t(m.name)}</span></td>
      <td data-label-ja="役職" data-label-en="Role">${cell(m.role)}</td>
      <td data-label-ja="専門" data-label-en="Field">${cell(m.field)}</td>
      <td data-label-ja="留学先（国）" data-label-en="Country">${cell(m.country)}</td>
      <td data-label-ja="留学機関" data-label-en="Institution">${cell(m.inst)}</td>
      <td class="c-links" data-label-ja="リンク" data-label-en="Links">${contactIcons(m.contact)}</td>
    </tr>`;
  }
  const cg = $('#committeeGroups');
  if (cg){
    cg.innerHTML = splitGroups().map(g => g.list.length ? `<div class="mgroup">
      <h3 class="mgroup-h">${t(GROUPS[g.key])}<span class="mgroup-n">${g.list.length}</span></h3>
      <div class="committee-wrap"><table class="committee">
        <thead><tr>
          <th data-ja="氏名" data-en="Name">氏名</th><th data-ja="役職" data-en="Role">役職</th><th data-ja="専門" data-en="Field">専門</th>
          <th data-ja="留学先（国）" data-en="Country">留学先（国）</th><th data-ja="留学機関" data-en="Institution">留学機関</th><th data-ja="リンク" data-en="Links">リンク</th>
        </tr></thead>
        <tbody>${g.list.map(memberRow).join('')}</tbody>
      </table></div></div>` : `<div class="mgroup mgroup-ph">
      <h3 class="mgroup-h">${t(GROUPS[g.key])}</h3>${emptyBody(g)}</div>`).join('');
  }

  const mf = $('#memberFilters');
  if (mf){
    const countries = [];
    MB.forEach(m => { if (m.country.ja && !countries.find(c => c.ja === m.country.ja)) countries.push(m.country); });
    mf.innerHTML = `<button class="chip is-on" data-filter="">${b('すべて','All')}</button>` +
      countries.map(c => `<button class="chip" data-filter="${esc(c.ja)}">${t(c)}</button>`).join('');
  }

  // トップページ（役職と留学国・機関）
  const strip = $('#memberStrip');
  if (strip){
    const showHomeIcons = S0.showContactOnHome !== false;
    const line = m => {
      const parts = [has(m.country) ? t(m.country) : '', has(m.inst) ? t(m.inst) : ''].filter(Boolean);
      return parts.length ? parts.join('<span class="dot"> ・ </span>') : na;
    };
    strip.innerHTML = splitGroups().map(g => `<div class="mgroup mg-${g.key}${g.list.length ? '' : ' mgroup-ph'}">
      <h3 class="mgroup-h">${t(GROUPS[g.key])}${g.list.length ? `<span class="mgroup-n">${g.list.length}</span>` : ''}</h3>
      ${g.list.length ? `<div class="mstrips">${g.list.map(m => `<div class="mstrip">
        <a class="mstrip-main" href="members.html">
          ${avatarOf(m, 'avatar-lg')}
          <span class="mstrip-n">${t(m.name)}</span>
          ${has(m.role) ? `<span class="mstrip-role">${t(m.role)}</span>` : ''}
          <span class="mstrip-inst">${line(m)}</span>
        </a>
        ${showHomeIcons ? contactIcons(m.contact) : ''}
      </div>`).join('')}</div>` : emptyBody(g)}</div>`).join('');
  }

  // ---------- トップページ：冒頭・開催概要・前後の予定・回答期限（トップに出すイベントから作る） ----------
  const HM = (typeof HOME !== 'undefined') ? HOME : {};
  const setHTML = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; return el; };
  const hide = (sel, on) => { const el = $(sel); if (el) el.hidden = !!on; };
  const F = FEST || {};

  if ($('#heroTitle')){
    const venue = has(F.venueShort) ? F.venueShort : F.venue;
    const meta = [
      FEST_ENDED ? `<strong>${b('終了しました', 'This event has ended')}</strong>` : '',
      F.date ? t(longDate(F.date, F.time)) : (has(F.season) ? t(F.season) : ''),
      has(venue) ? t({ ja: '会場：' + (venue.ja || venue.en), en: venue.en || venue.ja }) : '',
      has(F.fee) ? t(F.fee) : ''
    ].filter(Boolean);
    setHTML('#heroTitle', t(nl(has(F.heroTitle) ? F.heroTitle : F.title)));
    setHTML('#heroTagline', has(F.theme) ? t(F.theme) : '');
    setHTML('#heroLead', has(F.lead) ? t(nl(F.lead)) : '');
    setHTML('#heroMeta', meta.join(''));
  }

  const statsEl = $('#festStats');
  if (statsEl){
    const items = [];
    if (F.date){
      const p = dparts(F.date);
      items.push({ big: `${p.m}.${p.d}`, label: {
        ja: `${p.y}年（${WD_JA[p.w]}）` + (F.time ? timeJa(F.time) : ''),
        en: `${WD_EN[p.w]} ${p.y}` + (F.time ? ', ' + timeEn(F.time) : '') } });
    }
    (F.stats || []).filter(s => s.big).forEach(s => items.push(s));
    statsEl.innerHTML = items.map(s => `<li><span class="stat-big">${esc(s.big)}${s.unit ? `<small>${esc(s.unit)}</small>` : ''}</span>${t(s.label)}</li>`).join('');
    statsEl.hidden = !items.length;
    const notes = [
      has(F.note) ? t(F.note) : '',
      F.flyer ? `<a class="txt-link" href="${esc(F.flyer)}" target="_blank" rel="noopener">${b('フライヤーを見る ↗', 'View the flyer ↗')}</a>` : ''
    ].filter(Boolean);
    setHTML('#festNote', notes.join(''));
    hide('#festNote', !notes.length);
  }

  const aroundEl = $('#festAround');
  if (aroundEl){
    const list = FEST_ENDED ? [] : (F.around || []).filter(a => a.when || has(a.text));   // 終わったら「前後の予定（調整中）」は出さない
    aroundEl.innerHTML = list.map(a => `<div><dt>${esc(a.when)}</dt><dd>${t(nl(a.text))}</dd></div>`).join('');
    setHTML('#festAroundNote', has(F.aroundNote) ? t(F.aroundNote) : '');
    hide('#festAroundBox', !list.length);
  }

  // 回答期限（トップの「参加する」と、予定・締切ページの申込欄）
  // 終わったあとは、申込のカードを隠して「終了しました」の案内に替える
  const dueEl = $('#rolesDue');
  if (dueEl){
    if (FEST_ENDED) dueEl.innerHTML = b('このフェスティバルは終了しました。ご参加ありがとうございました。次回の募集は、決まり次第お知らせします。',
      'This festival has ended. Thank you for joining us. The next call will be announced once it is decided.');
    else if (DUE){ const p = dparts(DUE.date); dueEl.innerHTML = b(`回答期限：${p.y}年${p.m}月${p.d}日（${WD_JA[p.w]}）`, `Please reply by ${WD_EN[p.w]} ${p.d} ${MON_EN[p.m - 1]} ${p.y}`); }
    else dueEl.innerHTML = '';
    dueEl.hidden = !FEST_ENDED && !DUE;
  }
  $$('#homeRoles, .cta-grid-after').forEach(el => { el.hidden = FEST_ENDED; });

  // ---------- 予定・締切ページの、検索結果・SNS に出る説明（トップに出すイベントから作る） ----------
  if ($('#datesTable')){
    const desc = FEST && F.date && !FEST_ENDED
      ? (p => `とびらぼ（To be. Lab）の開催予定と締切。${p.y}年${p.m}月${p.d}日の${(F.place && F.place.ja) || ''}でのフェスティバルの参加・発表・スタッフ申込はこちら。`)(dparts(F.date))
      : 'とびらぼ（To be. Lab）の開催予定と締切の一覧です。';
    $$('meta[name="description"], meta[property="og:description"]').forEach(m => m.setAttribute('content', desc));
  }

  // ---------- トップページ：3つの扉・参加する・理念（content/home.json から作る） ----------
  const doorsEl = $('#homeDoors');
  if (doorsEl){
    doorsEl.innerHTML = (HM.doors || []).map(d => `<article class="door door-${esc(d.color || 'y')}"${d.id ? ` id="${esc(d.id)}"` : ''}>
        ${d.image ? `<img src="${esc(d.image)}" alt="" loading="lazy">` : ''}
        <h3>${t(d.title)}</h3>
        ${has(d.text) ? `<p>${t(nl(d.text))}</p>` : ''}
      </article>`).join('');
    setHTML('#doorsNote', has(HM.doorsNote) ? t(HM.doorsNote) : '');
  }

  const rolesEl = $('#homeRoles');
  if (rolesEl) rolesEl.innerHTML = (HM.roles || []).map(r => {
    const bt = has(r.button) ? r.button : { ja: '応募する（Googleフォーム）', en: 'Apply (Google Form)' };
    return `<article class="role role-${esc(r.color || 'b')}">
        <h3>${t(r.title)}</h3>
        ${has(r.short) ? `<p class="role-short">${t(r.short)}</p>` : ''}
        ${r.form ? `<a class="btn btn-primary btn-sm" data-form="${esc(r.form)}" data-pending-ja="応募フォームは近日公開" data-pending-en="Form coming soon" data-ja="${esc(bt.ja)}" data-en="${esc(bt.en || bt.ja)}">${bt.ja}</a>` : ''}
        ${has(r.more) ? `<details class="more"><summary data-ja="くわしく" data-en="Details">くわしく</summary><p>${t(nl(r.more))}</p></details>` : ''}
      </article>`;
  }).join('');

  if ($('#aboutLede')){
    const a = HM.about || {};
    setHTML('#aboutLede', has(a.lede) ? t(nl(a.lede)) : '');
    setHTML('#aboutSub', has(a.sub) ? t(nl(a.sub)) : '');
    setHTML('#aboutBody', (a.body || []).filter(has).map(p => `<p>${t(nl(p))}</p>`).join(''));
  }

  // ---------- 活動記録ページ（開催ごとの枠） ----------
  const sortedEv = [...EV].sort((a, b2) => key(a).localeCompare(key(b2)));
  const arc = $('#archive');
  if (arc){
    const nav = $('#archiveNav');
    if (nav) nav.innerHTML = sortedEv.map(e => `<a href="#${esc(e.id)}">${t(e.place)} <small>${e.season ? t(e.season) : (e.date || '')}</small></a>`).join('');
    arc.innerHTML = sortedEv.map((e, idx) => {
      const rows = [
        ['開催日','Date',   e.date ? (fmtDate(e.date) + (e.time ? ' ・ ' + e.time : '')) : (e.season ? t(e.season) + ' <span class="na">' + b('（日程調整中）', ' (date TBA)') + '</span>' : na)],
        ['場所','Place',    t(e.place)],
        ['会場','Venue',    has(e.venue) ? (e.venueUrl ? `<a class="txt-link" href="${esc(e.venueUrl)}" target="_blank" rel="noopener">${t(e.venue)} ↗</a>` : t(e.venue)) : na],
        ...(has(e.capacity) ? [['規模','Scale', t(e.capacity)]] : []),
        ['申込・詳細','Registration', e.link ? `<a class="txt-link" href="${esc(e.link)}" target="_blank" rel="noopener">${t(e.linkLabel)} ↗</a>` : '<span class="na" data-ja="準備中" data-en="Coming soon">準備中</span>']
      ].map(r => `<tr><th scope="row" data-ja="${r[0]}" data-en="${r[1]}">${r[0]}</th><td>${r[2]}</td></tr>`).join('');
      const photos = (e.photos && e.photos.length)
        ? e.photos.map(p => `<figure class="ph"><img src="${esc(p.src)}" alt="${esc(p.caption ? p.caption.ja : '')}" loading="lazy">${p.caption ? `<figcaption>${t(p.caption)}</figcaption>` : ''}</figure>`).join('')
        : Array.from({ length: 6 }, (_, i) => `<figure class="ph ph-empty"><span class="ph-label">Photo ${i + 1}</span></figure>`).join('');
      const program = (e.program && e.program.length)
        ? `<table class="prog"><tbody>${e.program.map(p => `<tr><td class="prog-time">${p.time || ''}</td><td>${t(p.title)}${has(p.speaker) ? `<span class="prog-sp">${t(p.speaker)}</span>` : ''}</td></tr>`).join('')}</tbody></table>`
        : '<p class="ph-note" data-ja="プログラム・発表者は決まり次第、こちらに掲載します。" data-en="The program and presenters will be posted here once confirmed.">プログラム・発表者は決まり次第、こちらに掲載します。</p>';
      const status = isPast(e) ? b('終了','Ended') : (e.tbd ? b('開催予定・日程調整中','Planned · date TBA') : b('開催予定','Upcoming'));
      return `<article class="frame" id="${esc(e.id)}">
        <header class="frame-head"><span class="frame-no">${String(idx + 1).padStart(2, '0')}</span>
          <div><p class="frame-status"><span>${status}</span></p><h2 class="frame-title">${t(e.title)}</h2>${has(e.theme) ? `<p class="frame-theme">${t(e.theme)}</p>` : ''}
          <p class="frame-sub">${t(e.place)}${e.season || e.date ? ' ・ ' + whenText(e) : ''}</p></div></header>
        <div class="frame-grid">
          <div class="frame-info"><p class="frame-h" data-ja="開催概要" data-en="Overview">開催概要</p><table class="info"><tbody>${rows}</tbody></table>
            <p class="frame-desc">${t(e.desc)}</p><p class="frame-h" data-ja="プログラム" data-en="Program">プログラム</p>${program}</div>
          <div class="frame-photos"><p class="frame-h" data-ja="写真" data-en="Photos">写真</p><div class="ph-grid">${photos}</div></div>
        </div></article>`;
    }).join('');
  }

  // ---------- ホームのタイムテーブル（イベントの「プログラム」から作る） ----------
  const tt = $('#festTimetable');
  if (tt){
    const prog = (F.program || []).filter(p => p.time || has(p.title));
    tt.innerHTML = prog.length ? `<table class="prog"><tbody>${prog.map(p => `<tr><td class="prog-time">${esc(p.time)}</td><td>${t(p.title)}</td></tr>`).join('')}</tbody></table>` : '';
    tt.parentNode.hidden = !prog.length;
    // タイムテーブルも前後の予定も無いときは「当日の流れ」ごと隠す
    const ab = $('#festAroundBox');
    hide('#schedule', !prog.length && (!ab || ab.hidden));
  }

  // ---------- Instagram：埋め込みが安定して動かないため、当面は公式アカウントへの案内カード ----------
  const ig = $('#instaGrid');
  if (ig){
    const acct = (typeof SITE !== 'undefined' && SITE.instagram) ? String(SITE.instagram) : '';
    const list = ((typeof SITE !== 'undefined' && SITE.posts) ? SITE.posts : []).filter(p => p.image).slice(0, 6);
    if (list.length){
      ig.classList.remove('insta-profile');
      ig.innerHTML = list.map(p => `<li><a class="insta-card" href="${esc(p.url)}" target="_blank" rel="noopener"><img src="${esc(p.image)}" alt="${esc(p.ja)}" loading="lazy"><span>${b(p.ja, p.en || p.ja)}</span></a></li>`).join('');
    } else {
      ig.classList.add('insta-profile');
      ig.innerHTML = acct ? `<li class="insta-note"><p>${b('最新の投稿・活動の様子は、Instagram でご覧いただけます。','Our latest posts and updates are on Instagram.')}</p><a class="btn btn-primary btn-sm" href="${esc(acct)}" target="_blank" rel="noopener">${b(`Instagram ${igHandle(acct)} を開く ↗`, `Open Instagram ${igHandle(acct)} ↗`)}</a></li>` : '';
    }
    $('#instagram').hidden = !acct;
  }

  // ---------- 会場の地図（イベントの会場・住所から作る） ----------
  const vm = $('#venueMap');
  if (vm){
    const f = FEST;
    hide('#venue', !(f && f.address));
    if (f && f.address){
      const q = encodeURIComponent(((f.venue && f.venue.en) || '') + ', ' + f.address);
      vm.innerHTML = `<h3 class="sub-h">${b('会場へのアクセス','Getting to the venue')}</h3>
        <p class="venue-name">${t(f.venue)}<br><span lang="en">${esc(f.address)}</span></p>
        <iframe class="venue-map" src="https://maps.google.com/maps?q=${q}&amp;z=15&amp;hl=ja&amp;output=embed" title="会場の地図" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
        ${f.venueUrl ? `<p><a class="txt-link" href="${esc(f.venueUrl)}" target="_blank" rel="noopener">${b('Google マップで開く ↗','Open in Google Maps ↗')}</a></p>` : ''}`;
    }
  }

  // ---------- ホームのギャラリー ----------
  const gal = $('#gallery');
  if (gal){
    const items = (typeof SITE !== 'undefined' && SITE.gallery) ? SITE.gallery : [];
    const slots = items.slice(0, 6).map(g => `<a class="g-item g-empty" href="activities.html#photos"><span class="ph-label">Photo</span><span class="g-cap">${b(g.ja, g.en)}</span><img src="${esc(g.src)}" alt="${esc(g.ja)}" loading="lazy" onload="this.parentNode.classList.remove('g-empty')" onerror="this.remove()"></a>`);
    gal.innerHTML = slots.join('');
  }
  const galAll = $('#galleryAll');
  if (galAll){
    const list = (typeof SITE !== 'undefined' && SITE.galleryAll) ? SITE.galleryAll : [];
    galAll.innerHTML = list.map(g => `<a class="g-item" href="${esc(g.src)}" target="_blank" rel="noopener"><span class="g-cap">${b(g.ja, g.en)}</span><img src="${esc(g.src)}" alt="${esc(g.ja)}" loading="lazy" onerror="this.parentNode.remove()"></a>`).join('');
  }

  // ---------- 数字のカウントアップ ----------
  $$('[data-count]').forEach(el => { if (el.dataset.count === 'members') el.dataset.count = MB.length || 0; });
  const cio = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, to = parseFloat(el.dataset.count) || 0;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches){ el.textContent = to; cio.unobserve(el); return; }
      const t0 = performance.now(), dur = 1100;
      (function tick(now){
        const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * e);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
      cio.unobserve(el);
    });
  }, { threshold: 0.4 });
  $$('[data-count]').forEach(el => { el.textContent = '0'; cio.observe(el); });

  // ---------- 絞り込み（チップ＋テキスト検索） ----------
  function applyFilter(scope){
    const list = $(scope.dataset.target);
    if (!list) return;
    const on = $('.chip.is-on', scope);
    const val = on ? on.dataset.filter : '';
    const attr = scope.dataset.attr || 'type';
    const box = scope.dataset.search ? $(scope.dataset.search) : null;
    const q = box ? box.value.trim().toLowerCase() : '';
    let shown = 0;
    $$('[data-' + attr + ']', list).forEach(it => {
      const okType = !val || it.dataset[attr] === val;
      const okText = !q || (it.dataset.text || '').toLowerCase().includes(q);
      it.hidden = !(okType && okText);
      if (!it.hidden) shown++;
    });
    $$('.mgroup:not(.mgroup-ph)', list).forEach(g => { g.hidden = !g.querySelector('[data-country]:not([hidden])'); });
    const empty = (list.closest('section') || document).querySelector('.filter-empty');
    if (empty) empty.hidden = shown > 0;
  }
  $$('[data-filters]').forEach(scope => {
    scope.addEventListener('click', e => {
      const c = e.target.closest('.chip'); if (!c) return;
      $$('.chip', scope).forEach(x => x.classList.toggle('is-on', x === c));
      applyFilter(scope);
    });
    if (scope.dataset.search){ const bx = $(scope.dataset.search); if (bx) bx.addEventListener('input', () => applyFilter(scope)); }
  });

  // ---------- 発表プログラム ----------
  const progBox = $('#programList');
  if (progBox){
    const P = (typeof PRESENTATIONS !== 'undefined') ? PRESENTATIONS : [];
    const KIND = { research: { ja: '研究紹介', en: 'Research' }, art: { ja: 'アート展示', en: 'Art' } };
    progBox.innerHTML = P.length ? ['A', 'B'].map(g => {
      const list = P.filter(p => p.group === g);
      return `<div class="prog-col"><h3 class="board-h">${b(g + 'グループ', 'Group ' + g)}</h3><ul class="prog-list">${list.map(p => `<li><span class="type-chip">${t(KIND[p.kind] || KIND.research)}</span><strong>${t(p.title)}</strong><span class="prog-who">${[has(p.presenter) ? t(p.presenter) : '', has(p.affiliation) ? t(p.affiliation) : ''].filter(Boolean).join(' ・ ')}</span></li>`).join('')}</ul></div>`;
    }).join('') : `<p class="prog-empty">${DUE
      ? (p => b(`発表の一覧は、応募の締切（${p.m}/${p.d}）のあと、決まり次第ここに掲載します。`, `The list of presentations will be posted here once the call closes (${p.d} ${MON_EN[p.m - 1].slice(0, 3)}).`))(dparts(DUE.date))
      : b('発表の一覧は、決まり次第ここに掲載します。', 'The list of presentations will be posted here once confirmed.')}</p>`;
    hide('#program', FEST_ENDED && !P.length);   // 終わったのに一覧が空なら、欄ごと隠す
  }

  // ---------- 今のとびらぼ（フェスティバル／オンライン交流会／発信と運営） ----------
  const board = $('#activityBoard');
  if (board && typeof ACTIVITIES !== 'undefined'){
    const card = a => {
      const ext = /^https?:/.test(a.link);
      const thumb = a.image || 'assets/images/festival/door.png';
      const lines = (a.items && a.items.length)
        ? `<ul class="board-lines">${a.items.map(i => `<li><span class="bl-d">${t(i.when)}</span><span class="bl-t">${t(i.title)}</span></li>`).join('')}</ul>`
        : (has(a.short) ? `<p class="board-sum">${t(a.short)}</p>` : '');
      return `<li class="board-item"><span class="board-thumb${a.image ? '' : ' is-default'}"><img src="${esc(thumb)}" alt="" loading="lazy"></span><div class="board-body">${has(a.when) ? `<p class="board-when">${t(a.when)}</p>` : ''}<h4>${t(a.title)}</h4>${lines}${a.link ? `<a class="ev-link" href="${esc(a.link)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t(a.linkLabel)} →</a>` : ''}</div></li>`;
    };
    board.innerHTML = [['festival','フェスティバル','Festival'],['online','オンライン交流会','Online meetups'],['media','発信と運営','Posts and team']].map(([g, ja, en]) => {
      const list = ACTIVITIES.filter(a => a.group === g);
      return `<div class="board-col board-${g}"><h3 class="board-h">${b(ja, en)}</h3>${list.length ? `<ul>${list.map(card).join('')}</ul>` : ''}</div>`;
    }).join('');
  }

  // ---------- メール・SNS のリンク（content/site.json の値を入れる） ----------
  // <a data-site-href="email|instagram|facebook">、<span data-site-text="email|instagramHandle">
  // data-mail-subject があれば、メールの件名に入れる。値が空なら、そのリンクは隠す
  const SV = { email: S0.email, instagram: S0.instagram, facebook: S0.facebook, instagramHandle: igHandle(S0.instagram) };
  $$('[data-site-href]').forEach(a => {
    const k = a.dataset.siteHref, v = SV[k];
    a.hidden = !v;
    if (!v) return;
    a.href = k === 'email' ? 'mailto:' + v + (a.dataset.mailSubject ? '?subject=' + encodeURIComponent(a.dataset.mailSubject) : '') : v;
  });
  $$('[data-site-text]').forEach(el => { el.textContent = SV[el.dataset.siteText] || ''; });

  // ---------- Google フォーム／リンク ----------
  const S = (typeof SITE !== 'undefined') ? SITE : { forms: {} };
  $$('[data-form]').forEach(a => {   // ボタン
    const url = (S.forms || {})[a.dataset.form];
    if (url){ a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else {
      a.removeAttribute('href'); a.classList.add('is-disabled'); a.setAttribute('aria-disabled', 'true');
      a.dataset.ja = a.dataset.pendingJa; a.dataset.en = a.dataset.pendingEn;
    }
  });
  $$('[data-form-link]').forEach(a => {   // メニュー・フッターのリンク
    const url = (S.forms || {})[a.dataset.formLink];
    if (url){ a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else a.href = a.dataset.fallbackHref || 'index.html#get-involved';
  });

  // ---------- 写真スロット ----------
  $$('.photo-slot[data-photo]').forEach(el => {
    const src = el.dataset.photo;
    if (src && !el.querySelector('img')){ el.classList.add('has-photo'); el.insertAdjacentHTML('afterbegin', `<img src="${esc(src)}" alt="" loading="lazy">`); }
  });

  // ---------- ヒーローの4行/2行（?concept=2 でプレビュー） ----------
  const concept = $('.hero-concept');
  if (concept && /[?&]concept=2/.test(location.search)) concept.classList.add('is-two');

  // ---------- 言語切り替え (JA / EN) ----------
  const body = document.body;
  const langToggle = $('#langToggle');
  function applyLang(root, lang){
    $$('[data-ja][data-en]', root).forEach(el => { el.innerHTML = el.dataset[lang]; });
    $$('[data-label-ja]', root).forEach(el => el.setAttribute('data-label', el.dataset['label' + (lang === 'ja' ? 'Ja' : 'En')]));
  }
  function setLang(lang){
    body.setAttribute('data-lang', lang);
    document.documentElement.lang = lang;
    applyLang(document, lang);
    if (langToggle) langToggle.textContent = lang === 'ja' ? 'English' : '日本語';
    try { localStorage.setItem('tobelab-lang', lang); } catch (e) {}
    const inp = $('#searchInput'); if (inp && inp.value) inp.dispatchEvent(new Event('input'));
  }
  if (langToggle) langToggle.addEventListener('click', () => setLang(body.getAttribute('data-lang') === 'ja' ? 'en' : 'ja'));
  let saved = 'ja';
  try { saved = localStorage.getItem('tobelab-lang') || 'ja'; } catch (e) {}
  setLang(saved);

  // ---------- ヘッダー影 / 年 / スクロール表示 ----------
  const header = $('.site-header');
  if (header) addEventListener('scroll', () => header.classList.toggle('scrolled', scrollY > 20));
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.08 });
  $$('.section, .research-card, .value, .sponsor-tier, .frame, .tile, .cta-card, .news-feature, .idea-card').forEach(el => { el.classList.add('reveal'); io.observe(el); });

  // ハッシュ付きで開いたとき（レンダリング後にもう一度スクロール）
  if (location.hash){ const el = document.getElementById(location.hash.slice(1)); if (el) setTimeout(() => el.scrollIntoView(), 60); }
})();
