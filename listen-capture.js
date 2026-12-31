// Captura el micrófono en el hilo de audio y manda bloques de 512 muestras al worker que escucha.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(512);
    this.filled = 0;
    this.out = null;
    this.port.onmessage = (e) => { this.out = e.data; };
  }
  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input || !this.out) return true;
    for (let i = 0; i < input.length; i++) {
      this.block[this.filled++] = input[i];
      if (this.filled === this.block.length) {
        // `end`: reloj de audio (s) al final del bloque.
        this.out.postMessage({ samples: this.block, end: (currentFrame + i + 1) / sampleRate });
        this.filled = 0;
      }
    }
    return true;
  }
}
registerProcessor('listen-capture', Capture);
