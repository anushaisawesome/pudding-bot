"""Draws the animated banner: Pudding sweeps out a rainbow and the icing letters pop up."""
import math, re, pathlib
here = pathlib.Path(__file__).parent; old = (here/'pudding.svg').read_text() if not (here/'flan.svgpart').exists() else None
if old: (here/'flan.svgpart').write_text(re.search(r'<g class="w">.*</g>\n</svg>', old, re.S).group(0).replace('\n</svg>', ''))
flan = (here/'flan.svgpart').read_text(); inner = flan[len('<g class="w">'):-4]
CX, CY, R0, W = 600, 490, 304, 19; cols = ['#b79bea', '#8fb5f5', '#8fdcc9', '#c5e59a', '#ffe08a', '#ffbd8a', '#ff9bb0']
arc = lambda r, s: f'M{CX} {CY-r}A{r} {r} 0 0 {1 if s > 0 else 0} {CX+s*r} {CY}'
stripes = ''.join(f'<path d="M{CX-R0-W*i} {CY}A{R0+W*i} {R0+W*i} 0 0 1 {CX+R0+W*i} {CY}" stroke="{c}" stroke-width="{W+.8}" fill="none"/>' for i, c in enumerate(cols))
RM = R0+W*3
L = {'P': ['M-22 40V-38H4C34 -38 34 4 4 4H-20'], 'U': ['M-26 -38V8C-26 50 26 50 26 8V-38'], 'D': ['M-24 -38V38H-4C40 38 40 -38 -4 -38H-24'], 'I': ['M0 -38V38'], 'N': ['M-26 40V-36L26 36V-40'],
     'G': ['M25 -25C2 -51 -33 -33 -33 0C-33 34 4 50 27 27V5H7']}
SPR = dict(P=[(-20, 26), (-12, -36), (20, -8)], U=[(-26, -24), (3, 24), (26, -12)], D=[(-24, -16), (4, -36), (26, 6)], I=[(0, -24), (1, 4), (0, 30)], N=[(-26, 22), (2, 2), (26, -22)], G=[(-8, -38), (-31, 8), (8, 35)]); word = 'PUDDING'; wid = dict(P=52, U=54, D=58, I=2, N=54, G=62); gap = 58; tot = sum(wid[c] for c in word)+gap*6; pos = []; q = -tot/2
for c in word: pos.append(q+wid[c]/2); q += wid[c]+gap
ang = [math.degrees(v/RM) for v in pos]; sp = ['#ff6f91', '#59b7ff', '#ffd23f', '#7ed957', '#b388ff']; out = ''
for i, (c, a) in enumerate(zip(word, ang)):
    d = ''.join(L[c]); t = math.radians(a); x, y = CX+RM*math.sin(t), CY-RM*math.cos(t)
    pts = SPR[c]
    dots = ''.join(f'<rect x="-6" y="-2.200" width="11" height="4.400" rx="2.200" fill="{sp[(i+j)%5]}" transform="translate({px} {py}) rotate({(i*47+j*71)%180})"/>' for j, (px, py) in enumerate(pts))
    out += (f'<g transform="translate({x:.1f} {y:.1f}) rotate({a})"><g class="l" style="animation-delay:{abs(i-3)*.13:.2f}s" fill="none" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="{d}" stroke="#8d3553" stroke-width="32" opacity=".28" transform="translate(2 7)"/><path d="{d}" stroke="#c4587d" stroke-width="30"/><path d="{d}" stroke="#fff6ea" stroke-width="22"/>'
            f'<path d="{d}" stroke="#f3dccb" stroke-width="7" stroke-dasharray="1 11" transform="translate(4 5)"/><path d="{d}" stroke="#fff" stroke-width="6" transform="translate(-4 -5)"/>{dots}</g></g>')
def cream(x, s):
    b = ''.join(f'<ellipse cx="{x+dx}" cy="{502+dy}" rx="{rx}" ry="{ry}" fill="{f}"/>' for dx, dy, rx, ry, f in [(0, 26, 104, 34, '#eedfe3'), (-46, 10, 50, 38, '#fbf3f3'), (46, 10, 50, 38, '#f6eaec'), (0, -6, 58, 46, '#fffaf8'), (-14, -20, 30, 18, '#fff')])
    return f'<g>{b}</g>'
