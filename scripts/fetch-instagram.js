// Instagram（プロアカウント）の最新の投稿を取って、content/instagram.json と画像を更新する。
// 使い方: IG_TOKEN=... node scripts/fetch-instagram.js
// IG_TOKEN が空のときは、何もせずに終わる（設定前でも、自動実行が失敗しないように）。
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const BASE = process.env.IG_API_BASE || 'https://graph.instagram.com';
const TOKEN = process.env.IG_TOKEN || '';
const COUNT = 6;
const JSON_PATH = path.join(ROOT, 'content', 'instagram.json');
const IMG_DIR = path.join(ROOT, 'assets', 'images', 'posts');

const warn = (title, msg) => console.log(`::warning title=${title}::${msg}`);
const fail = msg => { console.error(`::error title=Instagramの取り込みに失敗::${msg}`); process.exit(1); };

async function getJSON(url) {
  const r = await fetch(url);
  const text = await r.text();
  let j; try { j = JSON.parse(text); } catch { j = null; }
  if (!r.ok || (j && j.error)) throw new Error(`${r.status} ${(j && j.error && j.error.message) || text.slice(0, 200)}`);
  return j;
}

// 1行目だけを、短くして使う（ハッシュタグ・URLは外す）
const titleOf = caption => {
  const first = String(caption || '').split(/\r?\n/).map(s => s.trim()).find(Boolean) || '';
  const t = first.replace(/https?:\/\/\S+/g, '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
  return t.length > 60 ? t.slice(0, 59) + '…' : t;
};

(async () => {
  if (!TOKEN) { console.log('IG_TOKEN が未設定なので、Instagramの取り込みは省きます。'); return; }

  // 1) トークンの更新（作って24時間以上たっていれば、更新できる。できなくても続ける）
  try {
    const r = await getJSON(`${BASE}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(TOKEN)}`);
    if (r.access_token && r.access_token !== TOKEN) {
      warn('Instagramのトークンが新しくなりました', 'GitHub の Secrets の IG_TOKEN を、新しいトークンに差し替えてください（古いものは、まもなく使えなくなります）。');
    }
    if (r.expires_in) console.log(`トークンの有効期間: あと約 ${Math.round(r.expires_in / 86400)} 日`);
  } catch (e) {
    warn('Instagramのトークンを更新できませんでした', String(e.message));
  }

  // 2) 最新の投稿を取る
  let media;
  try {
    const url = `${BASE}/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=20&access_token=${encodeURIComponent(TOKEN)}`;
    media = (await getJSON(url)).data || [];
  } catch (e) { fail('投稿を取れませんでした: ' + e.message + '（トークンの期限切れの可能性があります）'); }

  const old = fs.existsSync(JSON_PATH) ? JSON.parse(fs.readFileSync(JSON_PATH, 'utf8')) : [];
  const oldBy = new Map(old.map(p => [p.url, p]));
  fs.mkdirSync(IMG_DIR, { recursive: true });

  const out = [];
  for (const m of media) {
    if (out.length >= COUNT) break;
    const code = ((m.permalink || '').match(/instagram\.com\/(?:p|reel|tv)\/([\w-]+)/) || [])[1];
    const src = m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url;
    if (!code || !src) continue;
    const rel = `assets/images/posts/ig-${code}.jpg`;
    const dest = path.join(ROOT, rel);
    try {
      if (!fs.existsSync(dest)) {
        const r = await fetch(src);
        if (!r.ok) throw new Error('画像 ' + r.status);
        const buf = Buffer.from(await r.arrayBuffer());
        fs.writeFileSync(dest, await sharp(buf).resize({ width: 1080, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer());
      }
    } catch (e) { warn('画像を保存できませんでした', `${code}: ${e.message}`); continue; }
    const prev = oldBy.get(m.permalink);
    const t = titleOf(m.caption);
    out.push({ url: m.permalink, image: rel, ja: (prev && prev.ja) || t || 'Instagram の投稿', en: (prev && prev.en) || t || 'Instagram post' });
  }
  if (!out.length) fail('使える投稿が1件もありませんでした（今の表示は、そのまま残します）');

  // 3) 書き出し（変わったときだけ）。使わなくなった画像は消す
  const next = JSON.stringify(out, null, 2) + '\n';
  if (!fs.existsSync(JSON_PATH) || fs.readFileSync(JSON_PATH, 'utf8') !== next) fs.writeFileSync(JSON_PATH, next);
  const keep = new Set(out.map(p => path.basename(p.image)));
  for (const f of fs.readdirSync(IMG_DIR)) if (/^ig-.*\.jpg$/.test(f) && !keep.has(f)) fs.rmSync(path.join(IMG_DIR, f));
  console.log(`Instagram の投稿を ${out.length} 件にしました`);
})().catch(e => fail(e.message));
