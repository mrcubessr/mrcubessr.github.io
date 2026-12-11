# -*- coding: utf-8 -*-
"""RAZ 启蒙词库（5 岁前）· 构建脚本

输入
  words_src.py            词表与分组（唯一数据源）
  ../../data/raz-aa.js    现有 AA 词表（取 zh / emoji / img）

输出
  ../../data/raz-kids.js        站点词表（window.RAZ_KIDS / RAZ_KIDS_GROUPS）
  image-manifest.csv            待生成配图清单（可直接喂给生图脚本）
  image-manifest.json           同上，机器可读
  wordlist.md                   人读版词表（按组）

用法
  python build_raz_kids.py            # 构建 + 校验
  python build_raz_kids.py --check    # 只校验，不写文件
"""
import csv
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from words_src import (GROUPS, NEW_WORDS, OVERRIDE, LEGACY_ALIAS,  # noqa: E402
                       ALLOW_DUP, SLUG_BY_GROUP)

SRS_DIR = os.path.abspath(os.path.join(HERE, '..', '..'))
DATA_DIR = os.path.join(SRS_DIR, 'data')
AA_JS = os.path.join(DATA_DIR, 'raz-aa.js')
OUT_JS = os.path.join(DATA_DIR, 'raz-kids.js')
IMG_DIR = os.path.join(DATA_DIR, 'img')
NEW_IMG_DIR = 'data/img-kids'          # 新配图目录（相对 tools/srs/）
MIN_WORDS, MAX_WORDS = 10, 15

errors, warns = [], []


def err(m):
    errors.append(m)


def warn(m):
    warns.append(m)


# ---------------------------------------------------------------
# 1. 解析现有 AA 词表
# ---------------------------------------------------------------
def load_aa():
    src = open(AA_JS, encoding='utf-8').read()
    body = src[src.index('window.RAZ_AA') + len('window.RAZ_AA'):]
    body = body[body.index('['):]
    out = {}
    pat = re.compile(
        r"\{en:'((?:[^'\\]|\\.)*)',\s*zh:'((?:[^'\\]|\\.)*)',\s*theme:'((?:[^'\\]|\\.)*)'"
        r"((?:,\s*emoji:'((?:[^'\\]|\\.)*)')?)"
        r"((?:,\s*img:'((?:[^'\\]|\\.)*)')?)\s*\}")
    for m in pat.finditer(body):
        en, zh, _theme = m.group(1), m.group(2), m.group(3)
        emoji = m.group(5) or ''
        img = m.group(7) or ''
        out[en] = {'zh': zh, 'emoji': emoji, 'img': img}
    return out


AA = load_aa()
if len(AA) < 400:
    err('raz-aa.js 解析异常：只读到 %d 词（应为 425 左右），请检查正则或文件' % len(AA))


# ---------------------------------------------------------------
# 2. 归一化：把 'orange color' 这类旧 en 换成新 en
# ---------------------------------------------------------------
def resolve(en):
    """返回 (en_new, zh, emoji, src, legacy_en, aa_img)"""
    legacy = None
    # 颜色组的 orange：旧表键为 'orange color'
    if en == 'orange color':
        aa = AA.get('orange color')
        if not aa:
            err('raz-aa.js 缺少 orange color')
            return None
        zh, emoji = OVERRIDE.get('orange color', (aa['zh'], aa['emoji']))
        return ('orange', zh, emoji or '🟠', 'AA', 'orange color', aa['img'])

    if en in AA:
        aa = AA[en]
        zh, emoji = aa['zh'], aa['emoji']
        if en in OVERRIDE:
            zh, emoji = OVERRIDE[en]
        return (en, zh, emoji, 'AA', None, aa['img'])

    if en in NEW_WORDS:
        zh, emoji, src = NEW_WORDS[en]
        return (en, zh, emoji, src, None, '')

    err('词表里的 %r 既不在 raz-aa.js 也不在 NEW_WORDS' % en)
    return None


def slugify(en):
    s = en.lower().replace("'", '')
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s


