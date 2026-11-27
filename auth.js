/*
 * auth.js - register, sign in, sign out.
 * Roles: 'c' = Customer, 'o' = Owner, 'a' = Admin.
 * NOTE: this is demo-level security (it runs in the browser). Real login uses a server and tokens.
 */
PE.auth = {
  roleNames: { c: 'Customer', o: 'Owner', a: 'Admin' },
  firstTab: { c: 'search', o: 'listings', a: 'overview' },

  async register({ name, email, password, role }) {
    const emailOk = /^\S+@\S+\.\S+$/.test(email);
    if (name.length < 2 || !emailOk || password.length < 6) {
      return PE.toast('Enter your name, a valid email and a password of 6+ characters');
    }
    if (PE.state.users.some((u) => u.email === email)) {
      return PE.toast('Email already registered, please sign in');
    }
    const user = { id: 'u' + Date.now(), name, email, role, passwordHash: await PE.hashPassword(password) };
    PE.state.users.push(user);
    PE.auth.start(user);
  },

  async login(email, password) {
    const hash = await PE.hashPassword(password);
    let user = PE.state.users.find((u) => u.email === email && u.passwordHash === hash);

    const admin = PE.config.demoAdmin;
    if (!user && email === admin.email && hash === (await PE.hashPassword(admin.password))) {
      user = { id: 'admin', name: 'Admin', role: 'a' };
    }
    if (!user) return PE.toast('Wrong email or password');
    PE.auth.start(user);
  },

  // Remember who is signed in and show their first screen.
  start(user) {
    PE.state.user = { id: user.id, name: user.name, role: user.role };
    PE.state.tab = PE.auth.firstTab[user.role];
    PE.save();
    PE.render();
  },

  logout() {
    PE.state.user = null;
    PE.save();
    PE.render();
  },
};
