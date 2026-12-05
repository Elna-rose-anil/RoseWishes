/* =========================================================
   cake.js — candles, mic wish, and the first slice
   ========================================================= */

import { audio } from './party.js';

const CANDLE_COLORS = [
  '#f19bb1', '#f6c37b', '#a9d8c4', '#b9a6e3', '#8fb9e6',
  '#f4a9a0', '#d9b3e6', '#8fd1c0', '#f2b6cf'
];

/* how sudden a motion (m/s^2) counts as a "shake" to blow the candles */
const SHAKE_THRESHOLD = 14;

const show = (el) => {
  if (el) el.hidden = false;
};

const hide = (el) => {
  if (el) el.hidden = true;
};

export function createCake(options = {}) {
  const els = options.els || {};
  const total = Math.max(1, Math.min(9, Math.round(Number(options.candles) || 5)));

  let remaining = total;
  let wished = false;
  let cutting = false;
  let cut = false;
  /* drag-to-cut state */
  let isDragging = false;
  let enteredCake = false;
  let crossedCake = false;
  let mic = null;
  let shake = null;
  let shakeHandler = null;
  let destroyed = false;

  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const setStatus = (text) => {
    if (els.statusEl) els.statusEl.textContent = text;
    if (typeof options.onStatus === 'function') options.onStatus(text);
  };

  const candleButtons = () => Array.from(els.candlesWrap ? els.candlesWrap.children : []);

  /* build the candles */
  if (els.candlesWrap) {
    els.candlesWrap.innerHTML = '';
    for (let i = 0; i < total; i += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'candle';
      button.style.setProperty('--candle-color', CANDLE_COLORS[i % CANDLE_COLORS.length]);
      button.setAttribute('aria-label', `Blow out candle ${i + 1}`);
      button.innerHTML =
        '<span class="flame" aria-hidden="true"></span>' +
        '<span class="smoke" aria-hidden="true"></span>' +
        '<span class="candle-body" aria-hidden="true"></span>';
      button.addEventListener('click', () => {
        if (wished || destroyed) return;
        stopMic();
        extinguish(button);
      });
      els.candlesWrap.appendChild(button);
    }
  }

  function extinguish(button) {
    if (!button || button.classList.contains('is-out')) return;
    button.classList.add('is-out');
    button.setAttribute('aria-disabled', 'true');
    remaining = Math.max(0, remaining - 1);
    audio.playPuff();
    if (typeof options.onCandleOut === 'function') options.onCandleOut(remaining);

    if (remaining <= 0) {
      finishWish();
    } else if (remaining === 1) {
      setStatus('one little candle left — make it count');
    } else {
      setStatus(`${remaining} little candles still glowing`);
    }
  }

  function blowSequence() {
    if (wished || destroyed) return;
    stopMic();
    stopShake();
    const lit = candleButtons().filter((b) => !b.classList.contains('is-out'));
    if (!lit.length) {
      finishWish();
      return;
    }
    setStatus('here comes your wish…');
    lit.forEach((button, index) => {
      if (index === 0) {
        extinguish(button);
      } else {
        later(() => extinguish(button), index * 175);
      }
    });
  }

  function finishWish() {
    if (wished || destroyed) return;
    wished = true;
    remaining = 0;
    stopMic();
    stopShake();
    if (els.cake) els.cake.classList.add('is-wished');
    setStatus('your wish is on its way ✦');
    hide(els.cakeActions);
    hide(els.micHud);
    show(els.cutRow);
    showKnife();
    if (els.cakeHint) els.cakeHint.textContent = 'drag the knife through the cake';
    audio.playChime();
    if (typeof options.onWish === 'function') options.onWish();
  }

  function cutCake() {
    if (!wished || cutting || cut || destroyed) return;
    doCut();
  }

  /* ---------- drag the knife to cut the cake ---------- */

  const showKnife = () => {
    if (els.knife) els.knife.style.opacity = '1';
  };
  const hideKnife = () => {
    if (els.knife) els.knife.style.opacity = '0';
  };
  const resetKnife = () => {
    if (els.knife) els.knife.style.transform = 'translate(40px, -40px) rotate(18deg)';
  };

  const knifeFollow = (clientX, clientY) => {
    if (!els.knife || !els.cake) return;
    const rect = els.cake.getBoundingClientRect();
    const x = clientX - rect.left - 22;
    const y = clientY - rect.top - 34;
    els.knife.style.transform = `translate(${x}px, ${y}px) rotate(-10deg)`;
  };

  const startDrag = (clientX, clientY) => {
    if (!wished || cut || destroyed || isDragging) return;
    isDragging = true;
    enteredCake = false;
    crossedCake = false;
    showKnife();
    knifeFollow(clientX, clientY);
    setStatus('drag the knife through the cake');
  };

  const moveDrag = (clientX, clientY) => {
    if (!isDragging || destroyed) return;
    knifeFollow(clientX, clientY);
    if (!els.cake) return;
    const rect = els.cake.getBoundingClientRect();
    const inside = clientX >= rect.left && clientX <= rect.right &&
                   clientY >= rect.top && clientY <= rect.bottom;
    if (inside) enteredCake = true;
    if (enteredCake && !inside && clientY > rect.top + rect.height * 0.3) {
      crossedCake = true;
    }
  };

  const endDrag = () => {
    if (!isDragging) return;
    const didCut = crossedCake;
    isDragging = false;
    if (didCut) {
      cutCake();
    } else {
      resetKnife();
      setStatus('drag the knife all the way through the cake ♡');
    }
  };

  function doCut() {
    if (!wished || cutting || cut || destroyed) return;
    cutting = true;
    isDragging = false;
    hideKnife();
    if (els.cake) els.cake.classList.add('is-cutting');
    setStatus('here comes the first slice…');
    audio.playChime();

    later(() => {
      cutting = false;
      cut = true;
      if (els.cake) {
        els.cake.classList.remove('is-cutting');
        els.cake.classList.add('is-cut');
      }
      hide(els.cutRow);
      show(els.sliceNote);
      setStatus('the first slice is yours — enjoy ♡');
      if (typeof options.onCut === 'function') options.onCut();
    }, 850);
  }

  /* ---------- microphone wish ---------- */

  async function startMic() {
    if (wished || mic || destroyed) return;

    const media = navigator.mediaDevices;
    if (!media || typeof media.getUserMedia !== 'function') {
      if (typeof options.onMicError === 'function') {
        options.onMicError('This browser can’t listen in — tap the button instead ♡');
      }
      return;
    }

    mic = {
      stream: null,
      ctx: null,
      analyser: null,
      data: null,
      raf: 0,
      cancelled: false,
      loudSince: 0
    };

    show(els.micHud);
    hide(els.cakeActions);
    if (els.micLevel) els.micLevel.style.width = '3%';
    setStatus('i’m listening… blow gently toward your mic');

    try {
      const stream = await media.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });

      if (!mic || mic.cancelled || destroyed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      mic.stream = stream;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      mic.ctx = new AudioCtor();
      const source = mic.ctx.createMediaStreamSource(stream);
      mic.analyser = mic.ctx.createAnalyser();
      mic.analyser.fftSize = 1024;
      mic.analyser.smoothingTimeConstant = 0.55;
      source.connect(mic.analyser);
      mic.data = new Uint8Array(mic.analyser.fftSize);
      mic.raf = requestAnimationFrame(pollMic);
    } catch {
      cleanupMic();
      show(els.cakeActions);
      if (typeof options.onMicError === 'function') {
        options.onMicError('I couldn’t hear you — allow the mic, or use the tap instead ♡');
      }
    }
  }

  function pollMic() {
    if (!mic || mic.cancelled || destroyed) return;
    const analyser = mic.analyser;
    if (!analyser) return;

    analyser.getByteTimeDomainData(mic.data);
    let sum = 0;
    for (let i = 0; i < mic.data.length; i += 1) {
      const value = (mic.data[i] - 128) / 128;
      sum += value * value;
    }
    const rms = Math.sqrt(sum / mic.data.length);
    const level = Math.max(0, Math.min(1, (rms - 0.02) / 0.22));

    if (els.micLevel) els.micLevel.style.width = `${Math.max(3, Math.round(level * 100))}%`;

    const now = performance.now();
    if (level > 0.52) {
      if (!mic.loudSince) mic.loudSince = now;
      if (now - mic.loudSince > 300) {
        const stream = mic.stream;
        const ctx = mic.ctx;
        const raf = mic.raf;
        mic = null;
        if (raf) cancelAnimationFrame(raf);
        if (stream) stream.getTracks().forEach((track) => track.stop());
        if (ctx) ctx.close().catch(() => {});
        hide(els.micHud);
        if (els.micLevel) els.micLevel.style.width = '3%';
        blowSequence();
        return;
      }
    } else {
      mic.loudSince = 0;
    }

    mic.raf = requestAnimationFrame(pollMic);
  }

  function cleanupMic() {
    if (!mic) return;
    const current = mic;
    mic = null;
    current.cancelled = true;
    if (current.raf) cancelAnimationFrame(current.raf);
    if (current.stream) current.stream.getTracks().forEach((track) => track.stop());
    if (current.ctx) current.ctx.close().catch(() => {});
    hide(els.micHud);
    if (els.micLevel) els.micLevel.style.width = '3%';
  }

  function stopMic() {
    if (!mic) return;
    cleanupMic();
    if (!wished && !destroyed) {
      show(els.cakeActions);
    }
  }

  function cancelMic() {
    if (!mic) return;
    stopMic();
    if (wished) {
      setStatus('your wish is on its way ✦');
    } else if (remaining === 1) {
      setStatus('one little candle left — make it count');
    } else if (remaining > 1) {
      setStatus(`${remaining} little candles still glowing`);
    } else {
      setStatus('close your eyes & make it a good one');
    }
  }

  /* ---------- shake to blow ---------- */

  function startShake() {
    if (wished || shake || destroyed) return;

    shake = {
      active: false,
      lastX: 0,
      lastY: 0,
      lastZ: 0
    };

    shakeHandler = (event) => {
      if (!shake || !shake.active || wished || destroyed) return;
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;

      const dx = Math.abs(acc.x - shake.lastX);
      const dy = Math.abs(acc.y - shake.lastY);
      const dz = Math.abs(acc.z - shake.lastZ);
      shake.lastX = acc.x;
      shake.lastY = acc.y;
      shake.lastZ = acc.z;

      const magnitude = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (magnitude > SHAKE_THRESHOLD) {
        cleanupShake();
        if (!wished && !destroyed) {
          setStatus('here comes your wish…');
          blowSequence();
        }
      }
    };

    const enable = () => {
      if (
        typeof DeviceMotionEvent !== 'undefined' &&
        typeof DeviceMotionEvent.requestPermission === 'function'
      ) {
        DeviceMotionEvent.requestPermission()
          .then((response) => {
            if (response === 'granted') {
              window.addEventListener('devicemotion', shakeHandler);
              shake.active = true;
              setStatus('shake your device to blow out the candles');
            } else {
              shake = null;
              shakeHandler = null;
              if (typeof options.onMicError === 'function') {
                options.onMicError('motion sensing not allowed — tap the candles instead ♡');
              }
            }
          })
          .catch(() => {
            shake = null;
            shakeHandler = null;
            if (typeof options.onMicError === 'function') {
              options.onMicError('couldn’t access motion sensors — tap the candles instead ♡');
            }
          });
      } else {
        window.addEventListener('devicemotion', shakeHandler);
        shake.active = true;
        setStatus('shake your device to blow out the candles');
      }
    };

    enable();
  }

  function cleanupShake() {
    if (shakeHandler) {
      window.removeEventListener('devicemotion', shakeHandler);
      shakeHandler = null;
    }
    shake = null;
  }

  function stopShake() {
    cleanupShake();
    if (!wished && !destroyed) {
      if (remaining === 1) {
        setStatus('one little candle left — make it count');
      } else if (remaining > 1) {
        setStatus(`${remaining} little candles still glowing`);
      } else {
        setStatus('close your eyes & make it a good one');
      }
    }
  }

  /* ---------- wire controls ---------- */

  if (els.blowBtn) els.blowBtn.addEventListener('click', blowSequence);
  if (els.micBtn) els.micBtn.addEventListener('click', startMic);
  if (els.micCancel) els.micCancel.addEventListener('click', cancelMic);
  if (els.shakeBtn) els.shakeBtn.addEventListener('click', startShake);
  if (els.cutBtn) els.cutBtn.addEventListener('click', cutCake);

  /* drag-to-cut: works with mouse (laptop) and touch (mobile) */
  const onPointerDown = (event) => startDrag(event.clientX, event.clientY);
  const onPointerMove = (event) => moveDrag(event.clientX, event.clientY);
  const onPointerUp = () => endDrag();

  if (els.cakeStage) {
    els.cakeStage.addEventListener('pointerdown', onPointerDown, { passive: false });
    els.cakeStage.addEventListener('touchstart', (event) => {
      const t = event.changedTouches[0];
      startDrag(t.clientX, t.clientY);
    }, { passive: false });
  }
  if (els.knife) {
    els.knife.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      startDrag(event.clientX, event.clientY);
    }, { passive: false });
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('touchmove', (event) => {
    const t = event.changedTouches[0];
    moveDrag(t.clientX, t.clientY);
  }, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('touchend', onPointerUp);
  window.addEventListener('touchcancel', onPointerUp);

  return {
    blowAll: blowSequence,
    cut: cutCake,
    get wished() {
      return wished;
    },
    get cut() {
      return cut;
    },
    destroy() {
      destroyed = true;
      cleanupMic();
      cleanupShake();
      for (const id of timers) clearTimeout(id);
      timers.clear();
    }
  };
}
