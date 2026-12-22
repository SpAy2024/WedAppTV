/**
 * Control de ritmo: limita las solicitudes simultáneas, las separa en el tiempo
 * y detiene toda la cola cuando el servidor responde 429.
 */
export class RequestQueue {
  private waiting: Array<() => void> = [];
  private active = 0;
  private nextStart = 0;
  private pausedUntil = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly maxConcurrent = 4,
    private readonly minSpacingMs = 60, // ~16 solicitudes por segundo
  ) {}

  run<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.waiting.push(() => {
        const done = () => {
          this.active--;
          this.drain();
        };
        task().then(
          (value) => {
            done();
            resolve(value);
          },
          (error) => {
            done();
            reject(error);
          },
        );
      });
      this.drain();
    });
  }

  pause(ms: number): void {
    this.pausedUntil = Math.max(this.pausedUntil, Date.now() + ms);
  }

  private drain(): void {
    if (this.timer !== null || !this.waiting.length || this.active >= this.maxConcurrent) return;
    const delay = Math.max(this.nextStart, this.pausedUntil) - Date.now();
    if (delay > 0) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.drain();
      }, delay);
      return;
    }
    const start = this.waiting.shift()!;
    this.active++;
    this.nextStart = Date.now() + this.minSpacingMs;
    start();
    this.drain();
  }
}
