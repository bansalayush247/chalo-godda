import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const port = Number(process.env.PORT ?? 5190);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.bin': 'application/octet-stream' };

if (!existsSync(join(dist, 'index.html'))) spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });

const url = `http://127.0.0.1:${port}/`;
const show = () => {
  if (!process.argv.includes('--no-open') && process.platform === 'darwin') spawn('open', [url], { stdio: 'ignore' });
};

const server = createServer((req, res) => {
  let path;
  try {
    path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname));
  } catch {
    res.writeHead(400).end();
    return;
  }
  const file = join(dist, path === sep ? 'index.html' : path);
  if (!['GET', 'HEAD'].includes(req.method ?? '') || !file.startsWith(dist + sep) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end('Not found');
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
});

server.on('error', async (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  const page = await fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => r.text()).catch(() => '');
  if (page.includes('Chalo Godda (चलो गोड्डा)</title>')) {
    console.log(`Chalo Godda (चलो गोड्डा) is already running at ${url}`);
    show();
    return;
  }
  console.error(`Another program is using port ${port}. Start the game on another one with: PORT=${port + 1} npm start`);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Chalo Godda (चलो गोड्डा) is running at ${url}  (Ctrl+C to stop)`);
  show();
});
