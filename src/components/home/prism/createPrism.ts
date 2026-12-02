// The only module that imports three. It is loaded with a dynamic import, so three is not in any
// page's first download. Geometry, sizes and colours follow the reference draft's init3D and
// frame functions. The camera distance and the timing of a turn are from decision A17.
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LinearSRGBColorSpace,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
} from 'three';
import { cameraDistance, faceAt, peekAt, rotationFor, turnAt } from '@/lib/prism-math';
import { drawFaces, FACE_HEIGHT, FACE_WIDTH, type Face, type FaceFonts } from './drawFaces';

export type PrismOptions = {
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  context: WebGL2RenderingContext;
  faces: ReadonlyArray<Face>;
  fonts: FaceFonts;
  active: number;
  reducedMotion: () => boolean;
  /** False while the scene is on the page but cannot be seen. */
  canRender: () => boolean;
  /** False while the scene is still fading in. */
  fullyShown: () => boolean;
  onPeek: () => void;
  onContextLost: (lost: boolean) => void;
};

export type Prism = {
  setActive(index: number): void;
  /** Turns by hand, from where the drag began. */
  drag(radians: number): void;
  /** Ends a drag and returns the face now nearest the front. */
  release(): number;
  dispose(): void;
};

/*
 * The reference was written for three r128, which differs in two ways that change the picture.
 * Lights: r128 effectively multiplied them by pi (see "Updates to lighting in r155").
 * Colours: r128 took hex material colours as linear values and encoded them on output.
 */
const LIGHT_SCALE = Math.PI;
const color = (hex: number) => new Color().setHex(hex, LinearSRGBColorSpace);

