"""Three roommate-robot mock-ups as MuJoCo models. x = forward, y = robot's left, z = up. Metres, kg, Nm.
Two layers per body: a hidden hard 'core' (collision bit 1) and the visible soft 'shell' (bit 2).
Masses and motor figures are planning estimates (see MOTORS), not measurements."""
import numpy as np

KGCM = 0.0980665
# name: (stall torque Nm, stall current A at 12 V, mass kg). Torques from listings/BOMs; currents and masses are ASSUMED.
MOTORS = {'STS3215': (30*KGCM, 2.7, .055), 'STS3250': (50*KGCM, 4.0, .075), 'SM8512': (85*KGCM, 7.9, .215),
          'SCS0009': (2.3*KGCM, .5, .013), 'WAIST': (50*KGCM, 4.0, .075)}
SHOULDER = 'STS3250'   # was SM8512 as in HopeJR (about $212 each); springs make the cheap one enough
WHITE, PINK, DARK, GREY, AQUA = '.93 .92 .90 1', '.95 .70 .77 1', '.07 .07 .09 1', '.35 .36 .40 1', '.55 .82 .85 1'

class Build:
    def __init__(s): s.mesh, s.act, s.ten, s.excl, s.motor_of = [], [], [], [], {}
    def loft(s, name, rings, n=40, m=36, p=2.3):
        """Closed soft shape through rings (z, rx, ry, cx). p>2 makes the outline slightly squarer, like stuffed fabric."""
        r = np.array(rings, float); t = np.linspace(0, 1, len(r)); tt = np.linspace(0, 1, m)
        d = np.gradient(r, t, axis=0); out = np.empty((m, 4))
        for k, u in enumerate(tt):
            i = min(np.searchsorted(t, u, side='right')-1, len(r)-2); h = t[i+1]-t[i]; q = (u-t[i])/h
            out[k] = (2*q**3-3*q**2+1)*r[i]+(q**3-2*q**2+q)*h*d[i]+(3*q**2-2*q**3)*r[i+1]+(q**3-q**2)*h*d[i+1]
        out[:, 1:3] = np.maximum(out[:, 1:3], .002)
        a = np.linspace(0, 2*np.pi, n, endpoint=False); c, si = np.cos(a), np.sin(a); f = lambda v: np.sign(v)*abs(v)**(2/p)
        V = [[z_[3]+z_[1]*f(c[j]), z_[2]*f(si[j]), z_[0]] for z_ in out for j in range(n)]
        V += [[out[0, 3], 0, out[0, 0]], [out[-1, 3], 0, out[-1, 0]]]; F = []
        up = out[-1, 0] > out[0, 0]
        for k in range(m-1):
            for j in range(n):
                A, B, C, D = k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j; F += [[A, B, C], [A, C, D]]
        for j in range(n): F += [[m*n, (j+1) % n, j], [m*n+1, (m-1)*n+j, (m-1)*n+(j+1) % n]]
        if not up: F = [x[::-1] for x in F]
        s.mesh.append(f'<mesh name="{name}" inertia="shell" vertex="{" ".join(f"{x:.4f}" for v in V for x in v)}" face="{" ".join(str(x) for v in F for x in v)}"/>')
        return name
    def shell(s, name, rings, rgba=WHITE, mass=.05, pos='0 0 0', **k):
        s.loft(name, rings, **k); return f'<geom class="shell" type="mesh" mesh="{name}" name="{name}" rgba="{rgba}" mass="{mass}" pos="{pos}"/>'
    def joint(s, name, axis, lo, hi, motor, kp=60, damp=1.2):
        st = MOTORS[motor][0]; s.motor_of[name] = motor
        s.act.append(f'<position name="{name}" joint="{name}" kp="{st/.10:.1f}" dampratio="1" ctrlrange="{np.radians(lo):.4f} {np.radians(hi):.4f}" forcerange="{-st:.3f} {st:.3f}"/>')
        return f'<joint name="{name}" axis="{axis}" range="{lo} {hi}" damping="{damp}" armature=".01"/>'

def core(kind, size, mass, name, pos='0 0 0', ft=None, extra=''):
    p = f'fromto="{ft}"' if ft else f'pos="{pos}"'
    return f'<geom class="core" type="{kind}" size="{size}" {p} mass="{mass}" name="{name}" {extra}/>'
