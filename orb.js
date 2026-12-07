// Hero centerpiece: three particle rings (Brand / Content / AI) that orbit, follow the mouse,
// and converge into one sphere ("one strategist") as you scroll. Loaded only on capable devices.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const VERT = /* glsl */`
uniform float uTime, uConverge, uSize, uPR, uIntro;
uniform vec3 uC0, uC1, uC2, uC3;
attribute float aStrand;
attribute vec4 aRand;
varying vec3 vColor;
varying float vAlpha;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
void main(){
  vec3 p;
  if (aStrand > 2.5) {
    // ambient dust
    p = (aRand.xyz - .5) * vec3(18., 11., 8.);
    p.y += sin(uTime * .15 + aRand.w * 6.2831) * .35;
    p.x += cos(uTime * .1 + aRand.w * 6.2831) * .35;
    vColor = uC3; vAlpha = .22 * aRand.w;
  } else {
    float spd = .07 + .035 * aStrand;
    float a = aRand.x * 6.2831853 + uTime * spd;
    float thick = (aRand.y - .5) * .5 * pow(aRand.z, 3.);
    float R = 1.5 + thick + sin(a * 3. + uTime * .5 + aStrand * 2.) * .06;
    vec3 ring = vec3(cos(a) * R, sin(a) * R, (aRand.w - .5) * .22 * aRand.z);
    float ang = aStrand * 2.0943951;
    ring = ry(ang) * rx(1.05 + aStrand * .35) * ring;
    ring += vec3(cos(ang + 1.5708), sin(ang + 1.5708) * .8, 0.) * .5;
    // sphere target
    float th = aRand.x * 6.2831853 + uTime * .06;
    float ph = acos(2. * aRand.y - 1.);
    vec3 sph = vec3(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th)) * (1.15 + .1 * aRand.z);
    float k = smoothstep(0., 1., clamp(uConverge * 1.15 - aRand.w * .15, 0., 1.));
    p = mix(ring, sph, k);
    p *= mix(.2, 1., uIntro);
    vColor = aStrand < .5 ? uC0 : (aStrand < 1.5 ? uC1 : uC2);
    vColor = mix(vColor, uC0, k * .45);
    vAlpha = .35 + .65 * aRand.w;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPR * (.4 + aRand.z) / -mv.z;
}`;

const FRAG = /* glsl */`
varying vec3 vColor;
varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - .5);
  float a = smoothstep(.5, 0., d);
  gl_FragColor = vec4(vColor, a * a * vAlpha);
}`;

export function createOrb(host) {
  const mobile = innerWidth < 860;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
  const pr = Math.min(devicePixelRatio, 1.75);
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  host.appendChild(renderer.domElement);
  host.classList.add('gl');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, .1, 100);
  camera.position.z = 7;

  const RINGS = mobile ? 2600 : 6000, DUST = mobile ? 500 : 1400, N = RINGS * 3 + DUST;
  const strand = new Float32Array(N), rnd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    strand[i] = i < RINGS * 3 ? i % 3 : 3;
    for (let j = 0; j < 4; j++) rnd[i * 4 + j] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aStrand', new THREE.BufferAttribute(strand, 1));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20); // positions are computed in the shader

  const uniforms = {
    uTime: { value: 0 }, uConverge: { value: 0 }, uIntro: { value: 0 },
    uSize: { value: mobile ? 34 : 42 }, uPR: { value: pr },
    uC0: { value: new THREE.Color('#E9B04F') }, uC1: { value: new THREE.Color('#F3ECDE') },
    uC2: { value: new THREE.Color('#8FC2B2') }, uC3: { value: new THREE.Color('#B6AB97') }
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const group = new THREE.Group();
  group.add(new THREE.Points(geo, mat));
  scene.add(group);

  // state driven by scroll + pointer
  const st = { converge: 0, fade: 1, shift: 0, dim: 0, mx: 0, my: 0 };
  const sm = { converge: 0, mx: 0, my: 0 };
  const baseX = () => 0; // centred halo behind "Meet Ansaf."
  addEventListener('pointermove', e => { st.mx = e.clientX / innerWidth - .5; st.my = e.clientY / innerHeight - .5; }, { passive: true });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  let running = true, last = performance.now(), t = 0;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(loop); } });

  function loop(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (st.fade <= .001) { host.style.opacity = 0; requestAnimationFrame(loop); return; } // idle while hidden
    t += dt;
    sm.converge += (st.converge - sm.converge) * .08;
    sm.mx += (st.mx - sm.mx) * .05; sm.my += (st.my - sm.my) * .05;
    uniforms.uTime.value = t;
    uniforms.uConverge.value = sm.converge;
    // drift from right (hero) to centre (manifesto)
    const away = 1 - Math.min(1, st.shift * 1.2 + sm.converge);
    group.position.x = baseX() * away;
    group.position.y = (innerWidth >= 860 ? .7 : .9) * away - sm.my * .3;
    group.rotation.y = t * .05 + sm.mx * .9;
    group.rotation.x = sm.my * .6;
    group.rotation.z = t * .02;
    const s = (mobile ? .62 : 1.1) + sm.converge * (mobile ? .2 : 0);
    group.scale.setScalar(s);
    // soft in the hero (text sits on top), nearly gone behind the story, back for the convergence
    const vis = Math.max(.45 * (1 - st.dim * .8), sm.converge * .8);
    host.style.opacity = st.fade * vis;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return {
    set(v) { Object.assign(st, v); },
    intro() {
      const start = performance.now();
      (function step(n) { const p = Math.min((n - start) / 2200, 1); uniforms.uIntro.value = 1 - Math.pow(1 - p, 4); if (p < 1) requestAnimationFrame(step); })(start);
    }
  };
}
