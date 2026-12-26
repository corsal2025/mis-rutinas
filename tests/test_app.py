import sys
"""Pruebas de la app en un navegador real (tamaño celular).
Uso: pip install playwright && playwright install chromium && python tests/test_app.py
Con Chrome ya instalado: CHROME=/ruta/a/chrome python tests/test_app.py"""
import functools, http.server, json, os, re, shutil, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(folder):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(folder)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f'http://localhost:{s.server_address[1]}/'
MOCK = "window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:u=>__said.push(u.text),cancel(){},addEventListener(){}}});"
fails = 0
def check(name, ok, info=''):
    global fails; fails += not ok; print('OK  ' if ok else 'FALLA', name, '' if ok else info)

srv, U = serve(ROOT)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    def page(state=None, clock=None, tz='America/Santiago', w=360):
        c = b.new_context(viewport={'width': w, 'height': 740}, service_workers='block', timezone_id=tz)
        c.add_init_script(MOCK); c.route(re.compile('googleapis|gstatic'), lambda r: r.abort())
        g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)))
        if clock: g.clock.install(time=clock)
        if state is not None:
            g.goto(U + 'manifest.webmanifest'); g.evaluate("s=>localStorage.setItem('rutina-v2',s)", state if isinstance(state, str) else json.dumps(state))
        g.goto(U + 'index.html'); (g.clock.run_for(500) if clock else g.wait_for_timeout(400)); return g

    # datos antiguos -> rutina nueva + biblioteca
    g = page(); old = g.evaluate("OLD")
    logs = [{'at': 1000, 'day': 'd1', 'dayName': 'Día 1', 'items': [{'id': 'd1-gob', 'es': 'Sentadilla goblet', 'kg': 24, 'reps': 12}]}]
    g = page({'routines': old, 'weights': {'d1-gob': 24}, 'log': logs, 'opts': {}, 'plan': {'1': 'd1', '3': 'd2', '5': 'd3'}, 'u': 5})
    s = g.evaluate("S")
    check('migra a HIIT 1 y conserva historial', [d['id'] for d in s['routines']] == ['h1', 'h2', 'h3'] and s['plan'] == {'1': 'h1', '3': 'h2', '5': 'h3'} and len(s['lib']) == 36 and s['weights']['d1-gob'] == 24 and len(s['log']) == 1, s['plan'])
    check('10 kg en los 7 ejercicios con carga', g.evaluate("ALL().filter(i=>i.kg===10).length") == 8)
    prev = g.evaluate("(()=>{const x=clone(S);delete x.opts.migH2;delete x.opts.migH3;x.routines[0].blocks.slice(1).forEach(b=>{b.gap=20;b.rest=60;b.items.forEach(i=>{if(i.kg)i.kg=null})});delete x.routines[0].blocks[1].items[1].kg;x.weights['h1-swi']=16;return x})()")
    g = page(prev)
    check('actualiza una instalación previa sin pisar pesos anotados', g.evaluate("D()[0].blocks.slice(1).map(b=>[b.gap,restOf(b)])") == [[10, 120], [10, 120]] and g.evaluate("ALL().filter(i=>i.kg===10).length") == 8 and g.evaluate("kgOf(find('h1-swi').it)") == 16)

    # animaciones
    r = g.evaluate("(()=>{const a=DEFAULT.concat(OLD).flatMap(itemsRaw).concat(buildSteps(D()[0]).map(x=>x.it),S.lib);return [a.filter(i=>!i.gif||!LIB[i.gif]||!META[i.gif]||META[i.gif].approx).map(i=>i.es),[...new Set(a.map(i=>i.gif).concat(Object.keys(LIB)))]]})()")
    check('todos los ejercicios tienen animación exacta', not r[0], r[0]); miss = [x for x in r[1] if not (ROOT / 'gifs' / f'{x}.webp').exists()]; check('existen los archivos de animación', not miss, miss)
    o = g.evaluate("(()=>{const x=clone(S);delete x.opts.migH4;x.routines[0].blocks[1].items[2].gif=undefined;x.routines[0].blocks[1].items[4].gif='plancha';x.routines[0].blocks[1].items[0].gif='thruster';x.lib.forEach(i=>{if(/^planch/.test(i.gif))i.gif='plancha'});return x})()")
    g = page(o); check('una instalación previa recibe las animaciones', g.evaluate("D()[0].blocks[1].items.map(i=>i.gif)") == ['thruster', 'slam', 'kbpm', 'swing', 'planchabalon'] and g.evaluate("S.lib.filter(i=>i.gif==='plancha').length") == 0)

    # pausa entre vueltas elegible
    q = g.evaluate("(()=>{const x=clone(S);delete x.opts.migH5;delete x.opts.roundDef;x.routines[0].blocks.slice(1).forEach(b=>{b.rest=10});return x})()"); g = page(q)
    check('la versión anterior pasa de 10 s a 2 min entre vueltas', g.evaluate("D()[0].blocks.slice(1).map(restOf)") == [120, 120])
    g.click('[data-act=open]'); g.locator('[data-act=rrest][data-d="-15"]').first.click(); g.locator('[data-act=rrest][data-d="-15"]').first.click(); check('se elige la pausa en la rutina', g.evaluate("D()[0].blocks.slice(1).map(restOf)") == [90, 120] and not g.errs, g.errs)

    # voz de hombre incluida
    g = page(); g.evaluate("vozLoad()"); g.wait_for_timeout(1500)
    f = g.evaluate("(()=>{const n=DEFAULT.concat(OLD).flatMap(d=>buildSteps(d)).map(x=>x.it.es),L=[...new Set(n)].map(x=>'Cambio. Sigue: '+x).concat(['Diez segundos. Prepárate','Mitad','tres','dos','uno','¡Comienza!','Are you ready?','¡Nuevos récords!','Round 1... Fight!','Final round... Fight!','Ronda 2... ¡Pelea!']);return [!!VZ.buf,L.filter(x=>vozParts(x).some(p=>typeof p!=='string'))]})()")
    check('la voz de hombre cubre todas las frases', f[0] and not f[1], f)
    g.evaluate("say('Round 1... Fight!','en')"); r = g.evaluate("[VZ.last,__said.length]"); check('la voz incluida reemplaza a la del celular', r == [['round 1 fight'], 0], r)
    g.evaluate("say('Cambio. Sigue: Ejercicio raro nuevo')"); g.wait_for_timeout(2200); check('un nombre nuevo lo dice la voz del celular', g.evaluate("__said") == ['Ejercicio raro nuevo'], g.evaluate("__said"))
    # técnica
    k = g.evaluate("Object.keys(TEC)"); miss = [f'{x}-{m}' for x in k for m in ('ang', 'bien', 'mal') if not (ROOT / 'tec' / f'{x}-{m}.webp').exists()]; check('existen las animaciones de técnica', not miss, miss)
    check('todo el HIIT 1 tiene técnica', g.evaluate("D()[0].blocks.slice(1).flatMap(b=>b.items).filter(i=>!TEC[i.gif]).length") == 0)
    g.click('[data-act=open]'); g.locator('.row', has_text='Sentadilla goblet').click(); g.click('[data-act=tec]'); check('abre técnica con ángulos y mal / bien', g.locator('#sheet .split img').count() == 2 and g.locator('#sheet .deg').count() >= 1 and not g.errs, g.errs)

    # datos dañados
    for n, st in {'json roto': '{"routines":[', 'día sin bloques': {'routines': [{'id': 'z', 'name': 'X'}], 'opts': {'migH1': 1}}, 'bloque sin ejercicios': {'routines': [{'id': 'z', 'blocks': [{'id': 'q', 't': 'circuit'}]}], 'opts': {'migH1': 1}}}.items():
        g = page(st); check('abre con ' + n, g.locator('h1').count() == 1 and not g.errs, g.errs)
    g = page(); g.evaluate("S.log.push({at:Date.now(),dayName:'x',items:[]});persist()"); g.wait_for_timeout(1000)
    g.evaluate("localStorage.setItem('rutina-v2','{roto')"); g.reload(); g.wait_for_timeout(500)
    check('recupera el historial desde la copia interna', g.evaluate("S.log.length") == 1)
    g = page(); r = g.evaluate("""(()=>{const x='"><img src=x onerror=window.PWN=1>';applyBackup({routines:[{id:x,name:x,sub:x,blocks:[{id:x,t:x,title:x,items:[{id:x,es:x,gif:'" onerror="window.PWN=1'}]}]}]});view={name:'day',day:0};render();return new Promise(r=>setTimeout(()=>r(window.PWN||0),400))})()""")
    check('un respaldo malicioso no ejecuta código', r == 0)
    g.evaluate("D().push({id:'v',name:'V',sub:'',blocks:[]});startRun(D().length-1)"); check('día vacío no rompe', g.evaluate("run") is None and not g.errs)

    # lector
    g = page(); raw = "Hiit 1 60 min \n\nActivación \n3 min eliptica \n2 min movilidad rapida cuerpo completo\n-Sentadilla profunda 15 x 2 A/C\n-Skipping 15 seg x 2\n\nHIIT 1  kettlebell + balón \n(3vueltas)\n-Sentadilla glovet (40seg)\n-Slam (40seg)\n\nHIIT 2 Mancuerna y disco\n(3vueltas)\n\n-twits parado(40 seg)\n-Plancha con talones a gluteos (40seg)"
    d = g.evaluate("t=>parseText(t)", raw)[0]; B = d['blocks']; sq = B[0]['items'][2]
    check('lee la rutina tal como la escribe el entrenador', d['sub'] == 'HIIT 1 · 60 min' and [x['t'] for x in B] == ['warm', 'circuit', 'circuit'] and [x['rounds'] for x in B] == [1, 3, 3] and (sq['sets'], sq['reps']) == (2, 15) and B[1]['after'] == 300 and B[1]['gap'] == 10 and B[2]['items'][0]['es'] == 'Twist parado', d)
    d = g.evaluate("t=>parseText(t)", "Día 3\nActivación\n5 min elíptica\n(Progresión)\n-Sentadilla 4x10x70kg\nTrabajo de core\n-Dead bug (20 reps)\n30 min de cardio a elección")[0]
    check('sigue leyendo el formato de fuerza', [x['t'] for x in d['blocks']] == ['warm', 'strength', 'circuit', 'cardio'] and d['blocks'][1]['items'][0]['kg'] == 70)

    # sesión completa con reloj simulado: martes 22-dic, 21:30 en Chile
    g = page(clock='2026-12-23T00:30:00Z'); t0 = g.evaluate("Date.now()"); g.evaluate("S.opts.voz='cel';persist()"); g.locator('[data-act=start]').first.click(); taps = 1; rests = {}; resumed = False
    for _ in range(6000):
        m, k, done, ln = g.evaluate("[run.mode,run.k,run.done,run.len]")
        if done: break
        if m == 'ready': g.locator('[data-act=timer],.btn.big[data-act=done]').first.click(); taps += 1
        if m == 'rest': rests[k] = ln
        if k == 12 and m == 'timing' and not resumed:
            resumed = True; g.click('[data-act=pause]'); e = g.evaluate("leftMs()"); g.clock.run_for(60000)
            check('la pausa congela el reloj', abs(g.evaluate("leftMs()") - e) < 300)
            g.reload(); g.clock.run_for(500); g.click('[data-act=resume]'); check('retoma la sesión tras cerrarse', g.evaluate("run.k") == 12)
            g.go_back(); g.clock.run_for(300); check('Atrás pregunta antes de salir', g.locator('[data-act=stay]').count() == 1); g.click('[data-act=stay]')
        g.clock.run_for(1000)
    said = g.evaluate("__said")
    hi = [rests.get(k) for k in range(9, 39)]; check('10 s de cambio, 2 min entre vueltas y 5 min entre HIIT', hi == ([10]*4+[120])*2+[10]*4+[300]+([10]*4+[120])*2+[10]*4+[None] or len(hi) == 30 and hi.count(120) == 4 and hi.count(300) == 1 and hi.count(10) == 24, hi)
    check('termina y guarda los 40 pasos', g.evaluate("S.log[0].items.length") == 40 and not g.errs, g.errs)
    i = next((i for i, x in enumerate(said) if x.startswith('Round 2')), -1); check('el anuncio de ronda no se corta', i >= 0 and '¡Comienza!' not in said[i + 1:i + 2], said[i:i + 3])
    check('CSV con la fecha de Chile', '2026-12-22' in g.evaluate("csvText()") and '2026-12-22' in g.evaluate("csvHist()"))
    g.click('[data-act=rpe][data-v="8"]'); check('guarda el esfuerzo', g.evaluate("S.log[0].rpe") == 8)
    g.click('[data-act=exit]'); g.click('[data-act=prog]'); check('Progreso muestra ejercicios por tiempo', g.locator('.row', has_text='Slam con balón').count() == 1)
    g.locator('[data-act=ses]').first.click(); g.click('[data-act=sesdel]'); g.click('[data-act=sesdel]'); check('ver y borrar una sesión', g.evaluate("S.log.length") == 0 and not g.errs, g.errs)

    # pantallas
    for w in (320, 360, 412):
        g = page(w=w); r = g.evaluate("(()=>{let m=0;for(const v of ['home','prog','lib','body']){view={name:v};render();m=Math.max(m,document.documentElement.scrollWidth)}view={name:'day',day:0,edit:true};render();return Math.max(m,document.documentElement.scrollWidth)})()"); check(f'sin desborde a {w} px', r == w, r)

    import subprocess; check('sw.js al día (python3 tools/sw_build.py)', subprocess.run([sys.executable, str(ROOT / 'tools/sw_build.py'), '--check']).returncode == 0)
    # sin internet y actualización automática de la app instalada
    tmp = Path(tempfile.mkdtemp()) / 'app'; shutil.copytree(ROOT, tmp, ignore=shutil.ignore_patterns('.git', 'tests')); s2, V = serve(tmp)
    c = b.new_context(); g = c.new_page(); g.goto(V + 'index.html'); g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); g.wait_for_timeout(1500); g.reload(); g.wait_for_timeout(500)
    c.set_offline(True); g.reload(); g.wait_for_timeout(400); check('funciona sin internet', g.locator('h1').first.inner_text() == 'Mis rutinas' and g.evaluate("fetch('gifs/swing.webp').then(r=>r.ok)")); c.set_offline(False)
    f = tmp / 'index.html'; f.write_text(re.sub(r"APPV='[^']*'", "APPV='nueva'", f.read_text('utf8')), 'utf8'); w = tmp / 'sw.js'; w.write_text(re.sub(r'rutinas-app-\w+', 'rutinas-app-nueva', w.read_text('utf8')), 'utf8')
    g.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())"); g.wait_for_timeout(8000); check('se actualiza sola', g.evaluate("APPV") == 'nueva'); s2.shutdown()
    b.close()
print('\nTodo bien' if not fails else f'\n{fails} fallas'); raise SystemExit(bool(fails))
