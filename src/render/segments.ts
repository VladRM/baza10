import { maxChange } from '../game/levels';

// One gesture picks a whole group. Only the release submits an answer.
export function createSegments(submit: (amount: number) => void) {
  const panel = document.getElementById('segments')!;
  const tray = document.getElementById('tray')!;
  const dots = Array.from({ length: maxChange }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', String(index + 1));
    button.onclick = event => { if (!event.detail) submit(index + 1); };
    return tray.appendChild(button);
  });

  let pointer: number | null = null;
  let amount = 0;
  let committed = 0;

  function paint(value: number) {
    amount = value;
    dots.forEach((dot, i) => dot.classList.toggle('filled', i < amount));
  }
  function pick(event: PointerEvent) {
    const box = tray.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (x < 0 || y < 0 || x >= box.width || y >= box.height) return paint(0);
    // Use the actual tile edges so the wider gap doesn't shift hit areas.
    const row = y < box.height / 2 ? 0 : 1;
    const column = dots.slice(0, 10).findIndex((dot, i) => {
      if (i === 9) return true;
      const boundary = (dot.getBoundingClientRect().right + dots[i + 1].getBoundingClientRect().left) / 2;
      return event.clientX < boundary;
    });
    paint(row * 10 + column + 1);
  }
  function cancel() {
    if (pointer !== null && tray.hasPointerCapture(pointer)) tray.releasePointerCapture(pointer);
    pointer = null;
    paint(committed);
  }
  tray.onpointerdown = event => {
    if (!event.isPrimary || event.button || dots[0].disabled) return;
    pointer = event.pointerId;
    tray.setPointerCapture(pointer);
    pick(event);
  };
  tray.onpointermove = event => { if (event.pointerId === pointer) pick(event); };
  tray.onpointerup = event => {
    if (event.pointerId !== pointer) return;
    pick(event);
    pointer = null;
    if (amount) submit(amount);
    else cancel();
  };
  tray.onlostpointercapture = event => { if (event.pointerId === pointer) cancel(); };
  return {
    cancel,
    render(initial: number, current: number, target: number, locked: boolean) {
      panel.classList.toggle('solved', current === target);
      committed = Math.abs(current - initial);
      dots.forEach(dot => dot.disabled = locked);
      cancel();
    },
  };
}