arm = lambda s: (f'<g class="a{"l" if s < 0 else "r"}" style="transform-origin:{600+s*160}px 474px"><path d="M{600+s*160} 474Q{600+s*205} 462 {600+s*246} 474" stroke="#d9a653" stroke-width="35" stroke-linecap="round" fill="none"/>'
                 f'<path d="M{600+s*160} 474Q{600+s*205} 462 {600+s*246} 474" stroke="#fbdc98" stroke-width="29" stroke-linecap="round" fill="none"/></g>')
defs = '''<linearGradient id="b" x1="0" x2="1"><stop offset="0" stop-color="#f3cf86"/><stop offset=".28" stop-color="#ffe9b4"/><stop offset=".62" stop-color="#fbdc98"/><stop offset="1" stop-color="#dfae5f"/></linearGradient>
<linearGradient id="c" x1="0" x2="1"><stop offset="0" stop-color="#93451f"/><stop offset=".3" stop-color="#c8713a"/><stop offset="1" stop-color="#7c3517"/></linearGradient>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98a4e"/><stop offset="1" stop-color="#ab5828"/></linearGradient>
<linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#efe3e7"/></linearGradient>
<clipPath id="k"><path d="M452 150C470 118 730 118 748 150C760 214 774 276 790 330C796 372 404 372 410 330C426 276 440 214 452 150Z"/></clipPath>'''
css = '''.w{transform-origin:600px 350px;animation:w 2.6s ease-in-out infinite}.e{transform-origin:600px 246px;animation:e 5.2s infinite}
.m{stroke-dasharray:1 1.2;animation:m 9s cubic-bezier(.45,0,.3,1) infinite}.l{animation:l 9s infinite backwards}
.al{animation:al 9s cubic-bezier(.45,0,.3,1) infinite}.ar{animation:ar 9s cubic-bezier(.45,0,.3,1) infinite}
@keyframes w{0%,100%{transform:none}20%{transform:skewX(-2.6deg) scale(1.012,.985)}45%{transform:skewX(2.2deg) scale(.992,1.012)}70%{transform:skewX(-1.1deg) scale(1.005,.995)}}
@keyframes e{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}
@keyframes m{0%,5%{stroke-dashoffset:1.02}22%,93%{stroke-dashoffset:0}100%{stroke-dashoffset:1.02}}
@keyframes l{0%,19%{transform:scale(0) rotate(-30deg)}24%{transform:scale(1.22) rotate(6deg)}27%{transform:scale(.94)}30%,91%{transform:none}95%,100%{transform:scale(0)}}
@keyframes al{0%,5%{transform:rotate(112deg)}22%{transform:rotate(-8deg)}30%,90%{transform:rotate(4deg)}60%{transform:rotate(-5deg)}100%{transform:rotate(112deg)}}
@keyframes ar{0%,5%{transform:rotate(-112deg)}22%{transform:rotate(8deg)}30%,90%{transform:rotate(-4deg)}60%{transform:rotate(5deg)}100%{transform:rotate(-112deg)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}'''
mw = W*7+6
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 660" role="img" aria-label="A wobbling flan sweeps out a rainbow with its arms and the word Pudding pops up in icing letters">
<defs>{defs}<mask id="r" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="660"><g fill="none" stroke="#fff" stroke-width="{mw}"><path class="m" pathLength="1" d="{arc(RM, 1)}"/><path class="m" pathLength="1" d="{arc(RM, -1)}"/></g></mask></defs>
<style>{css}</style>
<rect width="1200" height="660" fill="#f7dfe5"/>
<g mask="url(#r)">{stripes}</g>{cream(CX-RM, -1)}{cream(CX+RM, 1)}{out}
<g transform="translate(0 214)"><ellipse cx="616" cy="394" rx="285" ry="26" fill="#d9a9b6" opacity=".5"/><ellipse cx="600" cy="366" rx="272" ry="40" fill="#e2ccd3"/><ellipse cx="600" cy="358" rx="272" ry="40" fill="url(#p)"/><ellipse cx="600" cy="356" rx="228" ry="28" fill="#eadbe0"/><ellipse cx="604" cy="357" rx="214" ry="23" fill="#a9582b"/><ellipse cx="560" cy="371" rx="96" ry="4" fill="#dd9a63" opacity=".6"/></g>
<g transform="translate(0 214)"><g class="w"><g transform="translate(0 -214)">{arm(-1)}{arm(1)}</g>{inner}</g></g>
</svg>'''
(here/'pudding.svg').write_text(svg); print(len(svg))
