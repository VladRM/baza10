import { maxChange } from '../game/levels.ts';
import { unitAt } from '../game/tray.ts';

export function createSegments(submit: (amount: number) => void, preview?: (amount: number | null) => void) {
  const panel = document.getElementById('segments')!;
  const tray = document.getElementById('tray')!;
  const dots = Array.from({ length: maxChange }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', String(index + 1));
    // Pointer gestures submit on release; only clicks without a gesture (keyboard, screen reader) land here.
    button.onclick = () => {
      if (!gestureClick) submit(index + 1);
    };
    return tray.appendChild(button);
  });

  const bubble = document.createElement('div');
  bubble.id = 'tray-bubble';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  document.body.appendChild(bubble);

  let locked = false;
  let gestureClick = false;
  let gestureClickTimer = 0;
  let drag: { id: number; amount: number | null } | null = null;

  const showAmount = (amount: number | null, x = 0, y = 0) => {
    dots.forEach((dot, i) => dot.classList.toggle('preview', amount !== null && i < amount));
    bubble.hidden = amount === null;
    if (amount === null) return;
    bubble.textContent = String(amount);
    const half = bubble.offsetWidth / 2;
    const left = Math.min(Math.max(x, half + 8), window.innerWidth - half - 8);
    // Clear of both the finger and the equation at the top of the panel.
    const top = Math.max(Math.min(y - 36, panel.getBoundingClientRect().top - 4) - bubble.offsetHeight, 8);
    bubble.style.transform = `translate(${left - half}px, ${top}px)`;
  };

  const update = (e: PointerEvent) => {
    if (!drag) return;
    const amount = unitAt(e.clientX, e.clientY, dots.map(dot => dot.getBoundingClientRect()));
    showAmount(amount, e.clientX, e.clientY);
    if (amount !== drag.amount) {
      drag.amount = amount;
      preview?.(amount);
    }
  };

  const onEscape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !drag) return;
    e.preventDefault();
    e.stopPropagation();
    finish(false);
  };
  const stopMenu = (e: Event) => e.preventDefault();

  // Ends the gesture; submits the chosen amount only when asked and still valid.
  function finish(commit: boolean) {
    if (!drag) return;
    const { id, amount } = drag;
    drag = null;
    window.removeEventListener('keydown', onEscape, true);
    window.removeEventListener('blur', cancel);
    tray.removeEventListener('contextmenu', stopMenu);
    if (tray.hasPointerCapture(id)) tray.releasePointerCapture(id);
    showAmount(null);
    preview?.(null);
    if (commit && amount !== null && !locked) submit(amount);
  }
  function cancel() {
    finish(false);
  }

  tray.addEventListener('pointerdown', e => {
    if (drag || locked || !e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, amount: null };
    tray.setPointerCapture(e.pointerId);
    window.addEventListener('keydown', onEscape, true);
    window.addEventListener('blur', cancel);
    tray.addEventListener('contextmenu', stopMenu);
    update(e);
  });
  tray.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) update(e);
  });
  tray.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id || e.button !== 0) return;
    // The click that follows this release must not submit a second time.
    gestureClick = true;
    clearTimeout(gestureClickTimer);
    gestureClickTimer = window.setTimeout(() => (gestureClick = false), 400);
    finish(true);
  });
  tray.addEventListener('pointercancel', e => {
    if (drag && e.pointerId === drag.id) finish(false);
  });
  tray.addEventListener('lostpointercapture', e => {
    if (drag && e.pointerId === drag.id) finish(false);
  });

  return (initial: number, current: number, solved: boolean, isLocked: boolean) => {
    locked = isLocked;
    if (locked) finish(false);
    panel.classList.toggle('solved', solved);
    const committed = Math.abs(current - initial);
    dots.forEach((dot, i) => {
      dot.classList.toggle('filled', i < committed);
      dot.disabled = locked;
    });
  };
}