def orb(size, pos, rgba, mass=.005): return f'<geom class="look" type="ellipsoid" size="{size}" pos="{pos}" rgba="{rgba}" mass="{mass}"/>'

def head(b, z):
    face = ''.join(orb('.007 .0135 .0185', f'.108 {y} .090', DARK) + orb('.004 .004 .005', f'.1155 {y-.004} .097', '1 1 1 1') for y in (.052, -.052))
    face += ''.join(orb('.005 .016 .009', f'.0965 {y} .058', PINK) for y in (.085, -.085)) + orb('.004 .010 .0035', '.1135 0 .066', DARK)
    sh = b.shell('head_s', [(-.015, .055, .065, 0), (.012, .088, .112, .002), (.07, .112, .142, .004), (.13, .102, .130, .002), (.175, .066, .085, 0), (.195, .022, .028, 0), (.198, .003, .003, 0)], mass=.12, p=2.1)
    return f'''<body name="neck" pos="0 0 {z}">{b.joint('head_pan', '0 0 1', -80, 80, 'STS3215', damp=.3)}{core('cylinder', '.02 .02', .07, 'neck_c')}
      <body name="head" pos="0 0 .02">{b.joint('head_tilt', '0 1 0', -20, 25, 'STS3215', damp=.3)}{core('box', '.035 .045 .045', .22, 'head_c', '0 0 .085')}{sh}{face}</body></body>'''

def arm(b, side, pos, L1, L2, r, motors, end, hand_mass=0, rolls=True, wrist=True, shape=1.0):
    """Shoulder pitch, roll (sideways), yaw; elbow; forearm roll; wrist 2. side: 'l' or 'r'."""
    s = 1 if side == 'l' else -1; q = side; m = motors; R = r
    up = b.shell(q+'_upper_s', [(.064, .003, .003, 0), (.056, R*.62, R*.60, 0), (.020, R*1.16, R*1.12, 0), (-.05, R*1.24, R*1.18, 0), (-L1*.55, R*1.08, R*1.04, 0), (-L1+.01, R*.98, R*.95, 0), (-L1-.028, R*.62, R*.6, 0), (-L1-.036, .004, .004, 0)], mass=.05, p=2.0)
    fo = b.shell(q+'_fore_s', [(.046, .004, .004, 0), (.036, R*.6, R*.6, 0), (-.01, R*1.0, R*.97, 0), (-L2*.42, R*1.02*shape, R*.99*shape, 0), (-L2+.03, R*.82, R*.76, 0), (-L2-.004, R*.62, R*.56, 0), (-L2-.010, .004, .004, 0)], mass=.05, p=2.0)
    wj = ''
    if wrist: wj = b.joint(q+'_wrist_flex', f'{-s} 0 0', -60, 60, m[5], 14, .3) + b.joint(q+'_wrist_side', '0 -1 0', -25, 25, m[6], 14, .3)
    mm = lambda i: MOTORS[m[i]][2]
    return f'''<body name="{q}_sh1" pos="{pos}">{b.joint(q+'_sh_pitch', '0 -1 0', -45, 165, m[0], 90, .5)}<geom type="sphere" size=".012" mass="{mm(1)+.05}" class="ghost"/>
     <body name="{q}_sh2">{b.joint(q+'_sh_roll', f'{s} 0 0', 0, 110, m[1], 90, .5)}<geom type="sphere" size=".012" mass="{mm(2)+.04}" class="ghost"/>
      <body name="{q}_upper">{b.joint(q+'_sh_yaw', f'0 0 {-s}', -70, 80, m[2], 60, .5)}{core('capsule', '.022', .11+mm(3), q+'_upper_c', ft=f'0 0 -.055 0 0 {-L1+.03}')}{up}
       <body name="{q}_fore" pos="0 0 {-L1}">{b.joint(q+'_elbow', '0 -1 0', 0, 135, m[3], 60, .5)}{core('capsule', '.020', .09+(mm(4) if rolls else 0)+(mm(5)+mm(6) if wrist else 0), q+'_fore_c', ft=f'0 0 -.035 0 0 {-L2+.03}')}{fo}
        <body name="{q}_wrist" pos="0 0 {-L2}">{b.joint(q+'_fore_roll', f'0 0 {-s}', -85, 85, m[4], 20, .3) if rolls else ''}<geom type="sphere" size=".008" mass=".01" class="ghost"/>
         <body name="{q}_hand">{wj}{end}<site name="{q}_palm" pos="0 0 -.075"/></body></body></body></body></body></body>'''

