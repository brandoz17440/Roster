"""Sets the photographs of the app into the App Store pictures: python3 store.py <folder of photographs> <folder to write>. Needs playwright and Chrome."""
import base64, os, sys
from playwright.sync_api import sync_playwright
SRC, OUT = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__)); FONTS = os.path.join(HERE, '..', 'web', 'fonts'); os.makedirs(OUT, exist_ok=True)
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
NIGHT, DEEP, DAWN, DAY, DUSK, GUM = ('#1b2654', '#0a1029', '#fff', '#c3cdea'), ('#0e1430', '#05070f', '#fff', '#c3cdea'), ('#f7b489', '#c65f45', '#2a0f08', '#4d2013'), ('#dfeaf5', '#b9cfe4', '#10233a', '#38506b'), ('#6b3778', '#2a1540', '#fff', '#e4cdea'), ('#dfe9d8', '#afc6a3', '#152413', '#3c5236')
SHOTS = [  # photograph, headline, line beneath, colours, needs Plus
    ('store-1-calendar', 'Set your pattern once', 'Every shift, for years ahead', NIGHT, False),
    ('store-2-compare', 'See when you’re both off', 'Line up two rosters and find the days you share', DAWN, True),
    ('widgets', 'Your week, at a glance', 'Widgets for the Home Screen and Lock Screen', DEEP, False),
    ('store-3-picture', 'Send a clean copy', 'A week, a month, or up to a year', DAY, False),
    ('store-5-look', 'Make it yours', 'Themes, photos, fonts and app icons', DUSK, True),
    ('store-4-leave', 'Plan leave together', 'See the days your leave overlaps', GUM, True),
]
face = ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};src:url(data:font/woff2;base64,{b64(os.path.join(FONTS, n))})}}" for f, w, n in (('B', 700, 'barlow-condensed-latin-700-normal.woff2'), ('P', 500, 'ibm-plex-sans-latin-500-normal.woff2')))
# The widgets are cut out of the sheet the app draws them on (ci/shots.sh, "widgets"). In pixels: from left, from top, width, height, to left, to top, dark sheet
CUTS = [(114, 301, 1092, 1146, 114, 520, False), (114, 1489, 1092, 510, 114, 1718, False), (129, 2049, 510, 510, 114, 2280, False), (129, 2049, 510, 510, 696, 2280, True)]
def find(name): return next(os.path.join(SRC, name + e) for e in ('.png', '.jpg') if os.path.exists(os.path.join(SRC, name + e)))
def data(name): f = find(name); return f"data:image/{'png' if f.endswith('png') else 'jpeg'};base64,{b64(f)}"
def widgets():
    pic = [data('widgets'), data('widgets-dark')]
    return ''.join(f'<div class="w" style="left:{l}px;top:{t}px;width:{w}px;height:{h}px;border-radius:72px;background:url({pic[d]}) -{x}px -{y}px / 1320px 2868px"></div>' for x, y, w, h, l, t, d in CUTS)
def page(name, head, line, col, plus):
    top, bottom, ink, soft = col
    body = widgets() if name == 'widgets' else f'<img class="phone" src="{data(name)}">'
    return f"""<!DOCTYPE html><meta charset=utf-8><style>{face}
*{{margin:0;box-sizing:border-box}} body{{width:1320px;height:2868px;overflow:hidden;background:linear-gradient({top},{bottom});color:{ink};text-align:center;font-family:P;position:relative}}
h1{{font:700 136px/1 B;padding:0 40px;letter-spacing:-.5px;padding-top:150px}} p{{font-size:50px;line-height:1.3;color:{soft};margin-top:30px}} .tag{{position:absolute;top:70px;left:0;right:0;font-size:36px;color:{soft}}}
.phone{{position:absolute;left:130px;top:520px;width:1060px;border-radius:92px;box-shadow:0 0 0 14px rgba(8,10,20,.92),0 60px 120px rgba(5,8,20,.45)}}
.w{{position:absolute;box-shadow:0 30px 70px rgba(0,0,0,.4)}}</style>{'<div class=tag>With Vigilia Plus</div>' if plus else ''}<h1>{head}</h1><p>{line}</p>{body}"""
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome')); g = b.new_page(viewport={'width': 1320, 'height': 2868})
        for i, s in enumerate(SHOTS, 1):
            g.set_content(page(*s)); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200)
            g.screenshot(path=os.path.join(OUT, f'{i}.png')); print(i, s[1])
        b.close()
