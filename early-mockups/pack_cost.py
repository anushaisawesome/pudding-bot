"""Rough packing check (greedy, 1 cm grid) and parts bill. Box sizes are the hard parts plus squashed padding: estimates."""
import itertools, numpy as np
BAG = (52, 37, 20)
def pack(items, bag=BAG, tries=400):
    rng = np.random.default_rng(0); best = None
    for t in range(tries):
        g = np.zeros(bag, bool); left = []
        order = sorted(items, key=lambda i: -np.prod(i[1])*(1 if t == 0 else rng.uniform(.5, 1.5)))
        for n, s in order:
            done = False; O_ = list(set(itertools.permutations(s))); rng.shuffle(O_)
            for o in O_:
                if any(o[i] > bag[i] for i in range(3)): continue
                P = np.pad(g.astype(int).cumsum(0).cumsum(1).cumsum(2), ((1, 0),)*3); a, b, c = o
                S = P[a:, b:, c:]-P[:-a, b:, c:]-P[a:, :-b, c:]-P[a:, b:, :-c]+P[:-a, :-b, c:]+P[:-a, b:, :-c]+P[a:, :-b, :-c]-P[:-a, :-b, :-c]
                z = np.argwhere(S == 0)
                if len(z): x, y, w = z[np.lexsort((z[:, 0], z[:, 1], z[:, 2]))[0]]; g[x:x+a, y:y+b, w:w+c] = True; done = True; break
            if not done: left.append(n)
        r = (len(left), left, round(100*g.mean()))
        if best is None or r[0] < best[0]: best = r
        if not best[0]: break
    return best
arm7, head = (34, 13, 11), (20, 18, 13)
ITEMS = {'A': [('arm', (30, 12, 9))]*2+[('head', head), ('pole 1', (36, 4, 4)), ('pole 2', (36, 4, 4)), ('spine', (50, 4, 4)), ('yoke', (24, 4, 4)), ('motors and fan', (21, 16, 10)), ('fabric body', (34, 24, 7)), ('tray', (23, 11, 3))],
 'B': [('arm', arm7)]*2+[('head', head), ('chest', (24, 20, 11)), ('yoke', (26, 6, 4)), ('pole 1', (37, 5, 5)), ('pole 2', (37, 5, 5)), ('padding', (34, 24, 6)), ('fold-out feet', (24, 12, 6))],
 'C': [('arm', arm7), ('hand', (20, 11, 6)), ('bust', (24, 12, 10)), ('bust skin', (28, 24, 5)), ('pole 1', (43, 4, 4)), ('pole 2', (43, 4, 4)), ('electronics', (18, 12, 6))]}
BASE = {'A': ('weighted base', (37, 37, 3)), 'B': ('wheeled base', (45, 34, 13)), 'C': ('weighted base', (37, 37, 3))}
P = {'STS3215': 19.2, 'STS3250': 35, 'SCS0009': 10, 'SM8512BL': 160}  # GBP. 3215 = UK shop listing. Others = converted retail, before shipping and VAT
BOM = {'A': ({'STS3250': 5, 'STS3215': 6}, {'driver boards, wires': 30, 'power supply': 20, 'fan and fabric': 35, 'pole and base weight': 30, 'filament': 25, 'cable, springs, bearings': 25, 'screws': 12, 'small computer, mic, speaker': 60}),
 'B': ({'STS3250': 5, 'STS3215': 14}, {'driver boards, wires': 45, 'battery and charger': 90, 'drive motors, wheels, driver': 60, 'fabric and foam': 35, 'column and frame': 60, 'filament': 45, 'springs, bearings, screws': 45, 'small computer': 60, 'cameras': 40}),
 'C': ({'STS3250': 3, 'STS3215': 4, 'SCS0009': 16}, {'driver boards, wires': 35, 'power supplies': 30, 'pole and base weight': 25, 'filament': 20, 'cable, springs, bearings': 35, 'fabric and foam': 15, 'screws': 12})}
for k in 'ABC':
    n, left, full = pack(ITEMS[k]); n2, left2, full2 = pack(ITEMS[k]+[BASE[k]]); mot = sum(P[a]*c for a, c in BOM[k][0].items()); oth = sum(BOM[k][1].values())
    print(k, f'without base: {"FITS" if not n else "left out "+str(left)} {full}% | with base: {"FITS" if not n2 else "left out "+str(left2)} {full2}% | motors GBP {mot:.0f} ({sum(BOM[k][0].values())}) + other {oth} = {mot+oth:.0f}')
