import sys, mujoco, numpy as np
from PIL import Image
import robots
for k in (sys.argv[1] if len(sys.argv) > 1 else 'ABC'):
    b, x = robots.ALL[k](); m = mujoco.MjModel.from_xml_string(x); d = mujoco.MjData(m)
    for n, v in {'l_sh_roll': 12, 'r_sh_roll': 12, 'l_elbow': 25, 'r_elbow': 25}.items():
        i = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_JOINT, n)
        if i >= 0: d.qpos[m.jnt_qposadr[i]] = np.radians(v)
    mujoco.mj_forward(m, d)
    top = max(d.geom_xpos[g][2]+m.geom_rbound[g] for g in range(m.ngeom) if m.geom_type[g] != 0)
    print(k, 'bodies', m.nbody, 'joints', m.njnt, 'motors', m.nu, 'mass', round(float(sum(m.body_mass[1:]))-(.12 if k == 'B' else 0), 2), 'contacts', d.ncon, 'top<', round(float(top), 2))
    r = mujoco.Renderer(m, 1000, 760); o = mujoco.MjvOption(); o.geomgroup[:] = [1, 1, 0, 0, 0, 0]; ims = []
    for az in (180-28, 90, 180+60):
        c = mujoco.MjvCamera(); c.lookat[:] = [.05, 0, .74]; c.distance = 3.1; c.azimuth = az; c.elevation = -8
        r.update_scene(d, c, o); ims.append(r.render().copy())
    Image.fromarray(np.hstack(ims)).resize((1710, 750)).save(f'out/look_{k}.png'); r.close()
