/*
 * views.js - everything that builds HTML.
 * Each function returns an HTML string; app.js puts it on the page.
 * Buttons call functions in actions.js, e.g. onclick="PE.actions.setStatus(...)".
 */
PE.views = {
  tag(status) {
    const good = ['CONFIRMED', 'COMPLETED', 'ACTIVE', 'approved'];
    const bad = ['CANCELLED', 'REJECTED', 'rejected'];
    const kind = good.includes(status) ? 'ok' : bad.includes(status) ? 'bad' : '';
    return `<span class="tag ${kind}">${status}</span>`;
  },

  // ---------- Sign in / register ----------
  login: () => `
    <div class="grid">
      <div class="card">
        <b>Create account</b>
        <label>Full name</label><input id="r-name">
        <label>Email</label><input id="r-email" type="email">
        <label>Password (6+ characters)</label><input id="r-password" type="password">
        <label>I want to</label>
        <select id="r-role">
          <option value="c">Find parking (Customer)</option>
          <option value="o">Rent out my space (Owner)</option>
        </select>
        <button style="margin-top:12px;width:100%" onclick="PE.actions.register()">Register</button>
      </div>
      <div class="card">
        <b>Sign in</b>
        <label>Email</label><input id="l-email" type="email">
        <label>Password</label><input id="l-password" type="password">
        <button style="margin-top:12px;width:100%" onclick="PE.actions.login()">Sign in</button>
        <p class="muted">Admins sign in here with their admin account.</p>
      </div>
    </div>`,

  // ---------- Customer ----------
  search: () => `
    <div class="card">
      <input id="f-text" placeholder="Search area, landmark or PIN code" oninput="PE.actions.filterSpaces()">
      <div class="row" style="margin-top:8px">
        <select id="f-vehicle" onchange="PE.actions.filterSpaces()">
          <option value="">Any vehicle</option><option>Car</option><option>Bike</option><option>SUV</option>
        </select>
        <select id="f-cover" onchange="PE.actions.filterSpaces()">
          <option value="">Covered or open</option><option value="yes">Covered</option><option value="no">Open</option>
        </select>
        <input id="f-max" type="number" placeholder="Max ₹ per hour" oninput="PE.actions.filterSpaces()">
      </div>
    </div>
    <div id="results"></div>`,

  // Map with a price pin per space, then a card per space.
  results(spaces) {
    const pins = spaces.map((s) => `
      <g class="marker" onclick="PE.actions.openDetail(${s.id})">
        <rect x="${s.mapX - 20}" y="${s.mapY - 11}" width="40" height="18" rx="9" fill="#0f766e"/>
        <text x="${s.mapX}" y="${s.mapY + 2}">${PE.rupees(s.priceHour)}</text>
      </g>`).join('');

    const cards = spaces.map((s) => `
      <div class="card"><div class="row">
        <div style="flex:3">
          <b>${PE.esc(s.name)}</b>
          <div class="muted">${PE.esc(s.area)} · ${PE.booking.distanceKm(s)} km · ⭐ ${s.rating || 'New'}</div>
          ${s.vehicleTypes.map((v) => `<span class="tag">${v}</span>`).join('')}
          <span class="tag">${s.covered ? 'Covered' : 'Open'}</span>
        </div>
        <div style="flex:1;text-align:right">
          <div class="stat">${PE.rupees(s.priceHour)}</div><div class="muted">per hour</div>
          <button onclick="PE.actions.openDetail(${s.id})">Book</button>
        </div>
      </div></div>`).join('');

    return `
      <svg class="map" viewBox="0 0 400 240">
        <path d="M0 120H400M200 0V240M0 60L400 190M100 0L60 240" stroke="var(--border)" stroke-width="5" fill="none"/>
        <circle cx="200" cy="120" r="7" fill="#2563eb"/><circle cx="200" cy="120" r="14" fill="#2563eb33"/>
        ${pins}
      </svg>
      <div class="muted" style="margin:6px 0">Schematic map. The blue dot is your location. (Google Maps comes with the backend version.)</div>
      ${cards || '<div class="card muted">No parking matches your filters.</div>'}`;
  },

  // Booking form shown in the pop-up sheet.
  detail(space, start, end) {
    return `
      <h3 style="margin:0">${PE.esc(space.name)}</h3>
      <div class="muted">${PE.esc(space.area)} · ${space.pincode} · ${PE.booking.distanceKm(space)} km away · ⭐ ${space.rating} (${space.ratingCount})</div>
      <p>
        ${space.vehicleTypes.map((v) => `<span class="tag">${v}</span>`).join('')}
        <span class="tag">${space.covered ? 'Covered' : 'Open'}</span>
        ${space.cctv ? '<span class="tag ok">CCTV</span>' : ''}
        ${space.manualApproval ? '<span class="tag">Owner approval</span>' : '<span class="tag ok">Instant booking</span>'}
      </p>
      <div class="muted">${PE.rupees(space.priceHour)}/hr · ${PE.rupees(space.priceDay)}/day · ${PE.rupees(space.priceMonth)}/month · ${space.slots} slots</div>
      <label>Arrival</label><input type="datetime-local" id="b-start" value="${PE.toInputValue(start)}" oninput="PE.actions.updateQuote(${space.id})">
      <label>Departure</label><input type="datetime-local" id="b-end" value="${PE.toInputValue(end)}" oninput="PE.actions.updateQuote(${space.id})">
      <label>Vehicle</label><select id="b-vehicle">${space.vehicleTypes.map((v) => `<option>${v}</option>`).join('')}</select>
      <label>Coupon (try ${PE.config.couponCode})</label><input id="b-coupon" placeholder="Optional" oninput="PE.actions.updateQuote(${space.id})">
      <label>Payment</label>
      <select id="b-payment"><option>UPI</option><option>Card</option><option>Net Banking</option><option>Cash at venue</option></select>
      <div class="card" id="quote" style="margin-top:12px"></div>
      <div class="row">
        <button class="ghost" onclick="PE.actions.closeModal()">Close</button>
        <button onclick="PE.actions.confirmBooking(${space.id})">Confirm &amp; pay</button>
      </div>`;
  },

  quote: (q) => `${q.hours} h at the listed rate = ${PE.rupees(q.subtotal)}
    ${q.discount ? `<br>Coupon −${PE.rupees(q.discount)}` : ''}
    <br>Platform fee ${PE.rupees(q.fee)}<div class="stat">${PE.rupees(q.total)}</div>`,

  // One booking, with buttons that depend on who is looking and the booking's status.
  bookingCard(b, role) {
    const space = PE.findSpace(b.spaceId);
    const set = (status, label, cls = '') => `<button class="${cls}" onclick="PE.actions.setStatus(${b.id},'${status}')">${label}</button>`;
    let buttons = '';

    if (role === 'c') {
      if (['CONFIRMED', 'ACTIVE'].includes(b.status)) {
        buttons += `<a class="nav-btn" target="_blank" rel="noopener" href="${PE.booking.directionsUrl(space)}">Navigate</a>`;
      }
      if (b.status === 'CONFIRMED') buttons += set('ACTIVE', 'Scan QR · Check in');
      if (b.status === 'ACTIVE') buttons += set('COMPLETED', 'Check out');
      if (['PENDING', 'CONFIRMED'].includes(b.status)) buttons += set('CANCELLED', 'Cancel', 'ghost');
      if (b.status === 'COMPLETED' && !b.rating) buttons += `<button class="ghost" onclick="PE.actions.rate(${b.id})">Rate</button>`;
    } else if (b.status === 'PENDING') {            // owner: approve or reject a request
      buttons += set('CONFIRMED', 'Accept') + set('REJECTED', 'Reject', 'danger');
    }

    const ticket = role === 'c' && PE.booking.isLive(b)
      ? `<div style="flex:0 0 110px">${PE.ticketSvg(b.code)}</div>` : '';
    const lateText = b.lateFee ? ` (incl. late fee ${PE.rupees(b.lateFee)})` : '';

    return `
      <div class="card">
        <div class="row">
          <div style="flex:3">
            <b>${PE.esc(space.name)}</b> ${PE.views.tag(b.status)}
            <div class="muted">${PE.formatTime(b.start)} → ${PE.formatTime(b.end)} · Slot ${b.slot} · ${b.vehicle}</div>
            <div class="muted">ID ${b.code} · ${b.payment} · ${PE.rupees(b.total + b.lateFee)}${lateText}</div>
          </div>${ticket}
        </div>
        <div class="row" style="margin-top:8px">${buttons}</div>
      </div>`;
  },

  myBookings() {
    const mine = PE.state.bookings.filter((b) => b.customerId === PE.state.user.id).reverse();
    return mine.map((b) => PE.views.bookingCard(b, 'c')).join('') ||
      '<div class="card muted">No bookings yet. Find a space and book it.</div>';
  },

  // ---------- Owner ----------
  ownerSpaces: () => PE.state.spaces.filter((s) => s.ownerId === PE.state.user.id),
  ownerBookings: () => PE.state.bookings.filter((b) => PE.views.ownerSpaces().some((s) => s.id === b.spaceId)),

  listings() {
    const form = `
      <div class="card"><b>List a parking space</b>
        <div class="row"><input id="l-name" placeholder="Space name"><input id="l-area" placeholder="Area"><input id="l-pin" placeholder="PIN"></div>
        <div class="row" style="margin-top:8px">
          <input id="l-price" type="number" placeholder="₹ per hour"><input id="l-slots" type="number" placeholder="Slots" value="1">
          <select id="l-vehicle"><option>Car</option><option>Bike</option><option>SUV</option></select>
          <select id="l-covered"><option value="yes">Covered</option><option value="no">Open</option></select>
          <select id="l-manual"><option value="no">Instant booking</option><option value="yes">Manual approval</option></select>
        </div>
        <button style="margin-top:10px" onclick="PE.actions.addListing()">Submit listing</button>
      </div>`;
    const list = PE.views.ownerSpaces().map((s) => `
      <div class="card"><div class="row">
        <div style="flex:3"><b>${PE.esc(s.name)}</b> ${PE.views.tag(s.status)}
          <div class="muted">${PE.rupees(s.priceHour)}/hr · ${s.slots} slots · ${s.manualApproval ? 'manual approval' : 'instant'}</div></div>
        <button class="ghost" onclick="PE.actions.toggleListing(${s.id})">${s.enabled ? 'Disable' : 'Enable'}</button>
      </div></div>`).join('');
    return form + list;
  },

  requests() {
    return PE.views.ownerBookings().reverse().map((b) => PE.views.bookingCard(b, 'o')).join('') ||
      '<div class="card muted">No bookings yet.</div>';
  },

  earnings() {
    const bookings = PE.views.ownerBookings();
    const paid = bookings.filter((b) => ['CONFIRMED', 'ACTIVE', 'COMPLETED'].includes(b.status));
    const total = paid.reduce((sum, b) => sum + PE.booking.ownerEarning(b), 0);
    const waiting = bookings.filter((b) => b.status === 'PENDING').length;
    return `
      <div class="grid">
        <div class="card"><div class="muted">Total earnings</div><div class="stat">${PE.rupees(total)}</div></div>
        <div class="card"><div class="muted">Bookings</div><div class="stat">${paid.length}</div></div>
        <div class="card"><div class="muted">Awaiting approval</div><div class="stat">${waiting}</div></div>
        <div class="card"><div class="muted">Commission</div><div class="stat">${PE.state.commission}%</div></div>
      </div>
      <div class="card muted">Earnings = booking subtotal minus the platform commission (saved on each booking) plus late fees.</div>`;
  },

  // ---------- Admin ----------
  overview() {
    const { bookings, spaces, commission } = PE.state;
    const paid = bookings.filter((b) => ['CONFIRMED', 'ACTIVE', 'COMPLETED'].includes(b.status));
    const revenue = paid.reduce((sum, b) => sum + b.subtotal * b.commissionPercent / 100, 0);
    return `
      <div class="grid">
        <div class="card"><div class="muted">Bookings</div><div class="stat">${bookings.length}</div></div>
        <div class="card"><div class="muted">Listings</div><div class="stat">${spaces.length}</div></div>
        <div class="card"><div class="muted">Platform revenue</div><div class="stat">${PE.rupees(revenue)}</div></div>
      </div>
      <div class="card"><b>Platform commission %</b>
        <div class="row"><input id="a-commission" type="number" value="${commission}"><button onclick="PE.actions.saveCommission()">Save</button></div>
      </div>
      <button class="ghost" onclick="PE.actions.resetDemo()">Reset demo data</button>`;
  },

  approvals: () => PE.state.spaces.map((s) => `
    <div class="card"><div class="row">
      <div style="flex:3"><b>${PE.esc(s.name)}</b> ${PE.views.tag(s.status)}
        <div class="muted">${PE.esc(s.area)} · ${PE.rupees(s.priceHour)}/hr</div></div>
      ${s.status !== 'approved' ? `<button onclick="PE.actions.setApproval(${s.id},'approved')">Approve</button>` : ''}
      ${s.status !== 'rejected' ? `<button class="danger" onclick="PE.actions.setApproval(${s.id},'rejected')">Reject</button>` : ''}
    </div></div>`).join(''),

  allBookings() {
    const rows = PE.state.bookings.map((b) => `
      <tr><td>${b.code}</td><td>${PE.esc(PE.findSpace(b.spaceId).name)}</td><td>${PE.formatTime(b.start)}</td><td>${PE.rupees(b.total)}</td><td>${b.status}</td></tr>`).join('');
    return `<div class="card table-wrap"><table>
      <tr><th>ID</th><th>Space</th><th>When</th><th>Total</th><th>Status</th></tr>
      ${rows || '<tr><td colspan="5" class="muted">No bookings</td></tr>'}</table></div>`;
  },
};
