# Keyboard and screen readers on veiled cards: Tab skips their contents, the card is one button with the reason,
# Enter reveals it and focuses its title, leaving it with Tab veils it again; unveiled cards are back to normal
# (YouTube's own attributes restored). Checks Chrome's real accessibility tree (what screen readers get).
# usage: python3 tests/a11y.py   (needs: pip install playwright; playwright install chromium); exit 1 on failure
import asyncio, json, os, sys, tempfile
from playwright.async_api import async_playwright
EXT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
def card(i, v, t, extra=''):
    return (f'<ytd-rich-item-renderer id="{i}" {extra}><div id="dismissible"><ytd-thumbnail><a id="th-{i}" href="/watch?v={v}"><img src="./x.jpg"></a></ytd-thumbnail>'
            f'<div id="details"><h3><a id="video-title" class="t-{i}" href="/watch?v={v}">{t}</a></h3><ytd-channel-name>Chan</ytd-channel-name></div></div></ytd-rich-item-renderer>')
page = '''<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://%scontent.css">
<style>ytd-rich-item-renderer{display:block;width:320px;margin:16px} ytd-thumbnail{display:block;aspect-ratio:16/9;background:#345}</style></head><body>
<button id="before">before</button>
%s%s%s
<button id="after">after</button>
<script>
 const store = { keywords: ['russia'] }; const L = [];
 window.__fire = (patch) => { const ch = {}; for (const k in patch) { ch[k] = { oldValue: store[k], newValue: patch[k] }; store[k] = patch[k]; } L.forEach((f) => f(ch, 'local')); };
 window.chrome = { runtime: { sendMessage: async () => null }, storage: { local: { get: async (d) => ({ ...d, ...store }), set: async (p) => Object.assign(store, p) }, onChanged: { addListener: (f) => L.push(f) } } };
</script>
<script src="file://%sshared.js"></script><script src="file://%smatch.js"></script><script src="file://%slibrary.js"></script><script src="file://%scontent.js"></script>
</body></html>''' % (EXT, card('a', 'AAAAAAAAAA1', 'Russia news today'), card('b', 'BBBBBBBBBB1', 'Cooking pasta at home'),
                     card('c', 'CCCCCCCCCC1', 'Russia election results', 'role="listitem" aria-label="original label"'), EXT, EXT, EXT, EXT)
PAGE = os.path.join(tempfile.mkdtemp(), 'a11y.html')
open(PAGE, 'w').write(page)
async def main():
    ok = True
    def check(c, what):
        nonlocal ok; ok &= bool(c); print(('  ok   ' if c else '  FAIL ') + what)
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 700, 'height': 1200}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + PAGE); await pg.wait_for_timeout(700)
        act = lambda: pg.evaluate("(() => { const a = document.activeElement; return a.id || a.className || a.tagName; })()")
        await pg.focus('#before'); order = []
        for _ in range(6):
            await pg.keyboard.press('Tab'); order.append(await act())
        print('  Tab order:', order)
        check(order[:5] == ['a', 'th-b', 'video-title', 'c', 'after'], 'Tab: veiled cards are one stop each, their links are skipped')
        # what Chrome hands to screen readers (its real accessibility tree)
        cdp = await pg.context.new_cdp_session(pg)
        async def readable():
            tree = (await cdp.send('Accessibility.getFullAXTree'))['nodes']
            return [(n.get('role', {}).get('value'), n.get('name', {}).get('value', '')) for n in tree if not n.get('ignored') and n.get('name', {}).get('value')]
        names = await readable()
        check(not any('Russia news today' in nm or 'Russia election results' in nm for r, nm in names), 'screen readers: veiled titles are not read')
        check(('button', 'Veiled video: russia. Press Enter to show it.') in names and any('Cooking pasta at home' in nm for r, nm in names), 'the card says why it is veiled; others read normally')
        # Enter reveals and focuses the title
        await pg.focus('#a'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        st = await pg.evaluate("[document.getElementById('a').className, document.activeElement.className, document.querySelector('#a > div').inert]")
        check('ytv-revealed' in st[0] and 't-a' in st[1].split() and st[2] is False, f'Enter reveals, focus on the title, contents usable {st}')
        names2 = await readable()
        check(any('Russia news today' in nm for r, nm in names2), 'revealed: the title is read')
        # leave with Tab (title link → next stop outside the card) → veiled again
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(1200)
        st2 = await pg.evaluate("[document.getElementById('a').className, document.activeElement.id || document.activeElement.className, document.querySelector('#a > div').inert, document.getElementById('a').getAttribute('tabindex')]")
        check('ytv-revealed' not in st2[0] and st2[2] is True and st2[3] == '0', f'focus left the card: veiled again {st2}')
        # unveil (filter removed): YouTube's own attributes come back
        await pg.evaluate("__fire({ keywords: [] })"); await pg.wait_for_timeout(500)
        st3 = await pg.evaluate("['a','c'].map(i => { const c = document.getElementById(i); return [c.getAttribute('tabindex'), c.getAttribute('role'), c.getAttribute('aria-label'), c.querySelector(':scope > div').inert, 'ytvA11y' in c.dataset]; })")
        check(st3[0] == [None, None, None, False, False] and st3[1] == [None, 'listitem', 'original label', False, False], f'unveiled: back to normal, own attributes restored {st3}')
        check(not errs, f'page errors {errs[:2]}')
        await b.close()
    print('ALL OK' if ok else 'FAILURES')
    return 0 if ok else 1
sys.exit(asyncio.run(main()))
