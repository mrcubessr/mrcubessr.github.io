# -*- coding: utf-8 -*-
"""按 v2 提示词重做配图（只重做 prompts_src.V2_SUBJECTS 里的词）

【做什么】
  1. 把要重做的旧图挪到 _old_v1/ 备份（不删，可回滚）
  2. 用 v2 提示词重新生成，覆盖 data/img-kids/<slug>.jpg
  3. 打印汇总

用法
  python regen_v2.py                 # 全部 v2 词
  python regen_v2.py --only body     # 只重做某组
  python regen_v2.py --dry           # 只列要重做的词，不生成
"""
import json
import os
import shutil
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SRS_DIR = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import gen_images as G      # noqa: E402
import prompts_src as P     # noqa: E402

BACKUP = os.path.join(HERE, '_old_v1')


def main():
    argv = sys.argv[1:]
    only = argv[argv.index('--only') + 1] if '--only' in argv else None
    dry = '--dry' in argv

    with open(os.path.join(HERE, 'image-manifest.json'), encoding='utf-8') as fh:
        manifest = json.load(fh)
    items = manifest if isinstance(manifest, list) else manifest.get('items', [])
    v2set = set(P.v2_words())

    todo = [m for m in items if (m['group'], m['en']) in v2set]
    if only:
        todo = [m for m in todo if m['group'] == only]

    G.log('v2 重做 %d 张（全部 v2 词 %d）' % (len(todo), len(v2set)))
    for m in todo:
        G.log('  %s/%s  %s' % (m['group'], m['en'], m['zh']))
    if dry:
        G.log('--dry：未生成')
        return 0

    if not G.ensure_comfy():
        return 2

    os.makedirs(BACKUP, exist_ok=True)
    failed = []
    t0 = time.time()
    for i, m in enumerate(todo, 1):
        target = os.path.join(SRS_DIR, m['file'].replace('/', os.sep))
        tag = '%s/%s' % (m['group'], m['en'])

        # 备份旧图（保留可回滚）
        if os.path.exists(target):
            bak = os.path.join(BACKUP, '%s__%s.jpg' % (m['group'], m['en'].replace(' ', '-')))
            shutil.copy2(target, bak)

        prompt = P.build_prompt(m['group'], m['en'])
        if not prompt:
            G.log('[%d/%d] %s ❌ 无提示词' % (i, len(todo), tag))
            failed.append((tag, '无提示词'))
            continue

        ok = False
        last_err = ''
        for attempt in (1, 2, 3):
            try:
                ts = time.time()
                png = G.generate(prompt, G.seed_for(m['group'], m['en']), 'razkids-v2')
                size = G.save_600(png, target)
                G.log('[%d/%d] %s ✅ %d KB (%.1fs)'
                      % (i, len(todo), tag, size // 1024, time.time() - ts))
                ok = True
                break
            except Exception as exc:                       # noqa: BLE001
                last_err = str(exc)[:200]
                G.log('[%d/%d] %s 第%d次失败：%s' % (i, len(todo), tag, attempt, last_err))
                time.sleep(3)
        if not ok:
            failed.append((tag, last_err))

    mins = (time.time() - t0) / 60
    G.log('完成：成功 %d / 失败 %d，用时 %.1f 分钟'
          % (len(todo) - len(failed), len(failed), mins))
    if failed:
        with open(os.path.join(HERE, 'gen_failed.json'), 'w', encoding='utf-8') as fh:
            json.dump(failed, fh, ensure_ascii=False, indent=2)
        G.log('失败清单已写 gen_failed.json')
        return 3
    return 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
