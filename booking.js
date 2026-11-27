/*
 * booking.js - the business rules (pricing, double-booking check, fees).
 * These are plain functions with no HTML in them, so they are easy to read and test.
 */
PE.booking = {

  // A booking "uses up" its slot while it is pending, confirmed or active.
  isLive: (b) => ['PENDING', 'CONFIRMED', 'ACTIVE'].includes(b.status),

  // Work out the price for a time range.
  // Whole days use the daily rate; the leftover hours use the hourly rate but never cost more than a day.
  quote(space, start, end, couponText) {
    const cfg = PE.config;
    const hours = Math.max(1, Math.ceil((end - start) / 3600000));
    const days = Math.floor(hours / 24);
    const leftoverHours = hours % 24;

    const subtotal = days * space.priceDay + Math.min(leftoverHours * space.priceHour, space.priceDay);
    const couponOk = couponText && couponText.trim().toUpperCase() === cfg.couponCode;
    const discount = couponOk ? subtotal * cfg.couponDiscount : 0;
    const fee = (subtotal - discount) * cfg.platformFeePercent / 100;

    return { hours, subtotal, discount, fee, total: subtotal - discount + fee };
  },

  // DOUBLE-BOOKING CHECK: find a slot with no live booking that overlaps [start, end).
  // Two time ranges overlap when each one starts before the other ends.
  // Returns the slot number, or 0 if every slot is taken.
  findFreeSlot(space, start, end) {
    for (let slot = 1; slot <= space.slots; slot++) {
      const clash = PE.state.bookings.some((b) =>
        b.spaceId === space.id && b.slot === slot && PE.booking.isLive(b) &&
        start < b.end && end > b.start);
      if (!clash) return slot;
    }
    return 0;
  },

  // Extra charge if the driver leaves after the booked end time.
  lateFee(booking, space, now) {
    if (now <= booking.end) return 0;
    const hoursLate = Math.ceil((now - booking.end) / 3600000);
    return hoursLate * space.priceHour * PE.config.lateFeeMultiplier;
  },

  // What the owner earns from one booking: the subtotal minus the commission, plus any late fee.
  ownerEarning: (b) => b.subtotal * (1 - b.commissionPercent / 100) + b.lateFee,

  // Rough distance from the demo "you are here" point on the schematic map.
  distanceKm: (space) => (Math.hypot(space.mapX - 200, space.mapY - 120) * 0.012).toFixed(1),

  // Google Maps link: opens turn-by-turn directions from the phone's current location.
  directionsUrl(space) {
    const place = `${space.name}, ${space.area}, ${PE.config.city}`;
    return 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + encodeURIComponent(place);
  },
};
