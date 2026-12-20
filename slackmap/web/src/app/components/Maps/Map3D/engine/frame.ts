import { Vector3 } from 'three';

import { gy2lat } from './geo';

// The floating origin: the scene is in ground metres around (OX, OY) in global mercator metres, x east,
// z south, y up, so float32 stays precise wherever the camera roams.
export class Frame {
  OX = 0;
  OY = 0;
  K = 1;
  gen = 0;

  set(gx: number, gy: number) {
    this.OX = gx;
    this.OY = gy;
    this.K = Math.cos((gy2lat(gy) * Math.PI) / 180);
    this.gen++;
  }

  toLocal(gx: number, gy: number, h: number, v = new Vector3()) {
    return v.set((gx - this.OX) * this.K, h, (gy - this.OY) * this.K);
  }

  toGlobal(v: { x: number; z: number }): [number, number] {
    return [this.OX + v.x / this.K, this.OY + v.z / this.K];
  }
}
