"""Fails if any visible control in Lukuluku Stage has no help entry (hint + manual section).
Usage: python3 tools/build.py src && (cd www && python3 -m http.server 8765 &) ; python3 tools/check_help.py"""
import sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/stage/index.html?fixedq#busstop'
JS = """() => [...document.querySelectorAll('button, select, input, textarea')].filter(el => el.offsetParent && !el.dataset.help && !el.classList.contains('ihelp') && !el.closest('#helpTip, #p-help .htoc, #p-help .hbody'))
  .map(el => (el.closest('.sec')?.querySelector('h2')?.innerText || el.closest('[id]')?.id || '') + ' › ' + el.tagName.toLowerCase() + ' ' + (el.closest('.row')?.querySelector('label')?.innerText || el.getAttribute('aria-label') || el.innerText || el.id || [...el.attributes].map(a => a.name + '=' + a.value).join(' ')).trim().slice(0, 60))"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1600, 'height': 1400}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(9000); missing = set()
    def grab(): pg.wait_for_timeout(400); missing.update(pg.evaluate(JS))
    grab()
    for m in ['set', 'cast', 'light', 'camera', 'look', 'prompt']: pg.click(f'#modes [data-mode="{m}"]'); pg.wait_for_timeout(1200); grab()
    pg.click('#projBtn'); grab(); pg.click('#startBtn'); pg.wait_for_timeout(500); grab(); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.keyboard.press('Control+k'); pg.wait_for_timeout(300); grab(); pg.keyboard.type('lamp'); grab(); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.click('#projBtn'); pg.click('#helpBtn'); pg.wait_for_timeout(800); grab()
    pg.evaluate("() => window.__lk.select(window.__lk.doc().people[0].id)"); grab()
    pg.click('[data-pa=edit]'); grab(); pg.click('[data-joint=faR]'); grab(); pg.click('[data-joint=hips]'); grab(); pg.keyboard.press('Escape')
    pg.evaluate("() => { const L=window.__lk; L.select(L.doc().objects.find(o => !/lamp|light|bulb|tube|screen|sign/.test(o.type)).id); }"); grab()
    pg.evaluate("() => { const L=window.__lk; L.select(L.doc().objects.find(o => /lamp|streetlight|bulb|tube/.test(o.type)).id); }"); grab()
    pg.click('#vStage'); grab(); pg.click('#vPlan'); pg.wait_for_timeout(600); grab(); pg.click('#vShot'); pg.click('#histBtn'); grab(); pg.keyboard.press('Escape'); pg.keyboard.press('Shift+?'); grab()
    b.close()
for m in sorted(missing): print('NO HELP:', m)
print(f'{len(missing)} controls without help; page errors: {errs[:3]}')
sys.exit(1 if missing or errs else 0)
