#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 CAMPUS_DATA 生成俯视校核图，并检查重叠 / 越界 / 缺字段。

用法：
  python plan_check.py <模型文件> [-o out.png] [--site 700 560]

输入可以是 .html（含 const CAMPUS_DATA = [...]）或只含数据数组的 .js/.txt。
输出：一张带编号与楼名的俯视 PNG + 一份文本报告（stderr 打印，退出码见下）。

退出码：0 = 无问题；1 = 有警告（重叠/越界/缺字段），图仍会生成。
"""
import argparse
import io
import json
import os
import re
import sys
from PIL import Image, ImageDraw, ImageFont

# ───────────────────────── 解析 ─────────────────────────

def extract_array(text):
    """取出 const CAMPUS_DATA = [ ... ]; 里的数组体。"""
    m = re.search(r"CAMPUS_DATA\s*=\s*\[", text)
    if not m:
        raise SystemExit("ERROR: 找不到 CAMPUS_DATA 数组")
    start = m.end() - 1
    depth = 0
    in_str = None
    i = start
    while i < len(text):
        c = text[i]
        if in_str:
            if c == "\\":
                i += 2
                continue
            if c == in_str:
                in_str = None
        else:
            if c in "'\"":
                in_str = c
            elif c == "[":
                depth += 1
            elif c == "]":
                depth -= 1
                if depth == 0:
                    return text[start:i + 1]
        i += 1
    raise SystemExit("ERROR: CAMPUS_DATA 数组未闭合")


def split_objects(array_text):
    """把数组体拆成顶层对象文本列表。"""
    objs, depth, in_str, cur = [], 0, None, None
    i = 0
    while i < len(array_text):
        c = array_text[i]
        if in_str:
            if c == "\\":
                i += 2
                continue
            if c == in_str:
                in_str = None
        else:
            if c in "'\"":
                in_str = c
            elif c == "{":
                if depth == 0:
                    cur = i
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0 and cur is not None:
                    objs.append(array_text[cur:i + 1])
                    cur = None
        i += 1
    return objs


def num(obj, key, default=None):
    m = re.search(r"\b" + key + r"\s*:\s*(-?[\d.]+)", obj)
    return float(m.group(1)) if m else default


def sstr(obj, key, default=""):
    m = re.search(r"\b" + key + r"\s*:\s*['\"](.*?)['\"]", obj, re.S)
    return m.group(1) if m else default


def blocks_of(obj):
    m = re.search(r"blocks\s*:\s*\[", obj)
    if not m:
        return None
    start = m.end() - 1
    depth, i = 0, start
    while i < len(obj):
        if obj[i] == "[":
            depth += 1
        elif obj[i] == "]":
            depth -= 1
            if depth == 0:
                inner = obj[start:i + 1]
                return split_objects(inner)
        i += 1
    return []


def parse(path):
    text = io.open(path, encoding="utf-8", errors="ignore").read()
    bodies = split_objects(extract_array(text))
    rows = []
    for b in bodies:
        item = {
            "id": sstr(b, "id"),
            "name": sstr(b, "name"),
            "x": num(b, "x", 0.0),
            "z": num(b, "z", 0.0),
            "w": num(b, "w"),
            "d": num(b, "d"),
            "floors": num(b, "floors", 0),
            "color": sstr(b, "color"),
            "zone": sstr(b, "zone"),
        }
        m = re.search(r"color\s*:\s*0x([0-9a-fA-F]{6})", b)
        item["rgb"] = tuple(int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4)) if m else (150, 150, 150)

        bl = blocks_of(b)
        if bl is None:
            if item["w"] and item["d"]:
                bl = [{ "dx": 0.0, "dz": 0.0, "w": item["w"], "d": item["d"],
                        "floors": item["floors"] or 1 }]
            else:
                item["_missing"] = "w/d 或 blocks"
                bl = []
        parsed_blocks = []
        for bo in bl:
            if isinstance(bo, dict):
                parsed_blocks.append(bo)
                continue
            parsed_blocks.append({
                "dx": num(bo, "dx", 0.0),
                "dz": num(bo, "dz", 0.0),
                "w": num(bo, "w", 0.0),
                "d": num(bo, "d", 0.0),
                "floors": num(bo, "floors", 1),
            })
        item["blocks"] = parsed_blocks
        rows.append(item)
    return rows


# ───────────────────────── 检查 ─────────────────────────

def aabb(item):
    xs, zs = [], []
    for bl in item["blocks"]:
        xs += [bl["dx"] - bl["w"] / 2, bl["dx"] + bl["w"] / 2]
        zs += [bl["dz"] - bl["d"] / 2, bl["dz"] + bl["d"] / 2]
    if not xs:
        return None
    return (item["x"] + min(xs), item["z"] + min(zs),
            item["x"] + max(xs), item["z"] + max(zs))


def overlap(a, b, tol=0.5):
    return not (a[2] - tol <= b[0] or b[2] - tol <= a[0] or
                a[3] - tol <= b[1] or b[3] - tol <= a[1])


def check(rows, site):
    """返回 issue 列表，每项 {level, code, message, fix}；code 稳定，供 --json 消费。"""
    issues = []
    hw, hd = site[0] / 2, site[1] / 2
    boxes = {}
    for it in rows:
        if it.get("_missing"):
            issues.append({
                "level": "error", "code": "missing-field",
                "message": f"{it['id'] or '(无 id)'}：{it['_missing']}",
                "fix": "补 blocks，或补 w/d + floors",
            })
            continue
        if not it["blocks"]:
            issues.append({
                "level": "error", "code": "empty-blocks",
                "message": f"{it['id'] or it['name']}：blocks 为空",
                "fix": "至少给一个 { w, d, floors }",
            })
            continue
        bb = aabb(it)
        boxes[it["id"] or it["name"]] = (it, bb)
        if bb[0] < -hw or bb[2] > hw or bb[1] < -hd or bb[3] > hd:
            issues.append({
                "level": "error", "code": "out-of-bounds",
                "message": (f"{it['name'] or it['id']}：({bb[0]:.0f},{bb[1]:.0f})-"
                            f"({bb[2]:.0f},{bb[3]:.0f}) 超出场地 ±{hw:.0f} / ±{hd:.0f}"),
                "fix": "放大 CONFIG.site，或把该楼往场地内移",
            })

    keys = list(boxes)
    for i in range(len(keys)):
        for j in range(i + 1, len(keys)):
            a, ab = boxes[keys[i]]
            b, bb = boxes[keys[j]]
            if overlap(ab, bb):
                # 计算重叠面积，便于判断是贴边还是真重合
                ox = min(ab[2], bb[2]) - max(ab[0], bb[0])
                oz = min(ab[3], bb[3]) - max(ab[1], bb[1])
                issues.append({
                    "level": "error", "code": "overlap",
                    "message": f"{a['name'] or a['id']} × {b['name'] or b['id']}：约 {ox:.0f}×{oz:.0f} 米",
                    "fix": "移动 x/z 或缩小 w/d；若有意贴建（连廊、裙房）可忽略",
                })
    return issues


# ───────────────────────── 出图 ─────────────────────────

def font(sz, bold=True):
    cands = [r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc",
             r"C:\Windows\Fonts\simhei.ttf",
             "/System/Library/Fonts/PingFang.ttc",
             "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"]
    for p in cands:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, sz)
            except Exception:
                pass
    return ImageFont.load_default()


def render(rows, site, out, scale=None, margin=48):
    sw, sh = site
    max_px = 1500
    scale = scale or min((max_px - margin * 2) / sw, (max_px - margin * 2) / sh, 1.6)
    W = int(sw * scale) + margin * 2
    H = int(sh * scale) + margin * 2
    img = Image.new("RGB", (W, H), (10, 16, 23))
    d = ImageDraw.Draw(img)
    cx, cy = W / 2, H / 2

    def P(x, z):
        return (cx + x * scale, cy + z * scale)

    # 场地
    d.rectangle([P(-sw / 2, -sh / 2), P(sw / 2, sh / 2)], outline=(46, 74, 90), width=2)
    # 10m 细网格
    step = 50
    x = -sw / 2
    while x <= sw / 2:
        d.line([P(x, -sh / 2), P(x, sh / 2)], fill=(22, 34, 44))
        x += step
    z = -sh / 2
    while z <= sh / 2:
        d.line([P(-sw / 2, z), P(sw / 2, z)], fill=(22, 34, 44))
        z += step

    for it in rows:
        if not it["blocks"]:
            continue
        for bl in it["blocks"]:
            x0 = it["x"] + bl["dx"] - bl["w"] / 2
            z0 = it["z"] + bl["dz"] - bl["d"] / 2
            x1 = it["x"] + bl["dx"] + bl["w"] / 2
            z1 = it["z"] + bl["dz"] + bl["d"] / 2
            d.rectangle([P(x0, z0), P(x1, z1)], fill=it["rgb"], outline=(238, 230, 216))

    # 标签
    for it in rows:
        bb = aabb(it)
        if not bb:
            continue
        mx, mz = (bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2
        px, py = P(mx, mz)
        label = it["name"] or it["id"]
        f = font(13)
        tw = d.textlength(label, font=f)
        d.rectangle([px - tw / 2 - 4, py - 20, px + tw / 2 + 4, py - 3], fill=(9, 15, 21))
        d.text((px - tw / 2, py - 19), label, font=f, fill=(216, 238, 248))

    # 比例尺
    bar_m = 100
    bx, by = margin, H - margin + 6
    d.line([P(0, 0)[0] - bar_m * scale / 2, by, P(0, 0)[0] + bar_m * scale / 2, by],
           fill=(220, 240, 250), width=3)
    d.text((P(0, 0)[0] - 12, by - 16), "100 m", font=font(12), fill=(200, 225, 235))

    # 指北针
    nx, ny = W - margin - 10, margin + 10
    d.polygon([(nx, ny - 16), (nx - 8, ny + 8), (nx, ny + 3)], fill=(50, 210, 240))
    d.polygon([(nx, ny - 16), (nx + 8, ny + 8), (nx, ny + 3)], fill=(210, 225, 235))
    d.text((nx - 5, ny + 12), "N", font=font(12), fill=(210, 230, 240))

    d.text((margin, 14), "CAMPUS_DATA 俯视校核图 · 北向上", font=font(16), fill=(215, 238, 250))
    img.save(out)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("model", help="含 CAMPUS_DATA 的 .html / .js 文件")
    ap.add_argument("-o", "--out", default="plan_check.png")
    ap.add_argument("--site", nargs=2, type=float, default=[700, 560],
                    metavar=("W", "D"), help="场地宽/深（米），默认 700 560")
    ap.add_argument("--json", action="store_true",
                    help="输出机器可读 JSON（ASCII 安全），供无视觉模型解析")
    a = ap.parse_args()

    rows = parse(a.model)
    issues = check(rows, a.site)
    render(rows, a.site, a.out)

    ok = len(issues) == 0
    if a.json:
        payload = {
            "ok": ok,
            "summary": f"{len(rows)} 栋建筑，{len(issues)} 个问题",
            "issues": issues,
            "artifacts": [a.out],
        }
        # ensure_ascii=True：中文转义，避免 Windows 控制台 GBK 乱码
        print(json.dumps(payload, ensure_ascii=True, indent=2))
        sys.exit(0 if ok else 1)

    print(f"建筑 {len(rows)} 栋 -> {a.out}")
    if issues:
        print(f"\n检查结果（{len(issues)} 条）：", file=sys.stderr)
        for it in issues:
            print(f"  [{it['code']}] {it['message']}", file=sys.stderr)
            print(f"          修法：{it['fix']}", file=sys.stderr)
        sys.exit(1)
    print("检查通过：无重叠、无越界、字段齐全")


if __name__ == "__main__":
    main()