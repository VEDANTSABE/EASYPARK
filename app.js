/*
 * app.js - starts the app and decides which screen to draw.
 * PE.render() is called after every change: it redraws the header, tabs and current screen.
 */

// Tabs shown for each role: [tab key, label]
PE.tabs = {
  c: [['search', 'Find parking'], ['bookings', 'My bookings']],
  o: [['listings', 'Listings'], ['requests', 'Requests'], ['earnings', 'Earnings']],
  a: [['overview', 'Overview'], ['approvals', 'Approvals'], ['bookings', 'Bookings']],
};

// Which view builds each screen: PE.screens[role][tab]
PE.screens = {
  c: { search: PE.views.search, bookings: PE.views.myBookings },
  o: { listings: PE.views.listings, requests: PE.views.requests, earnings: PE.views.earnings },
  a: { overview: PE.views.overview, approvals: PE.views.approvals, bookings: PE.views.allBookings },
};

PE.applyTheme = () => {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = PE.state.theme || (prefersDark ? 'dark' : 'light');
};

PE.render = () => {
  const { user, tab } = PE.state;
  PE.applyTheme();

  // Not signed in: show only the sign-in screen. Nobody can reach another role's pages.
  if (!user) {
    PE.$('#user-bar').innerHTML = '';
    PE.$('#app').innerHTML = PE.views.login();
    return;
  }

  PE.$('#user-bar').innerHTML =
    `<span class="muted">${PE.esc(user.name)} · ${PE.auth.roleNames[user.role]}</span>
     <button class="ghost" onclick="PE.actions.logout()">Log out</button>`;

  const tabButtons = PE.tabs[user.role].map(([key, label]) =>
    `<button class="${tab === key ? 'active' : ''}" onclick="PE.actions.setTab('${key}')">${label}</button>`).join('');

  const screen = PE.screens[user.role][tab] || PE.screens[user.role][PE.tabs[user.role][0][0]];
  PE.$('#app').innerHTML = `<div class="tabs">${tabButtons}</div>` + screen();

  if (user.role === 'c' && tab === 'search') PE.actions.filterSpaces();   // fill in the results list
};

PE.load();
PE.render();
