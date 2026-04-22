import React, { useEffect, useRef, useState } from "react";

// Natural Earth 110m countries (public domain), served as topojson
const COUNTRIES_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json";

declare global {
  interface Window {
    d3: any;
    topojson: any;
    GlobeLoader: any;
  }
}

const GlobeLoader: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [land, setLand] = useState<any>(null);
  const [algeria, setAlgeria] = useState<any>(null);
  const [sphere] = useState({ type: "Sphere" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadData = async () => {
      try {
        // Wait a bit for window libs if they are still loading
        let attempts = 0;
        while ((!window.topojson || !window.d3) && attempts < 50) {
            await new Promise(r => setTimeout(r, 100));
            attempts++;
        }

        if (!window.topojson || !window.d3) {
            setError("Visualization libraries (D3/TopoJSON) failed to load.");
            return;
        }

        const topo = await fetch(COUNTRIES_URL).then((r) => r.json());
        const countries = window.topojson.feature(topo, topo.objects.countries);
        const dz = countries.features.find(
          (f: any) => f.id === "012" || f.properties?.name === "Algeria"
        );
        if (cancelled) return;
        setLand(countries);
        setAlgeria(dz);
      } catch (err) {
        console.error("Failed to load globe data:", err);
        setError("Failed to load map data.");
      }
    };
    
    loadData();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!land || !window.d3 || error) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const SIZE = 200;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    canvas.style.width = SIZE + "px";
    canvas.style.height = SIZE + "px";
    ctx.scale(dpr, dpr);

    const cx = SIZE / 2;
    const cy = SIZE / 2;
    const R = 86;

    const projection = window.d3
      .geoOrthographic()
      .scale(R)
      .translate([cx, cy])
      .clipAngle(90);

    const path = window.d3.geoPath(projection, ctx);

    const ROT_SPEED = 0.03; // deg / ms

    let raf: number;
    const start = performance.now();

    const draw = (t: number) => {
      const elapsed = t - start;
      ctx.clearRect(0, 0, SIZE, SIZE);

      const lambda = (elapsed * ROT_SPEED) % 360;
      projection.rotate([lambda, -12, 0]);

      // Globe disc (subtle)
      ctx.beginPath();
      path(sphere);
      ctx.fillStyle = "rgba(28, 26, 24, 0.04)";
      ctx.fill();

      // Countries
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(28, 26, 24, 0.78)";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      path(land);
      ctx.stroke();

      // Algeria
      if (algeria) {
        ctx.save();
        ctx.shadowColor = "oklch(0.62 0.21 27)";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "oklch(0.62 0.21 27)";
        ctx.beginPath();
        path(algeria);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "oklch(0.48 0.18 27)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.restore();
      }

      // Sphere outline
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(28, 26, 24, 0.9)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [land, algeria, sphere, error]);

  if (error) {
      return <div style={{ color: '#7a756e', fontSize: '12px' }}>{error}</div>;
  }

  if (!land) {
      return <div style={{ color: '#7a756e', fontSize: '12px' }}>Loading Map...</div>;
  }

  return (
    <div className="loader-wrap" style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '200px', 
        width: '200px' 
    }}>
      <canvas ref={canvasRef} aria-label="Loading" role="status" />
    </div>
  );
}

export default GlobeLoader;
