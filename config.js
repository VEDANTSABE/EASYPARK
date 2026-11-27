/*
 * config.js - central settings.
 * Change values here instead of hunting through the logic files.
 * Everything in the app hangs off one global object called PE ("ParkEasy").
 */
window.PE = window.PE || {};

PE.config = {
  storageKey: 'parkeasy-v2',   // where the browser saves our data
  city: 'Pune',
  platformFeePercent: 5,       // extra fee added to every booking
  defaultCommission: 15,       // % of the booking the platform keeps (admin can change it)
  couponCode: 'WELCOME10',
  couponDiscount: 0.10,        // 10% off the subtotal
  lateFeeMultiplier: 1.5,      // overstay is charged at 1.5x the hourly price

  // DEMO ONLY. A real system creates admin accounts on the server,
  // never inside browser code where anyone can read the password.
  demoAdmin: { email: 'admin@parkeasy.com', password: 'admin123' },
};
