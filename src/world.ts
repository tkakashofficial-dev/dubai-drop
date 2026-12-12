import * as T from "three";
import { Run, gateWidth, obstacles,isMenu,landingZ } from "./run";
import {venues,plazaOffset,finishZ,guardrailX,guardrailWidth} from "./venues"
import {setDress} from "./props"
import {palmLength,palmPose} from "./palm"
import { atmosphere, facade, rand, paint } from "./textures";
import { landmarks } from "./landmarks";

export function buildCity(scene: T.Scene) {
  const sky = atmosphere(scene);
  const cube = new T.BoxGeometry(),
    matrix = new T.Object3D();
  const batches = new Map<T.Material, T.Matrix4[]>(),
    colors = new Map<number, T.Material>();
  const city=new T.Group()
  const track=new T.Group()
  scene.add(city,track)
  function flush(group:T.Group){
    for (const [material, items] of batches) {
      const mesh = new T.InstancedMesh(cube, material, items.length);
      items.forEach((m, i) => mesh.setMatrixAt(i, m));
      group.add(mesh);
    }
    batches.clear()
  }
  const cyan = 0x56f6ff,
    gold = 0xffcf86,
    steel = 0x30476c,
    ink = 0x101f41,
    green = 0x55ff9a;
  function mat(n: number) {
    if (!colors.has(n)) colors.set(n, new T.MeshBasicMaterial({ color: n }));
    return colors.get(n)!;
  }
  function box(
    m: number | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    const material = typeof m === "number" ? mat(m) : m;
    if (!batches.has(material)) batches.set(material, []);
    matrix.position.set(x, y, z);
    matrix.scale.set(w, h, d);
    matrix.rotation.set(rx, ry, rz);
    matrix.updateMatrix();
    batches.get(material)!.push(matrix.matrix.clone());
  }
  const glass = Array.from({ length: 6 }, (_, i) => facade(i));
  function tower(x: number, z: number, h: number, w: number, i: number) {
    const f = i % 6;
    for (let a = 0; a < h; a += 60) {
      const hh = Math.min(60, h - a);
      box(glass[f], x, a + hh / 2, z, w, hh, w);
    }
    for (let s = -1; s <= 1; s += 2) {
      const dx = x + s * w * 0.47;
      box(steel, dx, h / 2, z + w * 0.5, w * 0.086, h, w * 0.042);
      box(steel, dx, h / 2, z - w * 0.5, w * 0.086, h, w * 0.042);
      box(ink, x + s * w * 0.5, h / 2, z, w * 0.024, h, w * 0.07);
      box(0xb1ccec, x + s * w * 0.516, h / 2, z, w * 0.012, h, w * 0.021);
      box(
        f % 3 === 0 ? gold : 0x81baff,
        dx,
        h / 2,
        z + w * 0.524,
        0.22,
        h,
        0.2,
      );
      if (f % 2)
        box(ink, x + s * w * 0.24, h / 2, z + w * 0.506, w * 0.041, h, 0.42);
    }
    for (let y = 3; y < h; y += f % 2 ? 14 : 6)
      box(f % 2 ? 0x5578a4 : steel, x, y, z, w * 1.04, 0.43, w * 1.04);
    for (let b = 0; b <= f % 4; b++) {
      const size = w * (0.92 - b * 0.19);
      box(ink, x, h + 2 + 4 * b, z, size, 4, size);
      box(
        b % 2 ? cyan : gold,
        x,
        h + 3.75 + 4 * b,
        z,
        size + 0.2,
        0.32,
        size + 0.2,
      );
    }
    if (f === 1 || f === 5) {
      for (let k = 0; k < 6; k++)
        box(
          k % 2 ? 0xc5ddff : steel,
          x,
          h + 9 + k * 1.8,
          z,
          w * (0.55 - 0.08 * k),
          1.8,
          w * (0.55 - 0.08 * k),
        );
      box(0x90b7e3, x, h + 17, z, 0.47, 27, 0.47);
      box(0xff655e, x, h + 31, z, 0.7, 0.7, 0.7);
    }
  }
  // The canal bends away from the wide, unobstructed flight corridor.
  for (let i = 0; i < 12; i++) {
    const z = -72 - i * 25;
    for (const s of [-1, 1]) {
      const bank = 48 + Math.sin(i * 0.54 + s) * 11;
      const x = s * (bank + 19);
      box(steel, x, 1, z, 40, 2, 27);
      box(gold, s * bank, 2, z, 0.65, 0.4, 27);
      box(glass[4], x, 5, z, 28, 7, 24);
      box(steel, x, 8.5, z, 29, 0.75, 25);
      box(gold, x, 8.2, z, 29, 0.25, 25);
      if (i < 8 || i > 10)
        tower(
          x,
          z,
          [43, 65, 45, 70, 46, 75, 38, 46, 51, 89, 66, 42][i] *
            (s > 0 ? 1 : 0.81),
          15 + rand() * 8,
          i + (s > 0 ? 0 : 2),
        );
      for (let k = 0; k < 7; k++) {
        box(ink, s * (bank + 2), 4, z + k * 3.7 - 12, 0.14, 4, 0.14);
        box(gold, s * (bank + 2), 6, z + k * 3.7 - 12, 0.56, 0.82, 0.56);
      }
    }
  }
  for (let j = 0; j < 52; j++) {
    const h = 11 + rand() * 46;
    const z = -390 - rand() * 84,
      x = (j - 26) * 16;
    if (Math.abs(x) < 86 || Math.abs(x + 119) < 38 || x > 164) continue;
    box(glass[j % 6], x, h / 2, z, 14, h, 18);
    box(steel, x, h, z, 10, 4, 13);
    box(gold, x, h + 2, z, 10, 0.63, 13);
  }
  // Cayan's quarter-turn, with continuous corner ribs.
  const tz = -306,
    tx = 101;
  const twist = Array.from({ length: 16 }, (_, i) => {
    const m = glass[3].clone();
    m.map = glass[3].map!.clone();
    m.map.repeat.y = 1 / 32;
    m.map.offset.y = i / 32;
    m.map.needsUpdate = true;
    return m;
  });
  for (let j = 0; j < 76; j++) {
    const a = (j * Math.PI) / 150,
      y = 2 + j * 1.98;
    box(twist[j % 16], tx, y, tz, 39, 2, 39, a);
    box(j % 10 === 0 ? 0xffe1b6 : 0x8aa8ce, tx, y + 1, tz, 40, 0.24, 40, a);
    for (let b = 0; b < 4; b++) {
      const q = a + Math.PI * 0.5 * b;
      box(
        0xb5dcff,
        tx + 19 * (Math.cos(q) + Math.sin(q)),
        y,
        tz,
        2.45,
        2.2,
        2.45,
        q,
      );
      box(
        0xffc785,
        tx + 20.3 * (Math.cos(q) + Math.sin(q)),
        y,
        tz,
        0.82,
        2.18,
        0.82,
        q,
      );
    }
  }
  box(gold, tx, 152, tz, 40, 0.82, 40);
  box(steel, tx, 154, tz, 36, 3, 36);
  box(0xffebb9, tx, 155.5, tz, 36, 0.55, 36);
  box(steel, tx, 1, tz, 60, 3, 66);
  landmarks(city, box, glass);
  flush(city)
  const mapped=new T.Group(),standard=new T.Group()
  scene.add(mapped);track.add(standard)
  // Keep the landmark plaza in its original local coordinates. Extend
  // only the approach, so the scenery and collision shapes keep their size.
  standard.position.z=plazaOffset
  const dress=setDress(scene,track,box,flush,glass,mapped)
  for (const s of [-1, 1]) {
    box(ink, s * 7, 4, -327, 12, 6, 4);
    box(gold, s * 7, 6.94, -324.91, 12, 0.13, 0.1);
    for (let j = 0; j < 8; j++)
      box(
        j % 3 === 0 ? 0xffd8a5 : 0x326189,
        s * (j * 1.5 + 1.7),
        3.75,
        -324.95,
        1.29,
        5.25,
        0.1,
      );
  }
  box(steel, 0, 7.22, -325, 28, 0.44, 8);
  flush(standard)
  const road=new T.Group()
  standard.add(road)
  const floor=new T.TextureLoader().load('/concrete_floor_01.jpg')
  const length=110-plazaOffset,mid=-257+length/2
  floor.colorSpace=T.SRGBColorSpace;floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(6,length/6)
  box(new T.MeshLambertMaterial({ map: floor,color:0x556886 }), 0,.45,mid,37,1.1,length)
  for (const s of [-1, 1]) {
    box(steel,s*guardrailX,1.32,mid,guardrailWidth,.64,length)
    box(cyan,s*guardrailX,1.65,mid,.18,.035,length)
    box(gold,s*17,1.02,mid,.16,.025,length)
    for(let j=0;j*8<length-3;j++){
      const z=-253+j*8
      box(0xdceaff,s*6,1.015,z,.14,.024,3.85)
      if(j%2===0){
        box(ink,s*18,4,z,.16,6,.16)
        box(gold,s*18,7,z,.39,1.2,.39)
      }
      if(j%8===3){
        box(steel,s*19,6,z,1.4,12,2)
        box(cyan,s*19,11,z,1.5,.5,2.1)
        box(ink,s*9.5,12,z,20,1.4,2)
        box(cyan,s*9.5,11.35,z,19,.1,2.1)
      }
    }
  }
  flush(road)
  const textures=new Map<string,T.Texture>()
  const maps=venues.map(({surface})=>{
    if(textures.has(surface))return textures.get(surface)!
    const map=new T.TextureLoader().load(`/${surface}.jpg`)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace;map.repeat.set(14,27);map.anisotropy=4
    textures.set(surface,map);return map
  })
  const pavement = new T.MeshLambertMaterial({map:maps[0]})
  box(pavement, 0, 0, -317, 62, 2, 120);
  for (const s of [-1, 1]) {
    box(steel, s * 7, 1.015, -292, 0.55, 0.03, 70);
    box(gold, s * 7, 1.037, -292, 0.065, 0.02, 70);
  }
  for (let i = -15; i <= 15; i++) {
    const x = i * 2,
      z = -247 - 0.01 * x * x;
    box(0x788baa, x, 0.47, z - 5, 2.05, 1.06, 10);
    box(gold, x, 0.72, z, 2.1, 0.16, 0.15);
    if(Math.abs(x)<18)continue
    box(ink, x, 1.65, z, 0.09, 1.3, 0.09);
    for (let j = 0; j < 3; j++)
      box(
        j === 2 ? gold : steel,
        x,
        1.43 + j * 0.4,
        z,
        2.12,
        0.065,
        0.08,
        Math.atan(0.02 * x),
      );
  }
  const halo = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.2, "#ffffff80");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function glow(x: number, y: number, z: number, color: number, size: number,parent=standard) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sp.position.set(x, y, z);
    sp.scale.setScalar(size);
    parent.add(sp);
  }
  const shadowMat = new T.MeshBasicMaterial({
    map: halo,
    color: 0x02091b,
    transparent: true,
    depthWrite: false,
    opacity: 0.97,
  });
  const shadow = new T.Mesh(new T.PlaneGeometry(1.85, 1.3), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const lights = new T.MeshBasicMaterial({
    map: halo,
    color: 0xffb45a,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.44,
  });
  for (const o of obstacles)
    box(shadowMat, o.x, 1.034, o.z-plazaOffset, 4 + o.w * 2, 0.002, 5 + o.d * 2);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const bank = 48 + Math.sin(j * 0.54 + s) * 11;
      glow(s * (bank + 2), 6, -72 - j * 25, gold, 11, city);
    }
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const x = s * 10,
        z = -256 - i * 9;
      box(lights, x, 1.04, z, 11, 0.002, 11);
      box(ink, x, 3, z, 0.12, 4, 0.12);
      box(gold, x, 5, z, 0.36, 0.75, 0.36);
      glow(x, 5, z, gold, 5);
      box(steel, x * 1.4, 1.45, z, 3, 0.9, 3);
      box(0x235558, x * 1.4, 2, z, 2.8, 0.4, 2.8);
      box(0x6b4941, x * 1.4, 4.5, z, 0.39, 6, 0.39);
      for (let k = 0; k < 11; k++) {
        const a = k * 2.4;
        for (let b = 0; b < 4; b++) {
          const len = 0.42 + b * 0.71;
          box(
            k % 2 ? 0x157768 : 0x164c55,
            x * 1.4 + Math.sin(a) * len,
            7.5 + Math.sin(b * 0.99) + (k % 3) * 0.32,
            z + Math.cos(a) * len,
            0.52,
            0.14,
            1,
            a,
            0,
            b * 0.59 - 0.92,
          );
        }
      }
    }
  function ring(y: number, z: number, r: number, color: number,parent=track) {
    for (const radius of [r, r * 0.83, r * 0.62]) {
      const mesh = new T.Mesh(
        new T.RingGeometry(radius - 0.105, radius, 72),
        mat(color),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(0, y, z);
      parent.add(mesh);
    }
    const light = new T.Mesh(
      new T.PlaneGeometry(r * 3, r * 3),
      new T.MeshBasicMaterial({
        map: halo,
        transparent: true,
        color,
        opacity: 0.62,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    light.rotation.x = -Math.PI / 2;
    light.position.set(0, y + 0.01, z);
    parent.add(light);
  }
  ring(1.05, landingZ, 6, green);
  ring(1.05, -312, 5, cyan,standard);
  const end=new T.Group()
  end.position.copy(palmPose(palmLength).point)
  mapped.add(end)
  ring(1.05,0,5,cyan,end)
  for (const z of [-269, -278, -287, -296, -305])
    for (const s of [-1, 1])
      box(
        cyan,
        s * 0.62,
        z < -20 ? 1.04 : 54.04,
        z,
        1.55,
        0.05,
        0.27,
        -s * 0.55,
      );
  function sign(text: string, z: number, color: number) {
    const map = paint(512, 192, (c) => {
      c.fillStyle = "#07152fed";
      c.fillRect(0, 0, 512, 100);
      c.fillStyle = "#" + color.toString(16);
      c.font = "bold 48px sans-serif";
      c.textAlign = "center";
      c.fillText(text, 256, 68);
      c.beginPath();
      c.moveTo(205, 120);
      c.lineTo(307, 120);
      c.lineTo(256, 182);
      c.fill();
    });
    const obj = new T.Sprite(new T.SpriteMaterial({ map }));
    obj.position.set(0, 6, z);
    obj.scale.set(12, 4.5, 1);
    track.add(obj);
    return obj;
  }
  const landing = sign("SAFE LANDING", landingZ, green),
    goal = sign("FINISH", finishZ, cyan);
  const atlantis=sign("ATLANTIS",0,cyan)
  end.add(atlantis)
  const frames = Array.from({length:5},(_,i) => {
    const frame = new T.Group();
    track.add(frame);
    const number=paint(256,128,c=>{
      c.fillStyle="#041832";c.fillRect(0,0,256,128)
      c.font="bold 92px sans-serif";c.fillStyle="#5dfaff";c.textAlign="center"
      c.fillText(`0${i+1}`,128,98)
    })
    const plaque=new T.Mesh(new T.PlaneGeometry(2.9,1.45),new T.MeshBasicMaterial({map:number}))
    plaque.position.y=3.77
    frame.add(plaque)
    for(const s of [-1,1]){
      const flash=new T.Sprite(new T.SpriteMaterial({map:halo,color:cyan,depthWrite:false,blending:T.AdditiveBlending}))
      flash.scale.set(2,8,1);flash.position.x=s*gateWidth;frame.add(flash)
    }
    const haloMat=new T.MeshBasicMaterial({color:cyan,transparent:true,opacity:.105,depthWrite:false})
    frame.add(new T.Mesh(new T.PlaneGeometry(gateWidth*2,6),haloMat))
    for (const s of [-1, 1])
      for (const v of [false, true]) {
        const edge = new T.Mesh(cube, mat(cyan));
        edge.scale.set(v ? 0.18 : gateWidth*2+.2, v ? 6 : 0.18, 0.18);
        edge.position.set(v ? s * gateWidth : 0, v ? 0 : s * 3, 0);
        frame.add(edge);
      }
    return frame;
  });
  flush(standard)
  const sparks = new T.InstancedMesh(cube, mat(cyan), 30);
  scene.add(sparks);
  sparks.frustumCulled = false;
  let start = -10,
    time = 0;
  const center = new T.Vector3();
  return {
    burst(p: T.Vector3) {
      center.copy(p);
      start = time;
    },
    animate(t: number, r: Run) {
      sky(t, isMenu(r.mode),r.p.z);
      time = t;
      const menu = isMenu(r.mode)
      const course=menu&&r.mode!=="venues"?6:r.view
      track.visible=!menu
      mapped.visible=!menu&&r.palm
      standard.visible=!r.palm
      // Keep physics in lane coordinates; bend the road around the player.
      if(mapped.visible){
        const {point,yaw}=palmPose(Math.max(0,landingZ-r.p.z))
        mapped.rotation.y=-yaw
        mapped.position.copy(point).applyQuaternion(mapped.quaternion).negate()
        mapped.position.z+=Math.min(landingZ,r.p.z)
      }
      city.visible=course<5
      city.position.fromArray(venues[course].origin).multiplyScalar(-1)
      if(!menu)city.position.z+=plazaOffset
      pavement.map=maps[course]
      dress(course,r,!menu,t)
      shadow.visible = track.visible&&r.p.y<3
      shadow.scale.set(r.driving?2.6:1,r.driving?5.8:1,1)
      shadow.position.set(r.p.x,1.078,r.p.z);
      landing.visible = !menu&&r.phase === "Glide"&&r.p.z-landingZ>12;
      const signScale=T.MathUtils.clamp((r.p.z-landingZ)/38,.36,1)
      landing.scale.set(12*signScale,4.5*signScale,1)
      goal.visible = !menu&&!r.palm&&r.phase === "Promenade";
      landing.position.y = goal.position.y = 6 + 0.35 * Math.sin(t * 3);
      frames.forEach(
        (f, i) =>{
          const gate=r.gates[i]
          const parent=mapped.visible&&i>=3?mapped:track
          if(f.parent!==parent)parent.add(f)
          if(parent===mapped){
            const {point,yaw}=palmPose(landingZ-gate.z)
            f.rotation.y=yaw;f.position.copy(point);f.position.y=gate.y;f.translateX(gate.x)
          }else{
            f.rotation.y=0;f.position.copy(gate)
          }
          f.visible =
            (r.onRoute||r.ready) &&
            !menu &&
            i>=r.next;},
      );
      const age = t - start;
      sparks.visible = age < 0.8;
      if (sparks.visible) {
        for (let j = 0; j < 30; j++) {
          matrix.position
            .copy(center)
            .add(
              new T.Vector3(
                Math.cos(j * 4) * age * 6,
                1 + Math.sin(j * 4) * age * 6,
                -10 * age,
              ),
            );
          matrix.scale.setScalar(0.24 - age * 0.3);
          matrix.updateMatrix();
          sparks.setMatrixAt(j, matrix.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