def mitten(b, q):
    s = 1 if q == 'l' else -1
    return (core('box', '.018 .012 .035', .05, q+'_hand_c', '0 0 -.05') + b.shell(q+'_mitt_s', [(.012, .02, .018, 0), (-.01, .034, .026, 0), (-.055, .046, .030, .002), (-.105, .040, .026, .002), (-.135, .016, .012, .002), (-.14, .003, .003, .002)], PINK, .03)
            + b.shell(q+'_mthumb_s', [(-.02, .010, .010, .030), (-.045, .017, .015, .048), (-.075, .016, .014, .060), (-.092, .004, .004, .062)], PINK, .01))

def gripper(b, q):
    """Two padded parallel fingers; one motor, second finger mirrors it."""
    st = MOTORS['STS3215'][0]; b.motor_of[q+'_grip'] = 'STS3215'
    b.act.append(f'<position name="{q}_grip" joint="{q}_grip" kp="900" kv="25" ctrlrange="0 .042" forcerange="-28 28"/>')
    b.ten.append(('eq', f'<joint joint1="{q}_grip2" joint2="{q}_grip" polycoef="0 1 0 0 0" solref=".004 1"/>'))
    f = lambda n, y, ax: f'''<body name="{q}_{n}" pos="0 0 -.06"><joint name="{q}_{n}" type="slide" axis="0 {ax} 0" range="0 .042" damping="6" armature=".05"/>
      <geom class="pad" type="box" size=".014 .007 .036" pos="0 {y} -.036" mass=".025" rgba="{PINK}" name="{q}_{n}_c"/></body>'''
    return (core('box', '.022 .045 .018', .06+MOTORS['STS3215'][2], q+'_hand_c', '0 0 -.035') + b.shell(q+'_palm_s', [(.012, .02, .02, 0), (-.01, .036, .040, 0), (-.035, .036, .058, 0), (-.056, .028, .054, 0), (-.060, .003, .003, 0)], WHITE, .03)
            + f('grip', .008, 1) + f('grip2', -.008, -1))

