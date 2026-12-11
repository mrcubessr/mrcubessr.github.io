# -*- coding: utf-8 -*-
"""身体部位 v3 试验场：每个词出多个候选，人工挑最好的一张。

根因（v2 遗留问题）：
  nose  写 "seen from the front" 被理解成从下方仰视，鼻孔像眼睛 → 整张图像怪脸
  hand  写 "five fingers spread apart" 反而画出 6 根
  arm   写 "raised straight up" → 露出腋毛，构图也不像手臂
  leg   写 "one single leg from the hip" → 像断肢
  foot  侧面特写 → 脚踝出现异常褶皱

对策：
  1. 保留足够的人体上下文（不追求"只露部位"），模型有上下文时解剖更准
  2. 明确视角（eye level / camera straight on），禁止仰视
  3. 明确数量（one thumb and four fingers / five toes）
  4. 负面词针对手指、脚趾、腋毛
  5. 每词多候选，人工挑

用法
  python test_v3.py nose hand          # 每词 4 个候选
  python test_v3.py nose --n 6         # 指定候选数
"""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import gen_images as G  # noqa: E402

OUT = os.path.join(HERE, '_test', 'v3')
os.makedirs(OUT, exist_ok=True)

STYLE = (
    'real photograph, DSLR photo, natural daylight, soft even lighting, '
    'camera at eye level looking straight on, '
    'the subject centered and filling most of the frame, sharp focus on the subject, '
    'simple clean uncluttered background, true-to-life colors, high detail, '
    'no text, no letters, no captions, no watermark, no logo, no border'
)

# 针对解剖结构的负面词（v2 的 NEGATIVE 没覆盖这些）
NEG_V3 = (
    'extra fingers, six fingers, fused fingers, missing fingers, too many fingers, '
    'extra toes, fused toes, deformed hand, deformed foot, malformed limbs, '
    'body hair, armpit hair, pubic hair, '
    'blurry, low quality, deformed, extra limbs, text, letters, watermark, logo, '
    'cartoon, illustration, drawing, painting, 3d render, anime, sketch, '
    'frame, border, collage'
)

CANDIDATES = {
    # ---- nose：平视正面，鼻孔不可见 ----
    'nose': [
        'a close-up of a human nose photographed straight on at eye level, '
        'showing the nose bridge, the rounded tip and both cheeks, '
        'the nostrils are not visible from this angle, '
        'a little of the upper lip is visible below the nose',

        'a close-up of a young child face photographed straight on at eye level, '
        'cropped so that only the nose and the cheeks are in the frame, '
        'the nose is in the exact center, the nostrils are not visible, '
        'the eyes are outside the frame',

        'a side profile close-up of a human nose, the nose outline is clearly visible '
        'in profile against a plain background, only the nose and part of the cheek',

        'a young child touching the tip of his own nose with one index finger, '
        'close-up at eye level, the nose is in the center of the frame',
    ],

    # ---- hand：数量写死 ----
    'hand': [
        'a close-up of a single open human hand held up, palm facing the camera, '
        'the hand has exactly five digits: one thumb and four fingers, '
        'all five digits are clearly separated and visible, '
        'correct human hand anatomy',

        'a close-up of the back of a single human hand, fingers relaxed and slightly '
        'curled, one thumb and four fingers, correct human hand anatomy, '
        'plain background',

        'a young child holding up one open hand next to his face, palm facing the camera, '
        'one thumb and four fingers clearly visible, correct human hand anatomy, '
        'the hand is the main subject',

        'a single human hand lying flat on a wooden table, palm down, '
        'one thumb and four fingers, correct human hand anatomy, '
        'seen from directly above',
    ],

    # ---- arm：水平伸展，不举手 ----
    'arm': [
        'a single bare human arm stretched out horizontally to the side, '
        'seen from the front, showing the whole arm from the shoulder to the hand, '
        'smooth hairless skin, the arm is the only subject in the frame',

        'a young child standing and stretching one bare arm straight out to the side, '
        'the arm is the main subject, smooth hairless skin, '
        'the arm is fully visible from shoulder to hand',

        'a close-up of a human arm bent at the elbow, seen from the side, '
        'showing the upper arm and the forearm, smooth hairless skin, '
        'plain background',

        'a young child holding his own bare arm out in front of him, '
        'looking at his arm, the arm is clearly visible and is the main subject, '
        'smooth hairless skin',
    ],

    # ---- leg：两条腿，避免断肢感 ----
    'leg': [
        'the two bare legs of a young child standing on a wooden floor, '
        'seen from the front, showing both legs from the shorts down to the bare feet, '
        'the upper body is outside the frame, smooth hairless skin',

        'a young child sitting on a low step with both bare legs stretched out '
        'straight in front of him, the legs are the main subject, smooth hairless skin',

        'a close-up of a single bare human leg seen from the side, showing the knee, '
        'the calf and the bare foot standing on a wooden floor, smooth hairless skin',

        'a young child standing, the photo is cropped to show only the legs from the '
        'waist down to the bare feet, the legs are the main subject',
    ],

    # ---- foot：俯视或正面，五个脚趾 ----
    'foot': [
        'a single bare human foot seen from directly above, standing flat on a wooden floor, '
        'the foot has exactly five toes, all five toes are clearly visible, '
        'correct human foot anatomy',

        'the two bare feet of a young child standing side by side on a wooden floor, '
        'seen from the front at eye level, each foot has five toes, '
        'correct human foot anatomy',

        'a young child sitting on a low stool with his two bare feet held out in front, '
        'the soles and toes of both feet are clearly visible, each foot has five toes, '
        'the feet are the main subject',

        'a single bare human foot standing flat on a wooden floor, seen from the front '
        'at eye level, five toes clearly visible, smooth skin, correct human foot anatomy',
    ],
}


def gen_one(prompt, target, prefix):
    """生成一张；失败抛异常"""
    png = G.generate(prompt + ', ' + STYLE, 0, prefix)
    return G.save_600(png, target)


def main():
    argv = sys.argv[1:]
    n = 4
    if '--n' in argv:
        i = argv.index('--n')
        n = int(argv[i + 1])
        argv = argv[:i] + argv[i + 2:]
    words = argv or list(CANDIDATES)
    if not G.ensure_comfy():
        return 2

    # 临时把负面词换成 v3 版
    import gen_images
    gen_images.NEGATIVE = NEG_V3
    G.NEGATIVE = NEG_V3

    for word in words:
        cands = CANDIDATES.get(word)
        if not cands:
            print('[SKIP] 没有 %s 的候选' % word)
            continue
        for i, prompt in enumerate(cands[:n]):
            target = os.path.join(OUT, '%s_%d.jpg' % (word, i + 1))
            try:
                ts = time.time()
                # 种子随候选序号变化，保证不同候选图不同
                seed = G.seed_for('v3/%s' % word, str(i))
                png = G.generate(prompt + ', ' + STYLE, seed, 'razkids-v3')
                size = G.save_600(png, target)
                print('[OK]   %-6s #%d  %3d KB  %.1fs' % (word, i + 1, size // 1024,
                                                            time.time() - ts))
                print('       %s' % prompt[:150])
            except Exception as exc:
                print('[FAIL] %-6s #%d  %s' % (word, i + 1, str(exc)[:200]))
    print('\n输出：%s' % OUT)
    return 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
