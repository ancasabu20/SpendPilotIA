import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createLatestRequestRunner } from './latest-request.ts';

function delayed<T>(value: T, ms: number): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

describe('createLatestRequestRunner (respuestas en desorden)', () => {
  it('descarta una respuesta vieja que llega después de una más reciente', async () => {
    const runner = createLatestRequestRunner();
    let visibleResult = '';

    // Petición 1 (vieja y lenta: 80ms)
    const slowOldRequest = runner
      .run(() => delayed('resultado-viejo-cafe', 80))
      .then((res) => {
        if (res.isLatest) visibleResult = res.data;
        return res;
      });

    // Petición 2 (nueva y rápida: 10ms)
    const fastNewRequest = runner
      .run(() => delayed('resultado-nuevo-almuerzo', 10))
      .then((res) => {
        if (res.isLatest) visibleResult = res.data;
        return res;
      });

    const [oldRes, newRes] = await Promise.all([slowOldRequest, fastNewRequest]);

    assert.equal(oldRes.isLatest, false);
    assert.equal(newRes.isLatest, true);
    assert.equal(visibleResult, 'resultado-nuevo-almuerzo');
  });
});
