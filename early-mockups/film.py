import sys, json, subprocess, mujoco, numpy as np, robots
from PIL import Image, ImageDraw, ImageFont
from validate import load, setq, jid, robot_geoms, hard_hits, squash, O, ARMJ
from robots import MOTORS
k = sys.argv[1]; draw = '--dry' not in sys.argv
b, m, d = load(k); rg = robot_geoms(m); sp = robots.springs(k, m); A = {mujoco.mj_id2name(m, O.mjOBJ_ACTUATOR, i): i for i in range(m.nu)}
def pose(**q):
    """degrees; 'both_x' sets both arms"""
    o = {}
    for n, v in q.items():
        if n.startswith('both_'): o['l_'+n[5:]] = v; o['r_'+n[5:]] = v
        else: o[n] = v
    return {n: np.radians(v) for n, v in o.items() if n in A}
def hand(**ext):
    """finger curl 0..1 per finger, spread in degrees"""
    c = {}
    for f in ('index', 'middle', 'ring', 'little'):
        e = ext.get(f, 0); s = np.radians(ext.get(f+'_s', 0))
        c[f'r_{f}_cA'] = -.002+.0148*e+.006*s; c[f'r_{f}_cB'] = -.002+.0148*e-.006*s; c[f'r_{f}_tip'] = -.002+.0215*e
    t = ext.get('thumb', 0); c.update({'r_thumb_c1': -.002+.0150*t, 'r_thumb_c2': -.002+.0070*t, 'r_thumb_c3': -.002+.0085*t, 'r_thumb_c4': -.002+.0080*t}); return c
rest = pose(both_sh_roll=14, both_elbow=18, both_sh_pitch=2)
if k == 'A':
    up = dict(r_sh_pitch=148, r_elbow=30)
    KF = [(0, rest, 'Idle'), (1, rest, ''), (2, {**rest, **pose(**up, r_sh_roll=14, head_pan=-15)}, 'Waves'), *[(2.4+.35*i, {**rest, **pose(**up, r_sh_roll=(42 if i % 2 == 0 else 12), head_pan=-15, head_tilt=-6)}, '') for i in range(5)], (4.7, rest, ''),
          (5.5, {**rest, **pose(waist_lean=12, head_tilt=12, both_sh_pitch=32, both_elbow=62, both_sh_roll=12)}, 'Leans in to play'), (6.7, {**rest, **pose(waist_lean=12, head_tilt=10, head_pan=18, both_sh_pitch=32, both_elbow=66, both_sh_roll=12)}, ''),
          (7.6, {**rest, **pose(both_sh_pitch=152, both_sh_roll=22, both_elbow=12, head_tilt=-15, waist_lean=-4)}, 'You won'), (8.6, {**rest, **pose(both_sh_pitch=150, both_sh_roll=28, both_elbow=28, head_tilt=-15, waist_lean=-4)}, ''),
          (9.9, {**rest, **pose(both_sh_pitch=78, both_sh_roll=34, both_elbow=18)}, 'Hug'), (11, {**rest, **pose(both_sh_pitch=76, both_sh_roll=16, both_elbow=48, both_sh_yaw=55, waist_lean=6)}, ''), (12.2, {**rest, **pose(both_sh_pitch=76, both_sh_roll=16, both_elbow=48, both_sh_yaw=55, waist_lean=6)}, '')]
elif k == 'C':
    o, r_, s_ = hand(), hand(index=1, middle=1, ring=1, little=1, thumb=1), hand(ring=1, little=1, thumb=1, index_s=-9, middle_s=6); arm = lambda e, p=22: pose(r_sh_roll=16, r_sh_pitch=p, r_elbow=e)
    KF = [(0, {**arm(20, 4), **o}, 'Rest'), (.8, {**arm(20, 4), **o}, '')]; t = .8
    for nm, sh in (('Rock', r_), ('Paper', o), ('Scissors', s_)):
        t += .7; KF.append((t, {**arm(92), **r_}, 'Ready'))
        for i in range(3): KF += [(t+.28, {**arm(66), **r_}, ''), (t+.56, {**arm(94), **r_}, '')]; t += .56
        KF += [(t+.35, {**arm(72, 26), **sh}, nm), (t+1.7, {**arm(72, 26), **sh}, '')]; t += 1.7
    KF += [(t+.8, {**pose(r_sh_pitch=88, r_sh_roll=14, r_elbow=8), **o}, 'Reaches out'), (t+1.8, {**pose(r_sh_pitch=88, r_sh_roll=14, r_elbow=8), **o}, '')]
