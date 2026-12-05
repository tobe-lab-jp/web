// 手元確認用の簡易サーバー（このパソコンからだけ見られる）
const http = require('http'), fs = require('fs'), path = require('path');
const { exec } = require('child_process');
const ROOT = path.resolve(__dirname, '..', 'dist'), PORT = 8765;
const TYPE = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.ico':'image/x-icon', '.xml':'application/xml' };
http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { p = '/'; }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPE[path.extname(file).toLowerCase()] || 'application/octet-stream' }); res.end(body);
  });
}).listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}/`;
  console.log(`確認用: ${url} （終了するにはこの画面を閉じる）`);
  if (process.platform === 'darwin') exec(`open ${url}`);
});
