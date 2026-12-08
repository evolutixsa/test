/* ============================================================
   Evolutix CRM - Data Store
   Persistent store backed by localStorage. Provides CRUD,
   ID generation and derived metric helpers.
   ============================================================ */
const Store = (function () {
  const KEY = "evolutix_crm_v3";
  const collections = [
    "leads", "opportunities", "clients", "contacts", "documents",
    "projects", "requirements", "changeRequests", "tickets",
    "successReviews", "healthScores", "renewals", "offboardings"
  ];

  let db = null;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { db = JSON.parse(raw); }
    } catch (e) { db = null; }
    if (!db) {
      db = { session: null, counters: {} };
      collections.forEach(c => (db[c] = []));
      if (typeof Seed !== "undefined") { Seed.populate(db); }
      persist();
    }
    // ensure all collections exist even after schema growth
    collections.forEach(c => { if (!db[c]) db[c] = []; });
    if (!db.counters) db.counters = {};
    return db;
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { console.warn("Persist failed", e); }
  }

  function all(coll) { return (db[coll] || []).slice(); }
  function find(coll, id) { return (db[coll] || []).find(r => r.id === id) || null; }
  function where(coll, fn) { return (db[coll] || []).filter(fn); }

  function nextId(prefix) {
    db.counters[prefix] = (db.counters[prefix] || 0) + 1;
    return prefix + "-" + String(db.counters[prefix]).padStart(4, "0");
  }

  function insert(coll, record) {
    db[coll].push(record);
    persist();
    return record;
  }

  function update(coll, id, patch) {
    const rec = find(coll, id);
    if (rec) { Object.assign(rec, patch); persist(); }
    return rec;
  }

  function remove(coll, id) {
    db[coll] = db[coll].filter(r => r.id !== id);
    persist();
  }

  function setSession(s) { db.session = s; persist(); }
  function getSession() { return db.session; }

  function resetAll() { localStorage.removeItem(KEY); db = null; load(); }

  // ---- derived helpers ----
  function money(n) {
    return "R " + Number(n || 0).toLocaleString("en-ZA", { maximumFractionDigits: 0 });
  }

  function mrr() {
    return where("clients", c => ["Active", "Hypercare", "Support", "Renewal Pending", "Implementing"].includes(c.status))
      .reduce((s, c) => s + Number(c.monthlyFee || 0), 0);
  }
  function arr() { return mrr() * 12; }

  function activeClients() {
    return where("clients", c => c.status !== "Offboarded");
  }

  function churnRate() {
    const total = all("clients").length || 1;
    const churned = where("clients", c => c.status === "Offboarded").length;
    return Math.round((churned / total) * 1000) / 10;
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr); const now = new Date();
    return Math.ceil((d - now) / (1000 * 60 * 60 * 24));
  }

  function clientName(clientId) {
    const c = find("clients", clientId);
    return c ? c.name : (clientId || "—");
  }

  return {
    load, persist, all, find, where, nextId, insert, update, remove,
    setSession, getSession, resetAll,
    money, mrr, arr, activeClients, churnRate, daysUntil, clientName,
    collections
  };
})();
