# -*- coding: utf-8 -*-
"""RAZ 启蒙词库配图 · 用本机视觉大模型逐张质检（ollama + qwen2.5vl:7b）

【做什么】
  逐张把 data/img-kids/*.jpg 喂给本机 qwen2.5vl，要求只回 JSON，回答定点问题：
    - subject      画面主体是什么（2-5 个英文词）
    - matches      一个 4 岁小孩看一眼能不能说出目标单词
    - fills_frame  目标是否占据画面主体（不是附带出现）
    - people_count 画面里有几个人
    - style        photo / cartoon
    - anatomy_error 有没有肢体错位、多指少指、手脚混淆等解剖错误
    - text_visible 画面里有没有文字/水印
    - problem      问题简述（≤20 词）
  结果写到 audit.json，并按严重度打印清单。

【为什么要定点提问】
  让模型自由描述（"describe this image"）会漏掉解剖错误 —— 它对 foot.jpg 的回答是
  "hands and feet are clearly visible, no abnormality"，而实际手长得像脚。
  只有逐项点名问，才抓得到。

用法
  python audit_images.py                  # 全量 462 张
  python audit_images.py --only body      # 只审某一组
  python audit_images.py --limit 10       # 只审前 10 张
  python audit_images.py --redo           # 忽略已有结果，全部重审
"""
import base64
import json
import os
import re
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SRS_DIR = os.path.abspath(os.path.join(HERE, '..', '..'))
IMG_DIR = os.path.join(SRS_DIR, 'data', 'img-kids')
OUT = os.path.join(HERE, 'audit.json')

OLLAMA = 'http://127.0.0.1:11434/api/generate'
MODEL = 'qwen2.5vl:7b'
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))

PROMPT = """This image is a flashcard for teaching a 4-year-old child the English word "{en}" (Chinese: {zh}).

Look at the image carefully and answer ONLY with a JSON object, no other text, no markdown.

{{
  "subject": "what the image mainly shows, 2-5 English words",
  "matches": "yes or no — if you showed this image to a 4-year-old, would they say the word \\"{en}\\"?",
  "fills_frame": "yes or no — does \\"{en}\\" itself occupy most of the frame, rather than appearing as a small part of something else?",
  "people_count": <integer, how many people are visible>,
  "style": "photo or cartoon",
  "anatomy_error": "yes or no — any body part that is malformed, extra fingers, missing limbs, a hand shaped like a foot, a foot shaped like a hand, or limbs attached wrongly",
  "text_visible": "yes or no — any text, letters, numbers, watermark or logo in the image",
  "problem": "if anything is wrong or confusing, describe it in under 20 English words; otherwise write an empty string"
}}"""


def log(msg):
    line = time.strftime('[%H:%M:%S] ') + msg
    print(line, flush=True)
    with open(os.path.join(HERE, 'audit.log'), 'a', encoding='utf-8') as fh:
        fh.write(line + '\n')


