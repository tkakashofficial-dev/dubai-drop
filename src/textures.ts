import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

let seed = 876;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  draw(a.getContext("2d")!);
  const map = new T.CanvasTexture(a);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function facade(i: number) {
  const map = paint(512, 1024, (c) => {
    const n = [10, 14, 9, 16, 8, 12][i],
      w = 512 / n;
    for (let y = 0; y < 1024; y += 32) {
      for (let j = 0; j < n; j++) {
        const x = j * w;
        const lit = rand() < 0.21;
        c.fillStyle = lit
          ? ["#ffc379", "#fff0c1", "#ed9558", "#ffd59a"][Math.floor(rand() * 4)]
          : ["#17355c", "#254372", "#0d2043", "#305788", "#173062"][
              Math.floor(rand() * 5)
            ];
        c.fillRect(x, y, w, 32);
        c.fillStyle = `rgba(4,14,42,${rand() * 0.67})`;
        c.fillRect(x, y, w, 32);
        c.fillRect(x + 4, y, rand() * w, 32);
        c.fillStyle = "#091733";
        c.fillRect(x, y, 3, 32);
        c.fillRect(x + w / 2, y, 1, 32);
        c.fillRect(x, y + 28, w, 5);
        if (i % 2 === 0) {
          c.fillStyle = "#11254bad";
          c.fillRect(x, y + 17, w, 12);
          c.fillStyle = "#7797b2";
          c.fillRect(x, y + 16, w, 1);
        }
        if (i === 3 || i === 1) {
          c.fillStyle = "#7096bd";
          c.fillRect(x, y, 2.5, 32);
        }
      }
      c.fillStyle = i % 2 ? "#26395a" : "#83a0c7";
      c.fillRect(0, y, 512, i % 2 ? 2 : 4);
      if (i === 4 && y % 128 === 0) {
        c.fillStyle = "#ffdcac";
        c.fillRect(0, y, 512, 2);
      }
    }
  });
  return new T.MeshBasicMaterial({ map });
}
// Periodic wave slopes. The GPU scrolls two scales in different directions;
// mipmaps remove sub-pixel highlights on the horizon.
function swell(){
  const n=256, pixels=new Uint8Array(n*n*4)
  const waves=[[2,7],[5,-4],[9,13],[-4,17],[15,23],[-24,42],[37,52],[33,-23],[6,52],[-20,69]]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let dx=0,dy=0
    for(const [a,b] of waves){
      const slope=Math.cos((a*x+b*y)*Math.PI*2/n+a)/Math.hypot(a,b)
      dx+=slope*a;dy+=slope*b
    }
    const i=4*(y*n+x)
    pixels[i]=T.MathUtils.clamp(128+dx*29,0,255)
    pixels[i+1]=T.MathUtils.clamp(128+dy*22,0,255)
    pixels[i+3]=255
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

export function atmosphere(scene: T.Scene) {
  const fog=new T.FogExp2(0xefbe9e,.0012)
  scene.fog=fog
  const sunDir=new T.Vector3(.279,.063,-1).normalize()
  scene.add(
    new T.HemisphereLight(0xc2ddff, 0x786880, 1.27),
  );
  const sun = new T.DirectionalLight(0xffc482, 3.45);
  sun.position.set(.5,.48,-1);
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(innerWidth<760?512:1024)
  Object.assign(sun.shadow.camera,{left:-38,right:38,bottom:-38,top:38,near:.1,far:210})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00035
  sun.shadow.normalBias=.049
  scene.add(sun,sun.target);
  const env=paint(512,256,c=>{
    const sky=c.createLinearGradient(0,0,0,256)
    for(const [stop,color] of [[0,"#26467a"],[.35,"#9fb3c9"],[.48,"#ffce94"],[.51,"#715861"],[.58,"#253b51"],[1,"#151c2c"]] as const)sky.addColorStop(stop,color)
    c.fillStyle=sky;c.fillRect(0,0,512,256)
    c.fillStyle="#fff3cf";c.fillRect(135,88,30,39)
  })
  env.mapping=T.EquirectangularReflectionMapping
  scene.environment=env
  scene.environmentIntensity=.52
  const photo = new T.TextureLoader().load("/sky.webp");
  photo.wrapS = T.RepeatWrapping;
  const clock={value:0}
  const sky = new T.Mesh(
    new T.SphereGeometry(940, 48, 24),
    new T.ShaderMaterial({
      uniforms: { photo: { value: photo },time:clock,sunDir:{value:sunDir} },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;void main(){
    direction=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    }`,
      fragmentShader: `varying vec3 direction;uniform sampler2D photo;
    uniform vec3 sunDir;
    uniform float time;
    void main(){
    vec3 d=normalize(direction);
    vec2 uv=vec2(.616+atan(d.x,-d.z)/6.283+time*.00032,.5+asin(max(d.y,0.))/3.14159);
    vec3 rgb=texture2D(photo,uv).rgb;
    float a=length(d-sunDir);
    float high=smoothstep(.02,.55,d.y);
    vec3 graded=rgb*mix(vec3(1.08,.77,.64),vec3(.27,.51,.82),high);
    graded+=vec3(.03,.054,.105);
    graded=mix(graded,vec3(.97,.734,.565),1.-smoothstep(-.015,.092,d.y));
    graded+=vec3(.58,.31,.09)*exp(-a*4.)+vec3(.8,.56,.25)*exp(-a*20.);
    graded+=vec3(1.,.94,.83)*(1.-smoothstep(.019,.022,a));
    gl_FragColor=vec4(graded,1.);
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -2;
  scene.add(sky);
  const sea = new Reflector(new T.PlaneGeometry(7000, 7000), {
    textureWidth: innerWidth < 760 ? 256 : 512,
    textureHeight: 288,
    multisample: 0,
    shader: {
      name: "Marina",
      uniforms: {
        time: { value: 0 },
        waves:{value:null},
        sunDir:{value:sunDir},
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        color: { value: null },
      },
      vertexShader: `varying vec3 p;uniform mat4 textureMatrix;varying vec4 projected;void main(){projected=textureMatrix*vec4(position,1.);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform float time;uniform sampler2D tDiffuse;varying vec4 projected;
 uniform sampler2D waves;
 uniform vec3 sunDir;
 void main(){
 float dist=length(cameraPosition-p);
 vec3 view=normalize(cameraPosition-p);
 vec2 chop=texture2D(waves,p.xz/507.+time*.0014).rg-.5;
 vec2 a=texture2D(waves,p.xz/136.+time*vec2(.0027,.006)+chop*.068).rg-.5;
 vec2 b=texture2D(waves,p.xz/37.+time*vec2(-.009,.012)+a*.019).rg-.5;
 vec2 c=texture2D(waves,p.xz/9.+time*vec2(.031,-.018)+b*.021).rg-.5;
 vec2 slope=a*.44+b*.24+c*.19+chop*.16;
 vec3 normal=normalize(vec3(slope.x,1.,slope.y));
 float fresnel=pow(1.-clamp(dot(view,normal),0.,1.),3.);
 vec2 uv=projected.xy/projected.w+slope*vec2(.054,.16)*(1.-.81*smoothstep(50.,1050.,dist));
 vec3 reflection=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
 float lagoon=1.-smoothstep(202.,248.,length(p.xz-vec2(0.,-195.)));
 float shoal=sin(p.z*.033+sin(p.x*.059))*sin(p.x*.024);
 vec3 water=mix(vec3(.006,.048,.094),vec3(.01,.30,.34),.19+lagoon*.68+shoal*.09);
 water*=.84+1.35*slope.y;
 vec3 color=mix(water,reflection,(.08+.52*fresnel)*(1.-.66*smoothstep(500.,1050.,dist)));
 vec3 halfVector=normalize(view+sunDir);
 float glint=max(0.,dot(halfVector,normal));
 float path=pow(max(0.,dot(normalize(-view.xz),normalize(sunDir.xz))),32.)*smoothstep(.18,.76,length(view.xz));
 color+=vec3(1.,.52,.19)*(pow(glint,310.)*3.7+pow(glint,53.)*.36+path*.12);
 color=mix(color,vec3(.94,.50,.29),smoothstep(750.,2750.,dist));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`,
    },
  });
  const water = sea.material as T.ShaderMaterial;
  water.uniforms.waves.value=swell()
  const reflect = sea.onBeforeRender;
  let last = -1;
  sea.onBeforeRender = function (...args) {
    const now = performance.now();
    if (last >= 0 && now - last < 65) return;
    last = now;
    reflect.apply(this, args);
  };
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  return (t: number, aerial:boolean,z:number) => {
    sun.target.position.set(0,0,z-20)
    sun.position.copy(sun.target.position).addScaledVector(sunDir,95)
    sun.position.y=38
    fog.density=aerial?.00091:.00155
    clock.value=water.uniforms.time.value = t;
  };
}
