export class AudioBus {
  ctx?: AudioContext;
  wind?: GainNode;
  engine?: OscillatorNode;
  motor?: GainNode;
  active = false;
  enable(on: boolean) {
    if (!on) {
      this.active = false;
      this.ctx?.suspend();
      return;
    }
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      const src = c.createBufferSource(),
        buf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
      const samples = buf.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
      src.buffer = buf;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.frequency.value = 540;
      this.wind = c.createGain();
      this.wind.gain.value = 0;
      src.connect(filter).connect(this.wind).connect(c.destination);
      src.start();
      this.engine=c.createOscillator()
      this.engine.type="triangle"
      this.motor=c.createGain()
      this.motor.gain.value=0
      this.engine.connect(this.motor).connect(c.destination)
      this.engine.start()
    }
    this.ctx.resume();
    this.active = true;
  }
  mix(play: boolean, fly: boolean,speed:number|null) {
    if(this.active&&this.ctx){
      this.motor?.gain.setTargetAtTime(speed===null?0:.038,this.ctx.currentTime,.13)
      this.engine?.frequency.setTargetAtTime(42+(speed??0)*2.6,this.ctx.currentTime,.16)
    }
    if (this.active)
      this.wind?.gain.setTargetAtTime(
        play ? (fly ? 0.18 : 0.046) : 0,
        this.ctx!.currentTime,
        0.38,
      );
  }
  effect(kind: string) {
    const c = this.ctx;
    if (!c || !this.active) return;
    const notes =
      kind==="miss"?[220,147]:kind==="launch"?[246,370,494]:kind === "finish"
        ? [330, 494, 659, 988]
        : kind === "land"
          ? [147, 220]
          : [659, 988];
    notes.forEach((n, i) => {
      const o = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime + i * 0.113;
      o.frequency.value = n;
      g.gain.setValueAtTime(0.072, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.67);
    });
  }
}
