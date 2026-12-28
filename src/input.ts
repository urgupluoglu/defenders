export function bindPointer(
  field: HTMLCanvasElement,
  hint: HTMLElement,
  pick: (x: number, y: number) => number,
  touchPick: typeof pick,
  title: (k: number) => string,
  select: (k: number) => void,
  setHover: (k: number) => void,
  pan: (x: number, y: number) => void,
  // A unit is waiting to be placed, so a click matters more than a drag.
  armed: () => boolean,
  cancel: () => void,
) {
  let last: number[] | null = null,
    moved = false;
  field.oncontextmenu = (e) => {
    e.preventDefault();
    cancel();
  };
  field.onpointerdown = (e) => {
    if (e.button) return;
    setHover(pick(e.clientX, e.clientY));
    last = [e.clientX, e.clientY];
    moved = false;
    field.setPointerCapture(e.pointerId);
  };
  field.onpointermove = (e) => {
    let x = e.clientX,
      y = e.clientY,
      k = touchPick(x, y);
    setHover(k);
    hint.hidden = k < 0 || !!last || e.pointerType !== "mouse";
    hint.style.left = Math.min(x + 12, innerWidth - 205) + "px";
    hint.style.top = y + 16 + "px";
    hint.textContent = title(k);
    if (last) {
      let dx = x - last[0],
        dy = y - last[1];
      // Quick clicks slip a little. Only a clear pull moves the map.
      if (!moved && Math.hypot(dx, dy) < (armed() ? 24 : 8)) return;
      moved = true;
      pan(dx, dy);
      last = [x, y];
    }
  };
  field.onpointerup = () => {
    // Use the place that was pressed, not where the pointer slipped to.
    if (last && !moved) select(touchPick(last[0], last[1]));
    last = null;
  };
  field.onpointercancel = () => (last = null);
  field.onpointerleave = () => {
    setHover(-1);
    hint.hidden = true;
  };
}
