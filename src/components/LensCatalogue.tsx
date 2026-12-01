import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import Lenis from 'lenis';
import {
  PRODUCTS,
  Product,
  SHEET_H,
  SHEET_URLS,
  SHEET_W,
  formatEgp,
} from '../data/products';
import { drawContourBackground } from '../utils/contour';
import {
  clamp,
  damp,
  easeInOutCubic,
  hash2,
  lerp,
  mod,
  smoothstep,
} from '../utils/math';

type MaterialFilter = 'all' | 'acetate' | 'metal';

interface FilterState {
  round: boolean;
  aviator: boolean;
  under150: boolean;
  material: MaterialFilter;
}

interface DrawnItem {
  i: number;
  j: number;
  product: Product;
  x: number;
  y: number;
  w: number;
  h: number;
  renderOrder: number;
}

interface LensCatalogueProps {
  onAddToCart: (product: Product, quantity: number, openDrawer?: boolean) => void;
  onSheetsLoaded: (images: (HTMLImageElement | null)[]) => void;
  cartOpen: boolean;
}

function sortSubset(list: Product[]): Product[] {
  return [...list].sort((a, b) => hash2(a.id, 17) - hash2(b.id, 17));
}

function createFallbackSheetCanvas(sheetIndex: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const tints = ['#252B31', '#334B61', '#5A4636', '#2B3A42'];
  const lensColors = [
    'rgba(37, 43, 49, 0.78)',
    'rgba(51, 75, 97, 0.76)',
    'rgba(92, 68, 48, 0.78)',
    'rgba(40, 58, 66, 0.80)',
  ];

  const items = PRODUCTS.filter((p) => p.sheet === sheetIndex);
  for (const p of items) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const rx = p.w * 0.19;
    const ry = p.h * 0.34;
    const offset = p.w * 0.22;

    ctx.save();
    ctx.strokeStyle = tints[sheetIndex % tints.length];
    ctx.fillStyle = lensColors[sheetIndex % lensColors.length];
    ctx.lineWidth = 14;

    ctx.beginPath();
    ctx.ellipse(cx - offset, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx + offset, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - offset + rx, cy - ry * 0.25);
    ctx.quadraticCurveTo(cx, cy - ry * 0.55, cx + offset - rx, cy - ry * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  return canvas;
}

export function LensCatalogue({
  onAddToCart,
  onSheetsLoaded,
  cartOpen,
}: LensCatalogueProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLElement | null>(null);
  const minusRef = useRef<HTMLButtonElement | null>(null);
  const focusRef = useRef<HTMLDivElement | null>(null);
  const focusInnerRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const hoverTagRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);

  const [filters, setFilters] = useState<FilterState>({
    round: false,
    aviator: false,
    under150: false,
    material: 'all',
  });
  const [flatOn, setFlatOn] = useState(false);
  const [focusedProduct, setFocusedProduct] = useState<Product | null>(null);
  const [focusQty, setFocusQty] = useState(1);
  const [hoveredProduct, setHoveredProduct] = useState<Product | null>(null);
  const [ready, setReady] = useState(false);

  const cartOpenRef = useRef(cartOpen);
  cartOpenRef.current = cartOpen;

  // Mutable engine state shared with animation loop
  const engineRef = useRef({
    subset: sortSubset(PRODUCTS),
    C: Math.max(1, Math.round(Math.sqrt(1.25 * PRODUCTS.length))),
    R: Math.ceil(PRODUCTS.length / Math.max(1, Math.round(Math.sqrt(1.25 * PRODUCTS.length)))),

    pendingSubset: null as Product[] | null,
    filterPhase: 'idle' as 'idle' | 'out' | 'in',
    filterTimer: 0,
    filterFade: 1,

    flatTarget: 0,
    flat: 0,

    intro: 0,
    loaded: false,

    zoom: 0,
    focus: 0,
    zoomTarget: 0,
    focusTarget: 0,

    panX: 0,
    panY: 0,
    panTargetX: 0,
    panTargetY: 0,

    hoverTurnX: 0,
    hoverTurnY: 0,

    cursorClientX: 0,
    cursorClientY: 0,
    cursorDampX: 0,
    cursorDampY: 0,
    cursorOnPage: false,
    cursorPresence: 0,

    isTouch: false,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragPrevX: 0,
    dragPrevY: 0,
    dragMoved: false,
    velX: 0,
    velY: 0,
    lastMoveTime: 0,

    parked: false,
    programmaticScroll: false,
    lastWheelTime: 0,
    hoverTagOpacity: 0,
    lastHoverId: -1,

    focusCell: null as { i: number; j: number; product: Product } | null,
    lastFocusedId: -1,

    drawnItems: [] as DrawnItem[],
    lenis: null as Lenis | null,
    scrollToSection: (_idx: number, _duration?: number) => {},
  });

  const applyFilterState = useCallback(
    (next: FilterState): FilterState | null => {
      const filterList = (f: FilterState) =>
        PRODUCTS.filter((p) => {
          if (f.round && !p.round) return false;
          if (f.aviator && !p.aviator) return false;
          if (f.under150 && !p.under150) return false;
          if (f.material === 'acetate' && !p.acetate) return false;
          if (f.material === 'metal' && !p.metal) return false;
          return true;
        });

      let chosen = next;
      let matches = filterList(chosen);
      if (matches.length === 0 && chosen.material !== 'all') {
        chosen = { ...chosen, material: 'all' };
        matches = filterList(chosen);
      }
      if (matches.length === 0) return null;

      const eng = engineRef.current;
      eng.pendingSubset = sortSubset(matches);
      eng.filterPhase = 'out';
      eng.filterTimer = 0;

      // If in focus or grid, bring cleanly back to lens if needed or just update
      return chosen;
    },
    []
  );

  const toggleFilter = (key: 'round' | 'aviator' | 'under150') => {
    setFilters((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const resolved = applyFilterState(next);
      return resolved ?? prev;
    });
  };

  const selectMaterial = (mat: MaterialFilter) => {
    setFilters((prev) => {
      if (prev.material === mat) return prev;
      const next = { ...prev, material: mat };
      const resolved = applyFilterState(next);
      return resolved ?? prev;
    });
  };

  const toggleFlat = () => {
    setFlatOn((prev) => {
      const next = !prev;
      engineRef.current.flatTarget = next ? 1 : 0;
      return next;
    });
  };

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const glCanvas = glCanvasRef.current;
    if (!bgCanvas || !glCanvas) return;

    const eng = engineRef.current;

    // Detect software WebGL cleanly
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 10, 10000);

    let vw = window.innerWidth;
    let vh = window.innerHeight;

    const updateLayoutSize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      camera.aspect = vw / vh;
      camera.position.z = (vh / 2) / Math.tan(THREE.MathUtils.degToRad(35 / 2));
      camera.updateProjectionMatrix();
      renderer.setSize(vw, vh, false);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      drawContourBackground(bgCanvas, vw, vh);
    };
    updateLayoutSize();

    // Shared plane geometry & mesh pool
    const planeGeo = new THREE.PlaneGeometry(1, 1);
    const POOL_SIZE = 280;
    const pool: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      pool.push(mesh);
    }

    // Load 4 sprite sheets
    const productTextures: THREE.Texture[] = new Array(PRODUCTS.length);
    const loadedSheetTextures: THREE.Texture[] = new Array(SHEET_URLS.length);
    const loadedImages: (HTMLImageElement | null)[] = new Array(SHEET_URLS.length).fill(null);
    let loadedCount = 0;
    let disposed = false;

    const finishLoading = () => {
      if (disposed) return;
      for (const p of PRODUCTS) {
        const base = loadedSheetTextures[p.sheet];
        const tex = base.clone();
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = base.anisotropy;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.repeat.set(p.w / SHEET_W, p.h / SHEET_H);
        tex.offset.set(p.x / SHEET_W, 1 - (p.y + p.h) / SHEET_H);
        tex.needsUpdate = true;
        productTextures[p.id] = tex;
      }
      eng.loaded = true;
      setReady(true);
      onSheetsLoaded(loadedImages);
    };

    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    SHEET_URLS.forEach((url, idx) => {
      texLoader.load(
        url,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          loadedSheetTextures[idx] = tex;
          loadedImages[idx] = tex.image as HTMLImageElement;
          loadedCount++;
          if (loadedCount === SHEET_URLS.length) finishLoading();
        },
        undefined,
        () => {
          if (disposed) return;
          const fallbackCanvas = createFallbackSheetCanvas(idx);
          const tex = new THREE.CanvasTexture(fallbackCanvas);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          loadedSheetTextures[idx] = tex;
          loadedImages[idx] = null;
          loadedCount++;
          if (loadedCount === SHEET_URLS.length) finishLoading();
        }
      );
    });

    // Lenis 1.1.13 smooth scroll
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
    });
    eng.lenis = lenis;

    let snapTimer: number | null = null;
    const scheduleSnap = () => {
      if (snapTimer !== null) window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        if (eng.parked || eng.programmaticScroll || cartOpenRef.current) return;
        const s = lenis.scroll / vh;
        const nearest = clamp(Math.round(s), 0, 2);
        if (Math.abs(s - nearest) > 0.015) {
          eng.scrollToSection(nearest, 0.55);
        }
      }, 220);
    };

    eng.scrollToSection = (sectionIdx: number, duration = 0.7) => {
      if (snapTimer !== null) {
        window.clearTimeout(snapTimer);
        snapTimer = null;
      }
      eng.parked = false;
      eng.programmaticScroll = true;
      lenis.start();
      const targetY = clamp(sectionIdx, 0, 2) * vh;
      lenis.scrollTo(targetY, {
        duration,
        force: true,
        easing: easeInOutCubic,
        onComplete: () => {
          eng.programmaticScroll = false;
          if (sectionIdx === 1) {
            lenis.stop();
            eng.parked = true;
          }
          if (sectionIdx !== 2 && eng.focusCell) {
            // Focus cell clears naturally as focus damps near 0
          }
        },
      });
    };

    const getLayoutConstants = () => {
      const Rs = vw < 700 ? Math.min(vw * 0.44, vh * 0.30) : Math.min(vw * 0.36, vh * 0.37);
      const cy = -0.02 * vh;
      const s0 = 0.30 * Rs;
      const sp = vw < 700 ? vw / 2.35 : vw < 1100 ? vw / 3.5 : vw / 4.6;
      const rowSp = Math.max(0.29 * vh, 0.62 * sp);
      const slotW = 0.78 * sp;
      const fwBase =
        vw < 700
          ? Math.min(0.78 * vw, 360)
          : vw < 1100
          ? 0.45 * vw
          : Math.min(0.27 * vw, 420);
      return { Rs, cy, s0, sp, rowSp, slotW, fwBase };
    };

    const hitTest = (clientX: number, clientY: number): DrawnItem | null => {
      const wx = clientX - vw / 2;
      const wy = vh / 2 - clientY;
      const list = eng.drawnItems;
      for (let idx = list.length - 1; idx >= 0; idx--) {
        const item = list[idx];
        if (Math.abs(wx - item.x) <= item.w * 0.5 && Math.abs(wy - item.y) <= item.h * 0.5) {
          return item;
        }
      }
      return null;
    };

    const focusProductAtCell = (i: number, j: number, product: Product) => {
      eng.focusCell = { i, j, product };
      eng.panTargetX = -i;
      eng.panTargetY = -j;
      setFocusedProduct(product);
      setFocusQty(1);
      eng.lastFocusedId = product.id;

      const dur = eng.zoom < 0.5 ? 1.05 : 0.7;
      eng.scrollToSection(2, dur);
    };

    const leaveFocusToGrid = () => {
      if (eng.focus < 0.1 && eng.focusTarget < 0.1) return;
      eng.scrollToSection(1, 0.7);
    };

    // Wheel handler for canvas free-pan, pinch-out, and snap
    const onWheel = (e: WheelEvent) => {
      if (cartOpenRef.current) return;

      // Trackpad pinch-out in canvas returns to sphere
      if (eng.parked && e.ctrlKey && e.deltaY > 4) {
        e.preventDefault();
        eng.scrollToSection(0, 0.9);
        return;
      }

      if (eng.parked) {
        e.preventDefault();
        const { sp, rowSp } = getLayoutConstants();
        const mult = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? vh : 1;
        let dx = e.deltaX * mult;
        let dy = e.deltaY * mult;
        if (e.shiftKey && Math.abs(dx) < 0.01) {
          dx = dy;
          dy = 0;
        }
        eng.panTargetX -= dx / sp;
        eng.panTargetY -= dy / rowSp;
        return;
      }

      eng.lastWheelTime = performance.now();
      scheduleSnap();
    };

    // Pointer events on glCanvas
    const onPointerDown = (e: PointerEvent) => {
      if (cartOpenRef.current) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      eng.isTouch = e.pointerType === 'touch';
      eng.dragging = true;
      eng.dragMoved = false;
      eng.dragStartX = e.clientX;
      eng.dragStartY = e.clientY;
      eng.dragPrevX = e.clientX;
      eng.dragPrevY = e.clientY;
      eng.velX = 0;
      eng.velY = 0;
      eng.lastMoveTime = performance.now();

      if (eng.parked) {
        glCanvas.classList.add('drag');
      }
      try {
        glCanvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore if unsupported
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      eng.isTouch = e.pointerType === 'touch';
      eng.cursorClientX = e.clientX;
      eng.cursorClientY = e.clientY;
      eng.cursorOnPage = e.pointerType !== 'touch';

      if (!eng.dragging) return;

      const dx = e.clientX - eng.dragPrevX;
      const dy = e.clientY - eng.dragPrevY;
      const totalDist = Math.hypot(e.clientX - eng.dragStartX, e.clientY - eng.dragStartY);
      if (totalDist > 5) eng.dragMoved = true;

      const now = performance.now();
      const dt = Math.max(0.001, (now - eng.lastMoveTime) / 1000);
      eng.velX = clamp(dx / dt, -2400, 2400);
      eng.velY = clamp(dy / dt, -2400, 2400);
      eng.lastMoveTime = now;

      const { s0, sp, rowSp } = getLayoutConstants();
      if (eng.parked || eng.zoom > 0.5) {
        if (eng.focus < 0.2) {
          eng.panTargetX += dx / sp;
          eng.panTargetY += dy / rowSp;
          eng.panX = eng.panTargetX;
          eng.panY = eng.panTargetY;
        }
      } else if (eng.flat < 0.5) {
        eng.panTargetX += dx / s0;
        eng.panTargetY += dy / (0.72 * s0);
        eng.panX = eng.panTargetX;
        eng.panY = eng.panTargetY;
      }

      eng.dragPrevX = e.clientX;
      eng.dragPrevY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!eng.dragging) return;
      eng.dragging = false;
      glCanvas.classList.remove('drag');

      try {
        if (glCanvas.hasPointerCapture(e.pointerId)) {
          glCanvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }

      if (eng.dragMoved) {
        if (eng.parked && eng.focus < 0.2) {
          const { sp, rowSp } = getLayoutConstants();
          eng.panTargetX += (eng.velX * 0.22) / sp;
          eng.panTargetY += (eng.velY * 0.22) / rowSp;
        }
        return;
      }

      // Click / Tap selection
      const hit = hitTest(e.clientX, e.clientY);
      if (eng.focus > 0.45) {
        if (hit && eng.focusCell && (hit.i !== eng.focusCell.i || hit.j !== eng.focusCell.j)) {
          focusProductAtCell(hit.i, hit.j, hit.product);
        } else if (!hit) {
          leaveFocusToGrid();
        }
      } else if (hit) {
        focusProductAtCell(hit.i, hit.j, hit.product);
      }
    };

    const onPointerLeave = () => {
      eng.cursorOnPage = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (cartOpenRef.current) return;

      if (e.key === 'Escape') {
        if (eng.focus > 0.45) {
          leaveFocusToGrid();
        } else if (eng.parked || eng.zoom > 0.5) {
          eng.scrollToSection(0, 0.9);
        }
        return;
      }

      if (eng.parked && eng.focus < 0.2) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          eng.panTargetX -= 1;
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          eng.panTargetX += 1;
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          eng.panTargetY -= 1;
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          eng.panTargetY += 1;
        }
      }
    };

    window.addEventListener('resize', updateLayoutSize);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    glCanvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    document.addEventListener('mouseleave', onPointerLeave);

    // Main animation loop
    let frameId = 0;
    let prevNow = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    function stepFrame(now: number) {
      if (disposed) return;
      lenis.raf(now);

      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) / 1000));
      prevNow = now;

      // Intro fade
      if (eng.loaded) {
        eng.intro = damp(eng.intro, 1, 0.45, dt);
      }

      // Filter scatter out / fade in state machine
      if (eng.filterPhase === 'out') {
        eng.filterTimer += dt;
        const t = clamp(eng.filterTimer / 0.45, 0, 1);
        eng.filterFade = 1 - smoothstep(1.1 * t);
        if (t >= 1) {
          if (eng.pendingSubset) {
            eng.subset = eng.pendingSubset;
            eng.C = Math.max(1, Math.round(Math.sqrt(1.25 * eng.subset.length)));
            eng.R = Math.ceil(eng.subset.length / eng.C);
            eng.pendingSubset = null;
            eng.focusCell = null;
          }
          eng.filterPhase = 'in';
          eng.filterTimer = 0;
        }
      } else if (eng.filterPhase === 'in') {
        eng.filterTimer += dt;
        const t = clamp(eng.filterTimer / 0.4, 0, 1);
        eng.filterFade = smoothstep(t);
        if (t >= 1) {
          eng.filterPhase = 'idle';
          eng.filterFade = 1;
        }
      }

      // Flat toggle damping
      eng.flat = damp(eng.flat, eng.flatTarget, 0.3, dt);

      // Scroll -> zoom & focus targets
      const s = lenis.scroll / vh;
      eng.zoomTarget = clamp(s, 0, 1);
      eng.focusTarget = clamp(s - 1, 0, 1);
      eng.zoom = damp(eng.zoom, eng.zoomTarget, 0.16, dt);
      eng.focus = damp(eng.focus, eng.focusTarget, 0.16, dt);

      // Park on section 2 when arriving near s = 1
      if (!eng.parked && !eng.programmaticScroll && Math.abs(s - 1) < 0.012 && Math.abs(eng.zoom - 1) < 0.06) {
        lenis.stop();
        eng.parked = true;
      }

      // Clear focusCell once fully back in grid/sphere
      if (eng.focus < 0.02 && eng.focusTarget < 0.02 && eng.focusCell) {
        eng.focusCell = null;
      }

      const { Rs, cy, s0, sp, rowSp, slotW, fwBase } = getLayoutConstants();

      // Cursor presence & damped cursor
      const cursorAllowed = eng.cursorOnPage && !eng.dragging && eng.focus < 0.25 && !eng.isTouch && !cartOpenRef.current;
      eng.cursorPresence = damp(eng.cursorPresence, cursorAllowed ? 1 : 0, 0.25, dt);
      if (eng.cursorOnPage) {
        eng.cursorDampX = damp(eng.cursorDampX, eng.cursorClientX, 0.1, dt);
        eng.cursorDampY = damp(eng.cursorDampY, eng.cursorClientY, 0.1, dt);
      }

      const cursorWorldX = eng.cursorDampX - vw / 2;
      const cursorWorldY = vh / 2 - eng.cursorDampY;

      // Idle slow sphere turn
      if (eng.zoom < 0.25 && eng.flat < 0.1 && eng.focus < 0.1 && !eng.dragging) {
        const deltaCell = dt * 0.06 * (1 - eng.cursorPresence);
        eng.panX += deltaCell;
        eng.panTargetX += deltaCell;
      }

      // Rim turning on sphere
      let hoverTurnTargetX = 0;
      let hoverTurnTargetY = 0;
      if (eng.zoom < 0.5 && eng.flat < 0.5 && eng.focus < 0.1 && eng.cursorPresence > 0.01) {
        const mx = cursorWorldX / Rs;
        const my = (cy - cursorWorldY) / Rs;
        const r = Math.hypot(mx, my);
        const rimW = smoothstep((r - 0.85) / 0.3) * clamp((1.45 - r) / 0.25, 0, 1);
        hoverTurnTargetX = -mx * 2.4 * rimW;
        hoverTurnTargetY = -my * 2.4 * rimW;
      }
      eng.hoverTurnX = damp(eng.hoverTurnX, hoverTurnTargetX, 0.55, dt);
      eng.hoverTurnY = damp(eng.hoverTurnY, hoverTurnTargetY, 0.55, dt);

      // Pan damping
      if (!eng.dragging) {
        eng.panX = damp(eng.panX, eng.panTargetX, 0.28, dt);
        eng.panY = damp(eng.panY, eng.panTargetY, 0.28, dt);
      }

      const ox = eng.panX + eng.hoverTurnX;
      const oy = eng.panY + eng.hoverTurnY;

      // Auto-focus center cell when scrolling manually into section 3 without a click
      if (eng.focusTarget > 0.12 && !eng.focusCell && eng.subset.length > 0) {
        const ci = Math.round(-ox);
        const cj = Math.round(-oy);
        const idx = mod(mod(cj, eng.R) * eng.C + mod(ci, eng.C), eng.subset.length);
        const prod = eng.subset[idx];
        eng.focusCell = { i: ci, j: cj, product: prod };
        eng.panTargetX = -ci;
        eng.panTargetY = -cj;
        if (eng.lastFocusedId !== prod.id) {
          eng.lastFocusedId = prod.id;
          setFocusedProduct(prod);
          setFocusQty(1);
        }
      }

      // Canvas classes
      const inGrid = eng.zoom > 0.75 && eng.focus < 0.15;
      if (inGrid) glCanvas?.classList.add('free');
      else glCanvas?.classList.remove('free');

      // Render lattice
      eng.drawnItems.length = 0;

      if (eng.loaded && eng.subset.length > 0) {
        const n = eng.subset.length;
        const C = eng.C;
        const R = eng.R;
        const zEase = easeInOutCubic(eng.zoom);
        const fEase = easeInOutCubic(eng.focus);

        // Flat layout tile
        const tileCol = Math.round((-ox - (C - 1) / 2) / C);
        const tileRow = Math.round((-oy - (R - 1) / 2) / R);
        const tileStartI = tileCol * C;
        const tileStartJ = tileRow * R;
        const fs = Math.min(0.2 * Rs, (0.84 * vw) / 11);

        // Cell iteration bounds covering sphere, grid, and flat tile
        const sphereRad = Math.ceil((1.62 * Rs) / (0.72 * s0)) + 2;
        const gridHalfX = Math.ceil((vw * 0.5 + sp) / sp) + 1;
        const gridHalfY = Math.ceil((vh * 0.5 + rowSp) / rowSp) + 1;
        const baseI = Math.round(-ox);
        const baseJ = Math.round(-oy);

        let minI = baseI - Math.max(sphereRad, gridHalfX);
        let maxI = baseI + Math.max(sphereRad, gridHalfX);
        let minJ = baseJ - Math.max(sphereRad, gridHalfY);
        let maxJ = baseJ + Math.max(sphereRad, gridHalfY);

        if (eng.flat > 0.005) {
          minI = Math.min(minI, tileStartI);
          maxI = Math.max(maxI, tileStartI + C - 1);
          minJ = Math.min(minJ, tileStartJ);
          maxJ = Math.max(maxJ, tileStartJ + R - 1);
        }

        const R0 = lerp(1.25 * s0, 0.55 * sp, eng.zoom);
        const magAmp = lerp(0.55, 0.16, eng.zoom);

        const focusY = 0.05 * vh;
        const focusCell = eng.focusCell;
        const focusedAspect = focusCell ? focusCell.product.h / focusCell.product.w : 0.4;
        const focusedScreenW = focusCell ? fwBase * (focusCell.product.w / 850) : fwBase;

        const scatterT = eng.filterPhase === 'out' ? easeInOutCubic(clamp(eng.filterTimer / 0.45, 0, 1)) : 0;

        let poolIdx = 0;

        for (let j = minJ; j <= maxJ; j++) {
          for (let i = minI; i <= maxI; i++) {
            if (poolIdx >= POOL_SIZE) break;

            const isFocused = Boolean(focusCell && focusCell.i === i && focusCell.j === j);
            const idx = mod(mod(j, R) * C + mod(i, C), n);
            const prod = eng.subset[idx];

            const u = i + ox;
            const v = j + oy;

            // State 1: Lens (sphere)
            const ax = u * s0;
            const ay = v * s0 * 0.72;
            const d = Math.hypot(ax, ay);
            const theta = d / Rs;

            let lensX = 0;
            let lensY = cy;
            let lensW = 0.86 * s0;
            let lensHF = 1;
            let lensOp = 0;
            let lensZ = 0;

            if (theta <= 1.62) {
              const sTheta = theta < 1e-4 ? 1 : Math.sin(theta) / theta;
              lensX = ax * sTheta;
              lensY = cy - ay * sTheta;
              const k = Math.max(0, Math.cos(theta)) / sTheta;
              const ux = d < 1e-4 ? 0 : ax / d;
              const uy = d < 1e-4 ? 0 : ay / d;
              lensW = 0.86 * s0 * sTheta * (1 - (1 - k) * ux * ux);
              lensHF = sTheta * (1 - (1 - k) * uy * uy);
              lensOp = clamp((1.5 - theta) / 0.32, 0, 1);
              lensZ = Math.cos(Math.min(theta, 1.57)) * Rs;
            }

            // State 1b: Flat block
            const lc = i - tileStartI;
            const lr = j - tileStartJ;
            const inFlatTile =
              lc >= 0 && lc < C && lr >= 0 && lr < R && lr * C + lc < n;
            let x1 = lensX;
            let y1 = lensY;
            let w1 = lensW;
            let hf1 = lensHF;
            let op1 = lensOp;

            if (eng.flat > 0.002) {
              if (inFlatTile) {
                const rowCount = lr === R - 1 && n % C !== 0 ? n % C : C;
                const flatX = (lc - (rowCount - 1) / 2) * (1.22 * fs);
                const flatY = ((R - 1) / 2 - lr) * (0.7 * fs) + cy * 0.4;
                const flatW = fs * 0.96;
                x1 = lerp(lensX, flatX, eng.flat);
                y1 = lerp(lensY, flatY, eng.flat);
                w1 = lerp(lensW, flatW, eng.flat);
                hf1 = lerp(lensHF, 1, eng.flat);
                op1 = lerp(lensOp, 1, eng.flat);
              } else {
                op1 = lensOp * (1 - eng.flat);
              }
            }

            // State 2: Grid
            const gridX = u * sp;
            const gridY = -v * rowSp + 0.02 * vh;
            const inGridBounds =
              Math.abs(gridX) <= vw * 0.5 + sp && Math.abs(gridY) <= vh * 0.5 + rowSp;
            const gridOp = inGridBounds ? 1 : 0;

            let px = lerp(x1, gridX, zEase);
            let py = lerp(y1, gridY, zEase);
            let slotWidth = lerp(w1, slotW, zEase);
            let hf = lerp(hf1, 1, zEase);
            let op = lerp(op1, gridOp, zEase);

            // Cursor magnifier (sphere and grid)
            let g = 0;
            if (eng.cursorPresence > 0.005 && eng.focus < 0.3 && eng.flat < 0.5) {
              const dist = Math.hypot(px - cursorWorldX, py - cursorWorldY);
              g = Math.exp(-(dist / R0) * (dist / R0)) * eng.cursorPresence;
              slotWidth *= 1 + magAmp * g;
              px += (px - cursorWorldX) * magAmp * g * 0.55;
              py += (py - cursorWorldY) * magAmp * g * 0.55;
            }

            // Filter scatter outward animation
            if (scatterT > 0) {
              const dirX = px;
              const dirY = py - cy;
              const dirLen = Math.hypot(dirX, dirY) || 1;
              const push = Rs * (0.35 + 0.45 * hash2(i, j)) * scatterT;
              px += (dirX / dirLen) * push;
              py += (dirY / dirLen) * push;
            }

            // State 3: Focus
            if (eng.focus > 0.001) {
              if (isFocused) {
                px = lerp(px, 0, fEase);
                py = lerp(py, focusY, fEase);
                slotWidth = lerp(slotWidth, fwBase, fEase);
                hf = lerp(hf, 1, fEase);
                op = 1;
              } else {
                op *= lerp(1, 0.25, eng.focus);
                // Fade out pairs behind focused pair
                if (
                  Math.abs(gridX) < 0.75 * focusedScreenW &&
                  Math.abs(gridY - focusY) < 0.9 * focusedScreenW * focusedAspect
                ) {
                  op *= 1 - eng.focus;
                }
              }
            }

            // Apply global intro and filter fade
            op *= eng.intro * (isFocused ? 1 : eng.filterFade);
            if (op <= 0.003) continue;

            const finalW = slotWidth * (prod.w / 850);
            const finalH = finalW * (prod.h / prod.w) * hf;
            const renderOrder = isFocused
              ? 100000
              : Math.round(10 * lensZ) + Math.round(5000 * g);

            const mesh = pool[poolIdx++];
            mesh.visible = true;
            mesh.material.map = productTextures[prod.id];
            mesh.material.opacity = op;
            mesh.position.set(px, py, 0);
            mesh.scale.set(finalW, finalH, 1);
            mesh.renderOrder = renderOrder;

            eng.drawnItems.push({
              i,
              j,
              product: prod,
              x: px,
              y: py,
              w: finalW,
              h: finalH,
              renderOrder,
            });
          }
        }

        // Hide unused pooled meshes
        for (let k = poolIdx; k < POOL_SIZE; k++) {
          pool[k].visible = false;
        }

        // Sort drawnItems ascending by renderOrder so reverse iteration hits topmost first
        eng.drawnItems.sort((a, b) => a.renderOrder - b.renderOrder);
      }

      renderer.render(scene, camera);

      // Update DOM overlays without React re-renders
      const homeVis = clamp(1 - 1.5 * eng.zoom, 0, 1);

      if (shadowRef.current) {
        shadowRef.current.style.width = `${1.5 * Rs}px`;
        shadowRef.current.style.top = `${vh / 2 - cy + 1.02 * Rs}px`;
        shadowRef.current.style.opacity = `${homeVis * (1 - eng.flat) * 0.9 * eng.intro}`;
      }

      if (pillRef.current) {
        const pillOp = homeVis * eng.intro;
        pillRef.current.style.opacity = `${pillOp}`;
        const mob = vw <= 760;
        const baseX = mob ? '50%' : '0px';
        const signX = mob ? 'translateX(50%)' : '';
        void baseX;
        pillRef.current.style.transform = `${signX} translateY(${-(1 - homeVis) * 8}px)`.trim();
        pillRef.current.style.pointerEvents = homeVis > 0.5 && eng.intro > 0.5 ? 'auto' : 'none';
      }

      if (scrollCueRef.current) {
        const cueOp = clamp(1 - 3 * eng.zoom, 0, 1) * eng.intro * (1 - eng.flat);
        scrollCueRef.current.style.opacity = `${cueOp}`;
      }

      if (minusRef.current) {
        const minusOp = clamp((eng.zoom - 0.7) / 0.3, 0, 1) * clamp(1 - 3 * eng.focus, 0, 1);
        minusRef.current.style.opacity = `${minusOp}`;
        minusRef.current.style.pointerEvents = minusOp > 0.5 ? 'auto' : 'none';
      }

      // Hover detection
      let hitHover: DrawnItem | null = null;
      if (eng.cursorOnPage && !eng.dragging && !eng.isTouch && !cartOpenRef.current) {
        hitHover = hitTest(eng.cursorClientX, eng.cursorClientY);
      }
      if (hitHover) glCanvas?.classList.add('hot');
      else glCanvas?.classList.remove('hot');

      const showTag = Boolean(hitHover && eng.zoom > 0.9 && eng.focus < 0.05);
      eng.hoverTagOpacity = damp(eng.hoverTagOpacity, showTag ? 1 : 0, 0.09, dt);

      if (showTag && hitHover) {
        if (eng.lastHoverId !== hitHover.product.id) {
          eng.lastHoverId = hitHover.product.id;
          setHoveredProduct(hitHover.product);
        }
        if (hoverTagRef.current) {
          const cssLeft = vw / 2 + hitHover.x;
          const cssBottomEdge = vh / 2 - hitHover.y + hitHover.h / 2;
          hoverTagRef.current.style.left = `${cssLeft}px`;
          hoverTagRef.current.style.top = `${cssBottomEdge + 10}px`;
        }
      }
      if (hoverTagRef.current) {
        hoverTagRef.current.style.opacity = `${eng.hoverTagOpacity}`;
      }

      // Focus overlay & close button positioning
      const focusTextOp = clamp((eng.focus - 0.55) / 0.45, 0, 1);
      if (focusRef.current && focusInnerRef.current && eng.focusCell) {
        const p = eng.focusCell.product;
        const fw = fwBase * (p.w / 850);
        const fh = fw * (p.h / p.w);
        const focusCenterYCss = vh / 2 - 0.05 * vh;
        const bottomEdge = focusCenterYCss + fh / 2;
        const topEdge = focusCenterYCss - fh / 2;

        focusRef.current.style.opacity = `${focusTextOp}`;
        focusInnerRef.current.style.top = `${bottomEdge + 26}px`;
        focusInnerRef.current.style.transform = `translateY(${(1 - focusTextOp) * 8}px)`;
        focusInnerRef.current.style.pointerEvents = focusTextOp > 0.35 ? 'auto' : 'none';

        if (closeRef.current) {
          closeRef.current.style.opacity = `${focusTextOp}`;
          closeRef.current.style.pointerEvents = focusTextOp > 0.35 ? 'auto' : 'none';
          closeRef.current.style.left = `${vw / 2 + fw / 2 - 6}px`;
          closeRef.current.style.top = `${topEdge - 34}px`;
        }
      } else {
        if (focusRef.current) focusRef.current.style.opacity = '0';
        if (focusInnerRef.current) focusInnerRef.current.style.pointerEvents = 'none';
        if (closeRef.current) {
          closeRef.current.style.opacity = '0';
          closeRef.current.style.pointerEvents = 'none';
        }
      }

      if (isSoftwareGl) {
        afterDraw(() => {
          frameId = requestAnimationFrame(stepFrame);
        });
      } else {
        frameId = requestAnimationFrame(stepFrame);
      }
    }

    frameId = requestAnimationFrame(stepFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (snapTimer !== null) window.clearTimeout(snapTimer);
      window.removeEventListener('resize', updateLayoutSize);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      glCanvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
      lenis.destroy();
      planeGeo.dispose();
      pool.forEach((m) => m.material.dispose());
      productTextures.forEach((t) => t?.dispose());
      loadedSheetTextures.forEach((t) => t?.dispose());
      renderer.dispose();
    };
  }, [onSheetsLoaded]);

  const handleReturnToSphere = () => {
    engineRef.current.scrollToSection(0, 0.9);
  };

  const handleCloseFocus = () => {
    engineRef.current.scrollToSection(1, 0.7);
  };

  return (
    <>
      <canvas id="bg" ref={bgCanvasRef} />
      <canvas id="gl" ref={glCanvasRef} />

      <div id="shadow" ref={shadowRef} style={{ opacity: 0 }} />

      {/* Loading shimmer hint before sheets finish */}
      {!ready && (
        <div className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="font-ruqaa text-xl text-[#252B31]/70">
            جارٍ تجهيز عدسة النظارات...
          </div>
        </div>
      )}

      {/* Filter pill */}
      <nav id="pill" ref={pillRef} aria-label="تصفية النظارات" style={{ opacity: 0 }}>
        <button
          type="button"
          className={`plus-btn ${flatOn ? 'on' : ''}`}
          onClick={toggleFlat}
          aria-label={flatOn ? 'عرض العدسة الدائرية' : 'عرض جميع القطع مسطحة'}
          title={flatOn ? 'العودة للعدسة' : 'عرض منبسط'}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path
              d="M6 1.5V10.5M1.5 6H10.5"
              stroke="#252B31"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <button
          type="button"
          className={`toggle-btn ${filters.round ? 'active' : ''}`}
          onClick={() => toggleFilter('round')}
        >
          دائري
        </button>
        <button
          type="button"
          className={`toggle-btn ${filters.aviator ? 'active' : ''}`}
          onClick={() => toggleFilter('aviator')}
        >
          أفياتور
        </button>
        <button
          type="button"
          className={`toggle-btn ${filters.under150 ? 'active' : ''}`}
          onClick={() => toggleFilter('under150')}
        >
          أقل من ٣٬٧٥٠ ج.م
        </button>

        <div className="seg-group" role="group" aria-label="خامة الإطار">
          <button
            type="button"
            className={`seg-btn ${filters.material === 'all' ? 'selected' : ''}`}
            onClick={() => selectMaterial('all')}
          >
            الكل
          </button>
          <button
            type="button"
            className={`seg-btn ${filters.material === 'acetate' ? 'selected' : ''}`}
            onClick={() => selectMaterial('acetate')}
          >
            أسيتات
          </button>
          <button
            type="button"
            className={`seg-btn ${filters.material === 'metal' ? 'selected' : ''}`}
            onClick={() => selectMaterial('metal')}
          >
            معدن
          </button>
        </div>
      </nav>

      {/* Subtle Arabic scroll prompt in Sphere state */}
      <div id="scrollCue" ref={scrollCueRef} style={{ opacity: 0 }}>
        <span>مرر للأسفل لتصفح الشبكة الكاملة أو اضغط على أي نظارة</span>
      </div>

      {/* Round minus button in grid state */}
      <button
        id="minus"
        ref={minusRef}
        type="button"
        onClick={handleReturnToSphere}
        aria-label="العودة إلى العدسة"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M2 6H10"
            stroke="#252B31"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Hover tag in grid */}
      <div id="hoverTag" ref={hoverTagRef} style={{ opacity: 0 }}>
        {hoveredProduct && (
          <>
            <span className="tag-name">{hoveredProduct.arabicName}</span>
            <span className="tag-price tabular-nums">{formatEgp(hoveredProduct.priceEgp)}</span>
          </>
        )}
      </div>

      {/* Product focus overlay */}
      <div id="focus" ref={focusRef} style={{ opacity: 0 }}>
        <div className="focus-inner" ref={focusInnerRef}>
          {focusedProduct && (
            <>
              <div className="name">{focusedProduct.arabicName}</div>
              <div className="meta-sub">{focusedProduct.materialLabel}</div>
              <div className="row">
                <div className="price tabular-nums">
                  {formatEgp(focusedProduct.priceEgp * focusQty)}
                </div>

                {/* Multi-unit quantity selector */}
                <div className="qty-box" aria-label="اختيار الكمية">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setFocusQty((q) => Math.min(20, q + 1))}
                    aria-label="زيادة العدد"
                  >
                    +
                  </button>
                  <span className="qty-val tabular-nums">{focusQty}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => setFocusQty((q) => Math.max(1, q - 1))}
                    aria-label="إنقاص العدد"
                  >
                    −
                  </button>
                </div>

                <div className="actions">
                  <button
                    type="button"
                    className="add-cart"
                    onClick={() => onAddToCart(focusedProduct, focusQty, false)}
                  >
                    أضف للسلة
                  </button>
                  <button
                    type="button"
                    className="buy"
                    onClick={() => onAddToCart(focusedProduct, focusQty, true)}
                  >
                    شراء الآن
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Focus square close button */}
      <button
        id="close"
        ref={closeRef}
        type="button"
        onClick={handleCloseFocus}
        aria-label="إغلاق المعاينة"
        style={{ opacity: 0, pointerEvents: 'none' }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path
            d="M2 2L8 8M8 2L2 8"
            stroke="#252B31"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* Three 100vh scroll sections driving camera states */}
      <main>
        <section className="sec">
          <h1 className="sr-only">مجموعة النظارات الشمسية</h1>
        </section>
        <section className="sec">
          <h2 className="sr-only">تصفح الشبكة</h2>
        </section>
        <section className="sec">
          <h2 className="sr-only">تفاصيل النظارة</h2>
        </section>
      </main>
    </>
  );
}
