#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""对生成的模型 HTML 做静态检查（不代替浏览器实跑）。

用法：
  python lint_model.py index.html
  python lint_model.py index.html --json

只检查「写错了会明显坏、但不容易一眼看出」的项目：
依赖是否只剩 three、是否程序化生成、是否用了 InstancedMesh、
拾取范围、拆解是否用绝对层号、像素比上限、resize、移动端视口等。

退出码：0 = 无 FAIL 且无 WARN；1 = 有 FAIL；2 = 只有 WARN。
"""
import json
import re
import sys
import os

PASS, WARN, FAIL = "PASS", "WARN", "FAIL"
rows = []


def add(level, name, msg=""):
    rows.append((level, name, msg))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    as_json = "--json" in sys.argv[1:]
    if not args:
        raise SystemExit("用法: python lint_model.py <index.html> [--json]")
    path = args[0]
    if not os.path.exists(path):
        raise SystemExit(f"ERROR: 找不到 {path}")
    html = open(path, encoding="utf-8", errors="ignore").read()
    size_kb = len(html.encode("utf-8")) / 1024

    # 1 体积
    if size_kb > 400:
        add(WARN, "文件体积", f"{size_kb:.0f} KB，偏大，检查是否重复贴了代码")
    else:
        add(PASS, "文件体积", f"{size_kb:.0f} KB")

    # 2 importmap
    if "importmap" in html and "three" in html:
        add(PASS, "importmap", "存在")
    else:
        add(FAIL, "importmap", "缺少 importmap，离线/版本会不可控")

    # 3 外部资源
    ext = re.findall(r'https?://[^\s"\'<>)]+', html)
    bad = [u for u in ext if "unpkg.com/three" not in u and "cdn.jsdelivr.net/npm/three" not in u
           and "esm.sh/three" not in u]
    if bad:
        add(WARN, "外部资源", f"{len(bad)} 个非 three 的链接：" + ", ".join(sorted(set(bad))[:3]))
    else:
        add(PASS, "外部资源", "只有 three")

    # 4 外部图片
    if re.search(r"<img\s", html) or re.search(r"url\(\s*['\"]?https?:", html):
        add(FAIL, "外部图片", "出现 <img> 或 url(http)，与「全程序化」冲突")
    else:
        add(PASS, "外部图片", "无，几何/贴图均为代码生成")

    # 5 数据
    m = re.search(r"CAMPUS_DATA\s*=\s*\[", html)
    n_b = len(re.findall(r"\{\s*id\s*:", html))
    if m and n_b:
        add(PASS, "CAMPUS_DATA", f"{n_b} 栋")
    else:
        add(FAIL, "CAMPUS_DATA", "未找到数据数组")

    # 6 InstancedMesh
    add(PASS if "InstancedMesh" in html else WARN, "InstancedMesh",
        "已使用" if "InstancedMesh" in html else "未使用，树/灯多时会掉帧")

    # 7 拾取范围
    if "raycaster" in html:
        narrow = "pickables" in html or "userData.buildingId" in html
        add(PASS if narrow else WARN, "拾取范围",
            "只对楼层网格" if narrow else "未见 pickables 白名单，可能整场景拾取")
    else:
        add(FAIL, "拾取", "没有 raycaster，点选不工作")

    # 8 拆解
    if "explode" in html:
        absf = "floorIndex" in html or "baseY" in html
        add(PASS if absf else WARN, "拆解位移",
            "按绝对层号" if absf else "未见 floorIndex，组合体量可能错位")
    else:
        add(WARN, "拆解", "未实现")

    # 9 像素比
    if "setPixelRatio" in html:
        capped = "Math.min(devicePixelRatio" in html or "devicePixelRatio, 2" in html
        add(PASS if capped else WARN, "像素比", "已设上限" if capped else "未设上限，高分屏会卡")
    else:
        add(FAIL, "像素比", "未调用 setPixelRatio")

    # 10 resize
    add(PASS if "addEventListener('resize'" in html or 'addEventListener("resize"' in html else FAIL,
        "resize", "已处理" if "resize" in html else "未处理，窗口变化会变形")

    # 11 视口
    add(PASS if "width=device-width" in html else FAIL, "移动端视口",
        "已声明" if "width=device-width" in html else "缺少 viewport meta")

    # 12 动画循环
    add(PASS if "requestAnimationFrame" in html else FAIL, "渲染循环",
        "已存在" if "requestAnimationFrame" in html else "没有 rAF")

    # 13 随机种子
    rnd = len(re.findall(r"Math\.random\(", html))
    seeded = "seed" in html.lower()
    if rnd > 3 and not seeded:
        add(WARN, "随机布局", f"{rnd} 处 Math.random 且无种子，每次刷新树阵位置都会变")
    else:
        add(PASS, "随机布局", "有种子或未使用随机" if seeded else "少量随机")

    # 14 标签
    add(PASS if "CSS2DRenderer" in html else WARN, "标签渲染",
        "CSS2D（矢量文字）" if "CSS2DRenderer" in html else "可能用贴图文字，放大会糊")

    # 15 数据来源声明
    add(PASS if ("非测绘" in html or "not survey" in html.lower()) else WARN,
        "免责声明", "页面上有「示意模型·非测绘数据」" if "非测绘" in html else "建议在页面标注非测绘数据")

    width = max(len(r[1]) for r in rows) + 2
    n_fail = n_warn = 0
    for level, name, msg in rows:
        if level == FAIL:
            n_fail += 1
        elif level == WARN:
            n_warn += 1

    if as_json:
        codes = {"PASS": "ok", "WARN": "warn", "FAIL": "fail"}
        payload = {
            "ok": n_fail == 0,
            "summary": f"FAIL {n_fail} 项，WARN {n_warn} 项",
            "issues": [
                {"level": codes[level], "code": name, "message": msg}
                for level, name, msg in rows if level != PASS
            ],
            "checks": [
                {"level": codes[level], "name": name, "message": msg}
                for level, name, msg in rows
            ],
            "artifacts": [path],
            "note": "静态检查只覆盖结构；渲染需在浏览器确认",
        }
        print(json.dumps(payload, ensure_ascii=True, indent=2))
        sys.exit(0 if n_fail == 0 and n_warn == 0 else (1 if n_fail else 2))

    for level, name, msg in rows:
        print(f"{level:5} {name.ljust(width, '　')} {msg}")

    print()
    if n_fail:
        print(f"FAIL {n_fail} 项，WARN {n_warn} 项。先修 FAIL。")
        print("注意：静态检查只覆盖结构，实际渲染需在浏览器打开确认。")
        sys.exit(1)
    if n_warn:
        print(f"WARN {n_warn} 项，无 FAIL。")
        sys.exit(2)
    print("全部通过。仍需在浏览器实跑一次确认渲染。")
    sys.exit(0)


if __name__ == "__main__":
    main()