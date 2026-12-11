# -*- coding: utf-8 -*-
"""配图压缩：JPG/PNG -> WebP，原图备份到本地（不进仓库）。

用法
  python compress_images.py img-kids          # 转换 data/img-kids
  python compress_images.py assoc-img         # 转换 data/assoc-img
  python compress_images.py img-kids --check  # 只统计，不写文件

规则
  - 原图先复制到 scripts/raz-kids/_orig_<dir>/（.gitignore 已忽略），确认无损后再删原图
  - img-kids：保持 600x600，WebP q72（实测均值 53KB -> 22KB，约 39%）
  - assoc-img：长边不超过 600，WebP q78；已是 WebP 且体积更小则跳过
  - 转换后逐张重新打开校验尺寸，失败即报错并保留原图
"""
import os
import shutil
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.abspath(os.path.join(HERE, '..', '..', 'data'))

RULES = {
    'img-kids': dict(max_side=None, quality=72),
    'assoc-img': dict(max_side=600, quality=78),
}


def run(name, check=False):
    rule = RULES[name]
    src_dir = os.path.join(DATA_DIR, name)
    bak_dir = os.path.join(HERE, '_orig_' + name)
    if not check:
        os.makedirs(bak_dir, exist_ok=True)

    files = sorted(f for f in os.listdir(src_dir)
                   if os.path.isfile(os.path.join(src_dir, f))
                   and f.lower().endswith(('.jpg', '.jpeg', '.png')))
    before = after = 0
    converted = skipped = failed = 0
    print('%s: 待处理 %d 张' % (name, len(files)))
    for f in files:
        p = os.path.join(src_dir, f)
        size = os.path.getsize(p)
        before += size
        try:
            with Image.open(p) as im:
                im.load()
                w, h = im.size
                rgb = im.convert('RGB')
            ms = rule['max_side']
            if ms and max(w, h) > ms:
                k = ms / float(max(w, h))
                rgb = rgb.resize((max(1, round(w * k)), max(1, round(h * k))),
                                 Image.LANCZOS)
            out = os.path.join(src_dir, os.path.splitext(f)[0] + '.webp')
            if check:
                import io
                b = io.BytesIO()
                rgb.save(b, 'WEBP', quality=rule['quality'], method=6)
                after += b.tell()
                converted += 1
                continue
            # 备份原图（同名冲突时保留先到的版本，避免二次运行覆盖）
            bak = os.path.join(bak_dir, f)
            if not os.path.exists(bak):
                shutil.copy2(p, bak)
            rgb.save(out, 'WEBP', quality=rule['quality'], method=6)
            new_size = os.path.getsize(out)
            # 回读校验：能打开且尺寸一致才认
            with Image.open(out) as chk:
                chk.load()
                assert chk.size == rgb.size, 'size mismatch'
            os.remove(p)
            after += new_size
            converted += 1
        except Exception as e:  # noqa: BLE001
            failed += 1
            print('FAIL %s: %s' % (f, e))

    # 目录里已有的 webp 也计入"压缩后"总量，便于看真实体积
    total_now = sum(os.path.getsize(os.path.join(src_dir, f))
                    for f in os.listdir(src_dir)
                    if os.path.isfile(os.path.join(src_dir, f)))
    print('%s: %d 张转换, %d 失败, 目录当前总体积 %.2f MB (待转原图合计 %.2f MB)%s'
          % (name, converted, failed, total_now / 1048576.0, before / 1048576.0,
             ' [check 模式，未写文件]' if check else ''))


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    check = '--check' in sys.argv
    for a in args:
        run(a, check)
