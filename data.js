/*
 * data.js - the app's data ("state") and how it is saved.
 *
 * Everything lives in one object, PE.state, and is saved in the browser's
 * localStorage. In the full-stack version this file is replaced by API calls
 * to a PostgreSQL database.
 */

// Starting data: four example parking spaces owned by two demo owners.
PE.seedState = () => ({
  theme: '',                         // '' = follow system, or 'light' / 'dark'
  tab: 'search',                     // which tab is open
  commission: PE.config.defaultCommission,
  user: null,                        // logged-in user: { id, name, role }
  users: [],                         // registered users
  nextBookingId: 1,
  bookings: [],
  spaces: [
    { id: 1, ownerId: 'demo1', name: 'Shivaji Nagar Covered Bay', area: 'Shivaji Nagar', pincode: '411005',
      priceHour: 30, priceDay: 200, priceMonth: 3500, slots: 3, vehicleTypes: ['Car', 'SUV'],
      covered: true, cctv: true, manualApproval: false, status: 'approved', enabled: true,
      rating: 4.6, ratingCount: 12, mapX: 150, mapY: 90 },
    { id: 2, ownerId: 'demo2', name: 'FC Road Society Garage', area: 'FC Road', pincode: '411004',
      priceHour: 40, priceDay: 260, priceMonth: 4500, slots: 2, vehicleTypes: ['Car'],
      covered: true, cctv: true, manualApproval: true, status: 'approved', enabled: true,
      rating: 4.8, ratingCount: 30, mapX: 250, mapY: 70 },
    { id: 3, ownerId: 'demo1', name: 'Koregaon Park Open Lot', area: 'Koregaon Park', pincode: '411001',
      priceHour: 25, priceDay: 150, priceMonth: 2500, slots: 4, vehicleTypes: ['Car', 'Bike', 'SUV'],
      covered: false, cctv: false, manualApproval: false, status: 'approved', enabled: true,
      rating: 4.1, ratingCount: 8, mapX: 300, mapY: 160 },
    { id: 4, ownerId: 'demo2', name: 'Baner Bike Shed', area: 'Baner', pincode: '411045',
      priceHour: 10, priceDay: 60, priceMonth: 800, slots: 6, vehicleTypes: ['Bike'],
      covered: true, cctv: true, manualApproval: false, status: 'approved', enabled: true,
      rating: 4.4, ratingCount: 19, mapX: 90, mapY: 170 },
  ],
});

PE.load = () => {
  try {
    PE.state = JSON.parse(localStorage.getItem(PE.config.storageKey)) || PE.seedState();
  } catch (error) {
    PE.state = PE.seedState();
  }
};

PE.save = () => {
  try {
    localStorage.setItem(PE.config.storageKey, JSON.stringify(PE.state));
  } catch (error) { /* storage can be blocked; the app still works for this session */ }
};

PE.findSpace = (id) => PE.state.spaces.find((space) => space.id == id);
