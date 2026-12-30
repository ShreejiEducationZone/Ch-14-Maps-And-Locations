import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export interface CameraViewConfig {
  position: [number, number, number];
  target: [number, number, number];
}

export interface MapPinLabel {
  id: string;
  text: string;
  position: [number, number, number];
  /** Optional small colored indicator dot */
  dotColor?: string;
  /** Highlight style */
  variant?: 'default' | 'accent' | 'danger' | 'road' | 'muted' | 'compass';
  /** Emphasize this pin */
  active?: boolean;
  /** Optional click handler when user clicks the floating label */
  onClick?: () => void;
}

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}

export interface ThreeWorldCanvasProps {
  /** Called once when Three.js scene mounts; populate objects and return optional update (return true while still animating) & dispose */
  onInit: (ctx: ThreeSceneContext) => {
    update?: (elapsed: number, delta: number) => boolean | void;
    dispose?: () => void;
  };
  /** Default 3D hero camera framing */
  initialCamera?: CameraViewConfig;
  /** Crisp floating HTML pins projected over 3D world coordinates (zero React re-renders per frame) */
  labels?: MapPinLabel[];
  /** Pass any changing value (slide/answer/selection) to trigger an immediate on-demand frame update */
  renderTrigger?: unknown;
  /** Set true only if the scene has non-settling continuous ambient motion */
  continuous?: boolean;
  /** Raycaster picking handler for meshes carrying userData.interactId */
  onPickObject?: (interactId: string, point: THREE.Vector3) => void;
  onHoverObject?: (interactId: string | null) => void;
  /** Background/fog hex color */
  skyColor?: number;
  fogNear?: number;
  fogFar?: number;
  fov?: number;
  minDistance?: number;
  maxDistance?: number;
  maxPolarAngle?: number;
  enablePan?: boolean;
  className?: string;
  /** Optional minimal floating DOM corner badge (never backdrop-blur) */
  overlayTopLeft?: React.ReactNode;
  /** When true, automatically rotates overlayTopLeft to match 3D camera azimuth (North = -Z) */
  rotateTopLeftCompass?: boolean;
  overlayTopRight?: React.ReactNode;
  overlayBottomLeft?: React.ReactNode;
}

// Pre-allocated projection math helpers (zero GC in render loop)
const _projVec = new THREE.Vector3();
const _toPoint = new THREE.Vector3();
const _camDir = new THREE.Vector3();

/**
 * High-Performance On-Demand 3D Map & Diorama Viewport:
 * - Renders ONLY when interacting (OrbitControls drag/zoom/damping), animating, or when props/state change
 * - Instant startup via lightweight procedural studio reflection texture (no blocking PMREM/compile stalls)
 * - Caches interactables and skips stationary DOM label projection updates
 */
