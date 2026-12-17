// Advance only with the game clock. Pausing also freezes pending launches,
// collisions and transitions, and returning to the menu cancels them all.
export class Timeline {
  now = 0;
  private pending = new Map<number, { at: number; run: () => void }>();
  private nextId = 0;

  after(ms: number, run: () => void) {
    const id = ++this.nextId;
    this.pending.set(id, { at: this.now + ms, run });
    return id;
  }

  cancel(id: number) { this.pending.delete(id); }
  clear() { this.pending.clear(); }

  advance(ms: number) {
    this.now += ms;
    for (const [id, event] of this.pending) {
      if (event.at > this.now) continue;
      this.pending.delete(id);
      event.run();
    }
  }
}
