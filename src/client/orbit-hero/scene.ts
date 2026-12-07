import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Euler,
  ExtrudeGeometry,
  Group,
  HalfFloatType,
  type Material,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  Shape,
  SRGBColorSpace,
  Texture,
  Timer,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import {
  ELEVATION,
  ORBIT_SPEED,
  SLAB_SIZE,
  fitSystem,
  orbitSpecs,
  tileSize,
  type OrbitSpec,
  type TileSize,
} from "../../shared/orbit-layout";
import {
  FinishShader,
  backdropFragment,
  backdropVertex,
  dustFragment,
  dustVertex,
  faceFragment,
  faceVertex,
  haloFragment,
  haloVertex,
  ringFragment,
  ringVertex,
} from "./shaders";

export interface OrbitItem {
  id: string;
  /** A fully decoded image; it becomes the tile's texture. */
  image: HTMLImageElement;
  /** CSS color shown around images that do not fill their tile. */
  background: string;
}

export interface OrbitSceneOptions {
  /** Element the canvas fills. It may be larger than the slot so glow can spill out. */
  host: HTMLElement;
  /** Element the orbit system is fitted into. */
  slot: HTMLElement;
  /** Element whose pointer events drive hover and clicks. */
  events: HTMLElement;
  center: HTMLImageElement;
  items: OrbitItem[];
  reducedMotion: boolean;
  /** The highlighted satellite changed, from the pointer or from setHighlight. */
  onHighlight(id: string | null): void;
  /** A satellite was clicked or tapped. */
  onSelect(id: string): void;
  /** Viewport position just below the highlighted satellite, once per frame. */
  onTrack(clientX: number, clientY: number): void;
  /** The first frame is on screen. */
  onReady(): void;
}

export interface OrbitScene {
  setHighlight(id: string | null): void;
  setReducedMotion(reduced: boolean): void;
  /** Pause while off screen or in a hidden tab. */
  setActive(active: boolean): void;
  dispose(): void;
}

interface Satellite {
  id: string;
  spec: OrbitSpec;
  tile: TileSize;
  pivot: Group;
  anchor: Object3D;
  body: Group;
  mesh: Mesh;
  /** Uniforms shared with this satellite's face and ring materials. */
  glow: { value: number };
  head: { value: number };
  highlight: number;
  pull: Vector3;
}

const FOV = 30;
const CAMERA_DISTANCE = 12;
const VIEW_HEIGHT = 2 * Math.tan(MathUtils.degToRad(FOV / 2)) * CAMERA_DISTANCE;
const SLAB = "slab";
const ACCENT = 0x69caff;
const INTERACTIVE = "a, button, input, select, textarea, label, summary";

const damp = (rate: number, delta: number) => 1 - Math.exp(-rate * delta);

