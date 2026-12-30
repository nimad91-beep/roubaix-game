"""Run against the generated PWA on a localhost server."""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context('',viewport={'width':1280,'height':800}, executable_path='/usr/bin/chromium',
        args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: (print(str(e)[:200]), errors.append(str(e)[:200])))
    page.on('console', lambda m: print(m.text[:180]) if m.type == 'error' and 'INTERNET_DISCONNECTED' not in m.text else None)
    page.set_default_timeout(120000)
    def check(mode):
        page.wait_for_function("""mode => document.querySelector('#appMenu output')?.textContent.includes(mode+'  ·  Ready offline') &&
          !document.querySelector('#note').textContent.includes('Loading')""",arg=mode)
        assert not errors, errors
        print(mode, page.locator('#quality').input_value(), 'ready')
    page.goto(url)
    print(page.evaluate("[document.querySelector('#appMenu').innerText,document.querySelector('#note').textContent]"))
    check('Portable')
    assert page.locator('#quality').input_value() == 'deck'
    cdp = ctx.new_cdp_session(page)
    print(cdp.send('Page.getInstallabilityErrors'))
    assert not cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
    ctx.set_offline(True)
    assert page.reload().from_service_worker
    check('Portable')
    page.select_option('#language','da')
    assert 'Klar offline' in page.inner_text('#appMenu')
    page.select_option('#language','en')
    page.click('#textures')
    page.wait_for_function("document.querySelector('output').textContent.includes('failed')")
    ctx.set_offline(False)
    with page.expect_navigation():
        page.click('#textures')
    check('HD')
    assert page.evaluate('async()=>Object.keys(await window.roubaixPack).length') == 27
    ctx.set_offline(True)
    assert page.goto(url+'index.html?offline').from_service_worker
    check('HD')
    with page.expect_navigation():
        page.click('#textures')
    check('Portable')
    page.click('#start')
    page.wait_for_selector('#menu',state='hidden')
    assert not errors, errors
    print('Offline start passed')
    ctx.close()
