const urls = import.meta.glob<string>("./models/*.bin", {
  query: "?url",
  import: "default",
  eager: true,
});
async function decode(id: number) {
  const response = await fetch(urls["./models/" + id + ".bin"]);
  if (!response.ok || !response.body) throw Error("Model unavailable " + id);
  const raw = await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
  const dv = new DataView(raw),
    end = 4 + dv.getUint32(0, true),
    a = new Uint8Array(raw);
  let ptr = 4;
  const get = () => dv.getInt16((ptr += 2) - 2, true);
  const n = get(),
    p: number[] = [],
    colors: number[] = [],
    ix: number[] = [];
  for (let j = 0; j < n; j++) {
    for (let f = 0; f < 3; f++) p.push(get() / 5000);
    ptr += 6;
    for (let f = 0; f < 3; f++) colors.push(a[ptr++] / 255);
    colors.push(1);
  }
  while (ptr < end) ix.push(get() & 65535);
  const bytes = a.subarray(end);
  return {
    p,
    colors,
    ix,
    sz: bytes[0] * 12,
    indices: Float32Array.from(bytes.subarray(2, 2 + n * 4)),
    weights: Float32Array.from(
      bytes.subarray(2 + n * 4, 2 + n * 8),
      (x) => x / 255,
    ),
    frames: Float32Array.from(
      new Int16Array(bytes.slice(2 + n * 8).buffer),
      (x) => x / 4096,
    ),
  };
}
export const templates: Record<number, Awaited<ReturnType<typeof decode>>> = {};
const pending = new Map<number, Promise<void>>();
export function loadModel(id: number) {
  if (!pending.has(id))
    pending.set(
      id,
      decode(id)
        .then((model) => {
          templates[id] = model;
        })
        .catch((e) => {
          pending.delete(id);
          throw e;
        }),
    );
  return pending.get(id)!;
}
export const loadOpening = () =>
  Promise.all(Array.from({ length: 9 }, (_, id) => loadModel(id)));
export const loadAll = () =>
  Promise.all(Array.from({ length: 15 }, (_, id) => loadModel(id)));
