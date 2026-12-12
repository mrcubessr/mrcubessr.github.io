# -*- coding: utf-8 -*-
"""RAZ 启蒙词库 · 批量生成配图（本地 ComfyUI + Qwen-Image 2.1）

【做什么】
  读 image-manifest.json（build_raz_kids.py 产物）→ 逐词取 prompts_src.py 里的提示词
  → 提交到本机 ComfyUI（http://127.0.0.1:8188）→ 生成 1024x1024
  → 缩放到 600x600 → 存为 WebP 到 tools/srs/data/img-kids/<slug>.webp

【工作流参数】沿用本机已验证的 Qwen-Image 2.1 文生图配置
  UNET  qwen_image_2.1_int8_convrot.safetensors
  TE    qwen3vl_8b_bf16.safetensors（type=qwen_image）
        ⚠ 不能用 qwen3.5_9b_qwen_image_2.1_pe_t2i —— 那是 H3 的编码器，用错全图噪点
  VAE   qwen_image_2.1_vae_bf16.safetensors
  采样  ModelSamplingAuraFlow shift=3.1 + euler/normal + cfg=4.0 + 20 步
  潜变量 必须用 EmptySD3LatentImage（用 EmptyLatentImage 会出结构噪点）

【断点续跑】目标文件已存在且 > 5KB 直接跳过，可随时中断后重跑。

用法
  python gen_images.py                 # 全部 462 张
  python gen_images.py --limit 3       # 只跑前 3 张（冒烟测试）
  python gen_images.py --only colors   # 只跑某一组
  python gen_images.py --dry           # 只校验提示词覆盖率，不生成
  python gen_images.py --redo          # 忽略已存在，全部重跑
"""
import io
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zlib

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRS_DIR = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import prompts_src  # noqa: E402

COMFY = 'http://127.0.0.1:8188'
COMFY_DIR = r'D:\ComfyUI'
COMFY_LAUNCHER = os.path.join(COMFY_DIR, 'start_comfyui_bg.bat')
OUT_SIZE = 600            # 最终尺寸
GEN_SIZE = 1024           # 生成尺寸（原生分辨率，缩放后更干净）
JPEG_QUALITY = 88
WEBP_QUALITY = 72       # 与 compress_images.py 的 img-kids 规则保持一致
MIN_BYTES = 5 * 1024

NEGATIVE = (
    'blurry, low quality, deformed, extra limbs, text, letters, watermark, logo, '
    'cartoon, illustration, drawing, painting, 3d render, anime, sketch, '
    'frame, border, collage'
)

# 绕过系统代理，保证 127.0.0.1 直连
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def log(msg):
    line = time.strftime('[%H:%M:%S] ') + msg
    print(line, flush=True)
    with open(os.path.join(HERE, 'gen_images.log'), 'a', encoding='utf-8') as fh:
        fh.write(line + '\n')


# ---------------------------------------------------------------------------
# ComfyUI 通信
# ---------------------------------------------------------------------------
def http_json(path, payload=None, timeout=120):
    data = json.dumps(payload).encode('utf-8') if payload is not None else None
    req = urllib.request.Request(
        COMFY + path, data=data,
        headers={'Content-Type': 'application/json'} if data else {})
    with OPENER.open(req, timeout=timeout) as resp:
        return json.load(resp)


def http_bytes(path, timeout=180):
    with OPENER.open(COMFY + path, timeout=timeout) as resp:
        return resp.read()


def comfy_up():
    try:
        http_json('/system_stats', timeout=5)
        return True
    except Exception:
        return False


def ensure_comfy():
    """ComfyUI 没起来就后台拉起，等端口就绪"""
    if comfy_up():
        log('ComfyUI 已在运行')
        return True
    if not os.path.exists(COMFY_LAUNCHER):
        log('未找到启动脚本：%s' % COMFY_LAUNCHER)
        return False
    log('ComfyUI 未运行，后台启动：%s' % COMFY_LAUNCHER)
    subprocess.Popen(['cmd', '/c', COMFY_LAUNCHER], cwd=COMFY_DIR)
    for i in range(120):                       # 最多等 6 分钟（首次加载模型慢）
        time.sleep(3)
        if comfy_up():
            log('ComfyUI 已就绪（%ds）' % (i * 3 + 3))
            return True
    log('ComfyUI 启动超时')
    return False


