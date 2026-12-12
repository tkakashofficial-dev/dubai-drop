import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Run } from "./run";
import {landingZ} from "./run"

export function explorer(scene: T.Scene) {
  const root = new T.Group(),
    body = new T.Group();
  scene.add(root);
  root.add(body);
  const white = 0xdfeaff,
    navy = 0x101b34,
    black = 0x070e1e,
    grey = 0x374969,
    blue = 0x00eaff;
  const mats = new Map<number, T.Material>();
  function part(
    g: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.03,
  ) {
    if (!mats.has(c))
      mats.set(
        c,
        c === blue
          ? new T.MeshBasicMaterial({ color: c })
          : new T.MeshStandardMaterial({ color: c, roughness: 0.68 }),
      );
    const o = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mats.get(c));
    o.position.set(x, y, z);
    g.add(o);
    return o;
  }
  part(body, navy, 0, 0.88, 0, 0.46, 0.28, 0.34, 0.11);
  part(body, white, 0, 1.25, 0, 0.54, 0.66, 0.37, 0.14);
  part(body, grey, 0, 0.96, 0, 0.55, 0.08, 0.39);
  part(body, white, 0, 1.01, 0, 0.56, 0.08, 0.4);
  const head = part(body, white, 0, 1.738, -0.045, 0.43, 0.48, 0.46, 0.2);
  part(head, black, 0, 0, -0.146, 0.37, 0.35, 0.23, 0.11);
  part(head, white, 0, 0.13, -0.15, 0.42, 0.15, 0.27, 0.08);
  part(head, 0xb6c6dc, 0, 0, 0.006, 0.012, 0.48, 0.465);
  part(body, 0xbccbe1, 0, 1.55, 0.015, 0.53, 0.21, 0.49, 0.09).rotation.x =
    0.26;
  part(body, black, 0, 1.265, 0.22, 0.422, 0.554, 0.22, 0.078);
  part(body, grey, 0, 1.28, 0.31, 0.36, 0.458, 0.1, 0.05);
  part(body, navy, 0, 1.28, 0.324, 0.346, 0.444, 0.1, 0.05);
  part(body, black, 0, 1.14, 0.37, 0.322, 0.131, 0.052);
  part(body, blue, 0, 1.18, 0.4, 0.235, 0.013, 0.007);
  const limbs = [-1, 1].map((s) => {
    for (let j = 0; j < 2; j++)
      part(
        body,
        blue,
        s * 0.047,
        1.33 + j * 0.057,
        0.38,
        0.118,
        0.03,
        0.012,
      ).rotation.z = s * 0.54;
    part(body, black, s * 0.207, 1.482, 0.072, 0.082, 0.25, 0.304).rotation.z =
      -s * 0.23;
    part(body, grey, s * 0.207, 1.27, 0.25, 0.034, 0.25, 0.075);
    const leg = new T.Group(),
      arm = new T.Group(),
      knee = new T.Group();
    body.add(leg, arm);
    leg.add(knee);
    leg.position.set(s * 0.133, 0.89, 0);
    arm.position.set(s * 0.306, 1.462, 0);
    knee.position.y = -0.398;
    part(leg, navy, 0, -0.215, 0, 0.236, 0.5, 0.305, 0.087);
    part(leg, 0x233452, s * 0.102, -0.224, 0.018, 0.09, 0.204, 0.226);
    part(leg, black, s * 0.11, -0.158, 0.018, 0.094, 0.058, 0.236);
    part(leg, black, 0, -0.34, 0, 0.244, 0.044, 0.312);
    part(knee, navy, 0, -0.17, 0, 0.18, 0.4, 0.22, 0.07);
    part(knee, black, 0, -0.3, 0, 0.183, 0.11, 0.225);
    part(knee, white, 0, -0.392, -0.058, 0.203, 0.151, 0.355, 0.06);
    part(knee, navy, 0, -0.39, 0.092, 0.19, 0.074, 0.064);
    part(knee, blue, 0, -0.372, 0.127, 0.116, 0.019, 0.012);
    part(knee, grey, 0, -0.459, -0.059, 0.21, 0.051, 0.365);
    part(arm, white, 0, -0.116, 0, 0.193, 0.416, 0.24, 0.09);
    part(arm, navy, 0, -0.188, 0, 0.201, 0.079, 0.248);
    part(arm, blue, 0, -0.213, 0, 0.205, 0.014, 0.252);
    part(arm, white, 0, -0.416, -0.038, 0.165, 0.316, 0.204, 0.067).rotation.x =
      0.29;
    part(arm, black, 0, -0.544, -0.08, 0.151, 0.082, 0.18);
    part(arm, black, 0, -0.647, -0.107, 0.135, 0.18, 0.171, 0.06);
    return { arm, leg, knee, s };
  });
  const wing = new T.Group();
  body.add(wing);
  wing.position.set(0,1.44,.32)
  const panels:T.Group[]=[]
  for (const s of [-1, 1]) {
    const panel=new T.Group()
    wing.add(panel);panels.push(panel)
    panel.scale.x=s
    const outline=new T.Shape()
    outline.moveTo(.12,.06);outline.lineTo(1.45,-.16)
    outline.lineTo(2.35,-.62);outline.lineTo(2.21,-.88)
    outline.lineTo(1.38,-.71);outline.lineTo(.13,-.83)
    outline.closePath()
    panel.add(new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.065,bevelThickness:.024,bevelSize:.024,bevelSegments:2}),mats.get(navy)))
    part(panel,white,.83,-.109,.067,1.28,.082,.051).rotation.z=-.16
    part(panel,blue,1.88,-.42,.071,.98,.047,.052).rotation.z=-.47
    part(panel,blue,.77,-.724,.075,1.16,.037,.029).rotation.z=.085
    part(panel,white,2.27,-.75,.13,.085,.29,.26).rotation.z=-.46
    for(let i=0;i<4;i++){
      part(panel,grey,.54+i*.23,-.39,.069,.021,.4,.017).rotation.z=.23
    }
  }
  root.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=true})
  let stride = 0, strideWeight=0
  return {
    root,
    animate(t: number, r: Run, menu: boolean, dt: number) {
      const fly = !menu&&r.phase === "Glide",
        moving = r.mode === "play" && r.speed > 0 && !fly;
      if(r.mode==="pause")return
      strideWeight=T.MathUtils.damp(strideWeight,moving&&!r.vy?1:0,12,dt)
      stride += dt * (6+r.speed*1.22);
      const a = strideWeight*Math.sin(stride)
      const open=fly?T.MathUtils.smoothstep(r.time,.1,.91)*T.MathUtils.smoothstep(r.p.z-landingZ,1,12):0
      const flare=fly?1-T.MathUtils.smoothstep(r.p.z-landingZ,0,14):0
      const impact=r.landed?Math.sin(Math.PI*r.landed/.55):0
      wing.visible=open>.01
      panels.forEach((panel,i)=>{
        panel.rotation.y=(i?1:-1)*((1-open)*1.39+.06*Math.sin(t*3+i))
        panel.rotation.z=(i?1:-1)*((1-open)*1.19+.05*r.bank)
      })
      root.rotation.z = T.MathUtils.damp(root.rotation.z,fly?-r.bank*.57+.025*Math.sin(4*t):-.07*r.bank,8,dt)
      body.rotation.x = T.MathUtils.damp(
        body.rotation.x,
        fly ? -1.35+.97*flare+.036*Math.sin(t*3) : moving ? -.21-impact*.28 : -impact*.3,
        9,
        dt,
      );
      body.position.set(
        0,
        (fly ? .76-.56*flare : 0) +
          0.007 * Math.sin(t * 3) +
          Math.abs(a) * 0.055 -
          impact*.19,
        fly ? 1-.76*flare : 0,
      );
      body.rotation.y = T.MathUtils.damp(
        body.rotation.y,
        menu ? 0.38 : fly?0:r.forward<-.1?Math.PI:-r.bank*.76,
        6,
        dt,
      );
      head.rotation.y = menu ? 0.26 + 0.13 * Math.sin(t * 0.6) : -r.bank*.18;
      head.rotation.x=fly?.62*open:.11*strideWeight
      for (const { arm, leg, knee, s } of limbs) {
        arm.rotation.z = s * (fly ? .47+.89*open : .128+.22*impact+.021*Math.sin(t*2));
        arm.rotation.x = fly?.12*s*r.bank:r.vy ? 1 : -s * a * .77;
        leg.rotation.x = fly?.08*s*Math.sin(4*t)+flare*.43:r.vy ? s * .55 : s*a*.77+.72*impact;
        leg.rotation.z = s * (fly?.2-.09*flare:menu?.146:.046);
        knee.rotation.x = fly?-.19-.63*flare:-Math.max(0, s * a) * .94 - impact*1.1;
      }
    },
  };
}
