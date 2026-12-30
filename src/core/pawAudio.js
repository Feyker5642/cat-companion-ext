// 管什麼：純 Web Audio API 程式合成柔音引擎（軟膠悶噗、果凍回彈、28Hz 低頻暖呼嚕、肉球開花柔振與小爪輕響；預設靜音、0 外部音檔、0 連網）。
// 誰呼叫：pawPad.js（肉掌互動舞台右上靜音切換鈕控制）與 companionRuntime.js（擊掌輕拍音）。
// 關鍵數值：預設 muted=true；呼嚕基頻 28Hz＋56Hz 諧波配 0.45Hz 呼吸調變；全音量克制於 0.025–0.075 避免突兀。

function getAudioContextCtor() {
  if (typeof window === "undefined") return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

export function createPawAudioEngine({ muted = true } = {}) {
  let isMuted = Boolean(muted);
  let ctx = null;
  let noiseBuffer = null;
  let purrNodes = null;
  let purrTarget = 0;

  const ensureContext = () => {
    if (isMuted) return null;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    if (!ctx) {
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const ensureNoiseBuffer = (ac) => {
    if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
    const len = Math.floor(ac.sampleRate * 0.25);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    // 簡易柔和粉紅感雜訊，用於模擬軟墊輕悶空氣聲
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.92 * b0 + white * 0.08;
      b1 = 0.72 * b1 + b0 * 0.28;
      data[i] = b1 * 2.2;
    }
    noiseBuffer = buf;
    return buf;
  };

  const ensurePurrGraph = (ac) => {
    if (purrNodes) return purrNodes;
    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const lfo = ac.createOscillator();
    const lfoDepth = ac.createGain();
    const mixGain = ac.createGain();
    const filter = ac.createBiquadFilter();
    const outGain = ac.createGain();

    // 28Hz 貓咪呼嚕主頻＋56Hz 溫潤泛音，搭配緩慢呼吸節律起伏
    osc1.type = "triangle";
    osc1.frequency.value = 28;
    osc2.type = "sine";
    osc2.frequency.value = 56;

    const osc2Gain = ac.createGain();
    osc2Gain.gain.value = 0.42;

    lfo.type = "sine";
    lfo.frequency.value = 0.48;
    lfoDepth.gain.value = 0.24;

    mixGain.gain.value = 0.76;
    filter.type = "lowpass";
    filter.frequency.value = 135;
    filter.Q.value = 1.4;

    outGain.gain.value = 0.0001;

    osc1.connect(mixGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(mixGain);
    lfo.connect(lfoDepth);
    lfoDepth.connect(mixGain.gain);
    mixGain.connect(filter);
    filter.connect(outGain);
    outGain.connect(ac.destination);

    osc1.start();
    osc2.start();
    lfo.start();

    purrNodes = { osc1, osc2, lfo, outGain };
    return purrNodes;
  };

  const stopPurrNow = () => {
    if (!purrNodes || !ctx) return;
    const t = ctx.currentTime;
    purrNodes.outGain.gain.cancelScheduledValues(t);
    purrNodes.outGain.gain.setTargetAtTime(0.0001, t, 0.05);
  };

  const api = {
    isMuted() {
      return isMuted;
    },

    setMuted(next) {
      isMuted = Boolean(next);
      if (isMuted) {
        purrTarget = 0;
        stopPurrNow();
      } else {
        ensureContext();
      }
      return isMuted;
    },

    toggleMute() {
      return api.setMuted(!isMuted);
    },

    // 按壓軟墊：柔和低沉「噗」悶音＋微空氣感
    playSquish(intensity = 0.7) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const amt = Math.max(0.2, Math.min(1, Number(intensity) || 0.7));

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const lpf = ac.createBiquadFilter();

      osc.type = "sine";
      osc.frequency.setValueAtTime(190 + amt * 36, now);
      osc.frequency.exponentialRampToValueAtTime(104, now + 0.085);

      lpf.type = "lowpass";
      lpf.frequency.value = 380;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.052 * amt, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // 極輕微軟膠絨面氣流聲
      const src = ac.createBufferSource();
      src.buffer = ensureNoiseBuffer(ac);
      const bpf = ac.createBiquadFilter();
      bpf.type = "bandpass";
      bpf.frequency.value = 310;
      bpf.Q.value = 1.2;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.016 * amt, now + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      src.connect(bpf);
      bpf.connect(ng);
      ng.connect(ac.destination);
      src.start(now);
      src.stop(now + 0.065);
    },

    // 鬆手果凍回彈：極柔和上揚回震微音
    playRelease(intensity = 0.6) {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const amt = Math.max(0.2, Math.min(1, Number(intensity) || 0.6));

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(126, now);
      osc.frequency.exponentialRampToValueAtTime(174, now + 0.07);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03 * amt, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    },

    // 持續 28Hz 暖呼嚕共振（0 = 靜止，1 = 滿足呼嚕）
    setPurrLevel(level = 0) {
      const clamped = Math.max(0, Math.min(1, Number(level) || 0));
      purrTarget = clamped;
      if (isMuted || clamped < 0.02) {
        stopPurrNow();
        return;
      }
      const ac = ensureContext();
      if (!ac) return;
      const graph = ensurePurrGraph(ac);
      const now = ac.currentTime;
      graph.outGain.gain.cancelScheduledValues(now);
      graph.outGain.gain.setTargetAtTime(0.058 * clamped, now, 0.12);
    },

    // 肉球開花（Spready Toes）：溫柔微顫泛音
    playBloom() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const notes = [392, 523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const t0 = now + idx * 0.045;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.024, t0 + 0.022);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + 0.35);
      });
    },

    // 長按亮爪輕聲警告／彈爪
    playClawOut() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.04);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    },

    // 貼玻璃擊掌輕拍音
    playHighFive() {
      const ac = ensureContext();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    },

    destroy() {
      purrTarget = 0;
      if (purrNodes) {
        try {
          purrNodes.osc1.stop();
          purrNodes.osc2.stop();
          purrNodes.lfo.stop();
        } catch {
          // 忽略已停止節點
        }
        purrNodes = null;
      }
      if (ctx) {
        try {
          ctx.close();
        } catch {
          // 忽略
        }
        ctx = null;
      }
      noiseBuffer = null;
    },
  };

  return api;
}