export const ThreeWorldCanvas: React.FC<ThreeWorldCanvasProps> = ({
  onInit,
  initialCamera = { position: [0, 9, 12], target: [0, 0, 0] },
  labels = [],
  renderTrigger,
  continuous = false,
  onPickObject,
  onHoverObject,
  skyColor = 0xdbeafe,
  fogNear = 44,
  fogFar = 115,
  fov = 40,
  minDistance = 4,
  maxDistance = 42,
  maxPolarAngle = Math.PI * 0.47,
  enablePan = true,
  className = '',
  overlayTopLeft,
  rotateTopLeftCompass = false,
  overlayTopRight,
  overlayBottomLeft,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const topLeftOverlayRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Map<string, HTMLButtonElement | HTMLDivElement>>(new Map());
  const labelsRef = useRef<MapPinLabel[]>(labels);
  labelsRef.current = labels;

  const onInitRef = useRef(onInit);
  const onPickRef = useRef(onPickObject);
  const onHoverRef = useRef(onHoverObject);
  const initCamRef = useRef(initialCamera);
  const continuousRef = useRef(continuous);
  const rotateCompassRef = useRef(rotateTopLeftCompass);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const labelsDirtyRef = useRef(true);

  onInitRef.current = onInit;
  onPickRef.current = onPickObject;
  onHoverRef.current = onHoverObject;
  initCamRef.current = initialCamera;
  continuousRef.current = continuous;
  rotateCompassRef.current = rotateTopLeftCompass;

  // Trigger a clean on-demand render whenever labels or renderTrigger changes
  useEffect(() => {
    labelsDirtyRef.current = true;
    requestRenderRef.current?.();
  }, [labels, renderTrigger, continuous]);

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareGl();
    const initW = Math.max(240, mountEl.clientWidth || 560);
    const initH = Math.max(180, mountEl.clientHeight || 340);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    mountEl.innerHTML = '';
    const canvasEl = renderer.domElement;
    canvasEl.style.display = 'block';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    mountEl.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.Fog(skyColor, fogNear, fogFar);

    const camera = new THREE.PerspectiveCamera(fov, initW / initH, 0.2, 180);
    const camCfg = initCamRef.current;
    camera.position.set(camCfg.position[0], camCfg.position[1], camCfg.position[2]);

    // Bright, crisp sunlit diorama lighting rig (zero dark shadows, zero PMREM stall)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xbbf7d0, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffdf5, 1.15);
    keyLight.position.set(16, 22, 14);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -20;
      keyLight.shadow.camera.right = 20;
      keyLight.shadow.camera.top = 20;
      keyLight.shadow.camera.bottom = -20;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 65;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    rimLight.position.set(-14, 12, -14);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(camCfg.target[0], camCfg.target[1], camCfg.target[2]);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.enablePan = enablePan;
    controls.screenSpacePanning = false;
    controls.panSpeed = 0.85;
    controls.minDistance = minDistance;
    controls.maxDistance = maxDistance;
    controls.maxPolarAngle = maxPolarAngle;
    controls.minPolarAngle = 0.06;
    controls.update();

    const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
    const lifecycle = onInitRef.current({
      scene,
      camera,
      renderer,
      isSoftwareGl,
      maxAnisotropy,
    });

    // Cache interactable roots once after scene init (zero scene traversal on pointermove)
    const interactables: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (typeof o.userData?.interactId === 'string') {
        interactables.push(o);
      }
    });

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const findInteractId = (obj: THREE.Object3D | null): string | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (typeof cur.userData?.interactId === 'string') {
          return cur.userData.interactId;
        }
        cur = cur.parent;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!onPickRef.current || interactables.length === 0) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 8) return;

      const canvasRect = canvasEl.getBoundingClientRect();
      if (canvasRect.width <= 0 || canvasRect.height <= 0) return;
      ndc.x = ((e.clientX - canvasRect.left) / canvasRect.width) * 2 - 1;
      ndc.y = -((e.clientY - canvasRect.top) / canvasRect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        const id = findInteractId(hits[0].object);
        if (id) {
          onPickRef.current(id, hits[0].point);
          requestRender();
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (interactables.length === 0) return;
      const now = performance.now();
      if (now - lastHoverTime < 80) return;
      lastHoverTime = now;

      const canvasRect = canvasEl.getBoundingClientRect();
      if (canvasRect.width <= 0 || canvasRect.height <= 0) return;
      ndc.x = ((e.clientX - canvasRect.left) / canvasRect.width) * 2 - 1;
      ndc.y = -((e.clientY - canvasRect.top) / canvasRect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      const hits = raycaster.intersectObjects(interactables, true);
      const id = hits.length > 0 ? findInteractId(hits[0].object) : null;
      canvasEl.style.cursor = id && onPickRef.current ? 'pointer' : 'grab';
      onHoverRef.current?.(id);
    };

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    canvasEl.addEventListener('webglcontextlost', handleContextLost);

    let lastW = initW;
    let lastH = initH;
    let lastCamSig = '';
    const camPosPrev = new THREE.Vector3().copy(camera.position);
    const camQuatPrev = new THREE.Quaternion().copy(camera.quaternion);
    let dampingFramesLeft = 0;

    const updateProjectedLabels = (force = false) => {
      if (rotateCompassRef.current && topLeftOverlayRef.current) {
        const dx = camera.position.x - controls.target.x;
        const dz = camera.position.z - controls.target.z;
        const deg = (Math.atan2(dx, dz) * 180) / Math.PI;
        topLeftOverlayRef.current.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }

      const curLabels = labelsRef.current;
      if (!curLabels || curLabels.length === 0) return;

      const camSig = `${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)}|${camera.quaternion.x.toFixed(4)},${camera.quaternion.y.toFixed(4)},${camera.quaternion.z.toFixed(4)}|${lastW}x${lastH}`;
      if (!force && !labelsDirtyRef.current && camSig === lastCamSig) {
        return;
      }
      lastCamSig = camSig;
      labelsDirtyRef.current = false;

      camera.getWorldDirection(_camDir);

      for (let i = 0; i < curLabels.length; i++) {
        const lbl = curLabels[i];
        const el = labelElsRef.current.get(lbl.id);
        if (!el) continue;

        _projVec.set(lbl.position[0], lbl.position[1], lbl.position[2]);
        _toPoint.copy(_projVec).sub(camera.position);
        const inFront = _toPoint.dot(_camDir) > 0;

        if (!inFront) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const x = (_projVec.x * 0.5 + 0.5) * lastW;
        const y = (-_projVec.y * 0.5 + 0.5) * lastH;
        const offscreen = x < -40 || x > lastW + 40 || y < -24 || y > lastH + 24;

        if (offscreen) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          el.style.opacity = lbl.variant === 'muted' ? '0.88' : '1';
          el.style.pointerEvents = lbl.onClick ? 'auto' : 'none';
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    };

    const syncSize = () => {
      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      if (w >= 40 && h >= 40 && (w !== lastW || h !== lastH)) {
        lastW = w;
        lastH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        labelsDirtyRef.current = true;
        return true;
      }
      return false;
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let renderScheduled = false;
    let renderBusy = false;
    let renderDirty = false;
    let isInteracting = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function performFrame() {
      if (disposed) return;
      renderScheduled = false;

      if (document.hidden) {
        renderBusy = false;
        return;
      }

      syncSize();
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      camPosPrev.copy(camera.position);
      camQuatPrev.copy(camera.quaternion);
      controls.update();

      const camMoved =
        camPosPrev.distanceToSquared(camera.position) > 1e-7 ||
        1 - Math.abs(camQuatPrev.dot(camera.quaternion)) > 1e-7;

      const animActive = Boolean(lifecycle.update?.(elapsed, delta));
      renderer.render(scene, camera);
      updateProjectedLabels();

      const needsDampTail = !isSoftwareGl && (isInteracting || camMoved || dampingFramesLeft > 0);
      if (camMoved) dampingFramesLeft = 4;
      else if (dampingFramesLeft > 0) dampingFramesLeft--;

      const shouldContinue = Boolean(continuousRef.current || animActive || needsDampTail);

      const done = () => {
        renderBusy = false;
        if (disposed) return;
        if (renderDirty || shouldContinue) {
          renderDirty = false;
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(done);
      } else {
        done();
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      if (renderScheduled) return;
      renderScheduled = true;
      renderBusy = true;
      frameId = requestAnimationFrame(performFrame);
    }

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      isInteracting = true;
      dampingFramesLeft = 6;
      requestRender();
    };
    const handleControlChange = () => {
      requestRender();
    };
    const handleControlEnd = () => {
      isInteracting = false;
      dampingFramesLeft = isSoftwareGl ? 0 : 10;
      requestRender();
    };

    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);
    controls.addEventListener('end', handleControlEnd);

    const resizeObserver = new ResizeObserver(() => {
      if (syncSize()) requestRender();
    });
    resizeObserver.observe(mountEl);

    const handleVisibilityChange = () => {
      if (!document.hidden && continuousRef.current) {
        clock.getDelta();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Draw initial frame cleanly
    requestRender();

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.removeEventListener('end', handleControlEnd);
      controls.dispose();

      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);

      lifecycle.dispose?.();

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (!obj.geometry.userData?.shared && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m.userData?.shared && !disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          });
        }
      });

      renderer.dispose();
      mountEl.innerHTML = '';
    };
  }, [skyColor, fogNear, fogFar, fov, minDistance, maxDistance, maxPolarAngle, enablePan]);

  const pinClass = (lbl: MapPinLabel) => {
    const base =
      'absolute top-0 left-0 will-change-transform px-2 py-0.5 rounded-md text-[10px] font-semibold leading-tight whitespace-nowrap flex items-center gap-1 shadow-sm transition-colors';
    if (lbl.active || lbl.variant === 'accent') {
      return `${base} bg-blue-600 text-white ring-1 ring-white/90`;
    }
    if (lbl.variant === 'danger') {
      return `${base} bg-rose-600 text-white ring-1 ring-white/90`;
    }
    if (lbl.variant === 'road') {
      return `${base} bg-slate-800/90 text-white text-[9.5px] tracking-wide`;
    }
    if (lbl.variant === 'compass') {
      return `${base} bg-white/95 text-slate-900 text-[11px] font-bold px-2 py-0.5 ring-1 ring-slate-300`;
    }
    if (lbl.variant === 'muted') {
      return `${base} bg-white/90 text-slate-700 text-[9px] ring-1 ring-slate-300/80`;
    }
    return `${base} bg-white/95 text-slate-900 ring-1 ring-slate-300/90`;
  };

  return (
    <div
      className={`relative w-full h-full min-h-0 overflow-hidden rounded-2xl bg-sky-100 shadow-sm ${className}`}
      data-no-tap="true"
    >
      {/* Isolated mount for Three.js WebGLRenderer */}
      <div ref={mountRef} className="w-full h-full overflow-hidden" />

      {/* Crisp Projected HTML 3D Map Pins (zero backdrop-blur) */}
      {labels.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
          {labels.map((lbl) => {
            const inner = (
              <>
                {lbl.dotColor && (
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: lbl.dotColor }}
                  />
                )}
                <span>{lbl.text}</span>
              </>
            );

            if (lbl.onClick) {
              return (
                <button
                  key={lbl.id}
                  type="button"
                  ref={(el) => {
                    if (el) labelElsRef.current.set(lbl.id, el);
                    else labelElsRef.current.delete(lbl.id);
                  }}
                  onClick={lbl.onClick}
                  style={{ opacity: 0 }}
                  className={`${pinClass(lbl)} cursor-pointer hover:ring-blue-500`}
                >
                  {inner}
                </button>
              );
            }

            return (
              <div
                key={lbl.id}
                ref={(el) => {
                  if (el) labelElsRef.current.set(lbl.id, el);
                  else labelElsRef.current.delete(lbl.id);
                }}
                style={{ opacity: 0 }}
                className={pinClass(lbl)}
              >
                {inner}
              </div>
            );
          })}
        </div>
      )}

      {overlayTopLeft && (
        <div
          ref={topLeftOverlayRef}
          className="pointer-events-none absolute top-3 left-3 z-10 will-change-transform"
        >
          {overlayTopLeft}
        </div>
      )}

      {overlayBottomLeft && (
        <div className="absolute bottom-3 left-3 z-10">{overlayBottomLeft}</div>
      )}

      {overlayTopRight && (
        <div className="absolute top-3 right-3 z-10">{overlayTopRight}</div>
      )}
    </div>
  );
};

