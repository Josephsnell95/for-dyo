// Export: draws every frame to a canvas and encodes it with WebCodecs via Mediabunny.
// Falls back to real-time MediaRecorder where WebCodecs isn't available.
import { W, H, FPS } from './engine.js';
import {
  Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, CanvasSource, AudioBufferSource,
  QUALITY_HIGH, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec,
} from '../vendor/mediabunny.min.mjs';

export async function exportVideo({ drawAt, duration, audio, onProgress, signal }) {
  const cnv = document.createElement('canvas'); cnv.width = W; cnv.height = H;
  const ctx = cnv.getContext('2d', { willReadFrequently: true });
  if ('VideoEncoder' in window) {
    const vcodec = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'vp8'], { width: W, height: H });
    if (vcodec) {
      const mp4 = vcodec === 'avc' || vcodec === 'av1';
      const acodec = await getFirstEncodableAudioCodec(mp4 ? ['aac', 'opus'] : ['opus', 'vorbis'], { numberOfChannels: 1, sampleRate: audio.sampleRate });
      const output = new Output({ format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target: new BufferTarget() });
      const vs = new CanvasSource(cnv, { codec: vcodec, bitrate: QUALITY_HIGH });
      output.addVideoTrack(vs, { frameRate: FPS });
      let as = null;
      if (acodec) { as = new AudioBufferSource({ codec: acodec, bitrate: QUALITY_HIGH }); output.addAudioTrack(as); }
      await output.start();
      const n = Math.round(duration * FPS);
      for (let i = 0; i < n; i++) {
        if (signal?.aborted) { await output.cancel(); throw new DOMException('cancelled', 'AbortError'); }
        drawAt(ctx, i / FPS);
        await vs.add(i / FPS, 1 / FPS);
        if (i % 10 === 0) onProgress?.(i / n);
      }
      if (as) await as.add(audio);
      await output.finalize();
      onProgress?.(1);
      return new Blob([output.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' });
    }
  }
  return recordRealtime({ cnv, ctx, drawAt, duration, audio, onProgress, signal });
}

async function recordRealtime({ cnv, ctx, drawAt, duration, audio, onProgress, signal }) {
  const ac = new AudioContext(), dest = ac.createMediaStreamDestination(), src = ac.createBufferSource();
  src.buffer = audio; src.connect(dest);
  const stream = new MediaStream([...cnv.captureStream(FPS).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const type = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 });
  const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => { rec.onstop = r; });
  drawAt(ctx, 0); rec.start(); src.start(); const t0 = ac.currentTime;
  await new Promise(resolve => {
    const tick = () => {
      const t = ac.currentTime - t0;
      if (signal?.aborted || t >= duration) return resolve();
      drawAt(ctx, t); onProgress?.(t / duration); requestAnimationFrame(tick);
    };
    tick();
  });
  rec.stop(); src.stop(); await done; ac.close();
  if (signal?.aborted) throw new DOMException('cancelled', 'AbortError');
  return new Blob(chunks, { type: type.split(';')[0] });
}
