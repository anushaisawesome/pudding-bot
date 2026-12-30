import sys, json, mujoco, numpy as np, robots
from robots import MOTORS, ALL
O = mujoco.mjtObj; rng = np.random.default_rng(1)
def jid(m, n): return mujoco.mj_name2id(m, O.mjOBJ_JOINT, n)
def gname(m, g): return mujoco.mj_id2name(m, O.mjOBJ_GEOM, g) or f'body:{mujoco.mj_id2name(m, O.mjOBJ_BODY, m.geom_bodyid[g])}'
def load(k, **kw):
    b, x = ALL[k](**kw); m = mujoco.MjModel.from_xml_string(x); return b, m, mujoco.MjData(m)
def setq(m, d, q):
    for n, v in q.items():
        if jid(m, n) >= 0: d.qpos[m.jnt_qposadr[jid(m, n)]] = np.radians(v)
ARMJ = ['sh_pitch', 'sh_roll', 'sh_yaw', 'elbow', 'fore_roll', 'wrist_flex', 'wrist_side']
def robot_geoms(m): 
    r = mujoco.mj_name2id(m, O.mjOBJ_BODY, 'robot'); return {g for g in range(m.ngeom) if m.body_rootid[m.geom_bodyid[g]] == r}
def hard_hits(m, d, rg):
    """hard parts of the robot touching each other (floor and props ignored)"""
    out = set()
    for c in d.contact[:d.ncon]:
        if c.dist < 0 and c.geom1 in rg and c.geom2 in rg: out.add(tuple(sorted((gname(m, c.geom1), gname(m, c.geom2)))))
    return out
SKIN = [('chest_s', '_fore_s'), ('hips_s', '_fore_s'), ('bust_s', '_fore_s'), ('chest_s', '_palm_s'), ('hips_s', '_palm_s'), ('bust_s', '_palm_s'), ('chest_s', '_mitt_s'), ('hips_s', '_mitt_s'), ('head_s', '_fore_s'), ('head_s', '_mitt_s'), ('head_s', '_palm_s'), ('head_s', '_upper_s')]
def squash(m, d):
    w = 0
    for a, e in SKIN:
        for q in 'lr':
            i, j = mujoco.mj_name2id(m, O.mjOBJ_GEOM, a), mujoco.mj_name2id(m, O.mjOBJ_GEOM, q+e)
            if i >= 0 and j >= 0: w = max(w, -mujoco.mj_geomDistance(m, d, i, j, .01, None))
    return w
def collisions(k, N=4000):
    b, m, d = load(k); rg = robot_geoms(m); from collections import Counter; C = Counter(); bad = 0; sq = []
    js = [j for j in range(m.njnt) if m.jnt_type[j] != 0 and not any(t in (mujoco.mj_id2name(m, O.mjOBJ_JOINT, j) or '') for t in ('side', 'mcp', 'pip', 'dip', 'thumb', 'grip')) or (mujoco.mj_id2name(m, O.mjOBJ_JOINT, j) or '').endswith('wrist_side')]
    mujoco.mj_resetData(m, d); mujoco.mj_kinematics(m, d); mujoco.mj_comPos(m, d); mujoco.mj_collision(m, d); rest = hard_hits(m, d, rg)
    for i in range(N):
        mujoco.mj_resetData(m, d)
        if 'cup' in [mujoco.mj_id2name(m, O.mjOBJ_BODY, x) for x in range(m.nbody)]: d.qpos[m.jnt_qposadr[jid(m, 'cup')]] = 5
        for j in js: d.qpos[m.jnt_qposadr[j]] = rng.uniform(*m.jnt_range[j])
        mujoco.mj_kinematics(m, d); mujoco.mj_comPos(m, d); mujoco.mj_collision(m, d); h = hard_hits(m, d, rg)
        if h: bad += 1; C.update(h)
        elif i % 4 == 0: sq.append(squash(m, d))
    sq = np.array(sq)*1000
    return dict(rest=sorted(rest), poses=N, hard_clash_pct=round(100*bad/N, 1), top=C.most_common(6), squash_over_30mm_pct=round(100*float((sq > 30).mean()), 1), squash_max_mm=round(float(sq.max()), 0))