/**
 * Helper to create subtle procedural grass/turf texture so 3D map grounds feel rich, not flat plastic.
 */
export function makeGrassTexture(
  baseHex = '#6cc566',
  speckHex = '#4da848',
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = speckHex;
    for (let i = 0; i < 420; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const px = Math.abs(x) * size;
      const py = Math.abs(y) * size;
      ctx.globalAlpha = 0.22 + (i % 4) * 0.06;
      ctx.fillRect(px, py, 3 + (i % 3), 2 + (i % 2));
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * Helper to create crisp procedural CanvasTexture signs/road markers/grids in 3D space.
 */
export function makeLabelTexture(
  text: string,
  opts: {
    width?: number;
    height?: number;
    bg?: string;
    border?: string;
    color?: string;
    fontSize?: number;
    anisotropy?: number;
  } = {}
): THREE.CanvasTexture {
  const w = opts.width ?? 256;
  const h = opts.height ?? 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.bg ?? '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
    }
    ctx.fillStyle = opts.color ?? '#0F172A';
    ctx.font = `700 ${opts.fontSize ?? 36}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy ?? 4;
  return tex;
}

/**
 * Helper to create a clean 3D label sign lying flat on the ground.
 */
export function makeGroundBadge(
  text: string,
  w: number,
  d: number,
  opts: Parameters<typeof makeLabelTexture>[1] = {}
): THREE.Mesh {
  const tex = makeLabelTexture(text, opts);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// Shared primitive geometries for fast tree & house instancing across scenes
const markSharedGeo = <T extends THREE.BufferGeometry>(g: T): T => {
  g.userData.shared = true;
  return g;
};
const markSharedMat = <T extends THREE.Material>(m: T): T => {
  m.userData.shared = true;
  return m;
};

const _treeTrunkGeo = markSharedGeo(new THREE.CylinderGeometry(0.1, 0.16, 0.88, 8));
const _treeCone1Geo = markSharedGeo(new THREE.ConeGeometry(0.64, 1.0, 9));
const _treeCone2Geo = markSharedGeo(new THREE.ConeGeometry(0.48, 0.9, 9));
const _treeCone3Geo = markSharedGeo(new THREE.ConeGeometry(0.32, 0.65, 9));
const _treeCrown1Geo = markSharedGeo(new THREE.SphereGeometry(0.55, 12, 10));
const _treeCrown2Geo = markSharedGeo(new THREE.SphereGeometry(0.38, 10, 9));
const _treeCrown3Geo = markSharedGeo(new THREE.SphereGeometry(0.34, 10, 9));
const _treeCrown4Geo = markSharedGeo(new THREE.SphereGeometry(0.28, 10, 8));
const _sharedTrunkMat = markSharedMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));

/**
 * Composite stylized 3D Pine / Round Tree (bottom-center pivot y = 0, shared geometry).
 */
export function createStylizedTree(
  scale = 1,
  leafColor = 0x16a34a,
  style: 'pine' | 'round' = 'round'
): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(leafColor).offsetHSL(0.015, 0, 0.08),
    roughness: 0.65,
  });

  const trunk = new THREE.Mesh(_treeTrunkGeo, _sharedTrunkMat);
  trunk.position.y = 0.44;
  trunk.castShadow = true;
  g.add(trunk);

  if (style === 'pine') {
    const c1 = new THREE.Mesh(_treeCone1Geo, leafMat);
    c1.position.y = 1.05;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(_treeCone2Geo, accentMat);
    c2.position.y = 1.56;
    c2.castShadow = true;
    const c3 = new THREE.Mesh(_treeCone3Geo, leafMat);
    c3.position.y = 2.02;
    g.add(c1, c2, c3);
  } else {
    const crown1 = new THREE.Mesh(_treeCrown1Geo, leafMat);
    crown1.position.y = 1.15;
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(_treeCrown2Geo, accentMat);
    crown2.position.set(0.26, 1.32, 0.14);
    const crown3 = new THREE.Mesh(_treeCrown3Geo, accentMat);
    crown3.position.set(-0.24, 1.24, -0.15);
    const crown4 = new THREE.Mesh(_treeCrown4Geo, leafMat);
    crown4.position.set(0.05, 1.52, -0.05);
    g.add(crown1, crown2, crown3, crown4);
  }

  g.scale.setScalar(scale);
  return g;
}

// Shared house geometry + common materials
const _housePlinthGeo = markSharedGeo(new THREE.BoxGeometry(1.62, 0.12, 1.38));
const _houseBaseGeo = markSharedGeo(new THREE.BoxGeometry(1.5, 0.92, 1.24));
const _houseChimneyGeo = markSharedGeo(new THREE.BoxGeometry(0.2, 0.45, 0.2));
const _houseDoorGeo = markSharedGeo(new THREE.BoxGeometry(0.32, 0.54, 0.06));
const _houseStepGeo = markSharedGeo(new THREE.BoxGeometry(0.48, 0.08, 0.18));
const _houseWinGeo = markSharedGeo(new THREE.BoxGeometry(0.28, 0.28, 0.06));
const _houseWinFrameGeo = markSharedGeo(new THREE.BoxGeometry(0.34, 0.34, 0.04));
const _houseRoofGeo = markSharedGeo((() => {
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.88, 0);
  roofShape.lineTo(0.88, 0);
  roofShape.lineTo(0, 0.62);
  roofShape.closePath();
  const geo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.4,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -0.7);
  return geo;
})());

const _houseTrimMat = markSharedMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
const _housePlinthMat = markSharedMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
const _houseDoorMat = markSharedMat(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.62 }));
const _houseGlassMat = markSharedMat(new THREE.MeshStandardMaterial({
  color: 0x7dd3fc,
  roughness: 0.18,
  metalness: 0.05,
}));

/**
 * Composite 3D House with plinth, walls, pitched roof, chimney, door, and windows (pivot y = 0, shared geometry).
 */
export function createHouseGroup(
  wallColor: number,
  roofColor: number,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.48 });

  const plinth = new THREE.Mesh(_housePlinthGeo, _housePlinthMat);
  plinth.position.y = 0.06;
  plinth.receiveShadow = true;
  g.add(plinth);

  const base = new THREE.Mesh(_houseBaseGeo, wallMat);
  base.position.y = 0.58;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const roof = new THREE.Mesh(_houseRoofGeo, roofMat);
  roof.position.y = 1.03;
  roof.castShadow = true;
  g.add(roof);

  const chimney = new THREE.Mesh(_houseChimneyGeo, _housePlinthMat);
  chimney.position.set(0.42, 1.45, -0.25);
  g.add(chimney);

  const door = new THREE.Mesh(_houseDoorGeo, _houseDoorMat);
  door.position.set(0, 0.39, 0.62);
  g.add(door);

  const step = new THREE.Mesh(_houseStepGeo, _houseTrimMat);
  step.position.set(0, 0.12, 0.68);
  g.add(step);

  const winL = new THREE.Mesh(_houseWinGeo, _houseGlassMat);
  winL.position.set(-0.45, 0.62, 0.62);
  const winR = new THREE.Mesh(_houseWinGeo, _houseGlassMat);
  winR.position.set(0.45, 0.62, 0.62);
  const winFrameL = new THREE.Mesh(_houseWinFrameGeo, _houseTrimMat);
  winFrameL.position.set(-0.45, 0.62, 0.61);
  const winFrameR = new THREE.Mesh(_houseWinFrameGeo, _houseTrimMat);
  winFrameR.position.set(0.45, 0.62, 0.61);
  g.add(winFrameL, winFrameR, winL, winR);

  g.scale.setScalar(scale);
  return g;
}

/**
 * 3D North-South-East-West Compass Marker placed on terrain ground.
 */
export function createGroundCompassDisc(anisotropy = 4): THREE.Group {
  const g = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(128, 36);
    ctx.lineTo(144, 128);
    ctx.lineTo(112, 128);
    ctx.closePath();
    ctx.fillStyle = '#EF4444';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(128, 220);
    ctx.lineTo(144, 128);
    ctx.lineTo(112, 128);
    ctx.closePath();
    ctx.fillStyle = '#64748B';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(220, 128);
    ctx.lineTo(128, 142);
    ctx.lineTo(128, 114);
    ctx.closePath();
    ctx.fillStyle = '#F59E0B';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(36, 128);
    ctx.lineTo(128, 142);
    ctx.lineTo(128, 114);
    ctx.closePath();
    ctx.fillStyle = '#64748B';
    ctx.fill();

    ctx.fillStyle = '#DC2626';
    ctx.font = '700 28px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 128, 22);

    ctx.fillStyle = '#0F172A';
    ctx.fillText('S', 128, 236);
    ctx.fillText('E', 236, 128);
    ctx.fillText('W', 20, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 28),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  g.add(mesh);
  return g;
}
