/** Coalesce pointer input without adding a follower delay or reading layout each frame. */
export function trackLidEyes(node: HTMLElement) {
  const pupils = node.querySelector<SVGGElement>(".lid-pupils");
  if (!pupils) return () => {};
  const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame = 0;
  let disposed = false;
  let visible = true;
  let dirty = true;
  let hasPointer = false;
  let pointerX = 0;
  let pointerY = 0;
  let centerX = 0;
  let centerY = 0;
  let lastX = NaN;
  let lastY = NaN;

  function cancel() { if (frame) cancelAnimationFrame(frame); frame = 0; }
  function render() {
    frame = 0;
    if (disposed || !visible || document.hidden || !media.matches || !hasPointer) return;
    if (dirty) {
      const rect = node.getBoundingClientRect();
      centerX = rect.left + rect.width / 2;
      centerY = rect.top + rect.height / 2;
      dirty = false;
    }
    const x = Math.round(Math.max(-5, Math.min(5, (pointerX-centerX)/70))*10)/10;
    const y = Math.round(Math.max(-5, Math.min(5, (pointerY-centerY)/70))*10)/10;
    if (x !== lastX || y !== lastY) {
      pupils!.style.transform = `translate(${x}px, ${y}px)`;
      lastX = x; lastY = y;
    }
  }
  function schedule() {
    if (!frame && !disposed && visible && !document.hidden && media.matches && hasPointer) frame = requestAnimationFrame(render);
  }
  function move(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !media.matches) return;
    pointerX = event.clientX; pointerY = event.clientY; hasPointer = true;
    schedule();
  }
  function invalidate() { dirty = true; schedule(); }
  function suspend() {
    cancel();
    if (!media.matches) { pupils!.style.removeProperty("transform"); lastX = lastY = NaN; }
    invalidate();
  }
  const resize = new ResizeObserver(invalidate);
  resize.observe(node);
  const intersection = new IntersectionObserver(entries => {
    visible = entries[0]?.isIntersecting ?? false;
    if (visible) invalidate(); else cancel();
  });
  intersection.observe(node);
  window.addEventListener("pointermove", move, {passive:true});
  window.addEventListener("resize", invalidate, {passive:true});
  window.addEventListener("scroll", invalidate, {passive:true, capture:true});
  document.addEventListener("visibilitychange", suspend);
  media.addEventListener("change", suspend);
  return () => {
    disposed = true; cancel();
    resize.disconnect(); intersection.disconnect();
    window.removeEventListener("pointermove", move);
    window.removeEventListener("resize", invalidate);
    window.removeEventListener("scroll", invalidate, true);
    document.removeEventListener("visibilitychange", suspend);
    media.removeEventListener("change", suspend);
    pupils.style.removeProperty("transform");
  };
}
