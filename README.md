# ParkEasy: Smart Parking Marketplace

An Uber-style marketplace for parking. Owners list spare parking spaces; drivers find, book and pay for them nearby. Built for the Adaptics Open Innovation Hackathon 2026 by Vedant Sabe.

**Live demo:** _add your deployed link here_

## The problem
Drivers waste time and fuel hunting for parking, while private garages and society spaces sit empty. There is no simple, trusted way to find, book and pay for a nearby space, or to earn from one you do not use.

## What works in this prototype
- **Accounts and roles:** register as Customer or Owner; Admin signs in separately. Each role sees only its own screens.
- **Customer:** search by area, landmark or PIN; filter by vehicle, covered/open and price; live price quote with coupon; booking with a **double-booking check**; ticket pattern; check-in, check-out with late fee; cancel with refund status; ratings; Google Maps navigation link.
- **Owner:** list a space, enable or disable it, accept or reject requests, see earnings after commission.
- **Admin:** approve or reject listings, set the platform commission, see all bookings and revenue.
- Dark and light mode, mobile-friendly.

## Try it
- Customer / Owner: use **Create account** on the first screen.
- Admin (demo only): `admin@parkeasy.com` / `admin123`

## Code structure (read in this order)
| File | What it does |
|---|---|
| `index.html` | Page shell and the list of scripts |
| `css/styles.css` | All styling, with light and dark themes |
| `js/config.js` | Settings: fees, commission, coupon, demo admin |
| `js/utils.js` | Small helpers: formatting, toast, password hashing |
| `js/data.js` | The app's data (state), sample spaces, save and load |
| `js/booking.js` | **Business rules:** pricing, double-booking check, late fee, earnings |
| `js/auth.js` | Register, sign in, sign out |
| `js/views.js` | Builds the HTML for every screen |
| `js/actions.js` | What happens when a button is clicked |
| `js/app.js` | Starts the app and picks the screen for the user's role |

Flow: a click calls `actions.js` -> it changes the data in `data.js` using rules from `booking.js` -> `app.js` redraws using `views.js`.

## How double booking is prevented
`PE.booking.findFreeSlot()` in `js/booking.js` checks every slot of a space. Two bookings overlap when each starts before the other ends. A slot with any live (pending, confirmed or active) overlapping booking is skipped; if none is free the booking is refused. The full version enforces this inside PostgreSQL with an exclusion constraint.

## What is simulated
This is a front-end prototype: data is saved in the browser (localStorage), the map is a schematic drawing, payments are recorded but not processed, and login is demo-level. The admin password in `config.js` is for demo only.

## Planned full-stack version
Next.js + TypeScript + Tailwind, Node.js + Express, PostgreSQL with PostGIS and Prisma, Redis, Razorpay, Google Maps, Firebase push, MSG91 SMS.

## Run locally
Open `index.html` in a browser. No install needed.

## Author
Vedant Sabe | [LinkedIn](https://www.linkedin.com/in/vedant-sabe-780201384)
