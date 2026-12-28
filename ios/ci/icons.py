"""Draws the app icons: a crescent inside a ring of four arcs, one for each watch of the night, with one lit."""
import json, math, os, cairocffi as cairo
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, '..', 'App', 'Assets.xcassets'); WEB = os.path.join(HERE, '..', 'web', 'icons')
rgb = lambda h: tuple(int(h[i:i+2], 16) / 255 for i in (1, 3, 5))
SETS = {  # name: background top, background bottom, unlit arcs, lit arc, centre, sun instead of moon
    'Night': ('#1b2654', '#080d20', '#3f4d80', '#efb94f', '#f6e6c0', False),
    'Dawn': ('#f6a878', '#b94a34', '#ffd2b4', '#fff6e6', '#fff6e6', True),
    'Day': ('#ffffff', '#d7e5f2', '#a9c0d6', '#1d5b8c', '#eda62c', True),
    'Dusk': ('#5f2f6b', '#1f1030', '#8d5c97', '#f7a3c4', '#ffe1ee', False),
    'Ink': ('#1a1a1a', '#000000', '#4a4a4a', '#ffffff', '#ffffff', False),
}
def draw(size, spec):
    top, bottom, dim, lit, mid, sun = spec
    s = cairo.ImageSurface(cairo.FORMAT_RGB24, size, size); c = cairo.Context(s); c.scale(size, size)
    g = cairo.LinearGradient(0, 0, 0, 1); g.add_color_stop_rgb(0, *rgb(top)); g.add_color_stop_rgb(1, *rgb(bottom)); c.set_source(g); c.paint()
    c.set_line_width(0.075); c.set_line_cap(cairo.LINE_CAP_ROUND)
    gap = math.radians(17)
    for i in range(4):
        a = -math.pi / 2 + i * math.pi / 2
        c.set_source_rgb(*rgb(lit if i == 0 else dim)); c.new_path(); c.arc(0.5, 0.5, 0.315, a + gap, a + math.pi / 2 - gap); c.stroke()
    c.set_source_rgb(*rgb(mid)); c.new_path()
    if sun: c.arc(0.5, 0.5, 0.118, 0, 2 * math.pi)
    else:   # a crescent: one circle with another bitten out of it
        r, r2, d = 0.150, 0.128, 0.078
        x = (d * d + r * r - r2 * r2) / (2 * d); t = math.acos(x / r); t2 = math.acos((x - d) / r2); tilt = math.radians(-35)
        c.translate(0.485, 0.515); c.rotate(tilt); c.arc(0, 0, r, t, 2 * math.pi - t); c.arc_negative(d, 0, r2, 2 * math.pi - t2, t2); c.close_path()
    c.fill(); return s
info = {'author': 'xcode', 'version': 1}
os.makedirs(WEB, exist_ok=True)
for name, spec in SETS.items():
    d = os.path.join(APP, ('AppIcon' if name == 'Night' else name) + '.appiconset'); os.makedirs(d, exist_ok=True)
    draw(1024, spec).write_to_png(os.path.join(d, 'icon.png'))
    json.dump({'images': [{'filename': 'icon.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}], 'info': info}, open(os.path.join(d, 'Contents.json'), 'w'), indent=1)
    draw(174, spec).write_to_png(os.path.join(WEB, name + '.png'))
json.dump({'info': info}, open(os.path.join(APP, 'Contents.json'), 'w'))
d = os.path.join(APP, 'Launch.colorset'); os.makedirs(d, exist_ok=True)
col = lambda h: {'color-space': 'srgb', 'components': dict(zip(('red', 'green', 'blue', 'alpha'), [f'0x{h[i:i+2].upper()}' for i in (1, 3, 5)] + ['1.000']))}
json.dump({'colors': [{'idiom': 'universal', 'color': col('#eef1f4')}, {'idiom': 'universal', 'appearances': [{'appearance': 'luminosity', 'value': 'dark'}], 'color': col('#0e1116')}], 'info': info}, open(os.path.join(d, 'Contents.json'), 'w'), indent=1)
