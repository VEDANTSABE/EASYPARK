/*
 * actions.js - what happens when the user clicks something.
 * Pattern: read the inputs -> change PE.state -> save -> redraw the screen.
 */
PE.actions = {

  // ----- Screen and theme -----
  setTab(tab) { PE.state.tab = tab; PE.save(); PE.render(); },

  toggleTheme() {
    PE.state.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    PE.save();
    PE.applyTheme();
  },

  closeModal: () => PE.$('#modal').classList.remove('show'),

  // ----- Sign in / out -----
  register() {
    PE.auth.register({
      name: PE.$('#r-name').value.trim(),
      email: PE.$('#r-email').value.trim().toLowerCase(),
      password: PE.$('#r-password').value,
      role: PE.$('#r-role').value,
    });
  },
  login: () => PE.auth.login(PE.$('#l-email').value.trim().toLowerCase(), PE.$('#l-password').value),
  logout: () => PE.auth.logout(),

  // ----- Customer: search and book -----
  filterSpaces() {
    const text = PE.$('#f-text').value.toLowerCase();
    const vehicle = PE.$('#f-vehicle').value;
    const cover = PE.$('#f-cover').value;
    const maxPrice = Number(PE.$('#f-max').value) || Infinity;

    const matches = PE.state.spaces
      .filter((s) => s.status === 'approved' && s.enabled)                       // only live listings
      .filter((s) => !text || (s.name + s.area + s.pincode).toLowerCase().includes(text))
      .filter((s) => !vehicle || s.vehicleTypes.includes(vehicle))
      .filter((s) => !cover || s.covered === (cover === 'yes'))
      .filter((s) => s.priceHour <= maxPrice)
      .sort((a, b) => PE.booking.distanceKm(a) - PE.booking.distanceKm(b));      // nearest first

    PE.$('#results').innerHTML = PE.views.results(matches);
  },

  openDetail(spaceId) {
    const start = new Date(Date.now() + 3600000), end = new Date(Date.now() + 4 * 3600000);
    start.setMinutes(0); end.setMinutes(0);
    PE.$('#sheet').innerHTML = PE.views.detail(PE.findSpace(spaceId), start, end);
    PE.$('#modal').classList.add('show');
    PE.actions.updateQuote(spaceId);
  },

  // Read the booking form (times, coupon) from the pop-up.
  readBookingForm: () => ({
    start: +new Date(PE.$('#b-start').value),
    end: +new Date(PE.$('#b-end').value),
    coupon: PE.$('#b-coupon').value,
  }),

  updateQuote(spaceId) {
    const { start, end, coupon } = PE.actions.readBookingForm();
    PE.$('#quote').innerHTML = end > start
      ? PE.views.quote(PE.booking.quote(PE.findSpace(spaceId), start, end, coupon))
      : '<span class="muted">Departure must be after arrival</span>';
  },

  confirmBooking(spaceId) {
    const space = PE.findSpace(spaceId);
    const { start, end, coupon } = PE.actions.readBookingForm();

    if (!(end > start) || start < Date.now() - 60000) return PE.toast('Choose a valid future time range');

    const slot = PE.booking.findFreeSlot(space, start, end);          // double-booking check
    if (!slot) return PE.toast('No slot free for that period. Try another time');

    const price = PE.booking.quote(space, start, end, coupon);
    const id = PE.state.nextBookingId++;
    PE.state.bookings.push({
      id, customerId: PE.state.user.id, spaceId, slot, start, end,
      code: 'PK' + String(1000 + id).slice(-4) + Math.random().toString(36).slice(2, 5).toUpperCase(),
      vehicle: PE.$('#b-vehicle').value, payment: PE.$('#b-payment').value,
      subtotal: price.subtotal, total: price.total,
      commissionPercent: PE.state.commission,       // saved now, so later changes don't alter old bookings
      status: space.manualApproval ? 'PENDING' : 'CONFIRMED',
      lateFee: 0, rating: 0,
    });
    PE.save();
    PE.actions.closeModal();
    PE.state.tab = 'bookings';
    PE.render();
    PE.toast(space.manualApproval ? 'Request sent to the owner' : 'Booking confirmed ✔');
  },

  // Move a booking to a new status (check in, check out, cancel, accept, reject).
  setStatus(bookingId, status) {
    const booking = PE.state.bookings.find((b) => b.id === bookingId);
    const space = PE.findSpace(booking.spaceId);

    if (status === 'CANCELLED' && booking.status === 'CONFIRMED' && booking.payment !== 'Cash at venue') {
      status = 'REFUNDED';                                            // paid online -> refund
    }
    if (status === 'COMPLETED') booking.lateFee = PE.booking.lateFee(booking, space, Date.now());

    booking.status = status;
    PE.save();
    PE.render();
    PE.toast('Booking ' + status.toLowerCase());
  },

  rate(bookingId) {
    const stars = Number(prompt('Rating from 1 to 5'));
    if (!(stars >= 1 && stars <= 5)) return;
    const booking = PE.state.bookings.find((b) => b.id === bookingId);
    const space = PE.findSpace(booking.spaceId);
    space.rating = +((space.rating * space.ratingCount + stars) / (space.ratingCount + 1)).toFixed(1);
    space.ratingCount++;
    booking.rating = stars;
    PE.save();
    PE.render();
  },

  // ----- Owner -----
  addListing() {
    const value = (id) => PE.$('#' + id).value;
    const price = Number(value('l-price'));
    if (!value('l-name').trim() || !(price > 0)) return PE.toast('Enter a name and an hourly price');

    PE.state.spaces.push({
      id: Date.now(), ownerId: PE.state.user.id,
      name: value('l-name').trim(), area: value('l-area').trim() || PE.config.city, pincode: value('l-pin') || '411001',
      priceHour: price, priceDay: price * 6, priceMonth: price * 100,      // simple defaults for day and month rates
      slots: Math.max(1, Number(value('l-slots')) || 1), vehicleTypes: [value('l-vehicle')],
      covered: value('l-covered') === 'yes', cctv: false, manualApproval: value('l-manual') === 'yes',
      status: 'pending', enabled: true, rating: 0, ratingCount: 0,        // pending until the admin approves
      mapX: 40 + Math.random() * 320, mapY: 30 + Math.random() * 180,
    });
    PE.save();
    PE.render();
    PE.toast('Submitted for admin approval');
  },

  toggleListing(spaceId) {
    const space = PE.findSpace(spaceId);
    space.enabled = !space.enabled;
    PE.save();
    PE.render();
  },

  // ----- Admin -----
  setApproval(spaceId, status) { PE.findSpace(spaceId).status = status; PE.save(); PE.render(); },

  saveCommission() {
    const percent = Number(PE.$('#a-commission').value);
    if (percent >= 0 && percent <= 50) {
      PE.state.commission = percent;
      PE.save();
      PE.toast('Commission updated (applies to new bookings)');
    }
  },

  resetDemo() {
    if (!confirm('Reset all demo data?')) return;
    PE.state = PE.seedState();
    PE.save();
    PE.render();
  },
};
