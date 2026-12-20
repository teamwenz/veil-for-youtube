# No-flash regression test for content.js: late answers (beyond the safety nets), a thumbnail copy placed above
# its original, and card elements that YouTube reuses for another video (text node, children, src/href first),
# all on a page whose DOM never settles (live-chat-like churn). A watcher runs after every frame's callbacks
# (ResizeObserver, i.e. right before paint) and records what is visible: a card visible and unveiled showing some
# content (its title with its picture) that is veiled later showing the same content is a flash.
# usage: python3 tests/flash.py [path/to/content.js] [--dead | --throw] [-v]   (needs: pip install playwright;
#        playwright install chromium). Exit code 1 on any flash, page error or card still hidden at the end.
import asyncio, json, sys, html, os, tempfile
from playwright.async_api import async_playwright
EXT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
CONTENT = next((a for a in sys.argv[1:] if not a.startswith('-')), EXT + 'content.js')
meta = json.load(open(EXT + 'models/veil-sem/meta.json'))
G, SP = meta['globals'], meta['specifics']
def res(g, s=None):
    gv = [0.001] * len(G); gv[G.index(g)] = 0.99
    sv = [0.0005] * len(SP)
    if s: sv[SP.index(s)] = 0.99
    return {'g': gv, 's': sv}
NEUTRAL, WAR = res('neutral'), res('war', 'war.battles')
# i, video id, title, sem: (result, delay ms), thumb: (hash key or None = random, delay ms)
CARDS = [
    ('copyB', 'BBBBBBBBBB1', 'Funny cats compilation 2026', (NEUTRAL, 20), ('HA', 10)),
    ('origA', 'AAAAAAAAAB1', 'Russia news today', (NEUTRAL, 20), ('HA', 400)),
    ('lateH', 'CCCCCCCCCC1', 'Morning yoga routine', (NEUTRAL, 20), ('HD', 5000)),
    ('origD', 'DDDDDDDDDD1', 'Russia election results', (NEUTRAL, 20), ('HD', 30)),
    ('recA', 'RRRRRRRRRR1', 'Cooking pasta at home', (NEUTRAL, 20), (None, 20)),
    ('recB', 'RRRRRRRRRR3', 'Learning guitar chords', (NEUTRAL, 20), (None, 20)),
    ('recC', 'RRRRRRRRRR5', 'Tiny house tour', (NEUTRAL, 20), (None, 20)),
    ('plain', 'PPPPPPPPPP1', 'Watercolor painting for beginners', (NEUTRAL, 20), (None, 20)),
    ('recD', 'RRRRRRRRRR7', 'Sunset timelapse', (NEUTRAL, 20), (None, 20)),
    ('slowH', 'SSSSSSSSSS1', 'Relaxing rain sounds', (NEUTRAL, 20), ('HD', 15000)),  # answered after the background was given up
]
MODE = next((a for a in sys.argv[1:] if a in ('--dead', '--throw')), '')
LATE = [('late1', 'LLLLLLLLLL1', 'Evening walk by the river', (WAR, 7000), (None, 30)),
        ('late2', 'LLLLLLLLLL2', 'Battle footage from the front', (WAR, 7000), (None, 30))]
SEM = {t: [r, d] for _, _, t, (r, d), _ in CARDS + LATE}
SEM.update({**{f'Quiet piano music {i}': [NEUTRAL, 20] for i in range(1, 13)}, 'Gardening tips for spring': [NEUTRAL, 20], 'Russia war update': [WAR, 20], 'Russia sanctions explained': [WAR, 20], 'Russia protest footage': [WAR, 20],
            'Quiet piano music': [NEUTRAL, 20]})
TH = {v: list(h) for _, v, _, _, h in CARDS + LATE}
TH.update({'RRRRRRRRRR2': [None, 20], 'RRRRRRRRRR4': [None, 20], 'RRRRRRRRRR6': ['HD', 20], 'RRRRRRRRRR8': [None, 20]})
def card(i, vid, title):
    return (f'<ytd-rich-item-renderer data-i="{i}"><div id="dismissible"><ytd-thumbnail><a href="/watch?v={vid}"><img src="./vi/{vid}/mq.jpg"></a></ytd-thumbnail>'
            f'<div id="details"><div class="av"></div><div><h3><a id="video-title" href="/watch?v={vid}">{html.escape(title)}</a></h3>'
            f'<ytd-channel-name>Some channel</ytd-channel-name></div></div></div></ytd-rich-item-renderer>')
