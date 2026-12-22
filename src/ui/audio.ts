import { sound } from '../game/sound';
import { byId } from './dom';

export function setupAudioButtons() {
  const music = byId('music-btn');
  const effects = byId('sound-btn');

  function update() {
    effects.setAttribute('aria-pressed', String(!sound.muted));
    effects.title = sound.muted ? 'Pornește efectele sonore' : 'Oprește efectele sonore';
    music.setAttribute('aria-pressed', String(!sound.musicMuted));
    music.title = sound.musicMuted ? 'Pornește muzica' : 'Oprește muzica';
  }
  music.addEventListener('click', () => {
    sound.toggleMusic();
    update();
  });
  effects.addEventListener('click', () => {
    sound.toggle();
    update();
  });
  update();
}
