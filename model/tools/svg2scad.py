"""Angie の公式 SVG から部品ごとの輪郭を取り出し、OpenSCAD の polygon 用データ (mm) に変換する。
使い方: python3 model/tools/svg2scad.py  →  model/angie_shapes.scad を生成
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SVG = ROOT / 'assets/Google_Angular_Mascot_2D_Greeting.svg'
OUT = ROOT / 'model/angie_shapes.scad'

S = 0.24              # mm / SVG 単位（顔窓の高さ 269 単位 ≒ 64.6mm が画面の平らな幅 66mm に収まる）
CX, CY = 582, 619     # 6 Pro の中心に合わせる SVG 座標
SEG = 16              # ベジェ曲線 1 本あたりの分割数

# 部品名: (d の書き出し, class)
PARTS = {
    'shield_l': 'M600.79',
    'shield_r': 'M565.9',
    'face':     'M759.4',
    'rim_l':    'M395.42',
    'rim_lb':   'M420.12',
    'rim_r':    'M751.28',
    'rim_rb':   'M727.82',
    'leg_r':    'M627.77',
    'leg_l':    'M535.8',
    'foot_r':   'M678.31',
    'foot_l':   'M448.18',
    'arm_l':    'M275.89',
    'hand_l':   'M207.1',
    'hand_r':   'M871.07',
    'arm_r':    'M847.85',   # stroke（中心線）
}

def tokens(d):
    return re.findall(r'[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?', d)

def parse(d):
    t = tokens(d); i = 0; cmd = None
    cur = (0.0, 0.0); start = cur; last_c2 = None; pts = []
    def num():
        nonlocal i; v = float(t[i]); i += 1; return v
    def cubic(p0, p1, p2, p3):
        for k in range(1, SEG + 1):
            u = k / SEG; a = (1-u)**3; b = 3*(1-u)**2*u; c = 3*(1-u)*u**2; e = u**3
            pts.append((a*p0[0]+b*p1[0]+c*p2[0]+e*p3[0], a*p0[1]+b*p1[1]+c*p2[1]+e*p3[1]))
    while i < len(t):
        if re.match(r'[A-Za-z]', t[i]):
            cmd = t[i]; i += 1
            if cmd in 'Zz':
                cur = start; last_c2 = None; continue
        x0, y0 = cur
        if cmd == 'M':
            cur = (num(), num()); start = cur; pts.append(cur); cmd = 'L'; last_c2 = None
        elif cmd == 'l':
            cur = (x0+num(), y0+num()); pts.append(cur); last_c2 = None
        elif cmd == 'h':
            cur = (x0+num(), y0); pts.append(cur); last_c2 = None
        elif cmd == 'v':
            cur = (x0, y0+num()); pts.append(cur); last_c2 = None
        elif cmd == 'c':
            p1 = (x0+num(), y0+num()); p2 = (x0+num(), y0+num()); p3 = (x0+num(), y0+num())
            cubic(cur, p1, p2, p3); cur = p3; last_c2 = p2
        elif cmd == 's':
            p1 = (2*x0-last_c2[0], 2*y0-last_c2[1]) if last_c2 else cur
            p2 = (x0+num(), y0+num()); p3 = (x0+num(), y0+num())
            cubic(cur, p1, p2, p3); cur = p3; last_c2 = p2
        else:
            raise ValueError(f'unsupported command {cmd}')
    return pts

svg = SVG.read_text()
paths = re.findall(r'<path ([^>]*)/>', svg)
lines = [f'// 自動生成: model/tools/svg2scad.py（手で編集しない）', f'ANGIE_SCALE = {S};  // mm / SVG 単位', '']
for name, head in PARTS.items():
    attrs = next(a for a in paths if f'd="{head}' in a)
    d = re.search(r' d="([^"]*)"', attrs).group(1)
    pts = parse(d)
    tr = re.search(r'transform="translate\(([-\d.]+) ([-\d.]+)\) rotate\(-180\)"', attrs)
    if tr:  # rotate(-180) 後に translate
        tx, ty = float(tr.group(1)), float(tr.group(2))
        pts = [(tx - x, ty - y) for x, y in pts]
    mm = [((x - CX) * S, (CY - y) * S) for x, y in pts]
    # 重複点を除く
    clean = [mm[0]] + [p for a, p in zip(mm, mm[1:]) if abs(p[0]-a[0]) + abs(p[1]-a[1]) > 1e-4]
    body = ', '.join(f'[{x:.3f},{y:.3f}]' for x, y in clean)
    lines.append(f'{name} = [{body}];')
lines.append(f'arm_r_width = {68.81 * S:.3f};  // stroke の太さ (mm)')
OUT.write_text('\n'.join(lines) + '\n')
print('wrote', OUT)
