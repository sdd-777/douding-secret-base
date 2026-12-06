#!/usr/bin/env python3
"""字体审计 / 自动修复
扫描全站文案用到的字符，检查 HuiFontP 子集：
  1) 有 cmap 映射但轮廓为空 -> 浏览器不回落，显示空白（必须修）
  2) 无映射 -> 会回落到 HongLeiBanShu / 系统字体（可接受，记录）
  3) 两个字体都没有 -> 回落到系统字体（记录）

用法：
  python scripts/font_audit.py            # 只报告
  python scripts/font_audit.py --fix      # 自动删除空字形映射并重写 woff2
退出码：0 无问题；1 存在空字形（未修）；2 修复完成需要提交
"""
import sys
import json
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
HUI = ROOT / 'assets/fonts/huifontp-sc-sub.woff2'
HONG = ROOT / 'assets/fonts/honglei-banshu.woff2'
TEXT_FILES = [ROOT / 'index.html', ROOT / 'assets/app.js', ROOT / 'assets/style.css', ROOT / 'sw.js']
TEXT_FILES += sorted((ROOT / 'data').glob('*.js'))

# 正常就没有可见墨迹的字符，不参与空字形判定
WHITESPACE = {0x20, 0x09, 0xA0, 0x3000}


def collect_chars():
    buf = []
    for p in TEXT_FILES:
        if p.exists():
            buf.append(p.read_text(encoding='utf-8', errors='ignore'))
    text = ''.join(buf)
    return {ord(c) for c in text if ord(c) > 127}


def glyph_is_empty(font, code):
    cmap = font.getBestCmap()
    name = cmap.get(code)
    if not name:
        return None
    if 'glyf' not in font:
        return False
    g = font['glyf'][name]
    if g.isComposite():
        return False
    return g.numberOfContours == 0


def audit(fix=False):
    chars = collect_chars()
    hui = TTFont(str(HUI))
    hong = TTFont(str(HONG))
    hui_cmap = set(hui.getBestCmap().keys())
    hong_cmap = set(hong.getBestCmap().keys())

    empty = sorted(c for c in chars if c not in WHITESPACE and glyph_is_empty(hui, c))
    missing_hui = sorted(chars - hui_cmap)
    covered_by_hong = sorted(set(missing_hui) & hong_cmap)
    missing_both = sorted(set(missing_hui) - hong_cmap)

    report = {
        'chars_total': len(chars),
        'empty_outline': ''.join(chr(c) for c in empty),
        'missing_fallback': ''.join(chr(c) for c in covered_by_hong),
        'missing_both': ''.join(chr(c) for c in missing_both),
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))

    if not empty:
        print('OK: 无空字形，全部字符可显示')
        return 0

    if not fix:
        print(f'WARN: {len(empty)} 个空轮廓字形会显示为空白：' + ''.join(chr(c) for c in empty))
        print('运行 python scripts/font_audit.py --fix 自动修复')
        return 1

    for t in hui['cmap'].tables:
        if not t.isUnicode():
            continue
        for c in empty:
            t.cmap.pop(c, None)
    hui.save(str(HUI))
    print(f'FIXED: 已从 HuiFontP 移除 {len(empty)} 个空字形映射，将回落到 HongLeiBanShu：'
          + ''.join(chr(c) for c in empty))
    return 2


if __name__ == '__main__':
    sys.exit(audit('--fix' in sys.argv))