def build_workflow(prompt, seed, prefix):
    """Qwen-Image 2.1 文生图（参数已在本机验证）"""
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {
            'unet_name': 'qwen_image_2.1_int8_convrot.safetensors',
            'weight_dtype': 'default'}},
        '2': {'class_type': 'CLIPLoader', 'inputs': {
            'clip_name': 'qwen3vl_8b_bf16.safetensors', 'type': 'qwen_image'}},
        '3': {'class_type': 'VAELoader', 'inputs': {
            'vae_name': 'qwen_image_2.1_vae_bf16.safetensors'}},
        '10': {'class_type': 'CLIPTextEncode', 'inputs': {
            'clip': ['2', 0], 'text': prompt}},
        '11': {'class_type': 'CLIPTextEncode', 'inputs': {
            'clip': ['2', 0], 'text': NEGATIVE}},
        '12': {'class_type': 'EmptySD3LatentImage', 'inputs': {
            'width': GEN_SIZE, 'height': GEN_SIZE, 'batch_size': 1}},
        '13': {'class_type': 'ModelSamplingAuraFlow', 'inputs': {
            'model': ['1', 0], 'shift': 3.1}},
        '14': {'class_type': 'KSampler', 'inputs': {
            'model': ['13', 0], 'positive': ['10', 0], 'negative': ['11', 0],
            'latent_image': ['12', 0], 'seed': seed, 'steps': 20, 'cfg': 4.0,
            'sampler_name': 'euler', 'scheduler': 'normal', 'denoise': 1.0}},
        '15': {'class_type': 'VAEDecode', 'inputs': {
            'samples': ['14', 0], 'vae': ['3', 0]}},
        '16': {'class_type': 'SaveImage', 'inputs': {
            'images': ['15', 0], 'filename_prefix': prefix}},
    }


def seed_for(group, en):
    """固定种子：同一个词每次生成同一张图，便于复现与排查"""
    return zlib.crc32(('%s/%s' % (group, en)).encode('utf-8')) % 2147483647


def generate(prompt, seed, prefix, timeout_s=600):
    """提交并等待一张图，返回 PNG bytes；失败抛异常"""
    res = http_json('/prompt', {'prompt': build_workflow(prompt, seed, prefix),
                                'client_id': 'raz-kids-batch'})
    pid = res.get('prompt_id')
    if not pid:
        raise RuntimeError('提交失败：%s' % json.dumps(res, ensure_ascii=False)[:300])

    deadline = time.time() + timeout_s
    while time.time() < deadline:
        time.sleep(2)
        try:
            hist = http_json('/history/' + pid, timeout=30)
        except Exception:
            continue
        if pid not in hist:
            continue
        item = hist[pid]
        status = item.get('status', {})
        if status.get('status_str') == 'error':
            msgs = [m[1].get('exception_message', '') for m in status.get('messages', [])
                    if m[0] == 'execution_error']
            raise RuntimeError('执行出错：%s' % ('; '.join(msgs)[:400] or '未知错误'))
        for node_out in item.get('outputs', {}).values():
            for img in node_out.get('images', []):
                q = urllib.parse.urlencode({
                    'filename': img['filename'],
                    'subfolder': img.get('subfolder', ''),
                    'type': img.get('type', 'output'),
                })
                return http_bytes('/view?' + q)
        raise RuntimeError('任务完成但没有输出图')
    raise RuntimeError('等待超时（%ds）' % timeout_s)


