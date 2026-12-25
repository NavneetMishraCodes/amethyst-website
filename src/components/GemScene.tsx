import { useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';

/**
 * Interactive 3D amethyst gem.
 * - Loaded with client:visible so it only hydrates near the viewport.
 * - three.js is imported dynamically, so it stays out of the main bundle.
 * - Mobile, reduced-motion and no-WebGL visitors see a lightweight 2D gem.
 * - Rendering pauses when off-screen and when the tab is hidden.
 */
export default function GemScene({ className = '' }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Keep mobile light: no WebGL scene on small screens.
    const small = window.matchMedia('(max-width: 767px)').matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (small || saveData) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      try {
        const THREE = await import('three');
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .6s ease;pointer-events:none';
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
        camera.position.set(0, 0.25, 9.2);

        // --- Gem geometry: lathe profile with flat shading = faceted crystal ---
        const profile = [
          new THREE.Vector2(0.0, 2.15),
          new THREE.Vector2(0.95, 2.15),
          new THREE.Vector2(1.7, 0.85),
          new THREE.Vector2(1.7, 0.55),
          new THREE.Vector2(0.0, -2.7),
        ];
        const gemGeo = new THREE.LatheGeometry(profile, 9);
        gemGeo.computeVertexNormals();
        const gemMat = new THREE.MeshPhysicalMaterial({
          color: 0x6d3bf0,
          emissive: 0x2a0f66,
          emissiveIntensity: 0.75,
          metalness: 0.35,
          roughness: 0.2,
          flatShading: true,
          clearcoat: 0.9,
          clearcoatRoughness: 0.15,
        });
        const gem = new THREE.Mesh(gemGeo, gemMat);

        const gemGroup = new THREE.Group();
        gemGroup.add(gem);

        // Facet edges for a crisp drawn look.
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(gemGeo, 1),
          new THREE.LineBasicMaterial({ color: 0xd8ccff, transparent: true, opacity: 0.42 }),
        );
        gemGroup.add(edges);

        // Orbit rings: the "Ecos" idea of connected devices.
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 });
        const ringA = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.014, 6, 96), ringMat);
        ringA.rotation.set(Math.PI / 2.4, 0.2, 0.3);
        const ringB = new THREE.Mesh(
          new THREE.TorusGeometry(2.4, 0.012, 6, 88),
          new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.38 }),
        );
        ringB.rotation.set(Math.PI / 2.9, -0.4, -0.5);

        const orbitDotMat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc });
        const orbitDot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), orbitDotMat);
        const orbitDot2 = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xf5b84d }),
        );

        // --- Sparse particle field (cheap points, fewer on small laptops) ---
        const count = window.innerWidth < 1200 ? 36 : 64;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
          pos[i * 3] = (Math.random() - 0.5) * 11;
          pos[i * 3 + 1] = (Math.random() - 0.5) * 8;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const particles = new THREE.Points(
          pGeo,
          new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.035, transparent: true, opacity: 0.7, sizeAttenuation: true }),
        );

        const group = new THREE.Group();
        group.add(gemGroup, ringA, ringB, orbitDot, orbitDot2, particles);
        scene.add(group);

        // --- Lights ---
        scene.add(new THREE.AmbientLight(0x9b8bd6, 0.65));
        const key = new THREE.DirectionalLight(0xffffff, 2.4);
        key.position.set(3, 4, 5);
        scene.add(key);
        const cyan = new THREE.PointLight(0x22d3ee, 26, 14);
        cyan.position.set(-3.5, -1.5, 3);
        scene.add(cyan);
        const violet = new THREE.PointLight(0xb388ff, 22, 14);
        violet.position.set(3, -2, 2.5);
        scene.add(violet);

        const resize = () => {
          const w = host.clientWidth || 1;
          const h = host.clientHeight || 1;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(host);

        // --- Interaction state ---
        const pointer = { x: 0, y: 0 };
        const smooth = { x: 0, y: 0 };
        const onPointer = (e: PointerEvent) => {
          pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
          pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
        };
        if (!reduce) window.addEventListener('pointermove', onPointer, { passive: true });

        let visible = true;
        const io = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
        }, { threshold: 0.01 });
        io.observe(host);

        const clock = new THREE.Clock();
        let raf = 0;
        let t = 0;
        let shown = false;

        const renderFrame = () => {
          const dt = Math.min(clock.getDelta(), 0.05);
          if (!reduce) t += dt;
          smooth.x += (pointer.x - smooth.x) * 0.05;
          smooth.y += (pointer.y - smooth.y) * 0.05;

          if (reduce) {
            gemGroup.rotation.set(0.18, 0.5, 0.08);
            group.position.y = 0;
          } else {
            gemGroup.rotation.y = t * 0.35 + smooth.x * 0.55;
            gemGroup.rotation.x = Math.sin(t * 0.5) * 0.12 + smooth.y * 0.28;
            group.position.y = Math.sin(t * 0.8) * 0.12;
            ringA.rotation.z = 0.3 + t * 0.12;
            ringB.rotation.z = -0.5 - t * 0.09;
            const a = t * 0.55;
            orbitDot.position.set(Math.cos(a) * 2.9, Math.sin(a) * 2.9 * 0.42, Math.sin(a) * 2.9 * 0.9);
            const b = -t * 0.4 + 1.2;
            orbitDot2.position.set(Math.cos(b) * 2.4, Math.sin(b) * 2.4 * 0.35, Math.sin(b) * 2.4);
            particles.rotation.y = t * 0.03;
          }
          renderer.render(scene, camera);

          if (!shown) {
            shown = true;
            renderer.domElement.style.opacity = '1';
            setReady(true);
          }
        };

        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!visible || document.hidden) return;
          renderFrame();
        };

        if (reduce) {
          renderFrame();
        } else {
          // Draw one frame immediately so the canvas can fade in, then loop.
          renderFrame();
          raf = requestAnimationFrame(loop);
        }
        clock.start();

        cleanup = () => {
          cancelAnimationFrame(raf);
          io.disconnect();
          ro.disconnect();
          window.removeEventListener('pointermove', onPointer);
          gemGeo.dispose();
          gemMat.dispose();
          edges.geometry.dispose();
          (edges.material as THREE.Material).dispose();
          ringA.geometry.dispose();
          ringB.geometry.dispose();
          ringMat.dispose();
          (ringB.material as THREE.Material).dispose();
          orbitDot.geometry.dispose();
          orbitDot2.geometry.dispose();
          orbitDotMat.dispose();
          (orbitDot2.material as THREE.Material).dispose();
          pGeo.dispose();
          (particles.material as THREE.Material).dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        // WebGL or chunk load failed: the static SVG gem stays visible.
      }
    };

    // Defer the heavy import until the browser is idle.
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (h: number) => void;
    };
    let handle: number;
    const usingIdle = typeof w.requestIdleCallback === 'function';
    if (usingIdle) {
      handle = w.requestIdleCallback!(() => void start(), { timeout: 1200 });
    } else {
      handle = window.setTimeout(() => void start(), 200);
    }

    return () => {
      disposed = true;
      if (usingIdle) w.cancelIdleCallback?.(handle);
      else clearTimeout(handle);
      cleanup?.();
    };
  }, []);

  return (
    <div ref={hostRef} className={`relative ${className}`} aria-hidden="true">
      {/* Lightweight fallback gem. Hidden only when the WebGL scene is live. */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-opacity duration-700"
        style={{ opacity: ready ? 0 : 1 }}
      >
        <div className="animate-float relative">
          <div className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,58,237,0.45),transparent_72%)]" />
          <svg viewBox="0 0 200 260" className="relative h-[min(58vw,420px)] w-auto drop-shadow-[0_20px_50px_rgba(124,58,237,0.45)]">
            <defs>
              <linearGradient id="gf-a" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#e6defc" />
                <stop offset="0.55" stopColor="#9b6bff" />
                <stop offset="1" stopColor="#3b1680" />
              </linearGradient>
              <linearGradient id="gf-b" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#a5f3fc" />
                <stop offset="1" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <ellipse cx="100" cy="140" rx="92" ry="26" fill="none" stroke="#22d3ee" strokeOpacity="0.5" strokeWidth="1.6" transform="rotate(-18 100 140)" />
            <ellipse cx="100" cy="140" rx="76" ry="22" fill="none" stroke="#c4b5fd" strokeOpacity="0.4" strokeWidth="1.4" transform="rotate(22 100 140)" />
            <polygon points="58,22 142,22 176,88 100,250 24,88" fill="url(#gf-a)" />
            <polygon points="58,22 142,22 132,88 68,88" fill="#e6defc" opacity="0.82" />
            <polygon points="58,22 68,88 24,88" fill="url(#gf-b)" opacity="0.92" />
            <polygon points="142,22 176,88 132,88" fill="#4c1d95" opacity="0.85" />
            <polygon points="24,88 68,88 100,250" fill="#7c3aed" opacity="0.92" />
            <polygon points="176,88 100,250 132,88" fill="#2e1065" opacity="0.9" />
            <polygon points="68,88 132,88 100,250" fill="#9b6bff" opacity="0.86" />
            <path d="M24 88 H176 M58 22 L68 88 M142 22 L132 88 M68 88 L100 250 M132 88 L100 250" fill="none" stroke="#f8f5ef" strokeOpacity="0.55" strokeWidth="1.6" />
            <circle cx="182" cy="70" r="5" fill="#a5f3fc" />
            <circle cx="18" cy="176" r="4" fill="#f5b84d" />
          </svg>
        </div>
      </div>
    </div>
  );
}
