const { chromium } = require('/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright-core');
const path = require('path'); const http = require('http'); const fs = require('fs');
const SITE = path.join(process.env.HOME, 'workspace/sgt-site-overhaul/site');
const OUT = path.join(process.env.HOME, 'workspace/sgt-site-overhaul/screens');
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.mp4':'video/mp4','.mp3':'audio/mpeg','.xml':'text/xml','.svg':'image/svg+xml'};
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(SITE, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, {'Content-Type': types[path.extname(f)] || 'application/octet-stream'}); r.end(d); }); });
const pages = ['index.html','tech-hub/index.html','tech-hub/services.html','tech-hub/book.html','game/index.html','ecosystem.html','twitch.html','about.html','merch.html','news.html','media.html','404.html','acting.html','games.html'];
const HD = [['index.html','desktop'],['index.html','mobile'],['tech-hub/index.html','mobile'],['tech-hub/index.html','desktop'],['merch.html','mobile']];
(async () => {
  await new Promise(res => srv.listen(8765, res));
  const exe = process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
  const b = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, args: ['--no-sandbox'] });
  for (const [w, h, tag] of [[390, 844, 'mobile'], [1440, 900, 'desktop']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const pg = await ctx.newPage();
    for (const p of pages) {
      await pg.goto('http://127.0.0.1:8765/' + p, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
      await pg.evaluate(() => { document.querySelectorAll('.reveal').forEach(e => e.classList.add('in','visible','shown')); document.documentElement.classList.remove('no-js'); document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); });
      await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
      await pg.waitForLoadState('networkidle').catch(()=>{}); await pg.evaluate(async () => { await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 4000); }))); }); await pg.waitForTimeout(400);
      const ov = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const name = p.replace(/\//g, '_').replace('.html', '');
      await pg.screenshot({ path: `${OUT}/${name}-${tag}.png`, fullPage: true });
      if (p === 'merch.html') await pg.screenshot({ path: `${OUT}/${name}-${tag}-firstscreen.png` });
      if (p === 'games.html' && tag === 'mobile') { await pg.evaluate(() => { const c = [...document.querySelectorAll('.arcade-card')][0]; if (c) window.scrollTo(0, c.getBoundingClientRect().top + window.scrollY + c.offsetHeight - 700); }); await pg.waitForTimeout(200); await pg.screenshot({ path: `${OUT}/${name}-${tag}-orbitsuck.png` }); await pg.evaluate(() => window.scrollTo(0,0)); }
      if (p !== 'merch.html' && p !== 'tech-hub/index.html') await pg.screenshot({ path: `${OUT}/${name}-${tag}-firstscreen.png` });
      console.log(tag, p, 'overflowX', ov);
      if (p === 'tech-hub/index.html' && tag === 'mobile') await pg.screenshot({ path: `${OUT}/${name}-${tag}-firstscreen.png` });
      if (HD.some(([hp, ht]) => hp === p && ht === tag)) {
        await pg.click('.hd-bubble'); await pg.waitForTimeout(150);
        await pg.click('.hd-chip'); await pg.fill('#hdText', 'My printer is haunted'); await pg.press('#hdText', 'Enter'); await pg.waitForTimeout(1300);
        await pg.screenshot({ path: `${OUT}/${name}-${tag}-helpdesk.png` });
        await pg.keyboard.press('Escape');
      }
    }
    await ctx.close();
  }
  await b.close(); srv.close();
})();
