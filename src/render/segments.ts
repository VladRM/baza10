import { maxChange } from '../game/levels';

export function createSegments(submit: (amount: number) => void) {
  const panel = document.getElementById('segments')!;
  const tray = document.getElementById('tray')!;
  const dots = Array.from({ length: maxChange }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', String(index + 1));
    button.onclick = () => submit(index + 1);
    return tray.appendChild(button);
  });

  return (initial: number, current: number, target: number, locked: boolean) => {
    panel.classList.toggle('solved', current === target);
    const committed = Math.abs(current - initial);
    dots.forEach((dot, i) => {
      dot.classList.toggle('filled', i < committed);
      dot.disabled = locked;
    });
  };
}
