let ctx: AudioContext | null = null

/** Hay que crear/reanudar el audio después de un clic del usuario (regla de los navegadores). */
export function unlockAudio() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
}

function tone(freq: number, start: number, length: number, volume: number) {
  const c = ctx!
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(c.destination)
  osc.start(start)
  osc.stop(start + length)
}

/** Campanita: "fuerte" al llegar al límite, "suave" para los recordatorios. */
export function chime(kind: 'strong' | 'soft' = 'strong') {
  unlockAudio()
  const t = ctx!.currentTime + 0.05
  if (kind === 'strong') {
    // Tres notas ascendentes (do–mi–sol), dos veces.
    for (const offset of [0, 0.9]) {
      tone(523.25, t + offset, 0.9, 0.35)
      tone(659.25, t + offset + 0.15, 0.9, 0.3)
      tone(783.99, t + offset + 0.3, 1.2, 0.3)
    }
  } else {
    tone(659.25, t, 0.8, 0.18)
    tone(523.25, t + 0.2, 1, 0.15)
  }
}