cfg = {'keywords': ['russia'], 'folders': {k: {'words': ['zzqqzz'], 'whole': False} for k in SP}, 'languages': ['en'],  # all topics followed
       'recText': True, 'recSem': True, 'recThumb': True}
page = '''<!doctype html><html dark><head><meta charset="utf-8">
<link rel="stylesheet" href="file://%scontent.css">
<style> body{margin:0;background:#0f0f0f;color:#eee;font:14px Arial} #grid{display:grid;grid-template-columns:repeat(4,300px);gap:20px;padding:20px}
 ytd-rich-item-renderer{display:block} ytd-thumbnail{display:block;aspect-ratio:16/9;background:#333} img{width:100%%;height:100%%}
 #details{display:flex;gap:8px;padding:8px} .av{width:30px;height:30px;border-radius:50%%;background:#3ea6ff}</style></head><body>
<div id="chat"></div><div id="grid">%s</div>
<script>
 const SEM = %s, TH = %s, CFG = %s;
 const store = Object.assign({}, CFG);
 const HASH = {}; const rnd = () => Math.random() * 2 ** 32 >>> 0;
 const hashOf = (k) => { if (!k) return { h: [rnd(), rnd()], h16: Array.from({ length: 8 }, rnd) };
   return HASH[k] || (HASH[k] = { h: [rnd(), rnd()], h16: Array.from({ length: 8 }, rnd) }); };
 const MODE = %s;
 window.chrome = { runtime: { sendMessage: (m) => { if (MODE === '--throw') throw new Error('Extension context invalidated.');
   if (MODE === '--dead') return new Promise(() => {}); return answer(m); } },
   storage: { local: { get: async (d) => ({ ...d, ...store }), set: async (p) => { Object.assign(store, p); } }, onChanged: { addListener() {} } } };
 async function answer(m) {
   if (m.type === 'ytv-sem') { const d = Math.max(...m.texts.map((t) => (SEM[t] || [0, 20])[1]));
     await new Promise((r) => setTimeout(r, d)); return { results: m.texts.map((t) => (SEM[t] || [null])[0]), meta: %s }; }
   if (m.type === 'ytv-thumb') { const [k, d] = TH[m.id] || [null, 20]; await new Promise((r) => setTimeout(r, d));
     const x = hashOf(k); return { h: x.h, m: [0xffffffff, 0xffffffff], bits: 64, h16: x.h16, m16: Array(8).fill(0xffffffff), bits16: 256, text: '', vis: null }; }
   if (m.type === 'ytv-thumb-cls') { await new Promise((r) => setTimeout(r, 20)); return []; }
   return null; }
 // a stream of new cards keeps the worker busy (answers keep coming)
 let extra = 0; const more = setInterval(() => { if (++extra > 12) return clearInterval(more);
   document.getElementById('grid').insertAdjacentHTML('beforeend', `<ytd-rich-item-renderer data-i="x${extra}"><div id="dismissible"><ytd-thumbnail><a href="/watch?v=XXXXXXXXX${String(extra).padStart(2, '0')}"><img src="./vi/XXXXXXXXX${String(extra).padStart(2, '0')}/mq.jpg"></a></ytd-thumbnail><div id="details"><div class="av"></div><div><h3><a id="video-title" href="/watch?v=XXXXXXXXX${String(extra).padStart(2, '0')}">Quiet piano music ${extra}</a></h3><ytd-channel-name>Some channel</ytd-channel-name></div></div></div></ytd-rich-item-renderer>`); }, 700);
 // live-chat-like churn: the page never settles
 setInterval(() => { const c = document.getElementById('chat'); c.append(document.createElement('span')); if (c.childNodes.length > 30) c.firstChild.remove(); }, 25);
 // watcher, right before paint (ResizeObserver runs after all animation frame callbacks)
 window.__seen = new Set(); window.__flash = new Set(); window.__blink = new Set(); window.__frames = 0; window.__log = [];
 const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;height:1px;width:1px';
 document.documentElement.append(probe);
 new ResizeObserver(() => { __frames++;
   for (const c of document.querySelectorAll('ytd-rich-item-renderer')) {
     const vis = parseFloat(getComputedStyle(c).opacity) > 0.02, fl = c.classList.contains('ytv-flagged');
     // what the card shows: its title together with its picture (a new title, or a new picture, is new content)
     for (const k of [c.dataset.i + '|' + c.querySelector('#video-title').textContent.trim() + '|' + c.querySelector('img').getAttribute('src').split('/')[2]]) {
       if (vis && !fl && !__seen.has(k)) { __seen.add(k); __log.push([Math.round(performance.now()), 'seen', k]); }
       if (fl && __seen.has(k) && !__flash.has(k)) { __flash.add(k); __log.push([Math.round(performance.now()), 'FLASH', k]); }
       // a card shown, then hidden again with the same content (a blink)
       if (!vis && __seen.has(k) && !__blink.has(k)) { __blink.add(k); __log.push([Math.round(performance.now()), 'BLINK', k]); }
     } } }).observe(probe);
 let w = 1; const fr = () => { probe.style.width = (w = 3 - w) + 'px'; requestAnimationFrame(fr); }; requestAnimationFrame(fr);
 setTimeout(() => document.getElementById('grid').insertAdjacentHTML('beforeend', %s), 800);
 // YouTube reusing card elements for other videos
 const C = (i) => document.querySelector(`[data-i="${i}"]`);
 const setVid = (c, v) => { c.querySelectorAll('a').forEach((a) => a.setAttribute('href', '/watch?v=' + v)); c.querySelector('img').setAttribute('src', `./vi/${v}/mq.jpg`); };
 setTimeout(() => requestAnimationFrame(() => { const c = C('recA');      // inside an animation frame: text node data + href + src
   c.querySelector('#video-title').firstChild.data = 'Russia war update'; setVid(c, 'RRRRRRRRRR2'); }), 2500);
 setTimeout(() => { const c = C('recB');                                     // a plain task: new children
   c.querySelector('#video-title').textContent = 'Russia sanctions explained'; setVid(c, 'RRRRRRRRRR4'); }, 3000);
 setTimeout(() => { setVid(C('recC'), 'RRRRRRRRRR6'); }, 3500);              // picture and link first ...
 setTimeout(() => { C('recC').querySelector('#video-title').textContent = 'Russia protest footage'; }, 3700); // ... title 200 ms later
 setTimeout(() => { const c = C('recD');                                     // title and link first, the old picture lingers ...
   c.querySelector('#video-title').textContent = 'Gardening tips for spring'; c.querySelectorAll('a').forEach((a) => a.setAttribute('href', '/watch?v=RRRRRRRRRR8')); }, 4000);
 setTimeout(() => requestAnimationFrame(() => C('recD').querySelector('img').setAttribute('src', './vi/RRRRRRRRRR8/mq.jpg')), 4300); // ... then its own (no blink)
</script>
<script src="file://%sshared.js"></script><script src="file://%smatch.js"></script><script src="file://%slibrary.js"></script>
<script src="file://%s"></script></body></html>''' % (EXT, '\n'.join(card(i, v, t) for i, v, t, _, _ in CARDS), json.dumps(SEM), json.dumps(TH), json.dumps(cfg),
       json.dumps(MODE), json.dumps({'globals': G, 'specifics': SP}), json.dumps(''.join(card(i, v, t) for i, v, t, _, _ in LATE)), EXT, EXT, EXT, CONTENT)
