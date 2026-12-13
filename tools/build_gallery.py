#!/usr/bin/env python3
"""Собирает галерею: python3 tools/build_gallery.py ПАПКА_С_КАРТИНКАМИ
Обычные картинки лежат в ПАПКЕ, откровенные (18+) в ПАПКЕ/18+.
Создаёт уменьшенные копии в assets/img/gallery/ и файл js/data/gallery.js."""
import sys, os, json, re
from PIL import Image
src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'assets/img/gallery')
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f != '.gitkeep': os.remove(os.path.join(out, f))
exts = ('.png', '.jpg', '.jpeg', '.webp')
items = []
catf = os.path.join(root, 'tools/gallery-cats.json')
cats = json.load(open(catf)) if os.path.exists(catf) else {}
def slug(s, i): return 'g%03d' % i
n = 0
for adult, folder in ((False, src), (True, os.path.join(src, '18+'))):
    if not os.path.isdir(folder): continue
    for name in sorted(os.listdir(folder)):
        p = os.path.join(folder, name)
        if not os.path.isfile(p) or not name.lower().endswith(exts): continue
        n += 1
        base = ('a' if adult else 'g') + '%03d' % n
        im = Image.open(p).convert('RGB')
        big = im.copy(); big.thumbnail((1800, 1800)); big.save(os.path.join(out, base + '.jpg'), quality=84, optimize=True)
        th = im.copy(); th.thumbnail((500, 500)); th.save(os.path.join(out, base + '-t.jpg'), quality=80, optimize=True)
        title = re.sub(r'[_]+', ' ', os.path.splitext(name)[0]).strip()
        if re.match(r'^([0-9A-Fa-f-]{36}|IMG \d+)$', title): title = ''
        items.append({'src': 'assets/img/gallery/%s.jpg' % base, 'thumb': 'assets/img/gallery/%s-t.jpg' % base, 'title': title, 'adult': cats.get(base, 'adult' if adult else 'love') == 'adult', 'cat': cats.get(base, 'adult' if adult else 'love')})
with open(os.path.join(root, 'js/data/gallery.js'), 'w', encoding='utf8') as f:
    f.write('window.GALLERY = ' + json.dumps(items, ensure_ascii=False, indent=1) + ';\n')
print('картинок:', n, '(18+: %d)' % sum(i['adult'] for i in items))
