"""Run against the generated PWA under a localhost subdirectory."""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context('', viewport={'width':1280,'height':800},
        executable_path='/usr/bin/chromium', args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)[:200]))
    page.set_default_timeout(180000)
    page.add_init_script('''
      window.webgl = 0;
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args) {
        if(type.includes('webgl')) window.webgl++;
        return original.call(this,type,...args);
      };
    ''')

    def check(mode):
        page.wait_for_function("""mode => document.querySelector('#mast output')?.textContent.includes(mode+'  ·  Ready offline') &&
          document.querySelector('#mode').length===12""",arg=mode)
        assert not errors, errors
        print(mode, page.locator('#quality').input_value(), 'ready')

    def section(name):
        page.click(f'[aria-controls={name}]')

    page.goto(url)
    check('Portable')
    cdp = ctx.new_cdp_session(page)
    assert not cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
    assert page.locator('#quality').input_value() == 'extreme'
    ctx.set_offline(True)
    assert page.reload().from_service_worker
    check('Portable')
    page.select_option('#language','da')
    assert 'Klar offline' in page.inner_text('#mast')
    page.select_option('#language','en')
    for index in range(12):
        page.select_option('#mode',str(index))
        assert page.input_value('#rider') and page.inner_text('#ratings')
    # Exercise every entry in the lightweight, pre-engine roster.
    counts = page.evaluate("""() => {
        const select = (el, value) => {
            el.value = value;
            el.dispatchEvent(new Event('change'));
        };
        const mode = document.querySelector('#mode');
        const team = document.querySelector('#team');
        const rider = document.querySelector('#rider');
        return [0,6,9].map(index => {
            select(mode, index);
            let count = 0;
            const types = new Set();
            for(const club of team.options) {
                select(team,club.value);
                for(const option of rider.options) {
                    select(rider, option.value);
                    const role = document.querySelector('#riderType').textContent;
                    const stats = [...document.querySelectorAll('#abilities strong')].map(e=>Number(e.textContent));
                    if (!role || stats.length!==5 || stats.some(v=>!Number.isInteger(v)||v<1||v>10))
                        throw Error(option.text);
                    types.add(role);
                    count++;
                }
            }
            return [count,types.size];
        });
    }""")
    assert counts == [[172,6],[175,6],[175,6]], counts
    print('All 522 entries and six rider types passed')
    section('tuning')
    page.select_option('#difficulty','easy')
    page.select_option('#weather','rain')
    section('displayOptions')
    choices={'targetFPS':'40','monitor':'full','shadowLevel':'low','vegetation':'low',
             'crowds':'low','reflections':'wet','riderDetail':'high'}
    for key,value in choices.items():
        page.select_option('#'+key,value)
    page.select_option('#quality','compat')
    for key in ['shadowLevel','reflections']:
        assert page.is_disabled('#'+key) and page.input_value('#'+key)=='off'
    for option in ['extreme','ultra','full','plus','battery','deck']:
        page.select_option('#quality',option)
    page.select_option('#resolution','800')
    page.click('#textures')
    page.wait_for_function("document.querySelector('output').textContent.includes('failed')")
    ctx.set_offline(False)
    page.click('#textures')
    check('HD')
    assert page.evaluate('async()=>Object.keys(await window.roubaixPack()).length') == 27
    assert page.input_value('#weather') == 'rain'
    assert page.evaluate('window.webgl === 0 && !performance.getEntriesByType("resource").some(r=>r.name.includes("/engine-"))')
    ctx.set_offline(True)
    assert page.goto(url+'index.html?offline').from_service_worker
    check('HD')
    assert page.input_value('#resolution') == '800'
    section('displayOptions')
    for key,value in choices.items():
        assert page.input_value('#'+key)==value,key
    assert '32 MiB' in page.inner_text('#budgetNote')
    page.click('#textures')
    check('Portable')
    page.click('#textures')
    check('HD')
    page.click('#textures')
    check('Portable')
    # Verify the engine, WebGL context and textures offline. Pause frame
    # scheduling once the menu closes so software rendering cannot stall CI.
    if '--render' not in sys.argv:
        page.evaluate('''() => {
            const schedule = window.requestAnimationFrame.bind(window);
            window.requestAnimationFrame = callback =>
              document.querySelector('#menu').hidden ? 0 : schedule(callback);
        }''')
    page.evaluate("document.querySelector('#start').click()")
    page.wait_for_function("document.querySelector('#menu').hidden", polling=100)
    if '--render' in sys.argv:
        page.wait_for_function("document.querySelector('#loading').hidden", polling=100)
        assert page.evaluate("document.querySelector('canvas').height") == 800
    assert page.evaluate('window.webgl > 0')
    assert not errors, errors
    print('Offline engine startup passed')
    ctx.close()
