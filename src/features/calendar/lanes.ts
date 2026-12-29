import type { Booking } from '@/features/bookings/api';

export interface PlacedBooking {
  booking: Booking;
  lane: number;
  lanes: number;
}

/**
 * Side-by-side layout for overlapping bookings in one day column:
 * each booking gets the first free lane, and every booking in an
 * overlapping cluster shares the cluster's lane count.
 */
export function placeBookings(list: Booking[]): PlacedBooking[] {
  const sorted = [...list].sort((a, b) => a.startAt.localeCompare(b.startAt) || b.endAt.localeCompare(a.endAt));
  const out: PlacedBooking[] = [];
  let cluster: PlacedBooking[] = [];
  let laneEnds: string[] = [];
  let clusterEnd = '';

  const flush = () => {
    for (const p of cluster) p.lanes = laneEnds.length;
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
  };

  for (const booking of sorted) {
    if (cluster.length && booking.startAt >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= booking.startAt);
    if (lane < 0) lane = laneEnds.push(booking.endAt) - 1;
    else laneEnds[lane] = booking.endAt;
    cluster.push({ booking, lane, lanes: 1 });
    clusterEnd = cluster.length === 1 || booking.endAt > clusterEnd ? booking.endAt : clusterEnd;
  }
  flush();
  return out;
}
