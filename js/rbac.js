/* ============================================================
   Evolutix CRM - Role Based Access Control
   Defines roles, capabilities, and per-module permissions.
   Permission verbs: view, create, edit, delete
   ============================================================ */
const RBAC = (function () {
  const MODULES = [
    "dashboard", "leads", "opportunities", "clients", "contacts",
    "documents", "projects", "support", "success", "renewals",
    "offboarding", "reports"
  ];

  // full access set
  const FULL = { view: true, create: true, edit: true, delete: true };
  const READ = { view: true, create: false, edit: false, delete: false };
  const EDIT = { view: true, create: true, edit: true, delete: false };
  const NONE = { view: false, create: false, edit: false, delete: false };

  const ROLES = {
    "System Administrator": {
      key: "admin", color: "#7a5af8",
      perms: mapAll(FULL)
    },
    "Managing Director": {
      key: "md", color: "#2f6df6",
      perms: mapAll(READ, { dashboard: READ, reports: READ, clients: READ, renewals: EDIT })
    },
    "Sales Manager": {
      key: "sales", color: "#17a673",
      perms: mapAll(READ, {
        dashboard: READ, leads: FULL, opportunities: FULL, clients: EDIT,
        contacts: EDIT, documents: EDIT, reports: READ, renewals: EDIT
      })
    },
    "Business Analyst": {
      key: "ba", color: "#0ea5b7",
      perms: mapAll(READ, {
        dashboard: READ, projects: FULL, clients: EDIT, contacts: EDIT,
        documents: EDIT, support: EDIT, reports: READ
      })
    },
    "Project Lead": {
      key: "pl", color: "#e0930f",
      perms: mapAll(READ, {
        dashboard: READ, projects: FULL, clients: EDIT, contacts: EDIT,
        documents: EDIT, support: EDIT, reports: READ
      })
    },
    "Support Consultant": {
      key: "support", color: "#e0483b",
      perms: mapAll(NONE, {
        dashboard: READ, support: FULL, clients: READ, contacts: READ,
        documents: READ
      })
    },
    "Customer Success Manager": {
      key: "csm", color: "#7a5af8",
      perms: mapAll(READ, {
        dashboard: READ, success: FULL, clients: EDIT, contacts: EDIT,
        renewals: FULL, offboarding: FULL, documents: EDIT, support: READ, reports: READ
      })
    },
    "Finance User": {
      key: "finance", color: "#0ea5b7",
      perms: mapAll(NONE, {
        dashboard: READ, clients: READ, renewals: READ, reports: READ, documents: READ
      })
    }
  };

  function mapAll(base, overrides) {
    const out = {};
    MODULES.forEach(m => (out[m] = Object.assign({}, base)));
    if (overrides) Object.keys(overrides).forEach(k => (out[k] = Object.assign({}, overrides[k])));
    return out;
  }

  function roleNames() { return Object.keys(ROLES); }
  function role(name) { return ROLES[name]; }

  function can(roleName, module, verb) {
    const r = ROLES[roleName];
    if (!r) return false;
    const p = r.perms[module];
    return !!(p && p[verb]);
  }

  return { MODULES, ROLES, roleNames, role, can };
})();
