import { createHash, createHmac } from 'node:crypto';

/** SHA-256 від server seed — його публікуємо гравцю ДО обертання. */
export function hashServerSeed(serverSeed: string): string {
  return createHash('sha256').update(serverSeed).digest('hex');
}

/**
 * Детермінований потік uint32 з HMAC-SHA256(serverSeed, `${clientSeed}:${nonce}:${round}`).
 * Будь-хто, знаючи розкритий serverSeed, може відтворити ті самі числа.
 */
function* uint32Stream(serverSeed: string, clientSeed: string, nonce: number) {
  for (let round = 0; ; round++) {
    const digest = createHmac('sha256', serverSeed)
      .update(`${clientSeed}:${nonce}:${round}`)
      .digest();
    for (let i = 0; i + 4 <= digest.length; i += 4) yield digest.readUInt32BE(i);
  }
}

/**
 * Позиції зупинки для кожного барабану, рівномірно в [0, length).
 * Rejection sampling прибирає modulo bias.
 */
export function deriveStops(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  reelLengths: number[],
): number[] {
  const stream = uint32Stream(serverSeed, clientSeed, nonce);
  return reelLengths.map((n) => {
    const limit = Math.floor(0x1_0000_0000 / n) * n;
    for (;;) {
      const x = stream.next().value as number;
      if (x < limit) return x % n;
    }
  });
}
