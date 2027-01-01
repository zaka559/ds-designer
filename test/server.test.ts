import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { networkAddresses } from '../src/network.js';
import { startServer, type LiveServer, type ServeOptions } from '../src/server.js';
import { designFolder, html, request } from './helpers.js';

async function serve(t: TestContext, files: Record<string, string>, opts?: ServeOptions): Promise<LiveServer & { folder: string }> {
  const folder = designFolder(t, files);
  const server = await startServer(folder, opts);
  t.after(() => server.close());
  return { ...server, folder };
}

test('server: files have the right type and are not cached', async (t) => {
  const { address } = await serve(t, { 'T1/home.html': html('hello'), 'T1/tokens.css': ':root{}', 'T1/a b/über.js': '1', 'T1/x.svg': '<svg/>', 'T1/v.mp4': '0123456789' });
  const home = await request(address, '/T1/home.html');
  assert.equal(home.status, 200);
  assert.match(home.body, /hello<script src="\/_ds\/live\.js" data-version="[^"]+"><\/script><\/body>/);
  assert.equal(home.headers['cache-control'], 'no-store');
  assert.equal(home.headers['x-content-type-options'], 'nosniff');
  assert.equal(home.headers['referrer-policy'], 'no-referrer');
  const type = async (p: string) => (await request(address, p)).headers['content-type'];
  assert.equal(await type('/T1/home.html'), 'text/html; charset=utf-8');
  assert.equal(await type('/T1/tokens.css?v=2'), 'text/css; charset=utf-8');
  assert.equal(await type('/T1/a%20b/%C3%BCber.js'), 'text/javascript; charset=utf-8');
  assert.equal(await type('/T1/x.svg'), 'image/svg+xml');
  const part = await request(address, '/T1/v.mp4', { headers: { range: 'bytes=2-4' } });
  assert.deepEqual([part.status, part.body, part.headers['content-range']], [206, '234', 'bytes 2-4/10']);
  assert.equal((await request(address, '/T1/tokens.css', { method: 'HEAD' })).body, '');
});

test('server: the live script stands before the last </body>, also after letters that change their length', async (t) => {
  const { address } = await serve(t, { 'home.html': html('<p>İİİİ</p>').replace('</body>', '</BODY>') });
  assert.match((await request(address, '/home.html')).body, /<p>İİİİ<\/p><script src="\/_ds\/live\.js" data-version="[^"]*"><\/script><\/BODY><\/html>$/);
});

test('server: refuses other hosts, methods, paths outside, hidden files and links', async (t) => {
  const { address, folder } = await serve(t, { 'home.html': html(''), 'design.json': '{"version":1}', 'notes.md': 'x', '.check/a.png': 'x' });
  fs.writeFileSync(path.join(folder, '..', 'secret.html'), 'secret');
  assert.equal((await request(address, '/home.html', { headers: { host: 'evil.example' } })).status, 403);
  assert.equal((await request(address, '/home.html', { method: 'POST' })).status, 405);
  for (const p of ['/../secret.html', '/%2e%2e/secret.html', '/..%5csecret.html', '/x/..%2f..%2fsecret.html', '/notes.md', '/design.json', '/DESIGN.JSON', '/.check/a.png', '/home.html::$DATA', '//home.html', '/%', '/none.html']) {
    assert.equal((await request(address, p)).status, 404, p);
  }
  fs.mkdirSync(path.join(folder, '..', 'other'));
  fs.writeFileSync(path.join(folder, '..', 'other', 'a.html'), 'secret');
  fs.symlinkSync(path.join(folder, '..', 'other'), path.join(folder, 'linked'), 'junction'); // needs no special rights on Windows
  assert.equal((await request(address, '/linked/a.html')).status, 404);
});

test('server: the content policy blocks other sites', async (t) => {
  const start = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'";
  const plain = await serve(t, { 'home.html': html('') });
  assert.equal((await request(plain.address, '/home.html')).headers['content-security-policy'], start);
  const embedded = await serve(t, { 'home.html': html('') }, { embed: ['http://127.0.0.1:4317/', 'http://localhost:4317'] });
  assert.equal((await request(embedded.address, '/home.html')).headers['content-security-policy'], `${start} http://127.0.0.1:4317 http://localhost:4317`);
  await assert.rejects(startServer(plain.folder, { embed: ["x; script-src *"] }), /--embed needs an address/);
});

