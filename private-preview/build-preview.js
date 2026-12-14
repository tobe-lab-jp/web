// 使い方: STATICRYPT_PASSWORD=... node build-preview.js <dist> <out>
// dist の各ページに、JS と CSS を書き込んでから、ページ全体を暗号化して out に出します。
// （JS にも内容が入っているので、JS を暗号化せずに置くと中身が読めてしまうため）
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const [dist, out] = process.argv.slice(2).map(p => path.resolve(p));
if (!dist || !out) { console.error('usage: node build-preview.js <dist> <out>'); process.exit(1); }
if (!process.env.STATICRYPT_PASSWORD) { console.error('パスワードが渡されていません'); process.exit(1); }

const tmp = path.join(path.dirname(out), '_inlined');
for (const d of [out, tmp]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }

const isLocal = s => !/^(https?:)?\/\//.test(s);
const read = rel => fs.readFileSync(path.join(dist, rel), 'utf8');

const pages = fs.readdirSync(dist).filter(f => f.endsWith('.html') && !f.startsWith('google'));
for (const f of pages) {
  let h = read(f);
  h = h.replace(/<script([^>]*?)\ssrc="([^"]+)"([^>]*)><\/script>/g, (m, a, src, b) =>
    isLocal(src) ? `<script${a}${b}>${read(src).replace(/<\/script/gi, '<\\/script')}</script>` : m);
  h = h.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (m, href) =>
    isLocal(href) ? `<style>${read(href)}</style>` : m);
  fs.writeFileSync(path.join(tmp, f), h);
}

const bin = path.join(__dirname, 'node_modules', '.bin', 'staticrypt');
const r = cp.spawnSync(bin, [
  ...pages.map(f => path.relative(__dirname, path.join(tmp, f))),
  '-d', path.relative(__dirname, out),
  '-c', '.staticrypt.json',
  '--remember', '30', '--short',
  '--template-title', 'To be. Lab (preview)',
  '--template-instructions', '運営コア用の確認ページです。パスワードを入力してください。',
  '--template-placeholder', 'パスワード',
  '--template-button', '開く',
  '--template-error', 'パスワードが違います',
  '--template-remember', 'この端末でパスワードを覚える',
  '--template-color-primary', '#1a2230',
  '--template-color-secondary', '#fcfbf7'
], { stdio: 'inherit', env: process.env, cwd: __dirname });
if (r.status !== 0) process.exit(r.status || 1);

fs.cpSync(path.join(dist, 'assets'), path.join(out, 'assets'), { recursive: true });
fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`暗号化したページ ${pages.length} 枚を ${out} に作りました`);
