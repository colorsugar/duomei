#!/usr/bin/env python3
"""首屏瘦身：桌面端首屏要下载的大图重压（手机版 img/m 不动）。
gr-* 在 app.js 里按 1024 宽画进地面画布，bd-* 按 1152 宽进羽化贴图，cut-* 最长边 880，所以按这些上限缩，视觉不变。
用法：/opt/homebrew/bin/python3.13 scripts/recompress-firstscreen.py <首屏请求清单 txt>"""
import os, re, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', 'preview-home')
CAP = {'gr-': (1024, None), 'bd-': (1152, None), 'cut-': (880, None)}
saved = 0
for line in open(sys.argv[1]):
    m = re.match(r'\d+ (/(?:storybook|lingchuan-walk)/img/[^ ]+\.webp)$', line.strip())
    if not m or '/m/' in m.group(1): continue
    p = os.path.join(ROOT, m.group(1).lstrip('/'))
    name = os.path.basename(p)
    im = Image.open(p); im.load()
    q = 62 if name == 'lingchuan-dem-l0.webp' else 68
    for pre, (mx, _) in CAP.items():
        if name.startswith(pre) and max(im.size) > mx:
            s = mx / (im.size[0] if pre != 'cut-' else max(im.size))
            im = im.resize((round(im.size[0]*s), round(im.size[1]*s)), Image.LANCZOS)
    tmp = p + '.tmp'
    im.save(tmp, 'WEBP', quality=q, alpha_quality=85, method=6)
    old, new = os.path.getsize(p), os.path.getsize(tmp)
    if new < old * 0.97:
        os.replace(tmp, p); saved += old - new
    else:
        os.remove(tmp)
print('saved KB', saved // 1024)