test('server: a planned page without a file says so, and a broken design.json is shown', async (t) => {
  const { address, folder } = await serve(t, { 'design.json': JSON.stringify({ version: 1, pages: [{ file: 'T2/later.html', title: 'Later <1>' }] }) });
  const later = await request(address, '/T2/later.html');
  assert.equal(later.status, 200);
  assert.match(later.body, /Later &#60;1&#62;.*This page is not designed yet\./);
  assert.equal((await request(address, '/T2/other.html')).status, 404);
  fs.writeFileSync(path.join(folder, 'design.json'), '{');
  assert.match((await request(address, '/')).body, /The design cannot be shown.*not valid JSON/);
});

test('server: the version changes with a file, but not with pictures of a check', async (t) => {
  const { address, folder } = await serve(t, { 'home.html': html(''), '.check/a.png': 'x' });
  const version = async () => (await request(address, '/_ds/version')).body;
  const wait = () => new Promise((resolve) => setTimeout(resolve, 300));
  await wait();
  const before = await version();
  fs.writeFileSync(path.join(folder, '.check', 'a.png'), 'y');
  await wait();
  assert.equal(await version(), before);
  fs.writeFileSync(path.join(folder, 'home.html'), html('new'));
  await wait();
  assert.notEqual(await version(), before);
  assert.deepEqual(Object.keys(JSON.parse((await request(address, '/_ds/changes')).body)), ['home.html']);
});

test('server: a port in use gives a clear message', async (t) => {
  const { address, folder } = await serve(t, { 'home.html': html('') });
  await assert.rejects(startServer(folder, { port: Number(new URL(address).port) }), /is in use/);
});

test('wifi: other devices need the key, and without the option nothing listens in the network', async (t) => {
  const [ip] = networkAddresses();
  if (!ip) return t.skip('no network');
  const files = { 'home.html': html(''), 'x.css': 'a{}' };
  const closed = await serve(t, files);
  await assert.rejects(request(`http://${ip}:${new URL(closed.address).port}`, '/home.html'));

  // A request to the own network address does not come from 127.0.0.1, like one from a phone.
  const open = await serve(t, files, { wifi: true });
  assert.equal((await request(open.address, '/home.html')).status, 200);
  assert.equal((await request(open.wifi!, '/home.html')).status, 403);
  assert.equal((await request(open.wifi!, '/home.html?key=wrong')).status, 403);
  const first = await request(open.wifi!, `/${new URL(open.wifi!).search}`);
  assert.equal(first.status, 200);
  const cookie = first.headers['set-cookie']![0];
  assert.match(cookie, /; HttpOnly; SameSite=Strict$/);
  assert.equal((await request(open.wifi!, '/x.css', { headers: { cookie: cookie.split(';')[0] } })).status, 200);
});

test('wifi: the home network comes before virtual ones', () => {
  const at = (address: string, internal = false) => [{ address, internal, family: 'IPv4' }] as never;
  const list = networkAddresses({ 'vEthernet (WSL)': at('172.20.0.1'), Loopback: at('127.0.0.1', true), Ethernet: at('10.0.0.5'), WLAN: at('192.168.1.20') });
  assert.deepEqual(list, ['192.168.1.20', '10.0.0.5', '172.20.0.1']);
});

test('serve: prints one JSON line and ends when its input closes', { timeout: 20_000 }, async (t) => {
  const folder = designFolder(t, { 'home.html': html('') });
  const child = spawn(process.execPath, ['--import', 'tsx', path.resolve('src/cli.ts'), 'serve', folder, '--json', '--until-stdin-closes'], { stdio: ['pipe', 'pipe', 'inherit'] });
  t.after(() => child.kill());
  const [line] = (await once(child.stdout, 'data')) as [Buffer];
  const answer = JSON.parse(line.toString());
  assert.equal(answer.format, 1);
  assert.equal((await request(answer.address, '/home.html')).status, 200);
  child.stdin.end();
  assert.deepEqual(await once(child, 'exit'), [0, null]);
});
