// Critically damped spring, integrated exactly so it behaves the same at any frame rate.

/** A value that follows a moving target smoothly, without overshoot. */
export class Spring {
  /** Current value. */
  value: number;
  /** Current velocity (units per second). */
  velocity = 0;
  private readonly stiffness: number;

  /** `stiffness` is the angular frequency: higher follows faster. */
  constructor(value: number, stiffness: number) {
    this.value = value;
    this.stiffness = stiffness;
  }

  /** Advances `deltaSeconds` seconds toward `target`. */
  step(target: number, deltaSeconds: number): void {
    const omega = this.stiffness;
    const offset = this.value - target;
    const decay = Math.exp(-omega * deltaSeconds);
    const impulse = (this.velocity + omega * offset) * deltaSeconds;
    this.value = target + (offset + impulse) * decay;
    this.velocity = (this.velocity - omega * impulse) * decay;
  }

  /** Jumps to `value` and stops. */
  snap(value: number): void {
    this.value = value;
    this.velocity = 0;
  }
}