def cable_hand(b, q):
    """HopeJR-style layout: per finger, two side cables (together = curl the knuckle, difference = spread) and one fingertip cable. Springs open it."""
    s = 1 if q == 'l' else -1; out = core('box', '.012 .034 .034', .09, q+'_hand_c', '0 0 -.052')
    # palm faces the body side: thickness along y, width along x (thumb side forward)
    out = core('box', '.034 .011 .036', .09, q+'_hand_c', '0 0 -.052') + b.shell(q+'_palm_s', [(.014, .02, .017, 0), (-.008, .030, .021, 0), (-.045, .043, .023, 0), (-.084, .041, .018, 0), (-.096, .034, .012, 0), (-.099, .003, .003, 0)], WHITE, .03)
    st = MOTORS['SCS0009'][0]; pull = st/.009  # N on a 9 mm spool
    def cable(name, terms, lo=-.045):
        b.motor_of[name] = 'SCS0009'
        b.ten.append(('t', f'<fixed name="{name}">' + ''.join(f'<joint joint="{j}" coef="{c}"/>' for j, c in terms) + '</fixed>'))
        b.act.append(f'<position name="{name}" tendon="{name}" kp="1500" kv="12" ctrlrange="-.002 .030" forcerange="0 {pull:.1f}"/>')
    for i, (n, x, L) in enumerate([('index', .030, 1.0), ('middle', .010, 1.08), ('ring', -.010, 1.0), ('little', -.029, .82)]):
        a, c, e = .040*L, .025*L, .020*L; j = f'{q}_{n}'; rad = .0085 if n != 'little' else .0078
        g = lambda ln, nm, r_: f'<geom class="fing" type="capsule" size="{r_}" fromto="0 0 -.004 0 0 {-ln+.003}" mass=".008" name="{nm}" rgba="{WHITE}"/>'
        ax = f'{-s} 0 0'
        out += f'''<body name="{j}_1" pos="{x} 0 -.092"><joint name="{j}_side" axis="0 1 0" range="-14 14" stiffness=".06" damping=".004" armature=".0002"/><joint name="{j}_mcp" axis="{ax}" range="-5 88" stiffness=".05" springref="-12" damping=".006" armature=".0002"/>{g(a, j+'_g1', rad)}
          <body name="{j}_2" pos="0 0 {-a}"><joint name="{j}_pip" axis="{ax}" range="0 98" stiffness=".03" springref="-15" damping=".004" armature=".0002"/>{g(c, j+'_g2', rad*.95)}
           <body name="{j}_3" pos="0 0 {-c}"><joint name="{j}_dip" axis="{ax}" range="0 65" stiffness=".03" springref="-15" damping=".003" armature=".0002"/>{g(e, j+'_g3', rad*.9)}<geom class="look" type="ellipsoid" size=".006 .0022 .007" pos="0 {s*rad*.78} {-e+.002}" rgba="{PINK}" mass=".0005"/></body></body></body>'''
        cable(j+'_cA', [(j+'_mcp', .009), (j+'_side', .006)]); cable(j+'_cB', [(j+'_mcp', .009), (j+'_side', -.006)]); cable(j+'_tip', [(j+'_pip', .008), (j+'_dip', .006)])
    j = f'{q}_thumb'
    g = lambda ln, nm, r_: f'<geom class="fing" type="capsule" size="{r_}" fromto="0 0 -.003 0 0 {-ln+.003}" mass=".009" name="{nm}" rgba="{WHITE}"/>'
    # thumb starts at the front edge of the palm, points forward-down; 'swing' carries it across the palm
    out += f'''<body name="{j}_0" pos=".034 {-s*.004} -.030" euler="0 -38 0"><joint name="{j}_swing" axis="0 0 {-s}" range="-10 95" stiffness=".03" springref="-10" damping=".005" armature=".0002"/><joint name="{j}_flex" axis="{-s} 0 0" range="-5 60" stiffness=".04" springref="-12" damping=".005" armature=".0002"/>{g(.032, j+'_g1', .0105)}
        <body name="{j}_2" pos="0 0 -.032"><joint name="{j}_mcp" axis="{-s} 0 0" range="0 60" stiffness=".03" springref="-12" damping=".004" armature=".0002"/>{g(.024, j+'_g2', .0095)}
        <body name="{j}_3" pos="0 0 -.024"><joint name="{j}_ip" axis="{-s} 0 0" range="0 70" stiffness=".03" springref="-12" damping=".003" armature=".0002"/>{g(.019, j+'_g3', .009)}</body></body></body>'''
    for n, jn, c in [('_c1', '_swing', .009), ('_c2', '_flex', .009), ('_c3', '_mcp', .008), ('_c4', '_ip', .008)]: cable(j+n, [(j+jn, c)])
    return out

def wrap(b, body, title, extra_world='', free=True):
    ten = ''.join(x for k, x in b.ten if k == 't'); eq = ''.join(x for k, x in b.ten if k == 'eq')
    return f'''<mujoco model="{title}"><compiler angle="degree" autolimits="true"/><option timestep=".002" integrator="implicitfast" cone="elliptic" impratio="5"/>
 <visual><global offwidth="1600" offheight="1200" fovy="32"/><quality shadowsize="8192" offsamples="8"/><headlight ambient=".42 .42 .44" diffuse=".18 .18 .18" specular="0 0 0"/><map shadowclip="1.2" znear=".02"/></visual>
 <default><default class="shell"><geom contype="0" conaffinity="0" group="1"/></default><default class="core"><geom contype="1" conaffinity="1" group="3" rgba="{AQUA}" friction=".9"/></default>
  <default class="pad"><geom contype="1" conaffinity="1" group="1" friction="1.3 .02 .001" condim="4"/></default><default class="fing"><geom contype="1" conaffinity="1" group="1" friction="1"/></default>
  <default class="look"><geom contype="0" conaffinity="0" group="1"/></default><default class="ghost"><geom contype="0" conaffinity="0" group="4"/></default></default>
 <asset><texture name="sky" type="skybox" builtin="gradient" rgb1=".93 .94 .96" rgb2=".86 .88 .92" width="64" height="384"/><material name="floor" rgba=".88 .89 .92 1" reflectance=".04"/>{''.join(b.mesh)}</asset>
 <worldbody><light pos="1.6 1.8 3.4" dir="-.42 -.45 -.85" directional="true" diffuse=".52 .50 .48" castshadow="true"/><light pos="1.5 -2 2" dir="-.5 .7 -.5" directional="true" diffuse=".16 .17 .20" castshadow="false"/>
  <geom name="floor" type="plane" size="6 6 .1" material="floor" contype="3" conaffinity="3" friction=".8"/>{extra_world}
  <body name="robot" pos="0 0 0">{'<freejoint name="root"/>' if free else ''}{body}</body></worldbody>
 <contact>{''.join(b.excl)}</contact><tendon>{ten}</tendon><equality>{eq}</equality><actuator>{''.join(b.act)}</actuator></mujoco>'''

