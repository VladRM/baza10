import test from 'node:test';
import assert from 'node:assert/strict';
import { outcomeMessage, pointsText, survivalMessage, wavesText } from '../src/game/messages.ts';

test('Romanian numerals take "de" after 0 and 20 to 99', () => {
  assert.equal(wavesText(1), 'un val');
  assert.equal(wavesText(2), '2 valuri');
  assert.equal(wavesText(19), '19 valuri');
  assert.equal(wavesText(20), '20 de valuri');
  assert.equal(wavesText(100), '100 de valuri');
  assert.equal(wavesText(101), '101 valuri');
  assert.equal(pointsText(120), '120 de puncte');
  assert.equal(pointsText(116), '116 puncte');
});

test('praise depends on the first try and mentions speed only when it earned points', () => {
  const exact = { target: 8, count: 8, points: 182, bonus: 50, damage: 0 };
  assert.equal(outcomeMessage({ ...exact, firstTry: true }), 'Perfect! +182 de puncte (50 din viteză)');
  assert.equal(outcomeMessage({ ...exact, firstTry: false }), 'Corect! +182 de puncte (50 din viteză)');
  assert.equal(outcomeMessage({ ...exact, points: 132, bonus: 0, firstTry: true }), 'Perfect! +132 de puncte');
});

test('a timeout without points does not announce them', () => {
  const late = { target: 40, bonus: 0, damage: 40, firstTry: false };
  assert.equal(outcomeMessage({ ...late, count: 20, points: 0 }), 'Lipsesc 20');
  assert.equal(outcomeMessage({ ...late, count: 39, points: 156 }), 'Lipsește un robot · +156 de puncte');
  assert.equal(outcomeMessage({ ...late, count: 0, points: 0 }), 'Baza e atacată!');
});

test('the final message counts survived waves', () => {
  assert.equal(survivalMessage(0, 0), 'Baza a căzut în primul val. Mai încearcă!');
  assert.equal(survivalMessage(1, 0), 'Ai rezistat un val. Poți mai mult!');
  assert.equal(survivalMessage(21, 4), 'Ai rezistat 21 de valuri. Data viitoare mai departe!');
});
