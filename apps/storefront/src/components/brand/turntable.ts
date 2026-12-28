/** A full turn is a drag of this many pixels. */
const PIXELS_PER_TURN = 420;
/** How much of its speed a spin keeps after a second. */
const GLIDE = 0.06;
/** The fastest a flick can spin her, radians a second. */
const MAX_SPEED = 9;
/** A finger that rested this long before letting go was not flicking. */
const REST_MS = 80;
/** How long she stays the way she was left before facing the visitor again. */
const LINGER_MS = 2500;
const FACE_AGAIN_MS = 1100;
/** The small look around that shows she can be turned. */
const GREETING_MS = 2600;
const GREETING_REACH = 0.55;

const TURN = Math.PI * 2;

export interface Turntable {
  grab: () => void;
  /** Turns her along with a finger that moved this far sideways. */
  move: (pixels: number, now: number) => void;
  release: (now: number) => void;
  /** Looks to one side and the other once, unless she was already touched. */
  greet: (now: number) => void;
  /** Where she faces at `now`, and whether she is still on the move. */
  at: (now: number) => { angle: number; isMoving: boolean };
}

/**
 * The turntable the homepage's doll stands on: which way she faces, from a
 * drag, the glide after it, and the way back. Kept apart from the drawing,
 * and told the time rather than reading it. `isCalm` (reduced motion) leaves
 * only what the finger does itself.
 */
export function createTurntable({ isCalm }: { isCalm: boolean }): Turntable {
  type Phase =
    | { kind: 'still' }
    | { kind: 'held'; speed: number; movedAt: number }
    | { kind: 'gliding'; from: number; speed: number; since: number }
    | { kind: 'lingering'; until: number }
    | { kind: 'returning'; from: number; since: number }
    | { kind: 'greeting'; since: number };
  let phase: Phase = { kind: 'still' };
  let angle = 0;
  let wasTouched = false;

  return {
    grab() {
      wasTouched = true;
      phase = { kind: 'held', speed: 0, movedAt: 0 };
    },
    move(pixels, now) {
      if (phase.kind !== 'held') return;
      const step = (pixels / PIXELS_PER_TURN) * TURN;
      angle += step;
      const seconds = Math.max(now - phase.movedAt, 1) / 1000;
      const speed = phase.movedAt ? step / seconds : 0;
      phase = {
        kind: 'held',
        // Averaged with the move before it: single moves are jittery.
        speed: (phase.speed + speed) / 2,
        movedAt: now,
      };
    },
    release(now) {
      if (phase.kind !== 'held') return;
      if (isCalm) {
        phase = { kind: 'still' };
        return;
      }
      const isFlick = now - phase.movedAt < REST_MS;
      phase = {
        kind: 'gliding',
        from: angle,
        speed: isFlick
          ? Math.max(-MAX_SPEED, Math.min(MAX_SPEED, phase.speed))
          : 0,
        since: now,
      };
    },
    greet(now) {
      if (!wasTouched && !isCalm) phase = { kind: 'greeting', since: now };
    },
    at(now) {
      if (phase.kind === 'gliding') {
        const seconds = Math.max(now - phase.since, 0) / 1000;
        const kept = GLIDE ** seconds;
        angle = phase.from + (phase.speed * (kept - 1)) / Math.log(GLIDE);
        if (Math.abs(phase.speed) * kept < 0.05) {
          phase = { kind: 'lingering', until: now + LINGER_MS };
        }
      }
      if (phase.kind === 'lingering' && now >= phase.until) {
        // The short way round.
        angle -= Math.round(angle / TURN) * TURN;
        phase = { kind: 'returning', from: angle, since: now };
      }
      if (phase.kind === 'returning') {
        const done = Math.min((now - phase.since) / FACE_AGAIN_MS, 1);
        const eased = done < 0.5 ? 4 * done ** 3 : 1 - (2 - 2 * done) ** 3 / 2;
        angle = phase.from * (1 - eased);
        if (done === 1) phase = { kind: 'still' };
      }
      if (phase.kind === 'greeting') {
        const done = Math.min(Math.max(now - phase.since, 0) / GREETING_MS, 1);
        // Starts and ends at rest, facing the visitor.
        angle =
          GREETING_REACH * Math.sin(done * TURN) * Math.sin(done * Math.PI);
        if (done === 1) {
          angle = 0;
          phase = { kind: 'still' };
        }
      }
      return { angle, isMoving: phase.kind !== 'still' };
    },
  };
}
