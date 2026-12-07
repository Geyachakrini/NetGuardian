import { useEffect, useRef } from "react";

interface MeshNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface DataPacket {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
}

/**
 * Full-viewport animated network mesh, travelling data packets, and predictive radar sweep.
 */
export function PulseTopologyBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let mouseX = -9999;
    let mouseY = -9999;

    const nodeCount = Math.min(54, Math.max(26, Math.floor((width * height) / 22000)));
    const nodes: MeshNode[] = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      radius: 2 + Math.random() * 1.8,
    }));

    const packets: DataPacket[] = Array.from({ length: 18 }, () => ({
      fromIdx: Math.floor(Math.random() * nodeCount),
      toIdx: Math.floor(Math.random() * nodeCount),
      progress: Math.random(),
      speed: 0.01 + Math.random() * 0.014,
    }));

    let radarAngle = 0;
    let pulseRadius = 40;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const maxRadar = Math.min(width, height) * 0.38;

      for (let r = 85; r <= maxRadar; r += 85) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(157, 187, 94, 0.14)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      pulseRadius += 1.15;
      if (pulseRadius > maxRadar) pulseRadius = 30;
      const pulseAlpha = Math.max(0, 0.34 * (1 - pulseRadius / maxRadar));
      ctx.beginPath();
      ctx.arc(cx, cy, pulseRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(157, 187, 94, ${pulseAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      radarAngle = (radarAngle + 0.015) % (Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxRadar, radarAngle, radarAngle + 0.45);
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxRadar);
      grad.addColorStop(0, "rgba(107, 138, 58, 0.24)");
      grad.addColorStop(1, "rgba(107, 138, 58, 0.0)");
      ctx.fillStyle = grad;
      ctx.fill();

      for (const n of nodes) {
        const mdx = n.x - mouseX;
        const mdy = n.y - mouseY;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < 120 && mdist > 1) {
          n.x += (mdx / mdist) * 0.9;
          n.y += (mdy / mdist) * 0.9;
        }

        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      }

      const maxDist = 185;
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.36;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.strokeStyle = `rgba(107, 138, 58, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(157, 187, 94, 0.85)";
        ctx.fill();
      }

      for (const p of packets) {
        const a = nodes[p.fromIdx];
        const b = nodes[p.toIdx];
        if (!a || !b) continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > maxDist * 1.4 || p.fromIdx === p.toIdx) {
          p.fromIdx = Math.floor(Math.random() * nodes.length);
          p.toIdx = Math.floor(Math.random() * nodes.length);
          p.progress = 0;
          continue;
        }
        p.progress += p.speed;
        if (p.progress >= 1) {
          p.fromIdx = p.toIdx;
          p.toIdx = Math.floor(Math.random() * nodes.length);
          p.progress = 0;
        }
        const px = a.x + (b.x - a.x) * p.progress;
        const py = a.y + (b.y - a.y) * p.progress;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#D4E3AE";
        ctx.fill();
      }

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none opacity-85"
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_15%,#0A0E06_88%)]"
        aria-hidden="true"
      />
    </>
  );
}
