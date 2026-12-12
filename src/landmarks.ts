import * as T from "three";
import { paint, rand } from "./textures";

type Box = (
  m: number | T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  ry?: number,
  rz?: number,
  rx?: number,
) => void;

export function landmarks(scene: T.Group, box: Box, glass: T.Material[]) {
  const ivory = 0xe8f1ff,
    amber = 0xffca76,
    navy = 0x11213c,
    blue = 0x689ecc;
  const tau = Math.PI * 2;
  // Bluewaters: two trussed rims, crossed cables, and 48 level passenger capsules.
  const z = -351,
    y = 78;
  for (const side of [-1, 1]) {
    for (const radius of [62, 65]) {
      const rim = new T.Mesh(
        new T.TorusGeometry(radius, 0.48, 6, 144),
        new T.MeshBasicMaterial({ color: radius === 65 ? ivory : 0xffc594 }),
      );
      rim.position.set(0, y, z + side * 1.7);
      scene.add(rim);
    }
    for (const s of [-1, 1]) {
      box(
        ivory,
        s * 13,
        40,
        z + side * 6,
        3.5,
        82,
        3.5,
        0,
        s * 0.33,
        -side * 0.112,
      );
      box(
        amber,
        s * 13,
        40,
        z + side * 6 + 1.78,
        0.43,
        82,
        0.35,
        0,
        s * 0.33,
        -side * 0.112,
      );
    }
  }
  for (let j = 0; j < 96; j++) {
    const a = (tau * j) / 96,
      c = Math.cos(a),
      s = Math.sin(a);
    box(
      j % 2 ? 0xadc6e7 : ivory,
      32 * c,
      y + 32 * s,
      z,
      61,
      0.19,
      0.19,
      0,
      a + 0.045 * (j % 2 ? 1 : -1),
    );
    box(ivory, 63.5 * c, y + 63.5 * s, z, 3.25, 0.26, 3.6, 0, a);
    box(ivory, 63.5 * c, y + 63.5 * s, z + 1.8, 5.1, 0.25, 0.25, 0, a + 0.92);
    if (j % 2) continue;
    const x = 66 * c,
      h = y + 66 * s;
    box(navy, x, h, z, 4.68, 2.83, 4.4);
    box(blue, x, h, z + 2.23, 4.3, 2, 0.14);
    box(amber, x, h - 0.99, z + 2.34, 4.4, 0.34, 0.22);
    box(ivory, x, h + 1.5, z, 4.65, 0.34, 4.55);
  }
  for (const [radius, depth, color] of [
    [6, 10, ivory],
    [4.7, 11, navy],
    [3.4, 12, amber],
  ]) {
    const hub = new T.Mesh(
      new T.CylinderGeometry(radius, radius, depth, 32),
      new T.MeshBasicMaterial({ color }),
    );
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, y, z);
    scene.add(hub);
  }
  box(navy, 0, 1, z, 150, 2, 65);
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 11;
    box(glass[4], x, 5, z + 19, 10, 7, 14);
    box(amber, x, 8.65, z + 19, 10, 0.27, 14);
  }
  // A rotating succession of setbacks creates the Burj's three buttressed wings.
  const bx = -119,
    bz = -492;
  const panels = new T.MeshBasicMaterial({
    map: paint(256, 160, (c) => {
      c.fillStyle = "#204471";
      c.fillRect(0, 0, 256, 160);
      for (let x = 0; x < 256; x += 16) {
        c.fillStyle = x % 32 === 0 ? "#90c2df" : "#4f73a3";
        c.fillRect(x, 0, 4, 160);
        for (let y = 0; y < 160; y += 32) {
          if (rand() > 0.72) {
            c.fillStyle = "#ffc980";
            c.fillRect(x + 5, y + 3, 10, 24);
          }
          c.fillStyle = "#071c42";
          c.fillRect(x, y, 16, 4);
        }
      }
    }),
  });
  for (let i = 0; i < 21; i++) {
    const h = 9.2,
      r = 12.8 - i * 0.55;
    for (let j = 0; j < 3; j++) {
      const a = (j * tau) / 3 + 0.31,
        len = r * (1.82 - ((i + j) % 3) * 0.22);
      const x = bx + Math.sin(a) * len * 0.52,
        z = bz + Math.cos(a) * len * 0.52;
      box(panels, x, 4.6 + h * i, z, r * 1.17, h, len, a);
      box(0xa7c9e2, x, h * (i + 1), z, r * 1.18, 0.38, len + 0.18, a);
      for (const s of [-1, 1])
        box(
          j === 0 ? ivory : blue,
          x + Math.sin(a) * len * 0.51 + s * Math.cos(a) * r * 0.51,
          4.6 + h * i,
          z + Math.cos(a) * len * 0.51 - s * Math.sin(a) * r * 0.51,
          0.39,
          h,
          0.39,
        );
    }
  }
  box(ivory, bx, 204, bz, 0.83, 30, 0.83);
  box(amber, bx, 221, bz, 0.55, 11, 0.55);
  box(0xff604c, bx, 227, bz, 1.22, 1.22, 1.22);
  for (let j = 0; j < 18; j++) {
    const x = bx + (j - 9) * 13,
      h = 10 + rand() * 49;
    if (Math.abs(x - bx) < 27) continue;
    box(glass[j % 6], x, h / 2, bz - 42, 12, h, 16);
    box(amber, x, h, bz - 42, 12, 0.33, 16);
  }
  box(navy, bx, 1, bz, 189, 2, 132);
  // Offshore sail hotel, curved glazed floors with a cantilevered helipad.
  const ax = 239,
    az = -258;
  box(0xbfa38a, ax, 1, az, 88, 2, 76);
  for (let j = 0; j < 50; j++) {
    const t = j / 50,
      h = 3 + j * 2.3,
      reach = 12 + 26 * Math.sin(t * Math.PI * 0.92) - 18 * t;
    box(glass[3], ax + reach * 0.5 - 11, h, az, reach + 11, 2.3, 27);
    box(0x9dbedf, ax + reach * 0.5 - 11, h + 1.04, az, reach + 11, 0.27, 27.5);
    box(ivory, ax + reach - 10, h, az, 3, 2.65, 31);
    box(ivory, ax - 16, h, az + 14, 2, 2.4, 2);
  }
  box(ivory, ax - 17, 66, az, 2.5, 137, 2.5);
  box(ivory, ax - 19, 97, az, 28, 3, 9);
  box(amber, ax - 19, 95, az, 29, 0.7, 10);
  const deck = new T.Mesh(
    new T.CylinderGeometry(7.4, 6.2, 1.7, 40),
    new T.MeshBasicMaterial({ color: ivory }),
  );
  deck.position.set(ax + 25, 86, az);
  scene.add(deck);
  box(ivory, ax + 16, 86, az, 19, 2, 6);
  for (let i = 0; i < 4; i++)
    box(
      0xceddf5,
      ax,
      14 + i * 23,
      az + 15,
      36,
      1.3,
      1.6,
      0,
      (i % 2 ? 1 : -1) * 0.67,
    );
  // Moorings and layered yacht decks along both banks.
  for (const s of [-1, 1])
    for (let j = 0; j < 8; j++) {
      const x = s * (29 + rand() * 5),
        z = -78 - 21 * j;
      box(navy, s * 37, 1, z, 12, 0.56, 1.4);
      box(ivory, x, 1.1, z, 4.2, 1.85, 13);
      box(navy, x, 1.43, z, 4.36, 0.42, 12);
      box(ivory, x, 2.29, z, 4, 0.55, 11);
      box(0x183b66, x, 3.02, z, 3.65, 1.2, 6);
      box(ivory, x, 3.85, z, 4, 0.46, 7);
      box(amber, x, 3.55, z, 3.8, 0.18, 6.4);
      box(ivory, x, 5.23, z, 0.16, 3, 0.16);
      box(blue, x, 4.1, z, 3.6, 0.09, 5);
      box(navy, x, 4.3, z, 1.5, 0.44, 2.8);
      for (let j = 0; j < 5; j++)
        box(blue, x, 2.66, z + 3.4 + j * 0.56, 3.4 - j * 0.59, 0.18, 0.6);
    }
  dunes(scene, box);
}