def feet(b, x, y, rx, ry, h, legtop, lr, rgba=PINK):
    out = ''
    for q, s in (('l', 1), ('r', -1)):
        out += b.shell(f'{q}_foot_s', [(.002, rx*.86, ry*.86, x), (.014, rx, ry, x), (h*.5, rx*.96, ry*.95, x), (h*.88, rx*.66, ry*.7, x-rx*.16), (h, .003, .003, x-rx*.2)], rgba, .08, pos=f'0 {s*y} 0', p=2.1)
        out += b.shell(f'{q}_leg_s', [(h*.45, lr*.9, lr*.86, 0), (h*.8, lr*1.02, lr*.98, 0), (legtop*.6, lr*1.06, lr*1.02, 0), (legtop, lr*1.1, lr*.95, 0), (legtop+.02, .004, .004, 0)], WHITE, .05, pos=f'0 {s*y} 0', p=2.05)
    return out

BELLY = lambda x, z, r=.03: f'<geom class="look" type="ellipsoid" size=".003 {r} {r*.8}" pos="{x} 0 {z}" rgba="{PINK}" mass=".001"/>'

def robot_a():
    """A. Gaming friend: fan-filled fabric over one clamp pole. Stays put. 4-joint soft arms pulled by cables, motors in the hips."""
    b = Build(); m = ['STS3250', 'STS3250', 'STS3215', 'STS3215', 'STS3215', 'STS3215', 'STS3215']; save = dict(MOTORS)
    for k in ('STS3215', 'STS3250'): MOTORS[k] = (save[k][0], save[k][1], .008)   # motor mass counted in hips_c instead
    arms = ''.join(arm(b, q, f'0 {s*.172} .455', .225, .20, .052, m, mitten(b, q), rolls=False, wrist=False) for q, s in (('l', 1), ('r', -1)))
    MOTORS.update(save); hd = head(b, .565)
    base = core('cylinder', '.18 .012', 3.6, 'base_c', '0 0 .013') + core('box', '.075 .10 .045', 1.9, 'hips_c', '0 0 .30') + feet(b, .045, .098, .135, .088, .10, .24, .078) \
        + core('capsule', '.014', .5, 'pole_c', ft='0 0 .03 0 0 .70') \
        + b.shell('hips_s', [(.165, .06, .09, 0), (.185, .125, .160, 0), (.27, .188, .222, .006), (.40, .205, .236, .012), (.54, .182, .212, .010), (.68, .150, .180, .004), (.765, .110, .135, 0), (.775, .004, .004, 0)], WHITE, .25, p=2.1)
    torso = f'''<body name="torso" pos="0 0 .72">{b.joint('waist_lean', '0 1 0', -6, 22, 'WAIST', damp=1.5)}{core('capsule', '.014', .25, 'spine_c', ft='0 0 .02 0 0 .52')}{core('box', '.018 .115 .018', .15, 'yoke_c', '0 0 .455')}
      {b.shell('chest_s', [(-.06, .10, .13, 0), (-.035, .140, .170, .003), (.06, .148, .178, .006), (.22, .138, .168, .005), (.38, .118, .158, .002), (.475, .090, .130, 0), (.545, .058, .078, 0), (.575, .040, .050, 0), (.580, .003, .003, 0)], WHITE, .2, p=2.1)}{hd}{arms}</body>'''
    tray = f'<geom class="look" contype="1" conaffinity="1" name="tray" type="box" size=".05 .11 .006" pos=".315 0 .705" rgba="{GREY}" mass=".15"/><geom class="look" type="capsule" size=".008" fromto=".17 0 .62 .30 0 .70" rgba="{GREY}" mass=".08"/>' \
        + ''.join(orb('.030 .036 .018', f'.315 {y} .727', DARK, .06) for y in (.055, -.055)) + '<geom class="look" contype="1" conaffinity="1" name="gamepad" type="box" size=".028 .085 .016" pos=".316 0 .728" rgba=".07 .07 .09 0" mass=".001"/>' + orb('.026 .05 .015', '.318 0 .729', DARK, .05) + ''.join(f'<geom class="look" type="cylinder" size=".009 .008" pos=".315 {y} .749" rgba="{c}" mass=".004"/>' for y, c in ((.045, PINK), (-.045, AQUA)))
    return b, wrap(b, base+tray+torso, 'A gaming friend')

