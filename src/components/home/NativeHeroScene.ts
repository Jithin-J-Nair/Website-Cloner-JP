import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { HomeNativePhysics } from "@/lib/home-native-physics";
import { responsiveRenderDpr } from "@/lib/home-motion";
import { heroGlassVertex, heroGlassFragment } from "./HeroGlassShaders";

const rawColor = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const screenVertex = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

/** The stage retains its original physics, camera, background and single clock.
 * Only the body geometry and surface shading are replaced with glass cubes. */
export function createNativeHeroScene(canvas: HTMLCanvasElement, mobile: boolean, wake: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x141515, 1);
  const gl = renderer.getContext(), debug = gl.getExtension("WEBGL_debug_renderer_info");
  const software = /swiftshader|llvmpipe|software/i.test(String(debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1, .01, 100);
  const physics = new HomeNativePhysics(mobile), raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  const geometry = new RoundedBoxGeometry(1.6, 1.6, 1.6, mobile ? 3 : 5, .11);
  const accent = rawColor("#1e3ce0"), accentTarget = accent.clone();
  const meshes = physics.bodies.map(() => {
    const material = new THREE.ShaderMaterial({
      vertexShader: heroGlassVertex, fragmentShader: heroGlassFragment, defines: { GLASS_BOUNCES: mobile ? 2 : 3 }, toneMapped: false,
      // Render back-to-front without writing depth so cubes and the existing
      // background remain visible through each other, not as opaque black faces.
      transparent: true, depthWrite: false,
      uniforms: { uLocalCamera: { value: new THREE.Vector3() }, uAccent: { value: accent } },
    });
    const mesh = new THREE.Mesh(geometry, material);
    // The supplied preset uses scale 89. Scale the visuals only: the existing
    // body solver and input radii remain unchanged.
    mesh.scale.setScalar(0.89);
    mesh.frustumCulled = false; scene.add(mesh); return mesh;
  });
  const noiseFallback = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); noiseFallback.needsUpdate = true;
  const noiseUniform = { value: noiseFallback as THREE.Texture }, noiseOffset = { value: new THREE.Vector2() };
  const quadGeometry = new THREE.PlaneGeometry(2, 2);
  const backgroundMaterial = new THREE.ShaderMaterial({ vertexShader: screenVertex, fragmentShader: `uniform sampler2D uNoise;uniform vec2 uNoiseOffset;uniform float uAspect;varying vec2 vUv;void main(){vec3 n=texture2D(uNoise,gl_FragCoord.xy/128.+uNoiseOffset).rgb;vec2 q=vUv-.5;q.x*=uAspect;vec3 c=mix(vec3(6.,29.,251.)/255.,vec3(20.,21.,21.)/255.,.925+.075*smoothstep(0.,1.,length(q)));gl_FragColor=vec4(c+n*.004,1.);}`, uniforms: { uNoise: noiseUniform, uNoiseOffset: noiseOffset, uAspect: { value: 1 } }, depthWrite: false, depthTest: false, toneMapped: false });
  const background = new THREE.Mesh(quadGeometry, backgroundMaterial); background.renderOrder = -1000; background.frustumCulled = false; scene.add(background);
  let disposed = false, noiseLoaded = false, noiseSettled = false, loadedNoise: THREE.Texture | null = null;
  let width = 1, height = 1, viewportHeight = 1, firstFrame = true;
  const inverseRotation = new THREE.Quaternion();
  new THREE.TextureLoader().load("/assets/textures/LDR_RGB1_0.png", texture => {
    if (disposed) { texture.dispose(); return; }
    loadedNoise = texture; texture.colorSpace = THREE.NoColorSpace; texture.generateMipmaps = false; texture.minFilter = texture.magFilter = THREE.NearestFilter; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    noiseUniform.value = texture; noiseLoaded = true; noiseSettled = true; wake();
  }, undefined, () => { canvas.dataset.noiseFallback = "true"; noiseSettled = true; wake(); });
  return {
    renderer, software, physics,
    impulse() { physics.impulse(); },
    setAccent(hex: string, immediate = false) {
      accentTarget.setStyle(hex, THREE.LinearSRGBColorSpace);
      if (immediate) accent.copy(accentTarget);
    },
    resize(w: number, h: number, vh: number, reduced: boolean) {
      width = w; height = h; viewportHeight = vh;
      const native = responsiveRenderDpr(w, h, devicePixelRatio || 1), dpr = software && !reduced ? Math.min(native, Math.sqrt(320000 / (w * h))) : native;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      camera.aspect = w / h; backgroundMaterial.uniforms.uAspect.value = w / h;
    },
    render(elapsed: number, visibleTime: number, reduced: boolean, x: number, y: number, active: boolean, tiltX = 0, tiltY = 0) {
      const aspect = width / height, fit = THREE.MathUtils.clamp((aspect - 2.2) / (2 / 3 - 2.2), 0, 1), nativeFov = 18 + fit * 12;
      const backOut = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
      const arrival = reduced ? 1 : THREE.MathUtils.clamp((visibleTime - .3) / 1.7, 0, 1), lens = reduced ? 1 : THREE.MathUtils.clamp((visibleTime - .3) / 2.7, 0, 1);
      const distance = 25 + (17.5 - 25) * backOut(arrival), dolly = 100 * (1 - backOut(lens)), totalFov = nativeFov + dolly;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(totalFov) * .5) * height / viewportHeight));
      camera.position.set(mobile && !reduced ? tiltX * 1.15 : 0, mobile && !reduced ? -tiltY * .85 : 0, distance * Math.tan(nativeFov * Math.PI / 720) / Math.tan(totalFov * Math.PI / 720)); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      pointer.set(x, y); raycaster.setFromCamera(pointer, camera);
      const stats = physics.step(firstFrame ? 0 : elapsed, active && !reduced ? raycaster.ray : null, reduced); firstFrame = false;
      noiseOffset.value.set(reduced ? 0 : (visibleTime * .618033989) % 1, reduced ? 0 : (visibleTime * .414213562) % 1);
      accent.lerp(accentTarget, reduced ? 1 : 1 - Math.exp(-5 * Math.max(0, elapsed)));
      for (let i = 0; i < meshes.length; i++) {
        const body = physics.bodies[i], mesh = meshes[i];
        mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion);
        inverseRotation.copy(body.quaternion).invert();
        (mesh.material.uniforms.uLocalCamera.value as THREE.Vector3).copy(camera.position).sub(body.position).applyQuaternion(inverseRotation).divideScalar(mesh.scale.x);
      }
      renderer.info.reset(); renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera);
      canvas.dataset.nativeSettled = String(noiseSettled); canvas.dataset.nativeAssets = String(noiseLoaded);
      canvas.dataset.glassBodies = String(meshes.length); canvas.dataset.heroGeometry = "rounded-glass-cube";
      return stats;
    },
    dispose() {
      if (disposed) return; disposed = true;
      meshes.forEach(mesh => mesh.material.dispose()); geometry.dispose(); quadGeometry.dispose(); backgroundMaterial.dispose(); loadedNoise?.dispose(); noiseFallback.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