# ---------------------------------------------------------------
# 3. 构建
# ---------------------------------------------------------------
seen_global = {}
groups_out = []
words_out = []
manifest = []

for g in GROUPS:
    gid = g['id']
    if not re.fullmatch(r'[a-z0-9-]+', gid):
        err('组 id 只能是小写字母/数字/连字符：%r' % gid)
    rows = []
    for raw in g['words']:
        r = resolve(raw)
        if not r:
            continue
        en, zh, emoji, src, legacy_en, aa_img = r

        if en in seen_global and en not in ALLOW_DUP:
            err('单词重复：%r 同时出现在 %s 与 %s' % (en, seen_global[en], gid))
        seen_global.setdefault(en, gid)

        # 配图：全部由本项目新生成（600x600 实景照片），不再复用 RAZ 原书截图。
        # 文件名规则：<slug>.webp；同形异义词用 SLUG_BY_GROUP 单独指定。
        # 2026-12-11 起统一压成 WebP（q72，约原 JPG 的 39%），见 compress_images.py。
        slug = SLUG_BY_GROUP.get((gid, en)) or slugify(en)
        img = '%s/%s.webp' % (NEW_IMG_DIR, slug)
        need_gen = True

        if not emoji:
            warn('%s 缺 emoji（%s）' % (en, gid))

        rows.append(dict(en=en, zh=zh, emoji=emoji, src=src, img=img,
                         legacyEn=legacy_en or ''))
        if need_gen:
            manifest.append(dict(group=gid, groupName=g['name'], en=en, zh=zh,
                                 emoji=emoji, file=img))

    n = len(rows)
    if not (MIN_WORDS <= n <= MAX_WORDS):
        err('组 %s 有 %d 词，超出 %d-%d 词范围' % (gid, n, MIN_WORDS, MAX_WORDS))

    groups_out.append(dict(id=gid, name=g['name'], cat=g['cat'],
                           level=g['level'], emoji=g['emoji'], count=n))
    for r in rows:
        words_out.append(dict(en=r['en'], zh=r['zh'], group=gid,
                              emoji=r['emoji'], img=r['img'], src=r['src'],
                              legacyEn=r['legacyEn']))


# ---------------------------------------------------------------
# 4. 报告
# ---------------------------------------------------------------
total = len(words_out)
by_src = {}
for w in words_out:
    by_src[w['src']] = by_src.get(w['src'], 0) + 1
print('词库：%d 词 / %d 组' % (total, len(groups_out)))
print('来源：AA=%d  A(推断)=%d  X(补充)=%d'
      % (by_src.get('AA', 0), by_src.get('A', 0), by_src.get('X', 0)))
print('待生成配图：%d 张（全部新生成，不复用 RAZ 原书截图）' % len(manifest))
l1 = sum(g['count'] for g in groups_out if g['level'] == 1)
l2 = sum(g['count'] for g in groups_out if g['level'] == 2)
print('level1 核心 %d 词 / level2 进阶 %d 词' % (l1, l2))

# 旧词表中未被收录的词（供人工确认是否漏词）
unused = sorted(set(AA) - set(w['legacyEn'] for w in words_out if w['legacyEn'])
                - set(w['en'] for w in words_out))
print('\n旧 AA 词表中未纳入新词库的 %d 词：' % len(unused))
print('  ' + ', '.join(unused))

for w in warns:
    print('[warn] ' + w)
if errors:
    print('\n[错误] 校验未通过：')
    for e in errors:
        print('  - ' + e)
    sys.exit(1)

if '--check' in sys.argv:
    print('\n--check：仅校验，未写文件')
    sys.exit(0)