def robot_b(feet_out=True, payload=True):
    """B. Chore helper: padded hard frame, 7-joint arms with a motor at each joint, grippers, wheels between the feet, hand-clamped column."""
    b = Build(); m = [SHOULDER, 'STS3250', 'STS3215', 'STS3250', 'STS3215', 'STS3215', 'STS3215']; hd = head(b, .400)
    arms = ''.join(arm(b, q, f'0 {s*.186} .295', .255, .225, .050, m, gripper(b, q)) for q, s in (('l', 1), ('r', -1)))
    k = .33 if feet_out else .235; ky = .27 if feet_out else .185
    base = core('box', '.215 .150 .030', 4.2, 'base_c', '0 0 .085') + core('box', '.10 .08 .025', 2.5, 'batt_c', '0 0 .142') \
        + ''.join(f'<geom type="cylinder" class="core" size=".0625 .014" pos="0 {y} .0625" euler="90 0 0" mass=".35" name="wheel{i}" rgba="{DARK}"/>' for i, y in enumerate((.168, -.168))) \
        + ''.join(f'<geom type="capsule" class="core" size=".012" fromto="{sx*.16} {sy*.12} .060 {sx*k} {sy*ky} .036" mass=".12" name="leg{sx}{sy}" group="1" rgba="{GREY}"/><geom type="ellipsoid" class="core" size=".045 .038 .022" pos="{sx*k} {sy*ky} .0225" mass=".08" name="toe{sx}{sy}" group="1" rgba="{PINK}"/>' for sx in (1, -1) for sy in (1, -1)) \
        + core('capsule', '.019', 1.9, 'pole_c', ft='0 0 .17 0 0 .88') + feet(b, .015, .098, .235, .098, .175, .36, .098, WHITE) \
        + b.shell('hips_s', [(.285, .06, .09, 0), (.305, .125, .160, 0), (.38, .172, .205, .005), (.48, .182, .216, .010), (.62, .165, .196, .008), (.78, .138, .170, .003), (.90, .112, .140, 0), (.915, .004, .004, 0)], WHITE, .25, p=2.15)
    torso = f'''<body name="torso" pos="0 0 .88">{b.joint('waist_turn', '0 0 1', -60, 60, 'WAIST', damp=1.5)}{core('box', '.055 .10 .12', 1.5, 'chest_c', '0 0 .15')}{core('box', '.03 .125 .02', .2, 'yoke_c', '0 0 .295')}
      {b.shell('chest_s', [(-.05, .08, .11, 0), (-.025, .130, .160, .002), (.06, .138, .172, .006), (.18, .134, .174, .007), (.27, .114, .160, .003), (.335, .086, .125, 0), (.385, .056, .075, 0), (.412, .040, .050, 0), (.417, .003, .003, 0)], WHITE, .25, p=2.15)}
      {BELLY(.1435, .12)}{hd}{arms}</body>'''
    world = f'''<body name="table" pos=".47 0 0"><geom name="table_g" type="box" size=".16 .40 .012" pos="0 0 .738" rgba=".80 .72 .62 1" contype="1" conaffinity="1"/>{''.join(f'<geom type="cylinder" size=".012 .363" pos="{x} {y} .363" rgba=".7 .62 .52 1" contype="0" conaffinity="0"/>' for x in (-.13, .13) for y in (-.37, .37))}</body>
      <body name="cup" pos=".365 -.18 .806"><freejoint name="cup"/><geom type="cylinder" size=".029 .055" mass=".12" rgba="{AQUA}" contype="1" conaffinity="1" friction="1.2 .02 .001" condim="4" name="cup_g"/><geom type="cylinder" size=".024 .001" pos="0 0 .0552" rgba=".25 .35 .38 1" contype="0" conaffinity="0" mass="0"/></body>''' if payload else ''
    return b, wrap(b, base+torso, 'B chore helper', world)

