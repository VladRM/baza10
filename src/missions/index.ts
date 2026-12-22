import { division } from './division.ts';
import { free } from './free.ts';
import { guided } from './guided.ts';
import type { MissionDefinition } from './mission.ts';
import { segments } from './segments.ts';

// Keys match the mission radios in index.html and the saved progress.
export const missions = { segments, guided, free, division } satisfies Record<string, MissionDefinition>;
export type Mode = keyof typeof missions;
