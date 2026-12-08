export function mountMerchTeaser(root) {
  if (!root) return () => {};

  const scene = root.querySelector(".merch-teaser-scene");
  const grain = root.querySelector(".merch-teaser-grain");
  if (!scene || !grain) return () => {};

  const ctx = scene.getContext("2d", { alpha: false });
  const grainCtx = grain.getContext("2d", { alpha: false });
  if (!ctx || !grainCtx) return () => {};

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 700px)");

  let raf = 0;
  let lastGrain = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let trail = [];
  let figure = null;
  let userPaused = root.dataset.paused === "true";
  let inView = false;
  let disposed = false;
  let elapsed = 0.4;
  let previous = 0;
  let lastDraw = -Infinity;
  let noiseIndex = 0;
  const FRAME_MS = 1000 / 60;
  const glowSprites = new Map();

  const GRAIN_MS = 90;
  const GRAIN_W = 160;
  const GRAIN_H = 100;

  function trailLen() {
    return mobile.matches ? 6 : 10;
  }

  function stampFigure(scale) {
    const pad = 48;
    const fw = Math.ceil(92 * scale + pad * 2);
    const fh = Math.ceil(130 * scale + pad * 2);
    const c = document.createElement("canvas");
    c.width = fw;
    c.height = fh;
    const g = c.getContext("2d");
    if (!g) return null;
    const cx = fw / 2;
    const cy = fh / 2 + 8 * scale;
    g.filter = "blur(" + (mobile.matches ? 7 : 11) + "px)";
    g.fillStyle = "rgba(6, 6, 14, 0.92)";
    g.beginPath();
    g.ellipse(cx, cy - 38 * scale, 16 * scale, 20 * scale, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx, cy + 18 * scale, 34 * scale, 46 * scale, 0, 0, Math.PI * 2);
    g.fill();
    g.filter = "none";
    return { canvas: c, cx: cx, cy: cy };
  }

  // Cache the translucent atmosphere instead of recreating gradients each frame.
  function glowSprite(rgb) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const context = canvas.getContext("2d");
    if (!context) return canvas;
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(" + rgb + ",0.42)");
    gradient.addColorStop(0.45, "rgba(" + rgb + ",0.16)");
    gradient.addColorStop(1, "rgba(" + rgb + ",0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
    return canvas;
  }
  for (const color of ["255,146,108", "46,168,162", "232,122,158"]) {
    glowSprites.set(color, glowSprite(color));
  }
  const noiseFrames = Array.from({length: 4}, () => {
    const image = grainCtx.createImageData(GRAIN_W, GRAIN_H);
    for (let i = 0; i < image.data.length; i += 4) {
      const n = 90 + Math.random() * 80;
      image.data[i] = image.data[i+1] = image.data[i+2] = n;
      image.data[i+3] = 255;
    }
    return image;
  });
  function paintGrain() {
    grainCtx.putImageData(noiseFrames[noiseIndex++ % noiseFrames.length], 0, 0);
  }
  function resize() {
    if (disposed) return;
    const rect = root.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width));
    const nextH = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, mobile.matches ? 1 : 1.5, Math.sqrt(900000/(nextW*nextH)));
    if (w === nextW && h === nextH && dpr === nextDpr) return;
    w = nextW; h = nextH; dpr = nextDpr;
    scene.width = Math.round(w * dpr);
    scene.height = Math.round(h * dpr);
    scene.style.width = w + "px";
    scene.style.height = h + "px";
    grain.width = GRAIN_W; grain.height = GRAIN_H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    figure = stampFigure(Math.max(0.72, Math.min(w, h)/420));
    trail = [];
    paintGrain(); draw(elapsed);
  }
  function glow(t, ox, oy, radius, rgb, phase, speed) {
    const x = w * (0.5 + ox + Math.sin(t * speed + phase) * 0.06);
    const y = h * (0.48 + oy + Math.cos(t * speed * 0.85 + phase) * 0.05);
    ctx.drawImage(glowSprites.get(rgb), x-radius, y-radius, radius*2, radius*2);
  }

  function pose(t) {
    const ampX = w * 0.12;
    const ampY = h * 0.045;
    return {
      x: w * 0.5 + Math.sin(t * 0.55) * ampX,
      y: h * 0.46 + Math.sin(t * 0.82 + 0.9) * ampY
    };
  }

  function draw(t) {
    ctx.fillStyle = "#0a0a12";
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    glow(t, -0.16, 0.02, w * 0.48, "255,146,108", 0.2, 0.23);
    glow(t, 0.18, -0.1, w * 0.44, "46,168,162", 1.7, 0.17);
    glow(t, 0.02, 0.16, w * 0.4, "232,122,158", 3.1, 0.2);
    ctx.restore();

    const now = pose(t);
    trail.push(now);
    const max = trailLen();
    if (trail.length > max) trail.splice(0, trail.length - max);

    const last = trail[trail.length - 1] || now;
    ctx.save();
    ctx.strokeStyle = "rgba(242,238,227,0.12)";
    ctx.lineWidth = 1.15;
    for (let i = 0; i < 3; i++) {
      const drift = Math.sin(t * 0.7 + i * 1.1) * 5;
      ctx.beginPath();
      ctx.ellipse(
        last.x,
        last.y + h * 0.22 + drift + i * 7,
        w * (0.11 + i * 0.045),
        h * (0.018 + i * 0.008),
        0,
        0,
        Math.PI * 2
      );
      ctx.globalAlpha = 0.55 - i * 0.14;
      ctx.stroke();
    }
    ctx.restore();

    if (figure) {
      for (let i = 0; i < trail.length; i++) {
        const p = trail[i];
        const fade = (i + 1) / trail.length;
        ctx.globalAlpha = 0.08 + fade * 0.72;
        ctx.drawImage(figure.canvas, p.x - figure.cx, p.y - figure.cy);
      }
      ctx.globalAlpha = 1;
    }
  }

  function canAnimate() {
    return !disposed && inView && !document.hidden && !reduced.matches && !userPaused;
  }
  function loop(now) {
    raf = 0;
    if (!canAnimate()) return;
    if (previous) elapsed += Math.min(now - previous, 50) / 1000;
    previous = now;
    if (now-lastDraw >= FRAME_MS-0.5) {
      draw(elapsed);
      lastDraw = now;
      if (now-lastGrain >= GRAIN_MS) { paintGrain(); lastGrain = now; }
    }
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    previous = 0;
  }
  function sync() {
    stop();
    if (canAnimate()) { lastDraw = -Infinity; raf = requestAnimationFrame(loop); }
  }
  function onMotion(event) { userPaused = Boolean(event.detail); sync(); }
  const resizeObserver = new ResizeObserver(resize);
  const intersectionObserver = new IntersectionObserver(entries => {
    inView = entries[0]?.isIntersecting ?? false;
    sync();
  });
  resize();
  resizeObserver.observe(root);
  intersectionObserver.observe(root);
  root.addEventListener("stoked:motion", onMotion);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  mobile.addEventListener("change", resize);

  return function cleanup() {
    if (disposed) return;
    disposed = true;
    stop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    root.removeEventListener("stoked:motion", onMotion);
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
    mobile.removeEventListener("change", resize);
    glowSprites.clear();
    trail = [];
  };
}