else:
    js = ['r_'+a for a in ARMJ]; ja = [m.jnt_qposadr[jid(m, j)] for j in js]; va = [m.jnt_dofadr[jid(m, j)] for j in js]; lo, hi = m.jnt_range[[jid(m, j) for j in js]].T
    site = mujoco.mj_name2id(m, O.mjOBJ_SITE, 'r_palm'); dd = mujoco.MjData(m)
    def ik(p, down, seed):
        """arm pose with the palm at p, pointing forward and `down` degrees, fingers closing level"""
        z = -np.array([np.cos(np.radians(down)), 0, -np.sin(np.radians(down))]); y = np.array([0, 1., 0]); best = None
        for t in range(30):
            q = np.clip(np.radians(seed)+(np.random.default_rng(t).normal(0, .35, 7) if t else 0), lo, hi)
            for _ in range(250):
                dd.qpos[:] = m.qpos0; dd.qpos[ja] = q; mujoco.mj_kinematics(m, dd); mujoco.mj_comPos(m, dd); R = dd.site_xmat[site].reshape(3, 3); J = np.zeros((6, m.nv)); mujoco.mj_jacSite(m, dd, J[:3], J[3:], site)
                e = np.r_[p-dd.site_xpos[site], .25*(np.cross(R[:, 2], z)+np.cross(R[:, 1], y*np.sign(R[1, 1] or 1)))]; J[3:] *= .25; J_ = J[:, va]; q = np.clip(q+.5*J_.T@np.linalg.solve(J_@J_.T+1e-4*np.eye(6), e), lo, hi)
            if best is None or np.linalg.norm(e) < best[0]: best = (np.linalg.norm(e), q.copy())
            if best[0] < .003: break
        print('ik', p, 'error mm', round(best[0]*1000, 1), 'deg', np.degrees(best[1]).round()); return dict(zip(js, best[1]))
    cup = np.array([.365, -.18, .82]); dn = 25; back = np.array([np.cos(np.radians(dn)), 0, -np.sin(np.radians(dn))]); seed = [35, 5, 0, 40, 0, 0, 0]
    g = {**rest}; tuck = {**rest, **pose(r_sh_pitch=-20, r_sh_roll=16, r_elbow=112, l_sh_pitch=5)}
    pre = {**g, **ik(cup-back*.10, dn, seed)}; at = {**g, **ik(cup+back*.012, dn, np.degrees([pre[j] for j in js]))}; upc = {**g, **ik(cup+[-.03, 0, .13], 12, np.degrees([at[j] for j in js]))}
    op, cl = {'r_grip': .042, 'l_grip': .01}, {'r_grip': .012, 'l_grip': .01}
    KF = [(0, {**rest, **op}, 'Arm hangs clear of the table'), (.8, {**rest, **op}, ''), (1.9, {**tuck, **op}, 'Folds up past the table edge'), (3.3, {**pre, **op, **pose(head_tilt=20, head_pan=-14)}, 'Reaches'), (4.3, {**at, **op, **pose(head_tilt=20, head_pan=-14)}, ''), (4.9, {**at, **cl, **pose(head_tilt=20, head_pan=-14)}, 'Closes on the cup'), (5.2, {**at, **cl}, ''), (6.6, {**upc, **cl}, 'Lifts 120 g'), (8.0, {**upc, **cl}, ''), (9.4, {**at, **cl}, 'Puts it back'), (9.8, {**at, **op}, ''), (10.8, {**pre, **op}, ''), (12, {**tuck, **op}, '')]
SLOW = {'A': 1.6, 'B': 1, 'C': 1.25}[k]; KF = [(a*SLOW, q_, l_) for a, q_, l_ in KF]; T = KF[-1][0]+.4; ts = np.array([f[0] for f in KF]); names = sorted({n for f in KF for n in f[1]}); tab = np.array([[f[1].get(n, 0) for n in names] for f in KF]); lab = [f[2] for f in KF]
def target(t):
    i = int(np.clip(np.searchsorted(ts, t, side='right')-1, 0, len(ts)-2)); u = np.clip((t-ts[i])/(ts[i+1]-ts[i]), 0, 1); u = u*u*(3-2*u); return tab[i]+(tab[i+1]-tab[i])*u
def label(t):
    i = int(np.searchsorted(ts, t+.45, side='right')-1); 
    while i > 0 and not lab[i]: i -= 1
    return lab[i]
for n, v in zip(names, target(0)):
    d.ctrl[A[n]] = v
    if m.actuator_trntype[A[n]] == 0: d.qpos[m.jnt_qposadr[m.actuator_trnid[A[n], 0]]] = v
