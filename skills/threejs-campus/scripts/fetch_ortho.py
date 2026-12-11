#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按经纬度范围抓取卫星正射影像，拼接并生成带比例尺的底图。

用法：
  python fetch_ortho.py --bbox 117.278 117.285 31.970 31.976 --out ortho.png
  python fetch_ortho.py --bbox ... --zoom 18 --pad 0.18 --grid 100

参数顺序：--bbox LON_MIN LON_MAX LAT_MIN LAT_MAX（西 东 南 北）

输出：
  ortho.png        拼接影像（已标比例尺、指北针、可选网格）
  ortho.json       采样率与地理范围，供坐标换算使用

影像来源：Esri World Imagery（公开瓦片服务）。仅供个人学习/课程使用，
对外发布请注明来源并遵守 Esri 使用条款；需要商用请改用已授权影像。

退出码：0 成功；1 全部瓦片失败。
"""
import argparse
import io
import json
import math
import os
import sys
import time
import urllib.request

from PIL import Image, ImageDraw, ImageFont

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/120 Safari/537.36"}
TILE = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"


def lonlat_to_px(lon, lat, z):
    n = 2 ** z * 256
    x = (lon + 180) / 360 * n
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
    return x, y


def font(sz, bold=True):
    for p in [r"C:\Windows\Fonts\msyhbd.ttc" if bold else r"C:\Windows\Fonts\msyh.ttc",
              r"C:\Windows\Fonts\simhei.ttf",
              "/System/Library/Fonts/PingFang.ttc",
              "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"]:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, sz)
            except Exception:
                pass
    return ImageFont.load_default()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--bbox", nargs=4, type=float, required=True,
                    metavar=("LON_MIN", "LON_MAX", "LAT_MIN", "LAT_MAX"))
    ap.add_argument("--out", default="ortho.png")
    ap.add_argument("--zoom", type=int, default=18)
    ap.add_argument("--pad", type=float, default=0.0, help="四周外扩比例，0.18 = 18%%")
    ap.add_argument("--grid", type=float, default=100.0, help="网格间距（米），0 = 不画")
    ap.add_argument("--json", action="store_true",
                    help="输出机器可读 JSON（ASCII 安全），不打印人类可读行")
    a = ap.parse_args()

    lon0, lon1, lat0, lat1 = a.bbox
    if a.pad > 0:
        dlon = (lon1 - lon0) * a.pad
        dlat = (lat1 - lat0) * a.pad
        lon0, lon1 = lon0 - dlon, lon1 + dlon
        lat0, lat1 = lat0 - dlat, lat1 + dlat

    z = a.zoom
    x0, y0 = lonlat_to_px(lon0, lat1, z)      # 左上
    x1, y1 = lonlat_to_px(lon1, lat0, z)      # 右下
    tx0, ty0 = int(x0 // 256), int(y0 // 256)
    tx1, ty1 = int(x1 // 256), int(y1 // 256)
    nx, ny = tx1 - tx0 + 1, ty1 - ty0 + 1
    print(f"tiles {nx}x{ny} = {nx * ny} @ z{z}")

    W, H = nx * 256, ny * 256
    canvas = Image.new("RGB", (W, H))
    ok = 0
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            url = TILE.format(z=z, y=ty, x=tx)
            for attempt in range(3):
                try:
                    req = urllib.request.Request(url, headers=UA)
                    data = urllib.request.urlopen(req, timeout=30).read()
                    canvas.paste(Image.open(io.BytesIO(data)).convert("RGB"),
                                 ((tx - tx0) * 256, (ty - ty0) * 256))
                    ok += 1
                    break
                except Exception as e:
                    if attempt == 2:
                        print(f"  fail {tx},{ty}: {e}", file=sys.stderr)
                    time.sleep(1)
    if ok == 0:
        print("ERROR: 全部瓦片失败，检查网络或换 zoom", file=sys.stderr)
        sys.exit(1)

    crop = (int(x0 - tx0 * 256), int(y0 - ty0 * 256),
            int(x1 - tx0 * 256), int(y1 - ty0 * 256))
    img = canvas.crop(crop).convert("RGB")
    W, H = img.size

    lat_mid = (lat0 + lat1) / 2
    mpp = 156543.03392 * math.cos(math.radians(lat_mid)) / (2 ** z)

    d = ImageDraw.Draw(img, "RGBA")
    # 网格
    if a.grid and a.grid > 0:
        step = a.grid / mpp
        gx = step
        while gx < W:
            d.line([(gx, 0), (gx, H)], fill=(60, 200, 255, 40), width=1)
            gx += step
        gy = step
        while gy < H:
            d.line([(0, gy), (W, gy)], fill=(60, 200, 255, 40), width=1)
            gy += step

    # 比例尺
    bar_px = 100 / mpp
    bx, by = 36, H - 44
    d.line([(bx, by), (bx + bar_px, by)], fill=(255, 255, 255, 235), width=5)
    for xx in (bx, bx + bar_px):
        d.line([(xx, by - 10), (xx, by + 10)], fill=(255, 255, 255, 235), width=4)
    d.text((bx, by - 34), "0", font=font(18), fill=(255, 255, 255, 240))
    d.text((bx + bar_px - 30, by - 34), "100 m", font=font(18), fill=(255, 255, 255, 240))

    # 指北针
    nx_, ny_ = W - 56, 56
    d.polygon([(nx_, ny_ - 26), (nx_ - 12, ny_ + 14), (nx_, ny_ + 6)], fill=(255, 90, 80, 240))
    d.polygon([(nx_, ny_ - 26), (nx_ + 12, ny_ + 14), (nx_, ny_ + 6)], fill=(240, 240, 240, 240))
    d.text((nx_ - 7, ny_ + 20), "N", font=font(18), fill=(255, 255, 255, 240))

    # 角标
    d.rectangle([0, 0, W, 4], fill=(53, 224, 255, 200))

    img.save(a.out)
    meta = {
        "image": os.path.basename(a.out),
        "size_px": [W, H],
        "bbox": {"lon_min": lon0, "lon_max": lon1, "lat_min": lat0, "lat_max": lat1},
        "zoom": z,
        "meters_per_pixel": round(mpp, 4),
        "approx_meters": [round(W * mpp, 1), round(H * mpp, 1)],
        "note": "像素 ÷ meters_per_pixel = 米；坐标原点取图幅中心或西南角，自行统一",
    }
    side = os.path.splitext(a.out)[0] + ".json"
    with open(side, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    if a.json:
        payload = {
            "ok": True,
            "summary": f"{W}x{H}px，{mpp:.3f} m/px",
            "issues": [],
            "artifacts": [a.out, side],
            "meta": meta,
        }
        # ensure_ascii=True：中文转义，避免 Windows 控制台 GBK 乱码
        print(json.dumps(payload, ensure_ascii=True, indent=2))
        return

    print(f"saved {a.out}  {W}x{H}px  {mpp:.3f} m/px  ≈ {W * mpp:.0f}m x {H * mpp:.0f}m")
    print(f"saved {side}")


if __name__ == "__main__":
    main()