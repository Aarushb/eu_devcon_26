// Captures Float32 mono samples from the mic and posts Int16 PCM frames
// to the main thread. The AudioContext is created at 16 kHz so the browser
// resamples for us — no resampling logic is needed here.

class PCMProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const channels = inputs[0];
    if (!channels || channels.length === 0) return true;
    const channel = channels[0];
    if (!channel || channel.length === 0) return true;

    const int16 = new Int16Array(channel.length);
    for (let i = 0; i < channel.length; i++) {
      const s = Math.max(-1, Math.min(1, channel[i]));
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    this.port.postMessage(int16.buffer, [int16.buffer]);
    return true;
  }
}

registerProcessor("pcm-processor", PCMProcessor);