def save_600(png_bytes, target):
    """PNG → 600x600 WebP（2026-12-11 起；此前为 JPG q88）"""
    im = Image.open(io.BytesIO(png_bytes)).convert('RGB')
    if im.size != (OUT_SIZE, OUT_SIZE):
        im = im.resize((OUT_SIZE, OUT_SIZE), Image.LANCZOS)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    tmp = target + '.tmp'
    # 扩展名以清单为准：.webp 走 WebP，其余仍按 JPG 存，避免扩展名与内容不符
    if target.lower().endswith('.webp'):
        im.save(tmp, 'WEBP', quality=WEBP_QUALITY, method=6)
    else:
        im.save(tmp, 'JPEG', quality=JPEG_QUALITY, optimize=True, progressive=True)
    os.replace(tmp, target)
    return os.path.getsize(target)


# ---------------------------------------------------------------------------
# 主流程
# ---------------------------------------------------------------------------
def main():
    argv = sys.argv[1:]
    dry = '--dry' in argv
    redo = '--redo' in argv
    limit = None
    only = None
    if '--limit' in argv:
        limit = int(argv[argv.index('--limit') + 1])
    if '--only' in argv:
        only = argv[argv.index('--only') + 1]

    mpath = os.path.join(HERE, 'image-manifest.json')
    with open(mpath, encoding='utf-8') as fh:
        manifest = json.load(fh)
    items = manifest if isinstance(manifest, list) else manifest.get('items', [])
    if only:
        items = [m for m in items if m.get('group') == only]

    # 提示词覆盖率校验（任何一词缺提示词都直接失败，不允许静默跳过）
    missing = []
    tasks = []
    for m in items:
        p = prompts_src.build_prompt(m['group'], m['en'])
        if not p:
            missing.append('%s/%s' % (m['group'], m['en']))
            continue
        tasks.append((m, p))
    if missing:
        log('提示词未覆盖 %d 词，请补 prompts_src.py：' % len(missing))
        for k in missing:
            log('  - ' + k)
        return 1
    log('提示词覆盖 %d/%d 词 ✅' % (len(tasks), len(items)))

    if limit:
        tasks = tasks[:limit]

    if dry:
        for m, p in tasks[:5]:
            log('示例 %s/%s → %s' % (m['group'], m['en'], p[:150]))
        log('--dry：未生成')
        return 0

    if not ensure_comfy():
        return 2

    todo = []
    for m, p in tasks:
        target = os.path.join(SRS_DIR, m['file'].replace('/', os.sep))
        if not redo and os.path.exists(target) and os.path.getsize(target) > MIN_BYTES:
            continue
        todo.append((m, p, target))
    log('待生成 %d 张（总 %d，已存在 %d）' % (len(todo), len(tasks), len(tasks) - len(todo)))
    if not todo:
        log('全部已存在，无需生成')
        return 0

    failed = []
    t0 = time.time()
    for i, (m, p, target) in enumerate(todo, 1):
        tag = '%s/%s' % (m['group'], m['en'])
        ok = False
        last_err = ''
        for attempt in (1, 2, 3):
            try:
                ts = time.time()
                png = generate(p, seed_for(m['group'], m['en']), 'razkids')
                size = save_600(png, target)
                log('[%d/%d] %s ✅ %d KB (%.1fs)'
                    % (i, len(todo), tag, size // 1024, time.time() - ts))
                ok = True
                break
            except Exception as exc:               # noqa: BLE001
                last_err = str(exc)[:200]
                log('[%d/%d] %s 第%d次失败：%s' % (i, len(todo), tag, attempt, last_err))
                time.sleep(3)
        if not ok:
            failed.append((tag, last_err))

    mins = (time.time() - t0) / 60
    log('完成：成功 %d / 失败 %d，用时 %.1f 分钟'
        % (len(todo) - len(failed), len(failed), mins))
    if failed:
        with open(os.path.join(HERE, 'gen_failed.json'), 'w', encoding='utf-8') as fh:
            json.dump(failed, fh, ensure_ascii=False, indent=2)
        log('失败清单已写 scripts/raz-kids/gen_failed.json')
        return 3
    return 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    raise SystemExit(main())
