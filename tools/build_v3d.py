#!/usr/bin/env python3
"""Buduje bibliotekę widoku 3D: okrojona Three.js (tylko klasy używane w v3d.js) -> v3d/partN.js + v3d/index.json.
Biblioteka zmienia się rzadko; mój kod 3D (v3d.js) jest osobnym, zwykłym plikiem, więc jego zmiany nie wymagają przebudowy części.
Części do 40 KB, bo tyle da się wygodnie wgrać naraz. Aplikacja skleja je, uruchamia jako moduł i podaje jako globalThis.__THREE.
Użycie: python3 tools/build_v3d.py  (wymaga: npm i three@0.170.0 esbuild w katalogu NODE_DIR)"""
import os, re, json, subprocess, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODE = os.environ.get('NODE_DIR', '/tmp/n3')
src = open(os.path.join(ROOT, 'v3d.js'), encoding='utf-8').read()
names = sorted(set(re.findall(r'THREE\.([A-Za-z0-9_]+)', src)))
entry = os.path.join(NODE, 'three_lib.js')
open(entry, 'w').write('export { ' + ', '.join(names) + " } from 'three';\n")
out = os.path.join(NODE, 'three_lib_bundle.js')
subprocess.run([os.path.join(NODE, 'node_modules/.bin/esbuild'), entry, '--bundle', '--minify', '--format=esm', '--legal-comments=none', '--outfile=' + out], check=True, cwd=NODE)
data = open(out, encoding='utf-8').read()
d = os.path.join(ROOT, 'v3d'); os.makedirs(d, exist_ok=True)
for f in os.listdir(d):
    if f.startswith('part'): os.remove(os.path.join(d, f))
parts, i, LIM = [], 0, int(os.environ.get('V3D_LIM', '40000'))
while i < len(data):
    j = i + LIM
    while len(data[i:j].encode('utf-8')) > LIM: j -= 500
    parts.append(data[i:j]); i = j
for n, p in enumerate(parts): open(os.path.join(d, f'part{n}.js'), 'w', encoding='utf-8').write(p)
ver = hashlib.sha256(data.encode('utf-8')).hexdigest()[:10]
json.dump({'n': len(parts), 'v': ver, 'names': names}, open(os.path.join(d, 'index.json'), 'w'))
print(len(data), 'znaków,', len(parts), 'części, wersja', ver, '|', len(names), 'klas')