PAGE = os.path.join(tempfile.mkdtemp(), 'flash.html')
open(PAGE, 'w').write(page)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 1300, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + PAGE)
        await pg.wait_for_timeout(17000)
        out = await pg.evaluate('''() => ({ flash: [...__flash], blink: [...__blink], frames: __frames, log: __log,
          cards: [...document.querySelectorAll('ytd-rich-item-renderer')].map((c) => [c.dataset.i, c.querySelector('#video-title').textContent.trim(),
            c.dataset.ytvReason || '', c.hasAttribute('data-ytv-wait'), c.hasAttribute('data-ytv-sig')]) })''')
        print(CONTENT.split('/')[-1], MODE, '| frames', out['frames'], '| flashes', out['flash'] or 0, '| blinks', out['blink'] or 0, '| errors', errs[:2])
        for c in out['cards']: print('  %-6s %-30s veil=%-8s wait=%s signed=%s' % tuple(c))
        if '-v' in sys.argv: [print('   ', *l) for l in out['log'] if l[1] != 'seen' or '-vv' in sys.argv]
        first = {}
        for t, kind, k in out['log']: first.setdefault(k.split('|')[0], t)
        print('  shown at (ms):', {k: v for k, v in first.items() if not k.startswith('x')})
        await b.close()
        hidden = [c[0] for c in out['cards'] if c[3] and not c[0].startswith('x')]  # the stream's last cards may still wait
        return 1 if out['flash'] or out['blink'] or errs or hidden else 0
sys.exit(asyncio.run(main()))