def strength(k, sprung=True):
    """gravity torque with each arm straight out, vs one third of stall (safe to hold)"""
    b, m, d = load(k); out = {}; sp = {v: (i, c) for v, i, c in robots.springs(k, m, sprung)}
    for pose, q in {'forward': {'sh_pitch': 90}, 'sideways': {'sh_roll': 90}, 'bent': {'sh_pitch': 45, 'elbow': 60}}.items():
        mujoco.mj_resetData(m, d); setq(m, d, {'r_'+a: v for a, v in q.items()}); mujoco.mj_forward(m, d); d.qvel[:] = 0; mujoco.mj_forward(m, d)
        s = mujoco.mj_name2id(m, O.mjOBJ_SITE, 'r_palm'); J = np.zeros((3, m.nv)); mujoco.mj_jacSite(m, d, J, None, s); worst, pay, hold = None, 9e9, {}
        for a in ARMJ:
            n = 'r_'+a
            if jid(m, n) < 0: continue
            v = m.jnt_dofadr[jid(m, n)]; i, c = sp.get(v, (0, 0)); ts = d.qfrc_bias[v]-c*np.sin(d.qpos[i]); t = abs(ts); lim = MOTORS[b.motor_of[n]][0]/3; hold[a] = round(100*t/lim)
            g = abs(J[2, v])*9.81
            if g > .2: 
                sg = 1 if J[2, v] > 0 else -1; p = (lim-ts*sg)/g
                if p < pay: pay, worst = p, a
        out[pose] = dict(percent_of_safe=hold, payload_kg=round(pay, 2), weakest=worst)
    return out
def tip(k, h=1.1, q=None, **kw):
    """slowly rising sideways push at height h; force where it leans past 6 degrees, in 8 directions"""
    res = {}
    for a in range(0, 360, 45):
        b, m, d = load(k, **kw); r = mujoco.mj_name2id(m, O.mjOBJ_BODY, 'torso')
        for n in range(m.nu):
            j = m.actuator_trnid[n, 0]
            if m.actuator_trntype[n] == 0 and q and mujoco.mj_id2name(m, O.mjOBJ_JOINT, j) in q: d.ctrl[n] = np.radians(q[mujoco.mj_id2name(m, O.mjOBJ_JOINT, j)])
        setq(m, d, q or {}); ra = m.jnt_qposadr[jid(m, 'root')]; sp = robots.springs(k, m); rootb = mujoco.mj_name2id(m, O.mjOBJ_BODY, 'robot'); F = 0
        for i in range(500): robots.spring_force(sp, d); mujoco.mj_step(m, d)
        start = d.qpos[ra:ra+2].copy()
        while F < 150:
            F += .01; u = np.array([np.cos(np.radians(a)), np.sin(np.radians(a)), 0]); d.qfrc_applied[:] = 0; robots.spring_force(sp, d)
            mujoco.mj_applyFT(m, d, u*F, np.zeros(3), np.array([d.xpos[r][0], d.xpos[r][1], h]), rootb, d.qfrc_applied); mujoco.mj_step(m, d)
            if d.xmat[rootb].reshape(3, 3)[2, 2] < np.cos(np.radians(6)): break
            if np.hypot(*(d.qpos[ra:ra+2]-start)) > .15: break
        res[a] = (round(F), 'tips' if d.xmat[rootb].reshape(3, 3)[2, 2] < np.cos(np.radians(6)) else 'slides')
    return res
if __name__ == '__main__':
    out = {}
    for k in sys.argv[1]:
        b, m, d = load(k); mujoco.mj_forward(m, d)
        r = dict(mass=round(float(m.body_subtreemass[mujoco.mj_name2id(m, O.mjOBJ_BODY, 'robot')]), 1), com_height=round(float(d.subtree_com[mujoco.mj_name2id(m, O.mjOBJ_BODY, 'robot')][2]), 2))
        r['collisions'] = collisions(k); r['strength_no_spring'] = strength(k, False); r['strength'] = strength(k); r['tip'] = tip(k, h=1.1 if k != 'C' else 1.0)
        if k == 'B': r['tip_feet_in'] = tip(k, feet_out=False)
        out[k] = r; print(k, json.dumps({a: x for a, x in r.items() if a != 'collisions'}), r['collisions']['hard_clash_pct'], r['collisions']['squash_over_30mm_pct'])
        json.dump(r, open(f'out/validate_{k}.json', 'w'), indent=1)
