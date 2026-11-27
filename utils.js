/* utils.js - small helpers used everywhere (no app logic here). */

PE.$ = (selector) => document.querySelector(selector);

// Escape text before putting it into HTML, so user input cannot inject code.
PE.esc = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// 1234 -> "₹1,234"
PE.rupees = (amount) => '₹' + Math.round(amount).toLocaleString('en-IN');

// timestamp -> "27 Nov, 10:30 am"
PE.formatTime = (timestamp) =>
  new Date(timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Date -> "2026-11-27T10:30", the format <input type="datetime-local"> needs.
PE.toInputValue = (date) => {
  const two = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
};

// Short message at the bottom of the screen.
PE.toast = (message) => {
  const el = PE.$('#toast');
  el.textContent = message;
  el.style.display = 'block';
  clearTimeout(PE.toast.timer);
  PE.toast.timer = setTimeout(() => (el.style.display = 'none'), 2600);
};

// Passwords are never stored as plain text: we store a SHA-256 hash instead.
// (In a real app hashing happens on the server with bcrypt/argon2.)
PE.hashPassword = async (password) => {
  const bytes = new TextEncoder().encode('parkeasy:' + password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

// Decorative ticket pattern generated from the booking code.
// (The real version would encode the code in a scannable QR image.)
PE.ticketSvg = (code) => {
  let seed = 0;
  for (const ch of code) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  let cells = '';
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const corner = x % 8 < 2 && y % 8 < 2;
      if ((seed >>> 28) & 1 || corner) cells += `<rect x="${x * 8}" y="${y * 8}" width="8" height="8"/>`;
    }
  }
  return `<svg width="110" height="110" viewBox="0 0 72 72" fill="currentColor">${cells}</svg>`;
};
