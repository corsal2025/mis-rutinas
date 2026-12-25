"""Regenera sw.js con la huella de cada archivo. Ejecutar después de cambiar algo en gifs/, tec/, voz/ o icons/:  python3 tools/sw_build.py
El celular solo vuelve a bajar los archivos cuya huella cambió."""
import hashlib, json, sys
from pathlib import Path
R = Path(__file__).resolve().parents[1]
h = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()[:16]
med = {f.relative_to(R).as_posix(): h(f) for d in ('voz', 'gifs', 'tec') for f in sorted((R / d).iterdir()) if f.suffix in ('.webp', '.gif', '.mp3', '.json')}
shell = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png']
src = (R / 'tools' / 'sw_base.js').read_text('utf8')
# la versión no depende de index.html: ese archivo siempre se pide primero a la red
ver = hashlib.sha256((src + json.dumps(med) + ''.join(h(R / f) for f in shell[2:])).encode()).hexdigest()[:10]
out = '/* generado por tools/sw_build.py: no editar a mano */\n' + src.replace('__VER__', ver).replace('__SHELL__', json.dumps(shell)).replace('__MED__', json.dumps(med))
if '--check' in sys.argv: sys.exit(0 if (R / 'sw.js').read_text('utf8') == out else 1)
(R / 'sw.js').write_text(out, 'utf8'); print('sw.js', ver, len(med), 'archivos')
