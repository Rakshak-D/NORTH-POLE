// Small sounds made on the spot with Web Audio. Off until the visitor asks.
let desk: AudioContext | null = null;
export function listen(on: boolean) {
  const old = desk;
  desk = null;
  if (old) void old.close().catch(() => {});
  if (!on || typeof AudioContext === "undefined") return false;
  try {
    desk = new AudioContext();
    const current = desk;
    void current.resume().catch(() => {
      if (desk === current) listen(false);
    });
    return true;
  } catch {
    return false;
  }
}
function tone(hz: number, at: number, length: number, volume: number) {
  if (!desk) return;
  const wave = desk.createOscillator(),
    gain = desk.createGain(),
    t = desk.currentTime + at;
  wave.frequency.value = hz;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  wave.connect(gain).connect(desk.destination);
  wave.start(t);
  wave.stop(t + length);
}
function rasp(at: number, length: number, hz: number, volume: number) {
  if (!desk) return;
  const size = Math.ceil(desk.sampleRate * length),
    buffer = desk.createBuffer(1, size, desk.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++)
    data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const noise = desk.createBufferSource(),
    band = desk.createBiquadFilter(),
    gain = desk.createGain();
  noise.buffer = buffer;
  band.type = "bandpass";
  band.frequency.value = hz;
  gain.gain.value = volume;
  noise.connect(band).connect(gain).connect(desk.destination);
  noise.start(desk.currentTime + at);
}
const bell = (hz: number, at = 0, volume = 0.025) =>
  [1, 2.76, 5.4].forEach((k, i) => {
    tone(hz * k, at, 1.1 / (i + 1), volume / (i + 1));
  });
export const sounds = {
  // Each hat has its own bell.
  Bramble: () => bell(880),
  Merry: () => bell(1175),
  Pip: () =>
    [0, 0.09, 0.18].forEach((t) => {
      bell(1568, t, 0.016);
    }),
  pencil: () =>
    [0, 0.11, 0.2, 0.34].forEach((t) => {
      rasp(t, 0.08, 3200, 0.05);
    }),
  stamp: () => {
    tone(90, 0, 0.18, 0.25);
    rasp(0, 0.05, 900, 0.2);
  },
  crack: () => {
    rasp(0, 0.06, 2400, 0.35);
    rasp(0.05, 0.12, 1200, 0.2);
  },
  verdict: () =>
    [523, 659, 784, 1047].forEach((hz, i) => {
      bell(hz, 0.25 + i * 0.13, 0.05);
    }),
};
