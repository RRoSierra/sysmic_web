/* ==========================================================================
   robot-viewer.js — visor 3D del robot SSL (URDF) con vista explotada por scroll
   Uses: three.js r170 + urdf-loader 0.13.1 (import map), anime.js 3.2.2 (UMD)

   Uso: <canvas data-robot-viewer data-mode="explode|turntable"
                data-urdf="…/robot.urdf" data-models="…/models/"
                data-etiquetas='{"chasis":"Chasis", …}'>
   El canvas vive dentro de un .robot-stage. Si no hay WebGL, el modelo no
   carga o el usuario pide movimiento reducido, el stage recibe .robot--estatico
   y el CSS muestra la foto y las tarjetas en lista.
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ---------------------------------------------------------------------------
// EXPLODE_GROUPS: material-name prefix → { offset }
// All meshes whose material name starts with a group's prefix share that offset.
// ---------------------------------------------------------------------------
const EXPLODE_GROUPS = {
  chasis: {
    prefixes: ['base_back', 'base_front', 'base_lateral', 'base_link',
               'base_dado', 'base_motor', 'base_cap'],
    offset: new THREE.Vector3(0, 0, 0)
  },
  carroceria: {
    prefixes: ['base_case_body', 'base_case_top', 'base_corona'],
    offset: new THREE.Vector3(0, 3, 0)
  },
  electronica: {
    prefixes: ['board'],
    offset: new THREE.Vector3(0, 1.5, 0)
  },
  bateria: {
    prefixes: ['battery'],
    offset: new THREE.Vector3(-3, 0, 0)
  },
  dribbler: {
    prefixes: ['dribbler_base', 'dribbler_motor', 'dribbler_tapa'],
    offset: new THREE.Vector3(0, 0, 3)
  },
  kicker: {
    prefixes: ['soportesolenoide'],
    offset: new THREE.Vector3(2, 0, 2)
  },
  ruedas: {
    prefixes: ['wheel_base', 'wheel_ring', 'wheel_top', 'wheely',
               'goma', 'part_2', 'part_3', 'part_4', 'part_5', 'part_6',
               'r_acople'],
    // `radial`: per-mesh horizontal push (same author-units as offsets) —
    // the four wheels sit at different corners, so they cannot share one offset.
    radial: 2
  }
};

// Señal para el respaldo inline de robot-canvas.html: los imports cargaron
window.__robotViewer = true;

const MAX_PIXEL_RATIO = 2;
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const ACCENT = 0x86c3ef;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

async function loadURDF(urdfUrl, modelsUrl) {
  // Mapeado en el import map al código fuente, así comparte la misma instancia de three
  const { default: URDFLoader } = await import('urdf-loader');

  const loader = new URDFLoader();
  // URDF refs use package://assets/<file>.stl → served from the models dir
  loader.packages = { assets: modelsUrl };
  loader.fetchOptions = { mode: 'cors' };

  return new Promise((resolve, reject) => {
    loader.load(urdfUrl, resolve, undefined, reject);
  });
}

// Materiales estilo estudio por grupo; se respetan los colores vivos (patrón de visión)
const GROUP_COLORS = {
  chasis: 0x2a3038, carroceria: 0xc9d0d8, electronica: 0x86c3ef, bateria: 0x1d2228,
  dribbler: 0x3b4450, kicker: 0x6b7682, ruedas: 0x9aa3ad
};

function restyle(mesh, groupName) {
  const old = mesh.material;
  const hsl = { h: 0, s: 0, l: 0 };
  if (old && old.color) old.color.getHSL(hsl);
  const vivid = hsl.s > 0.6 && hsl.l > 0.35;
  mesh.material = new THREE.MeshStandardMaterial({
    color: vivid ? old.color : GROUP_COLORS[groupName],
    metalness: groupName === 'carroceria' || groupName === 'ruedas' ? 0.6 : 0.3,
    roughness: 0.45
  });
}

function groupOf(mesh) {
  const matName = ((mesh.material && mesh.material.name) || '').toLowerCase();
  for (const [groupName, group] of Object.entries(EXPLODE_GROUPS)) {
    if (group.prefixes.some((p) => matName.includes(p.toLowerCase()))) return groupName;
  }
  return 'chasis';
}

export async function initRobotViewer(canvas, opts = {}) {
  const mode = opts.mode || 'explode';
  const stage = canvas.closest('.robot-stage');
  const etiquetas = JSON.parse(canvas.dataset.etiquetas || '{}');

  // Movimiento reducido solo desactiva el explode por scroll; el giro lento
  // del inicio también se apaga, pero el modelo estático sigue visible.
  if (!hasWebGL() || (REDUCED_MOTION && mode === 'explode')) {
    stage && stage.classList.add('robot--estatico');
    return;
  }

  // -------------------------------------------------------------------------
  // Scene setup
  // -------------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
  camera.position.set(8, 6, 10);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  // Zoom con la rueda secuestraría el scroll de la página, que es lo que mueve el explode
  controls.enableZoom = false;
  controls.autoRotate = mode === 'turntable' && !REDUCED_MOTION;
  controls.autoRotateSpeed = 1.2;

  // Luz de estudio: key cálida, fill azul del logo, rim desde atrás
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.1));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
  keyLight.position.set(5, 8, 6);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(ACCENT, 0.7);
  fillLight.position.set(-4, 3, -5);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xffffff, 0.8);
  rimLight.position.set(0, 4, -8);
  scene.add(rimLight);

  // Pivote: el scroll gira suavemente todo el ensamblaje (efecto "cámara orbitando")
  const pivot = new THREE.Group();
  scene.add(pivot);

  const meshGroupMap = new Map(); // mesh.uuid → groupName
  const originalPositions = new Map(); // mesh.uuid → THREE.Vector3
  let meshes = [];
  // Offsets in EXPLODE_GROUPS were authored for a robot of radius ≈1.5; rescaled at runtime.
  let modelRadius = 1.5;

  // Zoom dinámico: cerca con el robot armado, lejos al desarmarse
  const ZOOM_NEAR = 1.45;
  const ZOOM_FAR = 3.2;
  const baseCenter = new THREE.Vector3();
  let baseDist = 0;
  let explodeT = 0; // 0 = armado, 1 = desarmado
  let pasoActivo = null;
  const groupMeshes = {}; // groupName → meshes

  // Frame the camera around whatever the robot's real size is
  // (URDF units are meters: the SSL bot is ~0.18 units).
  function fitCameraToRobot(root) {
    root.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(root);
    const sphere = bbox.getBoundingSphere(new THREE.Sphere());
    modelRadius = Math.max(sphere.radius, 0.001);
    controls.target.copy(sphere.center);
    const fovRad = THREE.MathUtils.degToRad(camera.fov / 2);
    baseCenter.copy(sphere.center);
    baseDist = sphere.radius / Math.tan(fovRad);
    const dist = baseDist * (mode === 'explode' ? ZOOM_NEAR : 1.35);
    camera.position.set(
      sphere.center.x + dist * 0.55,
      sphere.center.y + dist * 0.45,
      sphere.center.z + dist * 0.85
    );
    camera.near = Math.max(sphere.radius / 100, 0.001);
    camera.far = sphere.radius * 60;
    camera.updateProjectionMatrix();
  }

  function buildExplodeMap(root) {
    meshes = [];
    root.traverse((child) => { if (child.isMesh) meshes.push(child); });
    meshes.forEach((mesh) => {
      const g = groupOf(mesh);
      meshGroupMap.set(mesh.uuid, g);
      (groupMeshes[g] = groupMeshes[g] || []).push(mesh);
      originalPositions.set(mesh.uuid, mesh.position.clone());
      restyle(mesh, g);
    });
  }

  // anime.js timeline (paused, seek by scroll)
  function createExplodeTimeline() {
    if (typeof anime === 'undefined') {
      console.warn('anime.js not loaded, explode disabled');
      return null;
    }
    const tl = anime.timeline({ autoplay: false, easing: 'easeInOutCubic' });
    const scale = modelRadius / 1.5;

    meshes.forEach((mesh) => {
      const group = EXPLODE_GROUPS[meshGroupMap.get(mesh.uuid)];
      if (!group.radial && group.offset.length() < 0.01) return;
      const orig = originalPositions.get(mesh.uuid);
      let worldOffset;
      if (group.radial) {
        // Direction = mesh XZ position minus the framed robot center, so each
        // wheel flies out along its own mounting angle; Y stays 0 (height kept).
        const wp = mesh.getWorldPosition(new THREE.Vector3());
        const dx = wp.x - pivot.position.x;
        const dz = wp.z - pivot.position.z;
        const horiz = Math.hypot(dx, dz);
        worldOffset = horiz > 1e-6
          ? new THREE.Vector3((dx / horiz) * group.radial * scale, 0, (dz / horiz) * group.radial * scale)
          : new THREE.Vector3(group.radial * scale, 0, 0);
      } else {
        worldOffset = group.offset.clone().multiplyScalar(scale);
      }
      // Convert the world-space offset into the mesh's local space
      const parentQuat = new THREE.Quaternion();
      mesh.parent.getWorldQuaternion(parentQuat);
      const target = orig.clone().add(worldOffset.applyQuaternion(parentQuat.invert()));
      tl.add({ targets: mesh.position, x: target.x, y: target.y, z: target.z, duration: 1000 }, 0);
    });
    return tl;
  }

  // Scroll → progress → timeline.seek + giro del pivote + barra de pasos
  function setupScrollSync(timeline) {
    if (!stage) return;
    const barra = stage.querySelector('.robot-progreso__barra');
    function onScroll() {
      const rect = stage.getBoundingClientRect();
      const span = stage.offsetHeight - window.innerHeight;
      const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, span)));
      // El explode ocurre en el primer 60 % del recorrido; el resto deja leer las tarjetas
      explodeT = Math.min(1, p / 0.6);
      if (timeline) timeline.seek(explodeT * timeline.duration);
      marcarPasoActivo();
      pivot.rotation.y = -0.5 + p * 1.2;
      if (barra) barra.style.transform = `scaleX(${p})`;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Paso activo = tarjeta más cercana al centro de la pantalla
  const pasos = stage ? [...stage.querySelectorAll('.robot-paso')] : [];
  function marcarPasoActivo() {
    let mejor = null;
    let mejorD = Infinity;
    pasos.forEach((paso) => {
      const r = paso.querySelector('.robot-paso__tarjeta').getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - window.innerHeight / 2);
      if (d < mejorD) { mejorD = d; mejor = paso; }
    });
    // Solo activa si la tarjeta está razonablemente centrada
    if (mejorD > window.innerHeight * 0.45) mejor = null;
    if (mejor !== pasoActivo) {
      pasoActivo && pasoActivo.classList.remove('activo');
      mejor && mejor.classList.add('activo');
      pasoActivo = mejor;
    }
  }

  function aplicarZoom() {
    if (!baseDist) return;
    const e = explodeT * explodeT * (3 - 2 * explodeT); // smoothstep
    const dist = baseDist * (ZOOM_NEAR + (ZOOM_FAR - ZOOM_NEAR) * e);
    // La carrocería sube al desarmarse: subir también el encuadre
    const target = baseCenter.clone();
    target.y += modelRadius * 0.9 * e;
    // Conserva la dirección si el usuario giró el modelo
    const dir = camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(dir, dist);
  }

  // Trazo de cobre: del pad de la tarjeta activa a la pieza que describe
  const traza = stage && stage.querySelector('.robot-traza');
  const trazaPath = traza && traza.querySelector('path');
  const trazaPad = traza && traza.querySelector('circle');
  const sticky = stage && stage.querySelector('.robot-sticky');
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  function dibujarTraza() {
    if (!trazaPath) return;
    const meshesGrupo = pasoActivo && groupMeshes[pasoActivo.dataset.grupo];
    if (!meshesGrupo || window.innerWidth <= 700) {
      trazaPath.style.strokeDashoffset = 1;
      trazaPad.style.opacity = 0;
      return;
    }
    const sr = sticky.getBoundingClientRect();
    const cr = pasoActivo.querySelector('.robot-paso__tarjeta').getBoundingClientRect();
    const ax = cr.left - sr.left;
    const ay = cr.top - sr.top + 35; // altura del pad ::before
    const toScreen = (v3) => {
      const v = v3.project(camera);
      return [(v.x + 1) / 2 * sr.width, (1 - v.y) / 2 * sr.height];
    };
    let px;
    let py;
    if (EXPLODE_GROUPS[pasoActivo.dataset.grupo].radial) {
      // Ruedas: 4 piezas en las esquinas; apuntar a la más cercana a la tarjeta
      let mejor = Infinity;
      meshesGrupo.forEach((m) => {
        const [x, y] = toScreen(tmp.setFromObject(m).getCenter(new THREE.Vector3()));
        const d = Math.hypot(x - ax, y - ay);
        if (d < mejor) { mejor = d; px = x; py = y; }
      });
    } else {
      box.makeEmpty();
      meshesGrupo.forEach((m) => box.union(tmp.setFromObject(m)));
      [px, py] = toScreen(box.getCenter(new THREE.Vector3()));
    }
    // Ruta tipo PCB: horizontal, diagonal a 45°, horizontal
    const x1 = ax - 30;
    const dy = py - ay;
    const x2 = x1 - Math.abs(dy);
    const d = x2 > px
      ? `M${ax},${ay} H${x1} L${x2},${py} H${px}`
      : `M${ax},${ay} H${x1} L${px},${py}`;
    trazaPath.setAttribute('d', d);
    // Se dibuja a medida que la tarjeta llega al centro
    const centro = Math.abs(cr.top + cr.height / 2 - window.innerHeight / 2);
    const t = Math.max(0, Math.min(1, 1 - centro / (window.innerHeight * 0.3)));
    trazaPath.style.strokeDashoffset = 1 - t;
    trazaPad.setAttribute('cx', px);
    trazaPad.setAttribute('cy', py);
    trazaPad.style.opacity = t > 0.9 ? 1 : 0;
  }

  // Wheel spin animation (separate from explode)
  function setupWheelSpin(robot) {
    if (REDUCED_MOTION || !robot.joints) return;
    const wheelJoints = ['wheellb_continuous', 'wheelrb_continuous', 'wheelrf_continuous', 'wheellf_continuous'];
    let angle = 0;
    (function spin() {
      angle += 0.05;
      wheelJoints.forEach((j) => robot.joints[j] && robot.joints[j].setAngle && robot.joints[j].setAngle(angle));
      requestAnimationFrame(spin);
    })();
  }

  // Etiqueta de pieza al pasar el cursor / tocar (estilo Green Tea)
  function setupLabels() {
    const label = stage && stage.querySelector('.robot-etiqueta');
    if (!label) return;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    function onPointer(e) {
      const r = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(meshes, false)[0];
      const texto = hit && etiquetas[meshGroupMap.get(hit.object.uuid)];
      if (!texto) {
        label.hidden = true;
        canvas.style.cursor = '';
        return;
      }
      label.textContent = texto;
      label.style.left = `${e.clientX - r.left}px`;
      label.style.top = `${e.clientY - r.top}px`;
      label.hidden = false;
      canvas.style.cursor = 'pointer';
    }
    canvas.addEventListener('pointermove', onPointer);
    canvas.addEventListener('pointerdown', onPointer);
    canvas.addEventListener('pointerleave', () => { label.hidden = true; });
  }

  function onResize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // En escritorio las tarjetas van a la derecha: correr el robot a la izquierda
    if (mode === 'explode' && w > 900) camera.setViewOffset(w, h, w * 0.16, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', onResize);
  onResize();

  // Solo renderizar mientras el canvas está en pantalla
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  (function animate() {
    requestAnimationFrame(animate);
    if (!visible) return;
    if (mode === 'explode') aplicarZoom();
    controls.update();
    renderer.render(scene, camera);
    if (mode === 'explode') dibujarTraza();
  })();

  // urdf-loader resolves before the STL meshes are attached, so the bounding box
  // is empty at first; wait until it stops growing (~12 stable frames), then frame.
  function whenMeshesReady(root, done, attempts = 0, lastR = -1, stable = 0) {
    root.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(root);
    if (!bbox.isEmpty() && Number.isFinite(bbox.min.x)) {
      const r = bbox.getBoundingSphere(new THREE.Sphere()).radius;
      stable = Math.abs(r - lastR) < r * 0.001 ? stable + 1 : 0;
      lastR = r;
      if (stable >= 12) return done();
    }
    if (attempts < 300) {
      requestAnimationFrame(() => whenMeshesReady(root, done, attempts + 1, lastR, stable));
    } else {
      stage && stage.classList.add('robot--estatico');
    }
  }

  try {
    const robot = await loadURDF(canvas.dataset.urdf, canvas.dataset.models);
    // URDF exports use ROS convention (Z-up); three.js is Y-up, so stand the
    // robot upright: -90° about X maps model +Z onto world +Y.
    robot.rotation.x = -Math.PI / 2;
    pivot.add(robot);
    setupWheelSpin(robot);
    whenMeshesReady(robot, () => {
      // Centrar el pivote en el robot para que gire sobre sí mismo
      const center = new THREE.Box3().setFromObject(robot).getCenter(new THREE.Vector3());
      robot.position.sub(center);
      pivot.position.copy(center);
      fitCameraToRobot(robot);
      robot.updateMatrixWorld(true);
      buildExplodeMap(robot);
      if (mode === 'explode') {
        setupScrollSync(createExplodeTimeline());
        setupLabels();
      }
      stage && stage.classList.add('loaded');
    });
  } catch (err) {
    console.error('URDF load failed:', err);
    stage && stage.classList.add('robot--estatico');
  }
}

document.querySelectorAll('canvas[data-robot-viewer]').forEach((c) => {
  initRobotViewer(c, { mode: c.dataset.mode });
});
