import React, { useEffect, useRef, useState } from "react";

const COUNTRIES_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json";

declare global {
  interface Window {
    d3: any;
    topojson: any;
  }
}

const LoginGlobe: React.FC<{ size?: number }> = ({ size = 600 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [land, setLand] = useState<any>(null);
  const [algeria, setAlgeria] = useState<any>(null);
  const [sphere] = useState({ type: "Sphere" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const topo = await fetch(COUNTRIES_URL).then((r) => r.json());
        if (!window.topojson) return;
        const countries = window.topojson.feature(topo, topo.objects.countries);
        const dz = countries.features.find(
          (f: any) => f.id === "012" || f.properties?.name === "Algeria"
        );
        if (cancelled) return;
        setLand(countries);
        setAlgeria(dz);
      } catch (err) {
        console.error("Failed to load globe data:", err);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!land || !window.d3) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.44;

    const projection = window.d3
      .geoOrthographic()
      .scale(R)
      .translate([cx, cy])
      .clipAngle(90);

    const path = window.d3.geoPath(projection, ctx);

    const ROT_SPEED = 0.018;
    let raf: number;
    const start = performance.now();

    const draw = (t: number) => {
      const elapsed = t - start;
      ctx.clearRect(0, 0, size, size);

      const lambda = (elapsed * ROT_SPEED) % 360;
      projection.rotate([lambda, -25, 0]);

      // Ocean disc
      ctx.beginPath();
      path(sphere);
      ctx.fillStyle = "rgba(255, 248, 240, 0.03)";
      ctx.fill();

      // Country fills
      ctx.beginPath();
      path(land);
      ctx.fillStyle = "rgba(255, 248, 240, 0.05)";
      ctx.fill();

      // Country borders
      ctx.beginPath();
      path(land);
      ctx.strokeStyle = "rgba(255, 248, 240, 0.28)";
      ctx.lineWidth = 0.55;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();

      // Algeria highlight
      if (algeria) {
        ctx.save();
        ctx.shadowColor = "oklch(0.62 0.21 27)";
        ctx.shadowBlur = 22;
        ctx.beginPath();
        path(algeria);
        ctx.fillStyle = "oklch(0.62 0.21 27)";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        path(algeria);
        ctx.strokeStyle = "oklch(0.52 0.19 27)";
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }

      // Atmosphere glow ring
      const glow = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R + 18);
      glow.addColorStop(0, "rgba(255, 248, 240, 0.0)");
      glow.addColorStop(1, "rgba(255, 248, 240, 0.08)");
      ctx.beginPath();
      ctx.arc(cx, cy, R + 18, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Sphere edge
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 248, 240, 0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [land, algeria, sphere, size]);

  return <canvas ref={canvasRef} aria-hidden="true" />;
};

export default LoginGlobe;
