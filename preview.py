"""Build an offline preview. No native Preferences store or account is required."""
import os
from pathlib import Path
import re
import subprocess
import sys

out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.preview/Nightplume-Dashboard.html')
esbuild = 'node_modules/.bin/esbuild' + ('.cmd' if os.name == 'nt' else '')
subprocess.run([esbuild, 'main.js', '--bundle', '--minify',
                '--define:import.meta.env.MODE="preview"', '--loader:.png=dataurl',
                '--loader:.woff2=dataurl', '--outfile=.preview/app.js'], check=True)
css = Path('.preview/app.css').read_text()
art = re.search(r'url\("?data:image/png[^)]+\)', css).group()
css = ':root{--city:' + art + '}' + css.replace(art, 'var(--city)')
src = Path('index.html').read_text().replace('</head>', '<style>' + css + '</style></head>')
src = src.replace('<script type="module" src="/main.js"></script>',
                  '<script>' + Path('.preview/app.js').read_text() + '</script>')
out.write_text(src + '<!--' + Path('THIRD_PARTY.txt').read_text() + '-->', encoding='utf-8')
