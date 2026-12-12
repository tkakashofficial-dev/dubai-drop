import * as T from "three";
import { Run, obstacles,isMenu,glideLength,rides } from "./run";
import { buildCity } from "./world";
import { explorer } from "./player";
import { AudioBus } from "./sound";
import {aircraft} from "./aircraft"
import {vehicle} from "./vehicles"

const views = [
  {eye:[24,99,-37],aim:[-12,57,-327]},
  { eye: [-8, 85, -77], aim: [0, 65, -351] },
  {
    eye: [-24, 116, -39],
    aim: [0, 98, -407],
  },
  {
    eye: [3, 77, -46],
    aim: [0, 27, -272],
  },
  { eye: [16, 95, -104], aim: [0, 56, -364] },
];

export function play(canvas: HTMLCanvasElement, r: Run, update: () => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.06, 4600);
  const bus = new AudioBus();
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  r.sound = (kind) => bus.effect(kind);
  const world = buildCity(scene);
  const actor = explorer(scene);
  const jet=aircraft(scene)
  const car=vehicle(scene,false),truck=vehicle(scene,true)
  const cameraRay = new T.Ray();
  const solids = obstacles
    .filter((o) => o.tall)
    .map(
      (o) =>
        new T.Box3(
          new T.Vector3(o.x - o.w - 0.2, 1, o.z - o.d - 0.2),
          new T.Vector3(o.x + o.w + 0.2, 8, o.z + o.d + 0.2),
        ),
    );
  const hit = new T.Vector3();
  const aim = new T.Vector3(),
    eye = new T.Vector3(),
    look = new T.Vector3();
  let distance = 6,
    last = performance.now(),
    clock = 0,
    refresh = 0,
    wasMenu = true,
    drag: number | undefined,
    yaw = 0;
  function resize() {
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, innerWidth < 700 ? 1.4 : 1.6, Math.sqrt(4200000/(innerWidth*innerHeight))),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", (e) => {
    if(r.mode==="done"&&document.querySelector("dialog[open]"))return
    if(r.mode==="play"&&["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault()
    if (e.repeat) return;
    if(r.mode==="watch"){
      if(e.code==="Escape"||e.code==="KeyH"){r.dismissHint();update()}
      return
    }
    if(r.mode==="play"&&e.code==="KeyH"){r.dismissHint();update();return}
    if(r.mode==="transport"){
      const choice=rides[Number(e.key)-1]
      if(choice){e.preventDefault();r.chooseRide(choice);update()}
      else if(e.code==="Escape"){r.mission=null;r.mode="select";update()}
      return
    }
    if(r.mode==="venues"){
      if(e.code==="ArrowRight"||e.code==="ArrowLeft"){
        e.preventDefault()
        r.flyOver(r.adjacent(e.code==="ArrowRight"?1:-1))
        update();return
      }
      if(e.code==="Space"){e.preventDefault();r.drop();update();return}
    }
    if(e.code==="KeyR"&&["failed","done","pause"].includes(r.mode)){r.drop();update();return}
    if (e.code === "Escape") {
      if (r.mode === "play") r.mode = "pause";
      else if (r.mode === "pause") r.mode = "play";
      else if(r.mode==="select") r.mode="venues"
      else if (r.mode !=="home"){r.mission=null;r.mode="home"}
      r.clear();
      update();
    }
    if (r.mode !== "play") return;
    r.keys.add(e.code);
    if (e.code === "Space") {
      e.preventDefault();
      r.jump();
    }
  });
  window.addEventListener("keyup", (e) => r.keys.delete(e.code));
  window.addEventListener("blur", () => {
    r.clear();
    if (r.mode === "play") {
      r.mode = "pause";
      update();
    }
  });
  canvas.onwheel = (e) =>
    (distance = T.MathUtils.clamp(distance + e.deltaY * 0.005, 4, 9));
  canvas.onpointerdown = (e) => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag !== undefined) {
      yaw = T.MathUtils.clamp(yaw + (drag - e.clientX) * 0.005, -1.25, 1.25);
      drag = e.clientX;
    }
  };
  canvas.onlostpointercapture = () => (drag = undefined);
  let prevCount = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (r.mode !== "pause"&&r.mode!=="watch") clock += dt;
    const previousView=r.view
    const previousMode=r.mode
    r.tick(dt);
    if(previousView!==r.view||previousMode!==r.mode)update()
    const menu = isMenu(r.mode),
      fly = !menu&&r.phase === "Glide",
      p=r.p;
    if (r.collected.size > prevCount) world.burst(p);
    prevCount = r.collected.size;
    world.animate(clock, r);
    bus.mix(r.mode === "play"||r.mode==="venues", fly, r.mode==="venues"||r.ready&&r.mode==="play"?42:r.mode==="play"&&r.driving&&!fly?Math.abs(r.forward):null);
    const portrait = camera.aspect < 0.9;
    const preview=r.mode==="venues"
    const drive=!menu&&r.driving&&!r.ready&&!fly
    actor.root.visible = !menu&&!drive
    car(r,dt,drive&&r.ride==="Car")
    truck(r,dt,drive&&r.ride==="Truck")
    jet.spin(clock)
    jet.plane.visible=menu||r.ready||fly&&r.time<1.6
    jet.plane.rotation.set(0,0,0)
    jet.plane.position.set(0,r.altitude+1.3,-20-(r.ready?0:r.time*34))
    if (preview) {
      const palm=[6,9].includes(r.view)
      const view = views[r.view]??(palm?{eye:[18,328,184],aim:[0,0,-232]}:
        [5,8,12].includes(r.view)?{eye:[-12,82,-89],aim:[0,19,-304]}:{eye:[24,89,-116],aim:[0,40,-366]})
      eye.fromArray(view.eye);
      aim.fromArray(view.aim);
      const pass=r.passTime
      eye.z-=palm?pass*12:58*Math.sin(pass*.19)
      eye.x+=Math.sin(pass*.3)*(palm?57:21)
      eye.y+=palm?pass*9:Math.sin(pass*.35)*9
      if(!portrait)aim.x-=eye.distanceTo(aim)*.18
      else aim.y-=eye.distanceTo(aim)*.14
    } else if (menu) {
      const offset=portrait?-27:-132
      eye.set(offset+Math.sin(clock*.078)*48,222+Math.sin(clock*.125)*18,255+Math.cos(clock*.09)*23)
      aim.set(offset,0,-351)
      yaw = 0;
    }else if(r.mode==="transport"){
      actor.root.position.copy(p)
      eye.set(2.2,2.4,-161.4)
      aim.set(0,1.25,-166)
      yaw=0
    }else if(r.ready){
      actor.root.position.copy(p)
      eye.set(0,p.y+10,portrait?24:9)
      aim.set(0,p.y-12,-39)
    } else {
      actor.root.position.copy(p);
      if (drag === undefined) yaw = T.MathUtils.damp(yaw, 0, 4, dt);
      const dive=fly?1-T.MathUtils.smoothstep(r.time,0,1.4):0
      const truck=drive&&r.ride==="Truck"
      const d = distance + (fly ? 1.6+5*dive : drive?(portrait?4:2)+(truck?1.9:0):0);
      const slope=fly?Math.max(0,p.y-r.height(-p.z/glideLength))/10:0
      eye.set(
        p.x + d * Math.sin(yaw),
        p.y + (fly ? 3.8+d*slope : drive?(portrait?4.65:3.45)+(truck?2.1:0)+r.landed*2.2:3.05),
        p.z + d * Math.cos(yaw),
      );
      aim.set(p.x+(fly?r.bank*1.25:drive?r.bank*.78:0), p.y + (fly ? 0.6-6*slope+3*dive : 1.15), p.z - (fly||drive ? 6 : 1.3));
    }
    actor.animate(clock, r, menu, dt);
    const smooth = 1 - Math.exp(-dt * 6);
    if (menu||wasMenu||r.ready||eye.distanceTo(camera.position)>45) {
      camera.position.copy(eye);
      look.copy(aim);
    } else {
      camera.position.lerp(eye, smooth);
      look.lerp(aim, smooth);
    }
    if (!menu && !r.palm && r.phase === "Promenade") {
      cameraRay.origin.copy(p);
      cameraRay.origin.y += 1.55;
      cameraRay.direction
        .subVectors(camera.position, cameraRay.origin)
        .normalize();
      for (const box of solids) {
        if (
          cameraRay.intersectBox(box, hit) &&
          hit.distanceToSquared(cameraRay.origin) <
            camera.position.distanceToSquared(cameraRay.origin)
        ) {
          camera.position.copy(hit).addScaledVector(cameraRay.direction, -0.08);
        }
      }
    }
    camera.lookAt(look);
    if(fly)camera.rotateZ(-r.bank*.054)
    if(drive)camera.rotateZ(-r.bank*.025*Math.min(1,r.speed/12))
    const impact=Math.max(0,1-(r.time-r.lastImpact)/.32)
    if(drive&&r.mode==="play"&&impact>0){
      camera.position.y+=.095*impact*Math.sin(impact*14)
    }
    if(preview){
      jet.plane.position.set(portrait?0:Math.min(20,camera.aspect*11),portrait?12:-15,portrait?-76:-64).applyQuaternion(camera.quaternion).add(camera.position)
      jet.plane.rotation.set(.01,.08*Math.sin(clock*.4),.11*Math.sin(clock*.63))
    }else if(menu){
      jet.plane.position.set(portrait?1:Math.min(16,camera.aspect*8.3),portrait?-10:-7+.65*Math.sin(clock*.73),portrait?-80:-43).applyQuaternion(camera.quaternion).add(camera.position)
      jet.plane.rotation.set(.085+.025*Math.sin(clock*.45),-.55+.09*Math.sin(clock*.25),.12*Math.cos(clock*.55))
    }
    camera.fov = T.MathUtils.damp(camera.fov, menu ? preview&&portrait?74:54 : fly ? 69+5*T.MathUtils.smoothstep(r.time,0,1) : drive?56+Math.min(8,r.speed*.38):59, 5, dt);
    camera.near=camera.position.y>90?1:.08
    camera.updateProjectionMatrix();
    wasMenu = menu;
    renderer.shadowMap.needsUpdate=!menu&&p.y<25&&(r.mode==="play"||r.mode==="transport")
    renderer.render(scene, camera);
    if (now > refresh) {
      refresh = now + 65;
      update();
    }
  });
  return bus;
}