function dunes(scene: T.Group, box: Box) {
  const geo = new T.PlaneGeometry(970, 1350, 240, 280);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  function height(x: number, z: number) {
    const wave = z * 0.068 + Math.sin(x * 0.033 + z * 0.019) * 1.65 + x * 0.016;
    return (
      20 +
      Math.sin(wave) * 8 +
      Math.cos(wave * 2 + 0.9) * 2.5 +
      Math.sin(x * 0.024 - z * 0.016) * 7
    );
  }
  for (let i = 0; i < pos.count; i++){
    const x=pos.getX(i),z=pos.getZ(i)
    const edge=Math.max(Math.abs(x-222)-35,Math.abs(z-102)-49)
    const original=height(x,z)
    const border=Math.min(edge,Math.max(Math.abs(x-222)-23,Math.abs(z-271)-136))
    pos.setY(i,T.MathUtils.lerp(19.92,original,T.MathUtils.smoothstep(border,0,35)))
  }
  geo.computeVertexNormals();
  const map = new T.TextureLoader().load("/sand.jpg");
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(22, 40);
  const sand = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map, color: 0xffa865, roughness: 1 }),
  );
  sand.position.set(-752, 0, -408);
  scene.add(sand);
  for (let i = 0; i < 5; i++) {
    const x = [-567, -480, -605, -551, -430][i],
      h = 62 + i * 8,
      z = -235 - i * 43;
    const shape = new T.SphereGeometry(9, 32, 20);
    const p = shape.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const taper = 1 + Math.min(0, p.getY(k)) * 0.057;
      p.setXYZ(k, p.getX(k) * taper, p.getY(k) * 1.27, p.getZ(k) * taper);
    }
    shape.computeVertexNormals();
    const fabric = paint(512, 256, (c) => {
      c.fillStyle = ["#ec4930", "#ffc954", "#b43740", "#f4eddb", "#3876ab"][i];
      c.fillRect(0, 0, 512, 256);
      for (let n = 0; n < 16; n++) {
        const stripe = c.createLinearGradient(n * 32, 0, n * 32 + 32, 0);
        stripe.addColorStop(0, "#00000052");
        stripe.addColorStop(0.47, "#ffffff26");
        stripe.addColorStop(1, "#00000052");
        if (n % 2 === 0) {
          c.fillStyle = i === 3 ? "#da583d" : "#ffddb3";
          c.fillRect(n * 32, 0, 32, 256);
        }
        c.fillStyle = stripe;
        c.fillRect(n * 32, 0, 32, 256);
      }
    });
    const balloon = new T.Mesh(
      shape,
      new T.MeshStandardMaterial({
        map: fabric,
        emissiveMap: fabric,
        emissive: 0x995b30,
      }),
    );
    balloon.position.set(x, h, z);
    scene.add(balloon);
    box(0x63341a, x, h - 13, z, 2.8, 2, 2.8);
    box(0xffcc6b, x, h - 11, z, 1.2, 1.5, 1.2);
  }
}
