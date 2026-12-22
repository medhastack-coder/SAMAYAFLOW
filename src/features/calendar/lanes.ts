import type { Booking } from '@/types/domain';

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
  const sorted = [...list].sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end));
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
    if (cluster.length && booking.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= booking.start);
    if (lane < 0) lane = laneEnds.push(booking.end) - 1;
    else laneEnds[lane] = booking.end;
    cluster.push({ booking, lane, lanes: 1 });
    clusterEnd = cluster.length === 1 || booking.end > clusterEnd ? booking.end : clusterEnd;
  }
  flush();
  return out;
}