# ---------------------------------------------------------------
# 5. 写站点词表
# ---------------------------------------------------------------
def js_str(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


lines = []
lines.append('/* RAZ 启蒙词库（5 岁前）· 自动生成，请勿手改')
lines.append('   生成脚本：scripts/raz-kids/build_raz_kids.py（改词表请改 words_src.py 后重跑）')
lines.append('   字段：en=英文  zh=中文  group=所属组  emoji=兜底配图  img=配图路径')
lines.append('         src=来源（AA=已核对 / A=依 RAZ A 书目推断 / X=补充词）')
lines.append('         legacyEn=旧 raz-aa 词表里的键，仅用于学习进度迁移')
lines.append('   共 %d 词 / %d 组；待生成配图 %d 张（清单见 scripts/raz-kids/image-manifest.csv） */'
             % (total, len(groups_out), len(manifest)))
lines.append('window.RAZ_KIDS_GROUPS = [')
for g in groups_out:
    lines.append("  {id:%s, name:%s, cat:%s, level:%d, emoji:%s, count:%d},"
                 % (js_str(g['id']), js_str(g['name']), js_str(g['cat']),
                    g['level'], js_str(g['emoji']), g['count']))
lines.append('];')
lines.append('window.RAZ_KIDS = [')
for w in words_out:
    parts = ["en:%s" % js_str(w['en']), "zh:%s" % js_str(w['zh']),
             "group:%s" % js_str(w['group'])]
    if w['emoji']:
        parts.append("emoji:%s" % js_str(w['emoji']))
    parts.append("img:%s" % js_str(w['img']))
    parts.append("src:%s" % js_str(w['src']))
    if w['legacyEn']:
        parts.append("legacyEn:%s" % js_str(w['legacyEn']))
    lines.append('  {' + ', '.join(parts) + '},')
lines.append('];')
open(OUT_JS, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print('\n已写 ' + os.path.relpath(OUT_JS, SRS_DIR))


# ---------------------------------------------------------------
# 6. 写配图清单
# ---------------------------------------------------------------
with open(os.path.join(HERE, 'image-manifest.csv'), 'w', encoding='utf-8-sig',
          newline='') as f:
    wr = csv.writer(f)
    wr.writerow(['组id', '组名', '英文', '中文', 'emoji', '目标文件（相对 tools/srs/）'])
    for m in manifest:
        wr.writerow([m['group'], m['groupName'], m['en'], m['zh'], m['emoji'], m['file']])
json.dump(manifest, open(os.path.join(HERE, 'image-manifest.json'), 'w',
                         encoding='utf-8'), ensure_ascii=False, indent=1)
print('已写 scripts/raz-kids/image-manifest.csv / .json（%d 行）' % len(manifest))


# ---------------------------------------------------------------
# 7. 写人读版词表
# ---------------------------------------------------------------
md = ['# RAZ 启蒙词库（5 岁前）', '',
      '> 共 %d 词 / %d 组，每组 %d-%d 词。level 1 = 5 岁前核心，level 2 = 进阶。'
      % (total, len(groups_out), MIN_WORDS, MAX_WORDS), '',
      '- 来源标记：`AA` 已由 RAZ AA 书目核对；`A` 依 RAZ A 级书目标题推断（**未逐页核对**）；`X` 补充词',
      '- 配图：标注 ✅ 的复用现有 RAZ 原图；标注 ⬜ 的待生成（见 `image-manifest.csv`）', '']
by_group = {}
for w in words_out:
    by_group.setdefault(w['group'], []).append(w)
for lvl in (1, 2):
    md.append('## level %d — %s' % (lvl, '5 岁前核心' if lvl == 1 else '进阶'))
    md.append('')
    for g in groups_out:
        if g['level'] != lvl:
            continue
        md.append('### %s %s（%d 词）' % (g['emoji'], g['name'], g['count']))
        md.append('')
        md.append('| 英文 | 中文 | emoji | 来源 | 配图文件 |')
        md.append('| --- | --- | --- | --- | --- |')
        for w in by_group.get(g['id'], []):
            md.append('| %s | %s | %s | %s | `%s` |'
                      % (w['en'], w['zh'], w['emoji'], w['src'], w['img']))
        md.append('')
open(os.path.join(HERE, 'wordlist.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(md))
print('已写 scripts/raz-kids/wordlist.md')