/** Hands the main thread back to the page, so a long setup does not hold up scrolling or taps. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

function slabGeometry(width: number, height: number, radius: number, depth: number, bevel: number) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.absarc(x + width - radius, y + radius, radius, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - radius);
  shape.absarc(x + width - radius, y + height - radius, radius, 0, Math.PI / 2, false);
  shape.lineTo(x + radius, y + height);
  shape.absarc(x + radius, y + height - radius, radius, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + radius);
  shape.absarc(x + radius, y + radius, radius, Math.PI, Math.PI * 1.5, false);

  // A negative bevelOffset keeps the outline at the nominal size and insets the faces instead.
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function logoTexture(image: HTMLImageElement, anisotropy: number) {
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

export async function createOrbitScene(options: OrbitSceneOptions): Promise<OrbitScene> {
  const { host, slot, events } = options;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  // The scene renders into the composer's buffer, so the canvas itself needs no depth or MSAA.
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  host.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 40);
  camera.position.set(0, 0, CAMERA_DISTANCE);
  camera.updateMatrixWorld();

  // Lights and reflections only reach the slabs' metal edges; the logo faces are unlit.
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.7;
  // Building the environment is the slowest step of the setup; pause before the rest.
  await breathe();

  const keyLight = new DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(-3.5, 5, 6);
  const rimLight = new DirectionalLight(ACCENT, 1.6);
  rimLight.position.set(5, -1, 3);
  scene.add(keyLight, rimLight);

  const time = { value: 0 };
  const reveal = { value: 0 };
  const accent = new Color(ACCENT);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const disposables: { dispose(): void }[] = [environment];
  const track = <T extends { dispose(): void }>(resource: T) => {
    disposables.push(resource);
    return resource;
  };

  // Beveled metal edge. The room's lamps reflect far brighter than 1.0, so the
  // reflection is capped: above 1.0 the edge glints through bloom, at 1.0 it never does.
  function edgeMaterial(ceiling: number) {
    const material = track(
      new MeshStandardMaterial({ color: 0x1d4a78, metalness: 0.9, roughness: 0.26 }),
    );
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>\n\tgl_FragColor.rgb = min(gl_FragColor.rgb, vec3(${ceiling.toFixed(2)}));`,
      );
    };
    // Each ceiling is a different shader, so it needs its own program.
    material.customProgramCacheKey = () => `orbit-edge-${ceiling.toFixed(2)}`;
    return material;
  }
  const tileEdge = edgeMaterial(1);

  function faceMaterial(
    texture: Texture,
    faceWidth: number,
    faceHeight: number,
    radius: number,
    imageWidth: number,
    imageHeight: number,
    background: string,
    phase: number,
    glow: { value: number },
    shine: number,
    ceiling: number,
  ) {
    return track(
      new ShaderMaterial({
        vertexShader: faceVertex,
        fragmentShader: faceFragment,
        uniforms: {
          uMap: { value: texture },
          uHalfSize: { value: new Vector2(faceWidth / 2, faceHeight / 2) },
          uRadius: { value: radius },
          uImageHalfSize: { value: new Vector2(imageWidth / 2, imageHeight / 2) },
          uBackground: { value: new Color(background) },
          uAccent: { value: accent },
          uGlow: glow,
          uShine: { value: shine },
          uCeiling: { value: ceiling },
          uTime: time,
          uPhase: { value: phase },
        },
      }),
    );
  }

  // Backdrop: drawn first, ignores depth, fills the canvas.
  const backdropUniforms = {
    uBase: { value: new Color(0x080f1c) },
    uGlow: { value: new Color(0x173a5f) },
    uCenter: { value: new Vector2(0.5, 0.5) },
    uAspect: { value: 1 },
    uRadius: { value: 0.4 },
    uReveal: reveal,
  };
  const backdropMaterial = track(
    new ShaderMaterial({
      vertexShader: backdropVertex,
      fragmentShader: backdropFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: backdropUniforms,
    }),
  );
  const backdrop = new Mesh(track(new PlaneGeometry(2, 2)), backdropMaterial);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  // The system group carries the orbital plane's tilt; satellites read their
  // positions from it but stay outside it so their logos always face the viewer.
  const system = new Group();
  scene.add(system);

  const haloIntensity = { value: 0 };
  const haloMaterial = track(
    new ShaderMaterial({
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      uniforms: { uColor: { value: accent }, uIntensity: haloIntensity },
    }),
  );
  const halo = new Mesh(track(new PlaneGeometry(1, 1)), haloMaterial);
  scene.add(halo);

  // Central slab.
  const slabBevel = 0.04;
  const slabFace = SLAB_SIZE - slabBevel * 2;
  const slabGlow = { value: 0 };
  const slabFaceMaterial = faceMaterial(
    track(logoTexture(options.center, anisotropy)),
    slabFace,
    slabFace,
    SLAB_SIZE * 0.17 - slabBevel,
    slabFace,
    slabFace,
    "#080f1c",
    0,
    slabGlow,
    0.55,
    8,
  );
  // ExtrudeGeometry puts the two flat faces in group 0 and the beveled edge in group 1.
  const slab = new Mesh(
    track(slabGeometry(SLAB_SIZE, SLAB_SIZE, SLAB_SIZE * 0.17, 0.16, slabBevel)),
    [slabFaceMaterial, edgeMaterial(1.6)],
  );
  slab.userData.pick = SLAB;
  scene.add(slab);

  // Satellites and their rings.
  const tiles = options.items.map((item) =>
    tileSize(item.image.naturalWidth, item.image.naturalHeight),
  );
  const specs = orbitSpecs(tiles);
  const outerRadius = Math.max(...specs.map((spec) => spec.radius), 2.4);
  const haloDepth = outerRadius + 1;
  const tileBevel = 0.022;
  const satellites: Satellite[] = options.items.map((item, index) => {
    const tile = tiles[index];
    const spec = specs[index];
    if (!tile || !spec) throw new Error(`Orbit item ${item.id} has no orbit`);
    const glow = { value: 0 };
    const head = { value: spec.phase };
    const faceWidth = tile.width - tileBevel * 2;
    const faceHeight = tile.height - tileBevel * 2;
    const cornerRadius = Math.min(tile.width, tile.height) * 0.2;

    // Square marks fill the face; anything else is letterboxed with breathing room.
    const imageAspect = item.image.naturalWidth / item.image.naturalHeight;
    const isSquare = Math.abs(imageAspect - 1) < 0.02;
    const available = isSquare ? 1.02 : 0.8;
    const imageWidth = Math.min(faceWidth, faceHeight * imageAspect) * available;

    const face = faceMaterial(
      track(logoTexture(item.image, anisotropy)),
      faceWidth,
      faceHeight,
      cornerRadius - tileBevel,
      imageWidth,
      imageWidth / imageAspect,
      item.background,
      0.2 + index * 0.23,
      glow,
      0.1,
      0.985,
    );
    const mesh = new Mesh(
      track(slabGeometry(tile.width, tile.height, cornerRadius, 0.07, tileBevel)),
      [face, tileEdge],
    );
    mesh.userData.pick = item.id;
    const body = new Group();
    body.add(mesh);
    scene.add(body);

    const pivot = new Group();
    pivot.rotation.set(spec.inclination, spec.node, 0, "YXZ");
    system.add(pivot);

    const ring = track(
      new ShaderMaterial({
        vertexShader: ringVertex,
        fragmentShader: ringFragment,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: accent },
          uHead: head,
          uGap: { value: (Math.hypot(tile.width, tile.height) / 2 + 0.06) / spec.radius },
          uHighlight: glow,
          uReveal: reveal,
        },
      }),
    );
    // A tube keeps the same apparent width at any viewing angle; a flat band would vanish edge-on.
    const ringGeometry = track(new TorusGeometry(spec.radius, 0.011, 6, 192));
    ringGeometry.rotateX(Math.PI / 2);
    pivot.add(new Mesh(ringGeometry, ring));

    const anchor = new Object3D();
    pivot.add(anchor);

    return {
      id: item.id,
      spec,
      tile,
      pivot,
      anchor,
      body,
      mesh,
      glow,
      head,
      highlight: 0,
      pull: new Vector3(),
    };
  });

  // Dust: one draw call, animated entirely in the vertex shader.
  const dustCount = window.matchMedia("(max-width: 720px)").matches ? 110 : 220;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = MathUtils.lerp(1.35, outerRadius + 0.55, Math.sqrt(random()));
    dustPositions[i * 3 + 1] = random() * Math.PI * 2;
    dustPositions[i * 3 + 2] = (random() - 0.5) * 0.5;
    dustSeeds[i] = random();
  }
  const dustGeometry = track(new BufferGeometry());
  dustGeometry.setAttribute("position", new BufferAttribute(dustPositions, 3));
  dustGeometry.setAttribute("aSeed", new BufferAttribute(dustSeeds, 1));
  const dustPointScale = { value: 1 };
  const dustMaterial = track(
    new ShaderMaterial({
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: accent },
        uTime: time,
        uPointScale: dustPointScale,
        uReveal: reveal,
      },
    }),
  );
  const dust = new Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false; // positions hold polar coordinates, not the drawn positions
  system.add(dust);

  // Post-processing. One multisampled HDR buffer: the scene renders into it,
  // bloom adds onto it, and the finish pass writes it to the canvas.
  const deviceRatio = () => Math.min(window.devicePixelRatio || 1, 2);
  const composer = new EffectComposer(
    renderer,
    new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: deviceRatio() > 1.5 ? 2 : 4 }),
  );
  const renderPass = new RenderPass(scene, camera);
  // Threshold 1.0: only the overbright rings, rims and highlights bloom, never a white logo tile.
  const bloomPass = new UnrealBloomPass(new Vector2(1, 1), 0.62, 0.55, 1);
  // ShaderPass clones the shader's uniforms, so update them through the pass.
  const finishPass = new ShaderPass(FinishShader);
  const finishTime = finishPass.uniforms.uTime as { value: number };
  const finishFade = finishPass.uniforms.uFade as { value: number[] };
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(finishPass);

  // State.
  const timer = new Timer();
  timer.connect(document);
  const raycaster = new Raycaster();
  const pickables: Mesh[] = [slab, ...satellites.map((satellite) => satellite.mesh)];
  const pointer = {
    ndc: new Vector2(),
    client: new Vector2(),
    lastClientX: 0,
    inside: false,
    overControl: false,
  };
  const scratch = {
    position: new Vector3(),
    target: new Vector3(),
    wobble: new Quaternion(),
    euler: new Euler(),
  };
  let disposed = false;
  let compiled = false;
  let active = true;
  let reduced = options.reducedMotion;
  let ready = false;
  let pixelBudget = window.matchMedia("(pointer: coarse)").matches ? 1.7e6 : 2.6e6;
  let pixelsPerUnit = 1;
  let systemScale = 1;
  let hostRect = host.getBoundingClientRect();
  const slotCenter = new Vector2();
  let pointerTarget: string | null = null;
  let externalHighlight: string | null = null;
  let highlighted: string | null = null;
  let timeScale = 1;
  /** How far the whole system has turned. Every satellite adds this to its own starting angle. */
  let orbit = 0;
  let spin = 0;
  let spinVelocity = 0;
  let pulse = 0;
  let scrollBoost = 0;
  let lastScrollY = window.scrollY;
  const lean = new Vector2();
  let pendingFrame = 0;
  let slowFrames = 0;
  let frameCount = 0;
  let frameTime = 0;

  function layout() {
    if (disposed) return;
    hostRect = host.getBoundingClientRect();
    const slotRect = slot.getBoundingClientRect();
    const width = Math.round(hostRect.width);
    const height = Math.round(hostRect.height);
    if (width < 2 || height < 2 || slotRect.width < 2) return;

    // Fill rate scales with the pixel ratio squared, so cap the total pixel count as well.
    const ratio = Math.min(deviceRatio(), Math.sqrt(pixelBudget / (width * height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    // Bloom is blurred light, so it gains nothing from a dense screen's extra pixels.
    bloomPass.setSize(width * Math.min(ratio, 1), height * Math.min(ratio, 1));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    // Let the rings spill a little past the slot's sides, but keep them clear of the legend below.
    const fitWidth = slotRect.width * 1.1;
    const fitHeight = slotRect.height * 0.98;
    const fit = fitSystem(fitWidth, fitHeight, specs, tiles);
    const unitsPerPixel = VIEW_HEIGHT / height;
    pixelsPerUnit = fit.scale;
    systemScale = fit.scale * unitsPerPixel;
    slotCenter.set(slotRect.left + slotRect.width / 2, slotRect.top + slotRect.height / 2);
    system.position.set(
      (slotCenter.x - (hostRect.left + hostRect.width / 2)) * unitsPerPixel,
      (hostRect.top + hostRect.height / 2 - slotCenter.y) * unitsPerPixel,
      0,
    );
    system.rotation.set(ELEVATION, 0, fit.roll, "ZXY");

    backdropUniforms.uCenter.value.set(
      (slotCenter.x - hostRect.left) / hostRect.width,
      1 - (slotCenter.y - hostRect.top) / hostRect.height,
    );
    backdropUniforms.uAspect.value = width / height;
    backdropUniforms.uRadius.value = (Math.max(slotRect.width, slotRect.height) * 0.62) / height;

    // The canvas fades out over the room it has past the system. Where the stage
    // cuts it short, as at the sides of a phone, a full fade would eat into the tiles.
    const fade = (room: number, size: number) => MathUtils.clamp(room / size, 0.005, 0.14);
    finishFade.value = [
      fade(slotCenter.x - fitWidth / 2 - hostRect.left, hostRect.width),
      fade(hostRect.bottom - slotCenter.y - fitHeight / 2, hostRect.height),
      fade(hostRect.right - slotCenter.x - fitWidth / 2, hostRect.width),
      fade(slotCenter.y - fitHeight / 2 - hostRect.top, hostRect.height),
    ];
    // gl_PointSize is in drawing-buffer pixels: world size × buffer height ÷ (2 tan(fov/2) × depth).
    dustPointScale.value =
      (0.034 * systemScale * height * ratio) / (2 * Math.tan(MathUtils.degToRad(FOV / 2)));
    invalidate();
  }

  function pick(): string | null {
    raycaster.setFromCamera(pointer.ndc, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    return hit ? (hit.object.userData.pick as string) : null;
  }

  function setPointer(event: PointerEvent | MouseEvent) {
    hostRect = host.getBoundingClientRect();
    // A pointer that just arrived has no velocity yet.
    if (!pointer.inside) pointer.lastClientX = event.clientX;
    pointer.client.set(event.clientX, event.clientY);
    pointer.ndc.set(
      ((event.clientX - hostRect.left) / hostRect.width) * 2 - 1,
      -((event.clientY - hostRect.top) / hostRect.height) * 2 + 1,
    );
    pointer.overControl =
      event.target instanceof Element && event.target.closest(INTERACTIVE) !== null;
  }

  function applyHighlight() {
    const next =
      pointerTarget !== null && pointerTarget !== SLAB ? pointerTarget : externalHighlight;
    if (next === highlighted) return;
    highlighted = next;
    options.onHighlight(next);
  }

  function step(delta: number) {
    if (!reduced) time.value += delta;
    reveal.value = reduced ? 1 : Math.min(1, reveal.value + delta / 1.7);
    const burst = 1 - (1 - reveal.value) ** 3;
    const ease = (rate: number) => (reduced ? 1 : damp(rate, delta));

    // Hover: the satellites move under a still pointer, so test every frame it is inside.
    const previousTarget = pointerTarget;
    pointerTarget = pointer.inside && !pointer.overControl ? pick() : null;
    if (pointerTarget !== previousTarget) {
      events.style.cursor = pointerTarget === null ? "" : "pointer";
      applyHighlight();
    }

    // Slow the whole system while a satellite is highlighted so it is easy to read and click.
    timeScale += ((highlighted === null ? 1 : 0.1) - timeScale) * ease(5);

    // Central slab: sways on its own, leans toward the pointer, and spins when flicked or clicked.
    const pointerVelocity =
      delta > 0 ? (pointer.client.x - pointer.lastClientX) / Math.max(delta, 0.008) : 0;
    pointer.lastClientX = pointer.client.x;
    const offsetX = (pointer.client.x - slotCenter.x) / pixelsPerUnit;
    const offsetY = (slotCenter.y - pointer.client.y) / pixelsPerUnit;
    const near = pointer.inside
      ? 1 - MathUtils.smoothstep(Math.hypot(offsetX, offsetY), 0.9, 2.4)
      : 0;
    if (reduced) {
      spin = 0;
      spinVelocity = 0;
      pulse = 0;
      scrollBoost = 0;
    } else {
      spinVelocity = MathUtils.clamp(spinVelocity + pointerVelocity * 0.012 * delta * near, -9, 9);
      spinVelocity *= Math.exp(-1.5 * delta);
      spin += spinVelocity * delta;
      // Both faces carry the logo, so any half turn is a resting pose.
      const rest = Math.round(spin / Math.PI) * Math.PI;
      spin +=
        (rest - spin) *
        damp(5, delta) *
        (1 - MathUtils.smoothstep(Math.abs(spinVelocity), 0.4, 1.8));
      pulse *= Math.exp(-5 * delta);
      scrollBoost *= Math.exp(-2 * delta);
    }
    lean.x += (MathUtils.clamp(-offsetY * 0.09, -0.2, 0.2) * near - lean.x) * ease(6);
    lean.y += (MathUtils.clamp(offsetX * 0.11, -0.24, 0.24) * near - lean.y) * ease(6);

    const t = time.value;
    slab.position.copy(system.position);
    slab.position.y += Math.sin(t * 0.8) * 0.045 * systemScale;
    slab.scale.setScalar(systemScale * (0.72 + 0.28 * burst) * (1 + 0.07 * pulse));
    slab.rotation.set(
      Math.sin(t * 0.37 + 1) * 0.07 + lean.x,
      Math.sin(t * 0.5) * 0.2 + lean.y + spin,
      Math.sin(t * 0.29) * 0.02,
    );

    // The halo is additive, so it sits behind every orbit: in front of a tile it would
    // lift a white logo over the bloom threshold. Scale it up to cancel the extra distance.
    halo.position.copy(system.position);
    halo.position.z = -haloDepth * systemScale;
    halo.scale.setScalar(systemScale * 6.4 * (1 + (haloDepth * systemScale) / CAMERA_DISTANCE));
    haloIntensity.value = burst * (0.8 + 0.08 * Math.sin(t * 0.9) + 0.5 * pulse);

    // The satellites turn together: one shared angle keeps them evenly spaced, so they never meet.
    if (!reduced) {
      orbit += delta * (ORBIT_SPEED * timeScale * (1 + scrollBoost) + 0.12 * spinVelocity);
      orbit %= Math.PI * 2;
    }
    system.scale.setScalar(systemScale);
    for (const satellite of satellites) {
      const { spec } = satellite;
      const angle = spec.phase + orbit;
      // The satellites fly out from behind the logo as the scene reveals.
      satellite.pivot.scale.setScalar(0.3 + 0.7 * burst);
      satellite.anchor.position.set(
        Math.cos(angle) * spec.radius,
        0,
        Math.sin(angle) * spec.radius,
      );
      satellite.head.value = angle;
    }
    system.updateMatrixWorld(true);

    for (const [index, satellite] of satellites.entries()) {
      const isHighlighted = satellite.id === highlighted;
      satellite.highlight += ((isHighlighted ? 1 : 0) - satellite.highlight) * ease(9);
      satellite.anchor.getWorldPosition(scratch.position);

      // A hovered tile drifts a little toward the pointer.
      scratch.target.set(0, 0, 0);
      if (isHighlighted && pointerTarget === satellite.id) {
        raycaster.ray.at(
          (scratch.position.z - raycaster.ray.origin.z) / raycaster.ray.direction.z,
          scratch.target,
        );
        scratch.target
          .sub(scratch.position)
          .multiplyScalar(0.3)
          .clampLength(0, 0.16 * systemScale);
        scratch.target.z = 0;
      }
      satellite.pull.lerp(scratch.target, ease(7));

      const calm = reduced ? 0 : 1 - satellite.highlight;
      const phase = index * 1.7;
      scratch.euler.set(
        Math.sin(t * 0.9 + phase) * 0.16 * calm,
        Math.sin(t * 0.7 + phase * 2) * 0.24 * calm,
        Math.sin(t * 0.5 + phase) * 0.05 * calm,
      );
      satellite.body.position.copy(scratch.position).add(satellite.pull);
      satellite.body.quaternion
        .copy(camera.quaternion)
        .multiply(scratch.wobble.setFromEuler(scratch.euler));
      satellite.body.scale.setScalar(systemScale * burst * (1 + 0.18 * satellite.highlight));

      satellite.glow.value = satellite.highlight;

      if (isHighlighted) {
        const depthScale = CAMERA_DISTANCE / (CAMERA_DISTANCE - satellite.body.position.z);
        const halfHeight =
          (satellite.tile.height / 2) *
          pixelsPerUnit *
          depthScale *
          (1 + 0.18 * satellite.highlight);
        scratch.target.copy(satellite.body.position).project(camera);
        options.onTrack(
          hostRect.left + (scratch.target.x * 0.5 + 0.5) * hostRect.width,
          hostRect.top + (0.5 - scratch.target.y * 0.5) * hostRect.height + halfHeight,
        );
      }
    }

    slabGlow.value += ((pointerTarget === SLAB ? 0.55 : 0) + pulse - slabGlow.value) * ease(8);
    finishTime.value = t;
  }

  function render() {
    composer.render();
    if (!ready) {
      ready = true;
      options.onReady();
    }
  }

  function tune(delta: number) {
    // Shed resolution, then bloom, if the device cannot hold a steady frame rate.
    frameTime += delta;
    if (++frameCount < 90) return;
    slowFrames = frameTime / frameCount > 1 / 40 ? slowFrames + 1 : 0;
    frameTime = 0;
    frameCount = 0;
    if (slowFrames < 2) return;
    slowFrames = 0;
    if (pixelBudget > 0.7e6) {
      pixelBudget *= 0.6;
      layout();
    } else {
      bloomPass.enabled = false;
    }
  }

  function frame() {
    timer.update();
    const delta = Math.min(timer.getDelta(), 0.1);
    step(delta);
    render();
    tune(delta);
  }

  /** With reduced motion nothing animates, so frames are drawn only when something changed. */
  function invalidate() {
    if (!reduced || !active || !compiled || disposed || pendingFrame !== 0) return;
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0;
      if (disposed) return;
      step(0);
      render();
    });
  }

  function updateLoop() {
    renderer.setAnimationLoop(active && compiled && !reduced && !disposed ? frame : null);
    invalidate();
  }

  /**
   * Compiles the scene's shaders before the first frame needs them. Where the
   * browser can compile in the background, the page stays responsive meanwhile.
   */
  async function start() {
    // The passes draw their materials on a quad without normals, and a program
    // is specific to the attributes it is given, so compile them on the same.
    const geometry = new PlaneGeometry(2, 2).deleteAttribute("normal");
    const quad = (material: Material) => new Mesh(geometry, material);
    const bloom = new Scene().add(
      quad(bloomPass.materialHighPassFilter),
      ...bloomPass.separableBlurMaterials.map(quad),
      quad(bloomPass.compositeMaterial),
      quad(bloomPass.blendMaterial),
    );
    const finish = new Scene().add(quad(finishPass.material));

    // A program is built for what it draws into: the scene and the bloom draw
    // into the composer's HDR buffers, the finish pass onto the canvas.
    renderer.setRenderTarget(composer.readBuffer);
    const ready = [renderer.compileAsync(scene, camera), renderer.compileAsync(bloom, camera)];
    renderer.setRenderTarget(null);
    ready.push(renderer.compileAsync(finish, camera));
    await Promise.all(ready);
    if (disposed) return;
    compiled = true;
    updateLoop();
  }

  const onPointerMove = (event: PointerEvent) => {
    setPointer(event);
    // Touch has no hover; a tap is handled by the click listener.
    pointer.inside = event.pointerType !== "touch";
    invalidate();
  };
  const onPointerLeave = () => {
    pointer.inside = false;
    invalidate();
  };
  const onClick = (event: MouseEvent) => {
    setPointer(event);
    if (pointer.overControl || window.getSelection()?.isCollapsed === false) return;
    const target = pick();
    if (target === SLAB) {
      if (!reduced) {
        // Pressing one side pushes that side away from the viewer.
        spinVelocity += pointer.client.x < slotCenter.x ? -9 : 9;
        pulse = 1;
      }
    } else if (target !== null) {
      options.onSelect(target);
    }
  };
  const onScroll = () => {
    scrollBoost = Math.min(2.5, scrollBoost + Math.abs(window.scrollY - lastScrollY) * 0.004);
    lastScrollY = window.scrollY;
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
  };
  // A context lost while compiling takes the programs with it, so compile again.
  const onContextRestored = () => (compiled ? updateLoop() : void start());

  events.addEventListener("pointermove", onPointerMove, { passive: true });
  events.addEventListener("pointerleave", onPointerLeave);
  events.addEventListener("pointercancel", onPointerLeave);
  events.addEventListener("click", onClick);
  window.addEventListener("scroll", onScroll, { passive: true });
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  const resizeObserver = new ResizeObserver(layout);
  resizeObserver.observe(host);
  resizeObserver.observe(slot);

  layout();
  void start();

  return {
    setHighlight(id) {
      externalHighlight = id;
      applyHighlight();
      invalidate();
    },
    setReducedMotion(next) {
      reduced = next;
      updateLoop();
    },
    setActive(next) {
      active = next;
      updateLoop();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      cancelAnimationFrame(pendingFrame);
      resizeObserver.disconnect();
      timer.dispose();
      events.removeEventListener("pointermove", onPointerMove);
      events.removeEventListener("pointerleave", onPointerLeave);
      events.removeEventListener("pointercancel", onPointerLeave);
      events.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      events.style.cursor = "";

      for (const resource of disposables) resource.dispose();
      bloomPass.dispose();
      finishPass.dispose();
      renderPass.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
