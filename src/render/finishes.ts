import * as THREE from 'three';

// Paint the small inlays once. Mipmaps keep them quiet on phone-sized boards.
type Paint = CanvasRenderingContext2D;

function finish(width: number, height: number, paint: (g: Paint) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function fade(gradient: CanvasGradient, ...colors: string[]) {
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

function pill(g: Paint, x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(w, h) / 2);
  g.fill();
}

export function runwayFinish() {
  return finish(1024, 1024, g => {
    g.fillStyle = fade(g.createLinearGradient(0, 0, 0, 1024), '#181933', '#303164', '#283263', '#1b254d');
    g.fillRect(0, 0, 1024, 1024);
    // Honeycomb composite, strongest near the side walls.
    g.strokeStyle = fade(g.createLinearGradient(0, 0, 1024, 0),
      '#bdbeff25', '#b5caff06', '#bbcaff02', '#b5caff06', '#bdbeff25');
    g.lineWidth = 1.8;
    g.beginPath();
    for (let col = 0; col <= 26; col++) {
      for (let row = -1; row < 24; row++) {
        const x = col * 40, y = row * 46 + (col % 2) * 23;
        g.moveTo(x - 13.33, y - 23);
        g.lineTo(x + 13.33, y - 23);
        g.lineTo(x + 26.67, y);
        g.lineTo(x + 13.33, y + 23);
      }
    }
    g.stroke();

    for (const sign of [-1, 1]) {
      g.save();
      if (sign < 0) { g.translate(1024, 0); g.scale(-1, 1); }
      g.fillStyle = fade(g.createLinearGradient(0, 0, 134, 0), '#070f2bbc', '#19255155', '#18214d00');
      g.fillRect(0, 0, 134, 1024);
      g.fillStyle = fade(g.createLinearGradient(0, 0, 54, 0), '#9c63ff55', '#9764ff16', '#805aff00');
      g.fillRect(0, 0, 54, 1024);
      pill(g, 27, 24, 2, 970, '#b8beff37');
      for (let i = 0; i < 8; i++) {
        const y = 52 + i * 121;
        pill(g, 22, y, 12, 27, '#131b3d');
        pill(g, 25, y + 3, 6, 21, '#ae9bff99');
        for (let j = 0; j < 3; j++) pill(g, 40, y + 3 + j * 9, j ? 6 : 14, 2, '#c2cbff61');
      }
      g.restore();
    }
    g.fillStyle = fade(g.createLinearGradient(0, 0, 0, 90), '#080a2488', '#07112e00');
    g.fillRect(0, 0, 1024, 90);
    g.fillStyle = fade(g.createLinearGradient(0, 924, 0, 1024), '#ff844400', '#ff80441a', '#f60a');
    g.fillRect(0, 924, 1024, 100);
  });
}

export function emblemFinish() {
  return finish(384, 192, g => {
    // A low-contrast, winged version of the base emblem stamped in the deck.
    g.translate(192, 96);
    g.strokeStyle = '#b2caff1a';
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      g.lineTo(Math.sin(a) * 76, Math.cos(a) * 76);
    }
    g.closePath();
    g.stroke();
    g.fillStyle = '#a4bbff1a';
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      for (let i = 0; i < 3; i++) {
        const x = 172 - i * 22, y = i * 20 - 22;
        g.beginPath();
        g.moveTo(81, y);
        g.lineTo(x, y);
        g.lineTo(x - 14, y + 12);
        g.lineTo(81, y + 12);
        g.fill();
      }
      g.restore();
    }
    g.rotate(Math.PI / 4);
    g.beginPath();
    g.roundRect(-38, -9, 76, 18, 5);
    g.roundRect(-9, -38, 18, 76, 5);
    g.fill();
  });
}

// Recessed turbine with a segmented enamel ring and a luminous glass lens.
export function turbineFinish() {
  return finish(256, 256, g => {
    g.translate(128, 128);
    g.fillStyle = fade(g.createRadialGradient(0, 0, 0, 0, 0, 128),
      '#efffff', '#78f6ff', '#2775d9', '#0a285e', '#060f27', '#274677', '#07142d');
    g.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 24; i++) {
      g.rotate(Math.PI / 12);
      pill(g, -3, -120, 6, i % 3 ? 9 : 14, i % 3 ? '#5f87b8' : '#d6f4ff');
      g.beginPath();
      g.arc(0, 0, 84, 0, 0.21);
      g.strokeStyle = '#79efff';
      g.lineWidth = 10;
      g.stroke();
    }
    g.fillStyle = '#ffffffce';
    g.beginPath();
    g.ellipse(-10, -14, 16, 8, -0.4, 0, Math.PI * 2);
    g.fill();
  });
}

export function reactorGlow() {
  return finish(64, 64, g => {
    g.fillStyle = fade(g.createRadialGradient(32, 32, 0, 32, 32, 32),
      '#ffffffaf', '#ffffff51', '#ffffff0d', '#ffffff00');
    g.fillRect(0, 0, 64, 64);
  });
}

export function lightFalloff() {
  return finish(8, 128, g => {
    g.fillStyle = fade(g.createLinearGradient(0, 0, 0, 128), '#fff0', '#fff2', '#ffff', '#fff2', '#fff0');
    g.fillRect(0, 0, 8, 128);
  });
}

export function tileFinish() {
  return finish(128, 128, g => {
    g.fillStyle = fade(g.createLinearGradient(0, 0, 18, 128), '#ffffff', '#f1f5ff', '#d2dbf4');
    g.fillRect(0, 0, 128, 128);
  });
}
