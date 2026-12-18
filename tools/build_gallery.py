#!/usr/bin/env python3
"""Собирает галерею: python3 tools/build_gallery.py ПАПКА_С_КАРТИНКАМИ
Внутри ПАПКИ подпапки-разделы: Ниа, Амира, Нежность, Обложки, Персонажи, События, 18+.
Имя файла = подпись (кроме UUID и IMG_...). «События» скрыты: на сайт попадают только файлы,
перечисленные в tools/events-open.json (список имён файлов). Остальные в репозиторий не кладутся.
Создаёт уменьшенные копии в assets/img/gallery/ и файл js/data/gallery.js."""
import sys, os, json, re, hashlib
from PIL import Image
src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'assets/img/gallery')
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f != '.gitkeep': os.remove(os.path.join(out, f))
exts = ('.png', '.jpg', '.jpeg', '.webp')
SECTIONS = [('Персонажи', 'chars'), ('Ниа', 'nia'), ('Амира', 'amira'), ('Нежность', 'love'),
            ('События', 'plot'), ('18+', 'adult'), ('Обложки', 'covers')]
# порядок портретов: Амира и Ниа первые, дальше по важности (как в карточках)
CHAR_ORDER = ['Амира Дам-Кариф', 'Ниа Салхейм', 'Захир', 'Мила', 'Расмия', 'Мансур', 'Юсра Кестра', 'Файсал Нурад',
              'Малик Рашан', 'Мейв из дома Ашенн', 'Северин', 'Карам', 'Рашид', 'Салим', 'Хасан', 'Сигрун', 'Ингрид', 'Фрея']
def order(cat, name):
    if cat == 'chars':
        st = os.path.splitext(name)[0]
        return (CHAR_ORDER.index(st) if st in CHAR_ORDER else 99, name)
    return (0, name)
openf = os.path.join(root, 'tools/events-open.json')
opened = set(json.load(open(openf, encoding='utf8'))) if os.path.exists(openf) else set()
items, n, hidden = [], 0, 0
for folder, cat in SECTIONS:
    d = os.path.join(src, folder)
    if not os.path.isdir(d): continue
    for name in sorted(os.listdir(d), key=lambda x: order(cat, x)):
        p = os.path.join(d, name)
        if not os.path.isfile(p) or not name.lower().endswith(exts): continue
        if cat == 'plot' and name not in opened:
            hidden += 1; continue
        n += 1
        base = 'p%03d-%s' % (n, hashlib.md5(open(p, 'rb').read()).hexdigest()[:6])  # хеш в имени: браузер не подсунет старую картинку из кеша
        im = Image.open(p).convert('RGB')
        big = im.copy(); big.thumbnail((1800, 1800)); big.save(os.path.join(out, base + '.jpg'), quality=84, optimize=True)
        th = im.copy(); th.thumbnail((500, 500)); th.save(os.path.join(out, base + '-t.jpg'), quality=80, optimize=True)
        title = re.sub(r'[_]+', ' ', os.path.splitext(name)[0]).strip()
        if re.match(r'^([0-9A-Fa-f-]{36}|IMG \d+)$', title): title = ''
        items.append({'src': 'assets/img/gallery/%s.jpg' % base, 'thumb': 'assets/img/gallery/%s-t.jpg' % base,
                      'title': title, 'adult': cat == 'adult', 'cat': cat})
with open(os.path.join(root, 'js/data/gallery.js'), 'w', encoding='utf8') as f:
    f.write('window.GALLERY = ' + json.dumps(items, ensure_ascii=False, indent=1) + ';\n')
    f.write('window.GALLERY_HIDDEN = {plot: %d};\n' % hidden)
print('картинок:', n, '(18+: %d, события скрыто: %d)' % (sum(i['adult'] for i in items), hidden))
