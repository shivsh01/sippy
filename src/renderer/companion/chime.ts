/** Two soft notes, like drops of water. Made in code, so there is no audio file to license. */
export function playChime(): void {
  const audio = new AudioContext()
  const note = (frequency: number, delay: number) => {
    const start = audio.currentTime + delay
    const oscillator = audio.createOscillator()
    const volume = audio.createGain()
    oscillator.frequency.setValueAtTime(frequency, start)
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.5, start + 0.08)
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.exponentialRampToValueAtTime(0.12, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
    oscillator.connect(volume).connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.5)
    return oscillator
  }
  note(520, 0)
  note(700, 0.18).onended = () => {
    void audio.close()
  }
}
