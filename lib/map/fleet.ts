import type { LonLat } from "@/lib/types";
import { between, findOnTrack, metresBetween, pointOnTrack, type Track } from "./track";

export interface Moving {
  id: string;
  lon: number;
  lat: number;
  bearing: number | null;
}

export interface Placed<T> {
  item: T;
  at: LonLat;
  bearing: number;
}

interface Glide<T> {
  item: T;
  from: LonLat;
  to: LonLat;
  turnFrom: number;
  turnTo: number;
  startedAt: number;
  endsAt: number;
  /** Distances along the track, for a train that has to stay on its line. */
  along: { track: Track; from: number; to: number } | null;
}

/** Farther than this in one update is a new trip or a bad position, so it jumps. */
const JUMP = 2_500;

/** Turns the short way round. */
export function turn(from: number, to: number, share: number): number {
  const difference = ((((to - from) % 360) + 540) % 360) - 180;
  return (from + difference * share + 360) % 360;
}

/** Moves markers smoothly from where they are drawn to where they were last seen. */
export class Fleet<T extends Moving> {
  private glides = new Map<string, Glide<T>>();
  private readonly trackOf: (item: T) => Track | undefined;

  constructor(trackOf: (item: T) => Track | undefined = () => undefined) {
    this.trackOf = trackOf;
  }

  /** `glide` is how long the move takes. `places` says where to draw the ones that are nudged away from where they are. */
  update(
    items: T[],
    now: number,
    glide: number | ((item: T) => number),
    places?: Map<string, LonLat>,
  ): void {
    const next = new Map<string, Glide<T>>();
    for (const item of items) {
      const duration = typeof glide === "number" ? glide : glide(item);
      const to = places?.get(item.id) ?? [item.lon, item.lat];
      const was = this.find(item.id, now);
      const jumps = !was || duration <= 0 || metresBetween(was.at, to) > JUMP;
      const from = jumps ? to : was.at;
      const turnTo = item.bearing ?? was?.bearing ?? 0;
      const track = jumps ? undefined : this.trackOf(item);
      next.set(item.id, {
        item,
        from,
        to,
        turnFrom: jumps ? turnTo : was.bearing,
        turnTo,
        startedAt: now,
        endsAt: jumps ? now : now + duration,
        along: track
          ? { track, from: findOnTrack(track, from).at, to: findOnTrack(track, to).at }
          : null,
      });
    }
    this.glides = next;
  }

  places(now: number): Placed<T>[] {
    return Array.from(this.glides.values(), (glide) => place(glide, now));
  }

  find(id: string, now: number): Placed<T> | null {
    const glide = this.glides.get(id);
    return glide ? place(glide, now) : null;
  }

  isMoving(now: number): boolean {
    for (const glide of this.glides.values()) if (glide.endsAt > now) return true;
    return false;
  }
}

function place<T>(glide: Glide<T>, now: number): Placed<T> {
  const { item, along } = glide;
  if (now >= glide.endsAt) return { item, at: glide.to, bearing: glide.turnTo };
  const share = Math.max(0, (now - glide.startedAt) / (glide.endsAt - glide.startedAt));
  const at = along
    ? pointOnTrack(along.track, along.from + (along.to - along.from) * share)
    : between(glide.from, glide.to, share);
  // A vehicle turns at the corner, not all the way down the street.
  return { item, at, bearing: turn(glide.turnFrom, glide.turnTo, Math.min(1, share * 4)) };
}
