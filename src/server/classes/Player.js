import { COLS, LINE_POINTS, ROWS } from '../constants.js';

export default class Player {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this.alive = false;
    this.pieceIndex = 0;
    this.score = 0;
    this.lines = 0;
    this.spectrum = new Array(COLS).fill(0);
  }

  reset() {
    this.alive = true;
    this.pieceIndex = 0;
    this.score = 0;
    this.lines = 0;
    this.spectrum = new Array(COLS).fill(0);
  }

  eliminate() {
    this.alive = false;
  }

  addLines(count) {
    this.lines += count;
    this.score += LINE_POINTS[count - 1];
  }

  setSpectrum(spectrum) {
    const valid =
      Array.isArray(spectrum) &&
      spectrum.length === COLS &&
      spectrum.every((h) => Number.isInteger(h) && h >= 0 && h <= ROWS);
    if (valid) this.spectrum = spectrum.slice();
    return valid;
  }

  view(isLeader) {
    return {
      name: this.name,
      leader: isLeader,
      alive: this.alive,
      spectrum: this.spectrum,
      score: this.score,
      lines: this.lines,
    };
  }
}