def robot_c():
    """C. Your arm's twin: one 7-joint arm with a 16-cable hand on a stand; sewn sleeve over a printed skeleton."""
    b = Build(); m = [SHOULDER, 'STS3250', 'STS3215', 'STS3250', 'STS3215', 'STS3215', 'STS3215']
    a = arm(b, 'r', '0 -.140 .205', .255, .225, .050, m, cable_hand(b, 'r'), shape=1.10)
    a = a.replace('<body name="r_wrist"', f'<geom type="box" size=".03 .03 .05" pos="0 0 -.10" mass="{16*.013+.06:.3f}" class="ghost"/><body name="r_wrist"')  # finger motors ride in the forearm
    base = core('cylinder', '.183 .012', 4.5, 'base_c', '0 0 .013') + b.shell('foot_s', [(.002, .19, .19, 0), (.016, .205, .205, 0), (.05, .185, .185, 0), (.085, .09, .09, 0), (.10, .035, .035, 0), (.104, .003, .003, 0)], PINK, .1, p=2) \
        + f'<geom class="look" type="cylinder" size=".018 .42" pos="0 0 .47" rgba="{GREY}" mass=".5"/><geom class="look" type="cylinder" size=".026 .03" pos="0 0 .52" rgba="{PINK}" mass=".05"/>' + core('capsule', '.017', .5, 'pole_c', ft='0 0 .04 0 0 .88')
    face = ''.join(orb('.007 .0135 .0185', f'.121 {y} .185', DARK) + orb('.004 .004 .005', f'.1285 {y-.004} .192', '1 1 1 1') for y in (.045, -.045)) + ''.join(orb('.005 .016 .009', f'.1185 {y} .148', PINK) for y in (.078, -.078)) + orb('.004 .010 .0035', '.1325 0 .158', DARK)
    torso = f'''<body name="torso" pos="0 0 .88">{core('box', '.04 .05 .09', .7, 'chest_c', '0 0 .12')}{core('box', '.025 .09 .02', .15, 'yoke_c', '0 0 .205')}
      {b.shell('bust_s', [(-.045, .05, .06, 0), (-.03, .10, .125, 0), (.05, .132, .155, .003), (.14, .128, .150, .003), (.22, .108, .130, .001), (.285, .066, .080, 0), (.312, .024, .03, 0), (.316, .003, .003, 0)], WHITE, .15, p=2.05)}{face}{a}</body>'''
    return b, wrap(b, base+torso, "C your arm's twin")

ALL = {'A': robot_a, 'B': robot_b, 'C': robot_c}

SPRING = {'A': .8, 'B': 1.1, 'C': .9}   # share of the bare arm's weight carried by a crank spring at shoulder pitch and roll
def springs(k, m, on=True):
    """[(dof, qpos index, Nm)] ideal crank springs: torque = c*sin(angle), sized from the arm's own weight"""
    import mujoco
    d = mujoco.MjData(m); out = []
    if not on: return out
    for q in 'lr':
        for a in ('sh_pitch', 'sh_roll'):
            j = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_JOINT, q+'_'+a)
            if j < 0: continue
            mujoco.mj_resetData(m, d); d.qpos[m.jnt_qposadr[j]] = np.pi/2; mujoco.mj_forward(m, d); v = m.jnt_dofadr[j]
            out.append((v, m.jnt_qposadr[j], SPRING[k]*d.qfrc_bias[v]))
    j = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_JOINT, 'waist_lean')
    if j >= 0:
        mujoco.mj_resetData(m, d); d.qpos[m.jnt_qposadr[j]] = np.pi/2; mujoco.mj_forward(m, d); out.append((m.jnt_dofadr[j], m.jnt_qposadr[j], .9*d.qfrc_bias[m.jnt_dofadr[j]]))
    return out
def spring_force(sp, d):
    for v, i, c in sp: d.qfrc_applied[v] = c*np.sin(d.qpos[i])
