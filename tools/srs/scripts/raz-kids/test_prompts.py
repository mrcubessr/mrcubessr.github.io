# -*- coding: utf-8 -*-
"""v2 提示词试验场：生成到 _test/，确认有效后再合入 prompts_src.py

用法
  python test_prompts.py eye ear nose foot      # 测指定词
  python test_prompts.py --file v2_body.json    # 测一个 json 里的全部
"""
import json
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_images as G  # noqa: E402

OUT = os.path.join(HERE, '_test')
os.makedirs(OUT, exist_ok=True)

# 实景照片通用后缀（与正式版一致）
STYLE = (
    'real photograph, DSLR photo, natural daylight, soft even lighting, '
    'the subject centered and filling most of the frame, sharp focus on the subject, '
    'simple clean uncluttered background, true-to-life colors, high detail, '
    'no text, no letters, no captions, no watermark, no logo, no border'
)

# 部位/表情特写专用后缀：强调只露该部位 + 解剖正确
STYLE_MACRO = (
    'extreme macro close-up photograph, DSLR photo, '
    'the subject fills the entire frame, cropped tightly so that only the subject is visible, '
    'sharp focus, soft even natural lighting, plain simple uncluttered background, '
    'true-to-life colors, high detail, anatomically correct, natural proportions, '
    'no text, no letters, no captions, no watermark, no logo, no border'
)

CANDIDATES = {
    # ---------------- 身体部位：只露部位，不出现完整人脸 ----------------
    'eye': (STYLE_MACRO, 'an extreme macro close-up of a single human eye, showing the brown iris, '
                         'the eyelashes and the eyebrow'),
    'ear': (STYLE_MACRO, 'an extreme close-up of a single human ear seen from the side, '
                         'with a little hair visible beside it'),
    'nose': (STYLE_MACRO, 'an extreme close-up of a human nose seen from the front, '
                          'showing only the nose and a little of both cheeks'),
    'mouth': (STYLE_MACRO, 'an extreme close-up of a human mouth with the lips slightly parted'),
    'teeth': (STYLE_MACRO, 'an extreme close-up of a wide smile showing a row of white teeth, '
                           'only the mouth and teeth are visible'),
    'hair': (STYLE_MACRO, 'an extreme close-up of a head of thick brown hair seen from behind, '
                          'the hair fills the frame'),
    'hand': (STYLE_MACRO, 'an extreme close-up of a single open human hand with five fingers '
                          'spread apart, the palm facing the camera'),
    'arm': (STYLE, 'one single bare human arm raised straight up vertically, '
                   'showing the whole arm from the shoulder to the open hand, '
                   'only one arm in the frame'),
    'leg': (STYLE, 'one single bare human leg seen from the side, showing the whole leg '
                   'from the hip down to the bare foot, standing on a wooden floor, '
                   'only one leg in the frame'),
    'foot': (STYLE_MACRO, 'an extreme close-up of a single bare human foot seen from the side, '
                          'standing on a wooden floor'),
    'face': (STYLE, 'a close-up portrait of a young child whole face, front view, '
                    'the face fills the frame'),
    'head': (STYLE, 'a close-up of a young child whole head in side profile view, '
                    'the head fills the frame'),
    'body': (STYLE, 'a full body photograph of a young child standing upright with both arms '
                    'hanging at the sides, the whole body from head to feet is visible'),

    # ---------------- 表情：夸张到一眼可辨 ----------------
    'happy': (STYLE_MACRO, 'an extreme close-up of a young child face with a huge joyful smile, '
                           'both arms raised high in the air'),
    'sad': (STYLE_MACRO, 'an extreme close-up of a young child face crying, with tears running '
                         'down both cheeks and a downturned mouth'),
    'angry': (STYLE_MACRO, 'an extreme close-up of a young child face with a furious frown, '
                           'deeply furrowed eyebrows and clenched teeth'),
    'surprised': (STYLE_MACRO, 'an extreme close-up of a young child face with a shocked '
                               'expression, both eyes wide open and the mouth wide open'),

    # ---------------- 方位：必须有参照物，位置关系一眼可辨 ----------------
    'on': (STYLE, 'a red apple resting on top of a wooden table, the apple clearly sits '
                  'on the table surface'),
    'in': (STYLE, 'a small toy car sitting inside an open cardboard box, '
                  'the car is clearly inside the box'),
    'under': (STYLE, 'a red ball lying on the floor directly underneath a wooden table, '
                     'the ball is clearly below the table'),
    'over': (STYLE, 'a bird flying high in the sky directly above a calm blue lake'),
    'behind': (STYLE, 'a dog partly hidden behind a thick tree trunk, only the dog head '
                      'and front paws peek out from behind the tree'),
    'next to': (STYLE, 'a cat and a dog sitting side by side next to each other on a rug'),

    # ---------------- 代词：手势必须明确 ----------------
    'I': (STYLE, 'a young child with one hand pressed flat on his own chest, '
                 'smiling at the camera'),
    'you': (STYLE, 'a young child pointing one finger straight at the camera, '
                   'looking straight at the viewer'),
    'my': (STYLE, 'a young child hugging his own teddy bear tightly against his chest '
                  'with both arms'),
    'we': (STYLE, 'three young children standing together holding hands, all smiling'),

    # ---------------- 形容词：对比或特征必须一眼可见 ----------------
    'hot': (STYLE, 'a bowl of hot soup with thick white steam rising high above the bowl, '
                   'the steam is clearly visible'),
    'cold': (STYLE, 'a glass of water with ice cubes and frost on the outside of the glass, '
                    'on a wooden table'),
    'big': (STYLE, 'a huge elephant standing right beside a tiny kitten on a lawn, '
                   'the elephant is many times larger than the kitten'),
    'small': (STYLE, 'a tiny kitten sitting right beside a huge elephant on a lawn, '
                     'the kitten is many times smaller than the elephant'),
}


def main():
    argv = sys.argv[1:]
    if '--file' in argv:
        with open(argv[argv.index('--file') + 1], encoding='utf-8') as fh:
            cands = json.load(fh)
    else:
        cands = {k: v for k, v in CANDIDATES.items() if k in argv}
    if not cands:
        print('没有要测的词。可选：%s' % ' '.join(CANDIDATES))
        return 1

    if not G.ensure_comfy():
        return 2

    for name, spec in cands.items():
        style, subject = spec if isinstance(spec, (list, tuple)) else (STYLE, spec)
        prompt = subject + ', ' + style
        target = os.path.join(OUT, name + '.jpg')
        try:
            ts = time.time()
            png = G.generate(prompt, G.seed_for('test', name), 'razkids-test')
            size = G.save_600(png, target)
            print('[OK]   %-11s %3d KB  %.1fs' % (name, size // 1024, time.time() - ts))
            print('       prompt: %s' % prompt[:170])
        except Exception as exc:
            print('[FAIL] %-11s %s' % (name, str(exc)[:200]))
    print('\n输出目录：%s' % OUT)
    return 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
