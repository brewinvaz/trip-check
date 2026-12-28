import { isDeepStrictEqual } from "node:util";
import type { CommuteInput, Ride, Step, Walk } from "@/lib/types";
import { findGap } from "./gaps";
import { Problem } from "./http";
import { planRide } from "./plans";
import { canStore } from "./text";

const MAX_RIDES = 4;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The code names the field to fix, so that the message can go beside it. */
const wrong = (field: string, message: string) => new Problem(400, field, message);

/**
 * Checks what someone sent and tidies it, or says what to fix. A trip saved earlier with a gap can still
 * change its name or times, so a gap only counts when the trip isn't the one in `saved`.
 */
export async function readCommute(
  sent: Record<string, unknown>,
  saved?: Step[],
): Promise<CommuteInput> {
  const name = readText(sent.name);
  if (!name) throw wrong("name", "Give this commute a name.");
  if (name.length > 60) throw wrong("name", "Use a shorter name, up to 60 characters.");
  if (!canStore(name)) throw wrong("name", "Type the name again. It has a hidden character.");
  const days = readDays(sent.days);
  const start = readTime(sent.start);
  const end = readTime(sent.end);
  if (!start) throw wrong("start", "Choose when you leave.");
  if (!end) throw wrong("end", "Choose when you want to arrive.");
  if (start === end) throw wrong("end", "Choose a time that is after you leave.");
  const remind = sent.remind === true;
  const steps = await readSteps(sent.steps);
  const gap = isDeepStrictEqual(steps, saved) ? null : await findGap(steps);
  if (gap) throw wrong(`steps.${gap.index}`, gap.message);
  return { name, days, start, end, steps, remind };
}

const readText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const readTime = (value: unknown) => (typeof value === "string" && TIME.test(value) ? value : null);

function readDays(value: unknown): number[] {
  const isDay = (day: unknown): day is number =>
    Number.isInteger(day) && Number(day) >= 1 && Number(day) <= 7;
  if (!Array.isArray(value) || value.length === 0 || !value.every(isDay)) {
    throw wrong("days", "Choose at least one day.");
  }
  return [...new Set(value)].sort();
}

async function readSteps(value: unknown): Promise<Step[]> {
  const sent = Array.isArray(value) ? value.map(asRecord) : [];
  const rides = sent.filter(({ kind }) => kind !== "walk").length;
  if (rides === 0) throw wrong("steps", "Add at least one ride.");
  if (rides > MAX_RIDES) throw wrong("steps", `Use up to ${MAX_RIDES} rides.`);
  const steps: Step[] = [];
  for (const [i, raw] of sent.entries()) {
    const field = `steps.${i}`;
    if (raw.kind !== "walk") {
      steps.push(await readRide(raw, field));
      continue;
    }
    if (steps.at(-1)?.kind === "walk") {
      throw wrong(field, "That is two walks in a row. Make them one walk.");
    }
    steps.push(readWalk(raw, field));
  }
  return steps;
}

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? { ...value } : {};

function readWalk({ minutes, place }: Record<string, unknown>, field: string): Walk {
  if (typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < 1 || minutes > 60) {
    throw wrong(field, "A walk is 1 to 60 whole minutes.");
  }
  const name = readText(place);
  if (name.length > 40) throw wrong(field, "Use a shorter place name, up to 40 characters.");
  if (!canStore(name)) throw wrong(field, "Type the place again. It has a hidden character.");
  return { kind: "walk", minutes, place: name || null };
}

async function readRide(raw: Record<string, unknown>, field: string): Promise<Ride> {
  const plan = await planRide({
    kind: "ride",
    routeId: readText(raw.routeId),
    mode: raw.mode === "subway" ? "subway" : "bus",
    directionId: raw.directionId === 1 ? 1 : 0,
    fromId: readText(raw.fromId),
    toId: readText(raw.toId),
  });
  if (plan) return plan.ride;
  throw wrong(field, "Choose where you get on, what you take, and a later stop to get off at.");
}
