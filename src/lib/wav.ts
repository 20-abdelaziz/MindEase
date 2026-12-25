// The browser converts every recording to 16 kHz mono PCM before upload,
// so the server only ever accepts and parses this one simple format.
export const SAMPLE_RATE = 16_000;
export const MAX_SECONDS = 120;
export const MAX_WAV_BYTES = 44 + SAMPLE_RATE * 2 * (MAX_SECONDS + 1);

export function readWav(data: Uint8Array): Float32Array<ArrayBuffer> | null {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const tag = (at: number) => String.fromCharCode(...data.subarray(at, at + 4));
  if (data.length < 46 || tag(0) !== "RIFF" || tag(8) !== "WAVE" || tag(12) !== "fmt " || tag(36) !== "data") return null;
  if (view.getUint16(20, true) !== 1 || view.getUint16(22, true) !== 1 || view.getUint32(24, true) !== SAMPLE_RATE || view.getUint16(34, true) !== 16) return null;
  const count = Math.floor(Math.min(view.getUint32(40, true), data.length - 44) / 2);
  if (!count || count > SAMPLE_RATE * (MAX_SECONDS + 1)) return null;
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) out[i] = view.getInt16(44 + i * 2, true) / 32_768;
  return out;
}

export function writeWav(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(out.buffer);
  const tag = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF"); view.setUint32(4, 36 + samples.length * 2, true); tag(8, "WAVE"); tag(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true); view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); tag(36, "data"); view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32_767), true));
  return out;
}
/** True when there is nothing but room noise, so silence is never sent to the speech model. */
export function isSilent(samples: Float32Array) {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  return peak < 0.01;
}