def ask(path, en, zh, timeout=180):
    with open(path, 'rb') as fh:
        b64 = base64.b64encode(fh.read()).decode()
    payload = {
        'model': MODEL,
        'prompt': PROMPT.format(en=en, zh=zh),
        'images': [b64],
        'stream': False,
        'keep_alive': '30m',
        'options': {'temperature': 0.1, 'num_predict': 400},
    }
    req = urllib.request.Request(
        OLLAMA, data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'})
    with OPENER.open(req, timeout=timeout) as resp:
        return json.load(resp).get('response', '')


def parse(text):
    """从模型输出里抠出 JSON；失败返回 None"""
    m = re.search(r'\{.*\}', text, re.S)
    if not m:
        return None
    try:
        return json.loads(m.group(0))
    except Exception:
        return None


def norm(v):
    return str(v).strip().lower()


def judge(r, en):
    """按严重度归类：bad / warn / ok

    判据以「主体是否就是目标词」为核心 —— 这是客观信号，比问模型「认不认得出」可靠。
    """
    if not r:
        return 'bad', '模型未返回可解析的 JSON'
    problems = []
    subj = (r.get('subject') or '').strip().lower()
    # 主体词序列；模型通常按显著性排序
    words = [w.strip() for w in re.split(r'[,\s]+', subj) if w.strip()]
    key = en.lower()

    # 目标词是否出现在主体描述里
    hit = any(key == w or key in w or w in key for w in words)
    if not hit:
        problems.append('主体不含目标词（主体=%s）' % subj[:60])
    elif words and words[0] != key and not (key in words[0] or words[0] in key):
        # 目标词出现了但不是首位 → 主体是别的东西，目标只是附带
        problems.append('目标词非主体首位（主体=%s）' % subj[:60])

    # 主体是「整个人 / 人脸」而目标词是身体部位或物品 → 画面主体错了
    person_words = ('child', 'kid', 'baby', 'boy', 'girl', 'person', 'people',
                    'portrait', 'man', 'woman', 'face')
    is_person_subject = any(w in person_words for w in words[:2])
    if is_person_subject and key not in ('face', 'head', 'body', 'boy', 'girl',
                                         'baby', 'mom', 'dad', 'man', 'woman',
                                         'people', 'family', 'friend', 'sister',
                                         'brother', 'grandma', 'grandpa',
                                         'person', 'child', 'kid'):
        problems.append('主体是人/脸而非目标（主体=%s）' % subj[:60])

    if norm(r.get('anatomy_error')) == 'yes':
        problems.append('解剖错误')
    if norm(r.get('style')) == 'cartoon':
        problems.append('非实景照片')
    if norm(r.get('text_visible')) == 'yes':
        problems.append('画面有文字')
    if norm(r.get('matches')) == 'no':
        problems.append('模型判定认不出')
    p = (r.get('problem') or '').strip()
    if p and p.lower() not in ('none', 'nothing', 'no problem', 'n/a', ''):
        problems.append(p)

    hard = any(('主体不含目标词' in x) or ('目标词非主体首位' in x)
               or ('主体是人/脸' in x) or ('解剖错误' in x)
               or ('非实景照片' in x) for x in problems)
    if hard:
        return 'bad', '；'.join(problems)
    if problems:
        return 'warn', '；'.join(problems)
    return 'ok', ''


def main():
    argv = sys.argv[1:]
    only = argv[argv.index('--only') + 1] if '--only' in argv else None
    limit = int(argv[argv.index('--limit') + 1]) if '--limit' in argv else None
    redo = '--redo' in argv

    with open(os.path.join(HERE, 'image-manifest.json'), encoding='utf-8') as fh:
        manifest = json.load(fh)
    items = manifest if isinstance(manifest, list) else manifest.get('items', [])
    if only:
        items = [m for m in items if m['group'] == only]
    if limit:
        items = items[:limit]

    results = {}
    if os.path.exists(OUT) and not redo:
        with open(OUT, encoding='utf-8') as fh:
            results = json.load(fh)

    todo = [m for m in items if m['file'] not in results]
    log('待审 %d 张（范围 %d，已审 %d）' % (len(todo), len(items), len(results)))

    t0 = time.time()
    for i, m in enumerate(todo, 1):
        path = os.path.join(SRS_DIR, m['file'].replace('/', os.sep))
        tag = '%s/%s' % (m['group'], m['en'])
        if not os.path.exists(path):
            log('[%d/%d] %s ❌ 文件不存在' % (i, len(todo), tag))
            results[m['file']] = {'en': m['en'], 'group': m['group'], 'zh': m['zh'],
                                  'level': 'bad', 'why': '文件不存在', 'raw': None}
            continue
        raw = None
        for attempt in (1, 2, 3):
            try:
                raw = ask(path, m['en'], m['zh'])
                break
            except Exception as exc:
                log('[%d/%d] %s 第%d次请求失败：%s'
                    % (i, len(todo), tag, attempt, str(exc)[:120]))
                time.sleep(3)
        r = parse(raw or '')
        level, why = judge(r, m['en'])
        results[m['file']] = {'en': m['en'], 'group': m['group'], 'zh': m['zh'],
                              'level': level, 'why': why, 'raw': r}
        mark = {'bad': '❌', 'warn': '⚠️ ', 'ok': '✅'}[level]
        log('[%d/%d] %s %s %s%s'
            % (i, len(todo), tag, mark, ('→ ' + r['subject']) if r and r.get('subject') else '',
               (' | ' + why) if why else ''))
        if i % 10 == 0 or i == len(todo):
            with open(OUT, 'w', encoding='utf-8') as fh:
                json.dump(results, fh, ensure_ascii=False, indent=1)

    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(results, fh, ensure_ascii=False, indent=1)

    bad = [k for k, v in results.items() if v['level'] == 'bad']
    warn = [k for k, v in results.items() if v['level'] == 'warn']
    log('完成：共 %d 张，❌ %d / ⚠️ %d / ✅ %d，用时 %.1f 分钟'
        % (len(results), len(bad), len(warn), len(results) - len(bad) - len(warn),
           (time.time() - t0) / 60))
    return 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
