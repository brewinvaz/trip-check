import { transit_realtime } from "gtfs-realtime-bindings";

/** The parts of the TTC's realtime feeds that the app reads. What the feed leaves out is undefined. */
interface TripRef {
  tripId?: string;
  routeId?: string;
  /** "20261228" */
  startDate?: string;
  scheduleRelationship?: number;
}

export interface StopTime {
  stopId?: string;
  /** Its place in the trip, from 1. */
  stopSequence?: number;
  arrival?: { time?: number };
  departure?: { time?: number };
  scheduleRelationship?: number;
}

interface Words {
  translation?: { text: string }[];
}

export interface Entity {
  id: string;
  isDeleted?: boolean;
  vehicle?: {
    trip?: TripRef;
    vehicle?: { id?: string };
    /** `speed` is in metres a second. */
    position?: { latitude: number; longitude: number; bearing?: number; speed?: number };
    timestamp?: number;
    occupancyStatus?: number;
  };
  tripUpdate?: {
    trip: TripRef;
    vehicle?: { id?: string };
    stopTimeUpdate?: StopTime[];
  };
  alert?: {
    activePeriod?: { start?: number; end?: number }[];
    informedEntity?: { routeId?: string; stopId?: string }[];
    headerText?: Words;
    descriptionText?: Words;
  };
}

/** `madeAt` is in milliseconds, or null when the feed doesn't say. */
export function decode(bytes: Uint8Array): { madeAt: number | null; entities: Entity[] } {
  const { FeedMessage } = transit_realtime;
  // A plain object keeps "not said" apart from zero, which the message itself doesn't.
  const feed = FeedMessage.toObject(FeedMessage.decode(bytes), { longs: Number }) as {
    header?: { timestamp?: number };
    entity?: Entity[];
  };
  const seconds = feed.header?.timestamp;
  return {
    madeAt: seconds ? seconds * 1000 : null,
    entities: (feed.entity ?? []).filter((entity) => !entity.isDeleted),
  };
}