export function createPrism(options: PrismOptions): Prism {
  const { container, canvas, context, faces, fonts, reducedMotion } = options;

  const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 5.6);
  scene.add(new AmbientLight(0xffffff, 0.62 * LIGHT_SCALE));
  const key = new DirectionalLight(0xffffff, 0.75 * LIGHT_SCALE);
  key.position.set(0.4, 0.6, 2);
  scene.add(key);

  const sheet = document.createElement('canvas');
  sheet.width = FACE_WIDTH * 6;
  sheet.height = FACE_HEIGHT;
  drawFaces(sheet, faces, fonts);
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const RADIUS = 1.08;
  const HEIGHT = 1.62;
  const cylinder = new CylinderGeometry(RADIUS, RADIUS, HEIGHT, 6, 1, false);
  const body = cylinder.toNonIndexed();
  cylinder.dispose();
  body.computeVertexNormals();
  body.clearGroups();
  body.addGroup(0, 36, 0); // the six sides: two triangles each
  body.addGroup(36, body.attributes.position!.count - 36, 1); // top and bottom
  const prism = new Mesh(body, [
    new MeshLambertMaterial({ map: texture }),
    new MeshLambertMaterial({ color: color(0x3d5cff) }),
  ]);
  const outline = new CylinderGeometry(RADIUS * 1.002, RADIUS * 1.002, HEIGHT * 1.002, 6, 1, false);
  const edges = new LineSegments(
    new EdgesGeometry(outline),
    new LineBasicMaterial({ color: color(0x8fa2ff) }),
  );
  outline.dispose();
  const group = new Group();
  group.add(prism, edges);
  group.rotation.x = 0.14;
  scene.add(group);

  const rings = new Group();
  [
    [1.55, 0.007, -1.02],
    [1.9, 0.004, -1.02],
    [1.55, 0.004, 1.02],
  ].forEach(([radius, tube, y], index) => {
    const ring = new Mesh(
      new TorusGeometry(radius, tube, 8, 160),
      new MeshBasicMaterial({
        color: color(index ? 0x3d5cff : 0x8fa2ff),
        transparent: true,
        opacity: index ? 0.6 : 0.85,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y!;
    rings.add(ring);
  });
  rings.rotation.x = 0.14;
  scene.add(rings);

  const STAR_COUNT = 700;
  const positions = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 3 + Math.random() * 5;
    const a = Math.random() * Math.PI * 2;
    const b = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(b) * Math.cos(a);
    positions[i * 3 + 1] = r * Math.cos(b) * 0.7;
    positions[i * 3 + 2] = r * Math.sin(b) * Math.sin(a) - 2;
  }
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute('position', new BufferAttribute(positions, 3));
  const stars = new Points(
    starGeometry,
    new PointsMaterial({ color: color(0x8fa2ff), size: 0.03, transparent: true, opacity: 0.7 }),
  );
  scene.add(stars);

  let rotation = rotationFor(options.active, rotationFor(0, 0));
  let turn = { from: rotation, to: rotation, startedAt: 0 };
  let peekStartedAt: number | null = null;
  let peeked = false;
  let mostlyOnScreen = false;
  let dragFrom: number | null = null;
  const pointer = { x: 0, y: 0 };
  const startedAt = performance.now();
  let frame = 0;
  let onScreen = false;
  let lost = false;
  let disposed = false;

  const size = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = cameraDistance(width / height);
    camera.updateProjectionMatrix();
  };

  const render = () => {
    frame = requestAnimationFrame(render);
    if (lost || !options.canRender()) return;
    const still = reducedMotion();
    const now = performance.now();
    if (dragFrom === null) {
      rotation = still ? turn.to : turnAt(turn.from, turn.to, now - turn.startedAt);
    }
    // The first time the prism is well in view, it turns a little and back, to show that it can.
    if (!peeked && mostlyOnScreen && !still && options.fullyShown()) {
      peeked = true;
      peekStartedAt = now;
      options.onPeek();
    }
    group.rotation.y = rotation + (peekStartedAt === null || still ? 0 : peekAt(now - peekStartedAt));

    const seconds = still ? 0 : (performance.now() - startedAt) / 1000;
    const float = Math.sin(seconds * 0.9) * 0.04;
    group.position.y = float;
    rings.position.y = float;
    stars.rotation.y = seconds * 0.015;

    if (still) {
      camera.position.x = 0;
      camera.position.y = 0;
    } else {
      camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.06;
      camera.position.y += (-pointer.y * 0.25 - camera.position.y) * 0.06;
    }
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  // The loop runs only while the tab is visible and the scene is on screen.
  const syncLoop = () => {
    const run = !disposed && onScreen && !document.hidden;
    if (run && !frame) frame = requestAnimationFrame(render);
    if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const visibility = new IntersectionObserver(
    (entries) => {
      const latest = entries[entries.length - 1]!;
      onScreen = latest.isIntersecting;
      mostlyOnScreen = latest.intersectionRatio >= 0.6;
      syncLoop();
    },
    { threshold: [0, 0.6] },
  );
  visibility.observe(container);
  document.addEventListener('visibilitychange', syncLoop);
  const resizing = new ResizeObserver(size);
  resizing.observe(container);

  const onPointerMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const onLost = () => {
    lost = true;
    options.onContextLost(true);
  };
  const onRestored = () => {
    lost = false;
    options.onContextLost(false);
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  container.prepend(canvas);
  size();

  return {
    setActive(index) {
      const to = rotationFor(index, rotation);
      if (Math.abs(to - turn.to) < 1e-6 && dragFrom === null) return;
      turn = { from: rotation, to, startedAt: performance.now() };
    },
    drag(radians) {
      peekStartedAt = null;
      dragFrom ??= rotation;
      rotation = dragFrom + radians;
    },
    release() {
      dragFrom = null;
      // wherever the hand left it, until setActive says where to go
      turn = { from: rotation, to: rotation, startedAt: 0 };
      return faceAt(rotation, faces.length);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      syncLoop();
      visibility.disconnect();
      resizing.disconnect();
      document.removeEventListener('visibilitychange', syncLoop);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof LineSegments || object instanceof Points) {
          object.geometry.dispose();
          for (const material of [object.material].flat()) material.dispose();
        }
      });
      texture.dispose();
      renderer.dispose();
      // Frees the context now; browsers allow only a limited number at once.
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
