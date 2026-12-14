/* ============================================================
   共通レイアウト（ヘッダー・メガメニュー・検索・フッター）
   メニューの項目を変えたいときは、下の NAV を書き換えるだけで全ページに反映されます。
   ============================================================ */
(function(){
  'use strict';
  const part = document.currentScript && document.currentScript.dataset.part;
  const page = document.body.dataset.page || '';
  const S = (typeof SITE !== 'undefined') ? SITE : { forms:{}, email:'' };

  const esc = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  const b = (ja, en) => `<span data-ja="${esc(ja)}" data-en="${esc(en)}">${ja}</span>`;

  const SPONSOR_MAIL = 'mailto:tobe.lab.jp@gmail.com?subject=%E5%8D%94%E8%B3%9B%E3%81%AB%E3%81%A4%E3%81%84%E3%81%A6%20%2F%20About%20sponsorship';

  /* ---------- メニュー定義 ----------
     link: [日本語, 英語, リンク先]   form: "presentation" のときは Google フォームへ */
  const NAV = [
    { ja:'About', en:'About', href:'index.html#about', key:'about' },
    { ja:'Festival', en:'Festival', href:'index.html#research', key:'home' },
    { ja:'Activities', en:'Activities', href:'index.html#now', key:'activities' },
    { ja:'Support', en:'Support', href:'index.html#sponsors', key:'sponsors' }
  ];

  function linkHTML(l){
    const [ja,en,href,form,fb] = l;
    if (form) return `<a href="${esc(href || fb || 'index.html#get-involved')}" data-form-link="${form}" data-fallback-href="${esc(fb || 'index.html#get-involved')}">${b(ja,en)}</a>`;
    return `<a href="${esc(href)}">${b(ja,en)}</a>`;
  }

  function headerHTML(){
    const items = NAV.map(n => `
      <li class="mnav-item${page === n.key && n.key !== 'home' ? ' is-current' : ''}">
        <a class="mnav-link" href="${n.href}">${b(n.ja,n.en)}</a>
      </li>`).join('');

    return `
<div class="utility">
  <div class="utility-inner">
    <a class="utility-call" href="index.html#get-involved"><span class="ribbon-dot" aria-hidden="true"></span>${b('フェス募集中 ・ 12/25まで','Festival sign-ups · by 25 Dec')}</a>
    <div class="utility-right">
      <a href="${esc(S.instagram)}" target="_blank" rel="noopener">Instagram</a>
      <a href="${esc(S.facebook)}" target="_blank" rel="noopener">Facebook</a>
      <a href="index.html#contact">${b('お問い合わせ','Contact')}</a>
      <button class="lang-toggle" id="langToggle" aria-label="Switch language / 言語切り替え">English</button>
    </div>
  </div>
</div>
<header class="site-header" id="top">
  <div class="header-inner">
    <a class="brand" href="index.html">
      <span class="brand-wordmark">To&nbsp;be.<span class="brand-lab"> Lab</span></span>
    </a>
    <nav class="mnav" id="mnav" aria-label="メインナビゲーション"><ul>${items}</ul></nav>
    <div class="header-tools">
      <a class="btn btn-ghost btn-sm header-cta" href="index.html#get-involved">${b('参加する','Get involved')}</a>
      <button class="nav-toggle" id="navToggle" aria-label="メニュー" aria-expanded="false"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>`;
  }

  function footerHTML(){
    return `
<footer class="site-footer" id="contact">
  <div class="container footer-inner footer-4">
    <div class="footer-brand">
      <span class="brand-wordmark">To&nbsp;be.<span class="brand-lab"> Lab</span></span>
      <p class="footer-tagline">${b('海外で学ぶ派遣留学生が集う、あたたかな場所。<br>ヨーロッパで、研究と文化をひらく。','A welcoming hub for Japanese students abroad, opening research and culture in Europe.')}</p>
    </div>
    <div class="footer-links">
      <p class="footer-h">${b('ページ','Pages')}</p>
      ${NAV.map(n => `<a href="${esc(n.href)}">${b(n.ja,n.en)}</a>`).join('\n      ')}
    </div>
    <div class="footer-links">
      <p class="footer-h">${b('参加する','Get involved')}</p>
      <a href="index.html#get-involved" data-form-link="participant" data-fallback-href="index.html#get-involved">${b('参加登録する','Register to visit')}</a>
      <a href="index.html#get-involved" data-form-link="presentation" data-fallback-href="index.html#get-involved">${b('発表に応募する','Apply to present')}</a>
      <a href="index.html#get-involved" data-form-link="staff" data-fallback-href="index.html#get-involved">${b('スタッフに応募する','Apply as staff')}</a>
      <a href="members.html#join" data-form-link="member" data-fallback-href="members.html#join">${b('メンバーとして参加する','Join as a member')}</a>
      <a href="${SPONSOR_MAIL}">${b('協賛について','About sponsorship')}</a>
    </div>
    <div class="footer-links">
      <p class="footer-h">${b('連絡先','Contact')}</p>
      <a href="mailto:${esc(S.email)}">${esc(S.email)}</a>
      <a href="${esc(S.instagram)}" target="_blank" rel="noopener">Instagram @tobe__lab</a>
      <a href="${esc(S.facebook)}" target="_blank" rel="noopener">Facebook</a>
    </div>
  </div>
  <div class="footer-base"><p>© <span id="year">2026</span> To be. Lab. All rights reserved.</p></div>
</footer>

<div class="search-overlay" id="searchOverlay" hidden>
  <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search">
    <button class="search-close" id="searchClose" aria-label="Close">×</button>
    <p class="search-title">${b('何をお探しですか？','What are you looking for?')}</p>
    <form class="search-form" id="searchForm" autocomplete="off">
      <input type="search" id="searchInput" placeholder="イベント・メンバー・お知らせを検索 / Search…" aria-label="Search">
    </form>
    <div id="searchResults" class="search-results"></div>
    <div class="search-quick" id="searchQuick">
      <div><p class="footer-h">${b('クイックリンク','Quick links')}</p>
        <a href="index.html#get-involved">${b('参加する','Get involved')}</a>
        <a href="events.html#dates">Important Dates</a>
        <a href="activities.html">${b('活動記録','Archive')}</a></div>
      <div><p class="footer-h">${b('よく見られているページ','Most viewed')}</p>
        <a href="index.html#about">${b('理念','Philosophy')}</a>
        <a href="events.html">${b('イベント・締切','Events & deadlines')}</a>
        <a href="members.html">${b('運営','Team')}</a></div>
      <div><p class="footer-h">${b('注目','Featured')}</p>
        <a href="activities.html#switzerland-2026">${b('スイス開催（第1回）','Switzerland (1st)')}</a>
        <a href="news.html">${b('お知らせ一覧','All news')}</a>
        <a href="index.html#sponsors">${b('協賛・パートナー','Sponsors & Partners')}</a></div>
    </div>
  </div>
</div>`;
  }

  /* ============ ヘッダー部分 ============ */
  if (part === 'header'){
    // 事前生成した HTML にはすでにヘッダーがあるので、無いときだけ差し込む
    if (!document.getElementById('mnav')) document.currentScript.insertAdjacentHTML('beforebegin', headerHTML());

    const nav = document.getElementById('mnav');

    // トップの最初の画面を「玄関」にするため、上の帯＋ヘッダーの高さを CSS に渡す
    const setChromeH = () => {
      const u = document.querySelector('.utility'), h = document.querySelector('.site-header');
      document.documentElement.style.setProperty('--chrome-h', ((u ? u.offsetHeight : 0) + (h ? h.offsetHeight : 0)) + 'px');
      document.documentElement.style.setProperty('--header-h', (h ? h.offsetHeight : 72) + 'px');
    };
    setChromeH(); window.addEventListener('resize', setChromeH); window.addEventListener('load', setChromeH);
    // ホームの最初の画面だけ、ヘッダーを薄くする（ロゴと「参加する」だけ）。少しスクロールすると通常に戻る
    const hd = document.querySelector('.site-header');
    if (hd && document.body.dataset.page === 'home'){
      const thin = () => hd.classList.toggle('is-thin', window.scrollY < 24);
      thin(); window.addEventListener('scroll', thin, { passive: true });
    }
    const items = Array.from(nav.querySelectorAll('.mnav-item')).filter(i => i.querySelector('.mega'));
    const isDesktop = () => window.matchMedia('(min-width: 981px)').matches;
    let timer;
    function closeAll(except){
      items.forEach(i => { if (i !== except){ i.classList.remove('open'); const a = i.querySelector('.mnav-link'); if (a) a.setAttribute('aria-expanded','false'); } });
    }
    function open(i){ closeAll(i); i.classList.add('open'); i.querySelector('.mnav-link').setAttribute('aria-expanded','true'); }
    items.forEach(i => {
      const link = i.querySelector('.mnav-link');
      i.addEventListener('mouseenter', () => { if (!isDesktop()) return; clearTimeout(timer); open(i); });
      i.addEventListener('mouseleave', () => { if (!isDesktop()) return; timer = setTimeout(() => closeAll(), 140); });
      i.addEventListener('focusin', () => { if (isDesktop()) open(i); });
      link.addEventListener('click', e => {
        // 狭い画面では、1回目のタップで開き、もう一度で移動
        if (!isDesktop() && !i.classList.contains('open')){ e.preventDefault(); open(i); }
      });
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
    document.addEventListener('click', e => { if (!nav.contains(e.target)) closeAll(); });

    const toggle = document.getElementById('navToggle');
    toggle.addEventListener('click', () => {
      const o = nav.classList.toggle('open');
      toggle.classList.toggle('open', o);
      toggle.setAttribute('aria-expanded', o);
      document.body.classList.toggle('nav-open', o);
    });
  }

  /* ============ フッター部分（＋検索） ============ */
  if (part === 'footer'){
    if (!document.getElementById('searchOverlay')) document.currentScript.insertAdjacentHTML('beforebegin', footerHTML());

    const ov = document.getElementById('searchOverlay');
    const input = document.getElementById('searchInput');
    const results = document.getElementById('searchResults');
    const quick = document.getElementById('searchQuick');

    const lang = () => document.body.getAttribute('data-lang') || 'ja';
    const T = o => o ? (o[lang()] || o.ja || '') : '';

    // 検索の対象（ページ・イベント・お知らせ・メンバー）
    function buildIndex(){
      const idx = [
        { g:['ページ','Pages'], ja:'今のとびらぼ（募集中・企画中）', en:'What’s on', url:'index.html#now', k:'募集中 企画中 過去 交流会 運営メンバー research file instagram open recruit' },
        { g:['ページ','Pages'], ja:'理念', en:'Philosophy', url:'index.html#about', k:'理念 philosophy to be lab 合言葉 keywords turn the key open the door' },
        { g:['ページ','Pages'], ja:'Activities', en:'Activities', url:'index.html#research', k:'活動 研究紹介 アート 文化体験 ワークショップ フェスティバル activities research art workshop festival' },
        { g:['ページ','Pages'], ja:'活動記録', en:'Archive', url:'activities.html', k:'活動記録 写真 archive photos' },
        { g:['ページ','Pages'], ja:'イベント・締切カレンダー', en:'Events & deadlines', url:'events.html', k:'イベント 締切 カレンダー events deadlines calendar important dates' },
        { g:['ページ','Pages'], ja:'お知らせ', en:'News', url:'news.html', k:'お知らせ ニュース news' },
        { g:['ページ','Pages'], ja:'運営', en:'Organizing team', url:'members.html', k:'メンバー 運営 committee members' },
        { g:['ページ','Pages'], ja:'協賛・パートナー', en:'Sponsors & Partners', url:'index.html#sponsors', k:'協賛 スポンサー パートナー sponsor partner' },
        { g:['ページ','Pages'], ja:'発表に応募する', en:'Apply to present', url:'index.html#get-involved', k:'応募 発表 フォーム call for presentations apply' },
        { g:['ページ','Pages'], ja:'参加登録・スタッフ応募', en:'Register or apply as staff', url:'index.html#get-involved', k:'応募 参加 登録 スタッフ register visitor staff apply' },
        { g:['ページ','Pages'], ja:'お問い合わせ', en:'Contact', url:'index.html#contact', k:'連絡 問い合わせ contact mail instagram facebook' }
      ];
      if (typeof EVENTS !== 'undefined') EVENTS.forEach(e => idx.push({ g:['イベント','Events'], ja:e.title.ja, en:e.title.en, url:'activities.html#' + e.id, k:[e.place.ja,e.place.en,e.desc.ja,e.desc.en].join(' ') }));
      if (typeof IDEAS !== 'undefined') IDEAS.filter(i => !i.hidden).forEach(i => idx.push({ g:['構想中の企画','Ideas'], ja:i.title.ja, en:i.title.en, url:'ideas.html#' + i.id, k:[(i.summary||{}).ja,(i.summary||{}).en].join(' ') }));
      if (typeof DEADLINES !== 'undefined') DEADLINES.forEach(e => idx.push({ g:['締切','Deadlines'], ja:e.title.ja, en:e.title.en, url:'events.html#dates', k:[e.desc.ja,e.desc.en].join(' ') }));
      if (typeof NEWS !== 'undefined') NEWS.forEach(n => idx.push({ g:['お知らせ','News'], ja:n.title.ja, en:n.title.en, url:n.link || 'news.html', k:[(n.summary||{}).ja,(n.summary||{}).en].join(' ') }));
      if (typeof MEMBERS !== 'undefined') MEMBERS.forEach(m => idx.push({ g:['メンバー','Members'], ja:m.name.ja, en:m.name.en, url:'members.html', k:[m.field.ja,m.field.en,m.country.ja,m.country.en,m.inst.ja,m.inst.en,m.role.ja].join(' ') }));
      return idx;
    }
    let INDEX = null;
    function doSearch(q){
      q = q.trim().toLowerCase();
      if (!q){ results.innerHTML = ''; quick.hidden = false; return; }
      quick.hidden = true;
      if (!INDEX) INDEX = buildIndex();
      const terms = q.split(/\s+/);
      const hits = INDEX.filter(it => { const hay = (it.ja + ' ' + it.en + ' ' + it.k).toLowerCase(); return terms.every(t => hay.includes(t)); }).slice(0, 12);
      results.innerHTML = hits.length
        ? hits.map(h => `<a class="sr-item" href="${esc(h.url)}"><span class="sr-g">${lang()==='ja'?h.g[0]:h.g[1]}</span><span class="sr-t">${esc(lang()==='ja'?h.ja:h.en)}</span></a>`).join('')
        : `<p class="sr-none">${lang()==='ja' ? '見つかりませんでした。' : 'No results found.'}</p>`;
    }
    function openSearch(){ ov.hidden = false; document.body.classList.add('search-open'); setTimeout(() => input.focus(), 30); }
    function closeSearch(){ ov.hidden = true; document.body.classList.remove('search-open'); }
    const sb = document.getElementById('searchBtn'); if (sb) sb.addEventListener('click', openSearch);
    document.getElementById('searchClose').addEventListener('click', closeSearch);
    ov.addEventListener('click', e => { if (e.target === ov) closeSearch(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !ov.hidden) closeSearch();
      if (e.key === '/' && ov.hidden && !/input|textarea/i.test((document.activeElement||{}).tagName || '')){ e.preventDefault(); openSearch(); }
    });
    input.addEventListener('input', () => doSearch(input.value));
    document.getElementById('searchForm').addEventListener('submit', e => { e.preventDefault(); const first = results.querySelector('a'); if (first) location.href = first.getAttribute('href'); });
    ov.addEventListener('click', e => { if (e.target.closest('a')) closeSearch(); });
  }
})();
