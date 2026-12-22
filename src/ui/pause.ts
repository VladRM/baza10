import { byId } from './dom';

export function createPauseDialog({ onResume, onMenu }: { onResume: () => void; onMenu: () => void }) {
  const dialog = byId<HTMLDialogElement>('pause-dialog');
  const resume = () => {
    dialog.close();
    onResume();
  };
  byId('resume-btn').addEventListener('click', resume);
  byId('menu-btn').addEventListener('click', () => {
    dialog.close();
    onMenu();
  });
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    resume();
  });

  return {
    isOpen: () => dialog.open,
    show(info: string, confirmExit: boolean) {
      byId('pause-heading').textContent = confirmExit ? 'Revii la meniu?' : 'Pauză';
      byId('pause-info').textContent = confirmExit ? 'Jocul curent se va încheia.' : info;
      byId('menu-btn').textContent = confirmExit ? 'Da, meniu principal' : 'Meniu principal';
      byId('resume-btn').textContent = confirmExit ? 'Înapoi la joc' : 'Continuă';
      dialog.showModal();
    },
  };
}
