# Layout audit with real (classic) scrollbars, as with a mouse on macOS: on every page, in every language, does a
# row's label run into its control, is any segment's text clipped, do the Mode tiles keep their gaps?
#   python3 tests/fit.py [wide|normal] [project dir]   (wide: DejaVu Sans, wider than SF Pro, as a stress test)
import asyncio, tempfile, sys, json
from playwright.async_api import async_playwright
P = sys.argv[2] if len(sys.argv) > 2 else __import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
WIDE = 'wide' in sys.argv[1:2]
LANGS = ['en', 'de', 'fr', 'es', 'pt', 'it', 'pl', 'uk', 'ru']
PAGES = ['keywords', 'topics', 'channels', 'recognition', 'customisation', 'languages', 'data']
AUDIT = r"""() => {
  const out = [];
  const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  for (const row of document.querySelectorAll('#wrap .row')) {
    if (!row.getClientRects().length) continue;
    const label = row.querySelector('.row-label'), ctl = row.querySelector('.row-ctl');
    if (label && ctl) {
      const lr = text(label).right, cl = ctl.getBoundingClientRect().left;
      if (lr > cl - 6) out.push(`label "${label.textContent.slice(0, 24)}" runs into its control (${Math.round(lr - cl + 6)} px)`);
    }
    const rr = row.getBoundingClientRect();
    for (const el of row.querySelectorAll('.row-ctl, .seg, .swatches, .posbox, .switch, .btn, .row-value')) {
      const b = el.getBoundingClientRect();
      if (b.right > rr.right - 4) out.push(`${el.className} sticks out of its row by ${Math.round(b.right - rr.right + 4)} px`);
    }
  }
  for (const b of document.querySelectorAll('#wrap .seg button')) {
    if (b.scrollWidth > b.clientWidth + 0.5) out.push(`segment "${b.textContent}" clipped`);
  }
  const th = [...document.querySelectorAll('#wrap .tile .thumb')].map((t) => t.getBoundingClientRect());
  for (let i = 1; i < th.length; i++) if (th[i].left - th[i - 1].right < 12) out.push(`mode tiles only ${Math.round(th[i].left - th[i - 1].right)} px apart`);
  const segs = [...document.querySelectorAll('#wrap .row-ctl > .seg')].map((s) => s.getBoundingClientRect());
  if (segs.length > 1 && new Set(segs.map((s) => Math.round(s.left))).size > 1) out.push('segmented controls not aligned on the left');
  const main = document.querySelector('.main');
  return { problems: out, scrollbar: main.offsetWidth - main.clientWidth };
}"""
async def main():
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(tempfile.mkdtemp(), headless=True, channel='chromium', viewport={'width': 576, 'height': 440},
                                                         ignore_default_args=['--hide-scrollbars'],
                                                         args=[f'--disable-extensions-except={P}', f'--load-extension={P}'])
        sw = ctx.service_workers[0] if ctx.service_workers else await ctx.wait_for_event('serviceworker', timeout=15000)
        ext = sw.url.split('/')[2]; await asyncio.sleep(1)
        if WIDE:   # the wider font from the first paint on, so settings.js measures with it
            await ctx.add_init_script("document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'body, button, input { font-family: \"DejaVu Sans\" !important; }'; document.head.prepend(st); }, { once: true });")
        pg = await ctx.new_page(); base = f'chrome-extension://{ext}/popup.html'
        await pg.goto(base)
        await pg.evaluate("chrome.storage.local.set({ keywords: ['war', 'drone', 'crypto*'], recText: true, recSem: true, recThumb: true })")
        bad = 0; bars = set()
        for lang in LANGS:
            await pg.evaluate("(l) => chrome.storage.local.set({ languages: [l, 'en'] })", lang)
            for theme in ('light', 'dark'):
                await pg.evaluate('(s) => localStorage.setItem("ytv-theme", s)', theme)
                for page in PAGES:
                    await pg.goto('about:blank'); await pg.goto(base + '#' + page); await pg.wait_for_timeout(250)
                    if WIDE: assert 'DejaVu' in await pg.evaluate("getComputedStyle(document.body).fontFamily")
                    r = await pg.evaluate(AUDIT); bars.add(r['scrollbar'])
                    if r['problems']:
                        bad += 1; print(f'{lang} {theme} {page}:', '; '.join(r['problems']))
                        pass
        print('scrollbar widths seen:', sorted(bars), '| pages with problems:', bad)
        await ctx.close()
asyncio.run(main())
