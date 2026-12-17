#!/usr/bin/env python3
"""Dino Volante HD — genera la versione con la grafica pesante.

Il gioco base resta com'è (web/*.html, app/*.html): questo script prende quei file
e ci inserisce lo strato grafico HD (hd/src/*.js + hd/vendor/*.js), senza toccarli.

  python3 tools/make_hd.py          → hd/out/web/*.html  (da aprire nel browser; Three.js da internet)
  python3 tools/make_app.py && python3 tools/make_hd.py --app
                                    → hd/out/app/        (per Electron e Android; Three.js e font in locale)

Ordine dei sorgenti in hd/src (per nome):
  0*.js  → subito dopo three.min.js, prima del gioco
  1*.js, 2*.js → dentro il gioco, appena create scena e renderer (prima del mondo)
  3*.js e oltre → dentro il gioco, alla fine (mondo già costruito)
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ACTS = ('index.html', 'atto2.html', 'atto3.html')
EARLY_ANCHOR = 'const tex=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};'


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)


def sources():
    d = os.path.join(ROOT, 'hd', 'src')
    files = sorted(f for f in os.listdir(d) if f.endswith('.js'))
    pre = [f for f in files if f[0] == '0']
    early = [f for f in files if f[0] in '12']
    late = [f for f in files if f[0] not in '012']
    cat = lambda fs: '\n'.join(f'/* --- hd/src/{f} --- */\n' + read(os.path.join(d, f)) for f in fs)
    vend = '\n'.join(read(os.path.join(ROOT, 'hd', 'vendor', f))
                     for f in sorted(os.listdir(os.path.join(ROOT, 'hd', 'vendor'))) if f.endswith('.js'))
    out = {'vendor': vend, 'pre': cat(pre), 'early': cat(early), 'late': cat(late)}
    for k, v in out.items():
        assert '</script' not in v.lower(), f'"</script" nel codice HD ({k}): romperebbe la pagina'
    return out


def inject(html, src, name):
    if 'name="dv-hd"' in html:
        raise SystemExit(f'{name}: è già una pagina HD')
    # 1) dopo three.min.js: librerie di post-produzione + preparazione
    m = list(re.finditer(r'<script src="[^"]*three(?:\.min)?\.js"></script>', html))
    assert len(m) == 1, f'{name}: tag di three.js non trovato'
    i = m[0].end()
    html = (html[:i] + '\n<script>\n' + src['vendor'] + '\n</script>\n<script>\n' + src['pre'] + '\n</script>' + html[i:])
    # 2) dentro il gioco, prima della costruzione del mondo
    assert html.count(EARLY_ANCHOR) == 1, f'{name}: punto di aggancio "const tex=" non trovato'
    html = html.replace(EARLY_ANCHOR, EARLY_ANCHOR + '\n/* ===== Dino Volante HD: inizio ===== */\n' + src['early'] + '\n/* ===== fine HD ===== */\n', 1)
    # 3) alla fine del blocco del gioco (l'ultima "}" da sola prima di </script>)
    j = html.find(EARLY_ANCHOR)
    k = html.rfind('\n}\n</script>')
    assert k > j, f'{name}: fine del blocco del gioco non trovata'
    html = html[:k] + '\n/* ===== Dino Volante HD: mondo e resa ===== */\n' + src['late'] + '\n/* ===== fine HD ===== */' + html[k:]
    # 4) titolo e marcatore
    html = html.replace('<title>Dino Volante</title>', '<title>Dino Volante HD</title>', 1)
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="dv-hd" content="1">', 1)
    return html


def main():
    app = '--app' in sys.argv
    src = sources()
    if app:
        out = os.path.join(ROOT, 'hd', 'out', 'app')
        if os.path.isdir(out):
            shutil.rmtree(out)
        for sub in ('vendor', 'fonts'):
            shutil.copytree(os.path.join(ROOT, 'app', sub), os.path.join(out, sub))
        base = os.path.join(ROOT, 'app')
    else:
        out = os.path.join(ROOT, 'hd', 'out', 'web')
        base = os.path.join(ROOT, 'web')
    for n in ACTS:
        s = inject(read(os.path.join(base, n)), src, n)
        write(os.path.join(out, n), s)
        print(os.path.relpath(os.path.join(out, n), ROOT), len(s))


if __name__ == '__main__':
    main()