W, H = 640, 800
if draw:
    r = mujoco.Renderer(m, H, W); f1, f2 = (ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', z) for z in (27, 19))
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W*2}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'out/{k}.mp4'], stdin=subprocess.PIPE)
    cam = mujoco.MjvCamera(); cam.lookat[:] = {'A': [.04, 0, .76], 'B': [.12, 0, .76], 'C': [.17, -.10, .97]}[k]; cam.distance = {'A': 3.35, 'B': 3.45, 'C': 1.85}[k]; cam.elevation = -9
    skin, bones = mujoco.MjvOption(), mujoco.MjvOption(); skin.geomgroup[:] = [1, 1, 0, 0, 0, 0]; bones.geomgroup[:] = [1, 1, 0, 1, 0, 0]
    solid = m.geom_rgba.copy(); ghost = solid.copy()
    for i in range(m.ngeom):
        if m.geom_type[i] == mujoco.mjtGeom.mjGEOM_MESH: ghost[i, 3] = .16
stats = dict(hard=set(), squash=0, peak={}, watts=[], tilt=0); marks = {}; root = mujoco.mj_name2id(m, O.mjOBJ_BODY, 'robot'); cupz = []; stills = {}; fr = 0
stall = {i: MOTORS[b.motor_of[n]] for n, i in A.items()}
for step in range(int(T/m.opt.timestep)):
    t = d.time
    for n, v in zip(names, target(t)): d.ctrl[A[n]] = v
    robots.spring_force(sp, d); mujoco.mj_step(m, d)
    stats['hard'] |= hard_hits(m, d, rg)
    for c in d.contact[:d.ncon]:
        n_ = {mujoco.mj_id2name(m, O.mjOBJ_GEOM, x) for x in (c.geom1, c.geom2)}
        if c.dist < 0 and n_ & {'table_g'} and 'cup_g' not in n_: stats['hard'].add(tuple(sorted(map(str, n_))))
    if step % 10 == 0:
        load_ = np.array([abs(d.actuator_force[i])/max(abs(m.actuator_forcerange[i])) for i in range(m.nu)]); stats['watts'].append(sum(l*stall[i][1]*12 for i, l in enumerate(load_)))
        if t > .5:
            for n, i in A.items(): stats['peak'][n] = max(stats['peak'].get(n, 0), round(100*float(load_[i])))
        stats['squash'] = max(stats['squash'], squash(m, d)); stats['tilt'] = max(stats['tilt'], np.degrees(np.arccos(min(1, d.xmat[root].reshape(3, 3)[2, 2]))))
        if k == 'B': cupz.append((round(t, 2), float(d.body('cup').xpos[2])))
    if t*30 >= fr and draw:
        fr += 1; cam.azimuth = {'A': 146, 'B': 118, 'C': 122}[k]+10*np.sin(2*np.pi*t/T); ims = []
        for opt, col in ((skin, solid), (bones, ghost)): m.geom_rgba[:] = col; r.update_scene(d, cam, opt); ims.append(r.render().copy())
        m.geom_rgba[:] = solid; im = Image.fromarray(np.hstack(ims)); dr = ImageDraw.Draw(im); dr.text((34, 30), label(t), font=f1, fill=(50, 50, 60)); dr.text((W+34, 34), 'Same moment, frame inside', font=f2, fill=(90, 90, 100)); ff.stdin.write(im.tobytes()); stills[round(t, 1)] = im
if draw:
    ff.stdin.close(); ff.wait()
    pick = {'A': (5.0, 10.6, 13.6, 19.5), 'B': (1.9, 4.3, 7.8, 12), 'C': [f[0]-.1 for f in KF if f[2] == '' and f[0] > 3][0:0] or [ts[i+1]-.1 for i in range(len(KF)) if lab[i] in ('Rock', 'Paper', 'Scissors', 'Reaches out')]}[k]
    ks = np.array(list(stills)); S = [stills[ks[abs(ks-p).argmin()]] for p in pick]; o = Image.new('RGB', (W*4, H*2))
    for i, im in enumerate(S): o.paste(im.crop((0, 0, W, H)), (i*W, 0)); o.paste(im.crop((W, 0, 2*W, H)), (i*W, H))
    o.resize((1600, 1000), Image.LANCZOS).save(f'out/film_{k}.png')
w = np.array(stats['watts']); res = dict(hard_clashes=sorted(stats['hard']), squash_mm=round(stats['squash']*1000), peak_pct_of_stall={n: v for n, v in stats['peak'].items() if v > 33}, motor_watts_avg=round(float(w.mean())), motor_watts_peak=round(float(w.max())), tilt_deg=round(float(stats['tilt']), 2))
if cupz: res['cup_rise_mm'] = round(1000*(max(z for _, z in cupz)-.806)); res['cup_end_mm'] = round(1000*(cupz[-1][1]-.806))
print(k, json.dumps(res)); json.dump(res, open(f'out/film_{k}.json', 'w'), indent=1)
