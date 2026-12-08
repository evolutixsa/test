/* ============================================================
   Evolutix CRM - Application Controller
   Handles auth/session, navigation, routing, and the
   automation/alerts engine.
   ============================================================ */
const App = (function () {
  const NAV = [
    { key: "dashboard", label: "Dashboard", ico: "📊" },
    { key: "leads", label: "Leads", ico: "🎯" },
    { key: "opportunities", label: "Opportunities", ico: "💼" },
    { key: "clients", label: "Clients", ico: "🏢" },
    { key: "contacts", label: "Contacts", ico: "👥" },
    { key: "documents", label: "Documents", ico: "📁" },
    { key: "projects", label: "Projects", ico: "🚧" },
    { key: "support", label: "Support", ico: "🎧" },
    { key: "success", label: "Customer Success", ico: "💚" },
    { key: "renewals", label: "Renewals", ico: "🔄" },
    { key: "offboarding", label: "Offboarding", ico: "📤" },
    { key: "reports", label: "Reports", ico: "📈" }
  ];

  const MODULES = {}; // registered by each module file
  let route = "dashboard";
  let session = null;

  function register(key, module) { MODULES[key] = module; }
  function currentRole() { return session ? session.role : null; }

  // ---------- Auth ----------
  function initLogin() {
    const sel = document.getElementById("login-role");
    sel.innerHTML = RBAC.roleNames().map(r => `<option>${r}</option>`).join("");
    document.getElementById("login-btn").onclick = () => {
      const role = sel.value;
      login(role);
    };
  }

  function login(role) {
    const name = defaultUserName(role);
    session = { role, name };
    Store.setSession(session);
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    renderUser();
    buildNav();
    // land on first permitted module
    const first = NAV.find(n => RBAC.can(role, n.key, "view"));
    go(first ? first.key : "dashboard");
    refreshAlerts();
  }

  function logout() {
    session = null;
    Store.setSession(null);
    document.getElementById("app").classList.add("hidden");
    document.getElementById("login-screen").classList.remove("hidden");
  }

  function defaultUserName(role) {
    const map = {
      "System Administrator": "Alex Morgan", "Managing Director": "Thandi Mahlangu",
      "Sales Manager": "Sarah Venter", "Business Analyst": "Priya Naidoo",
      "Project Lead": "David Khumalo", "Support Consultant": "Support Team A",
      "Customer Success Manager": "Nomsa Dube", "Finance User": "James Pillay"
    };
    return map[role] || "User";
  }

  function renderUser() {
    document.getElementById("user-name").textContent = session.name;
    document.getElementById("user-role").textContent = session.role;
    const initials = session.name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
    const av = document.getElementById("user-avatar");
    av.textContent = initials;
    av.style.background = RBAC.role(session.role).color;
  }

  // ---------- Navigation ----------
  function buildNav() {
    const nav = document.getElementById("main-nav");
    nav.innerHTML = NAV.filter(n => RBAC.can(session.role, n.key, "view"))
      .map(n => `<button class="nav-item" data-key="${n.key}" onclick="App.go('${n.key}')">
        <span class="nav-ico">${n.ico}</span>${n.label}</button>`).join("");
  }

  function go(key) {
    if (!RBAC.can(session.role, key, "view")) {
      renderNoAccess(key);
      return;
    }
    route = key;
    document.querySelectorAll(".nav-item").forEach(b =>
      b.classList.toggle("active", b.dataset.key === key));
    const nav = NAV.find(n => n.key === key);
    document.getElementById("page-title").textContent = nav ? nav.label : key;
    const mod = MODULES[key];
    if (mod && mod.render) {
      document.getElementById("page-subtitle").textContent = mod.subtitle || "";
      document.getElementById("view-root").innerHTML = mod.render();
      if (mod.afterRender) mod.afterRender();
    } else {
      document.getElementById("view-root").innerHTML = `<div class="empty">Module "${key}" not available.</div>`;
    }
  }

  // navigate to a detail view within a module (module handles rendering)
  function open(moduleKey, id) {
    const mod = MODULES[moduleKey];
    if (mod && mod.detail) {
      route = moduleKey;
      document.querySelectorAll(".nav-item").forEach(b =>
        b.classList.toggle("active", b.dataset.key === moduleKey));
      document.getElementById("view-root").innerHTML = mod.detail(id);
      if (mod.afterDetail) mod.afterDetail(id);
    }
  }

  function refresh() { go(route); }

  function renderNoAccess(key) {
    document.getElementById("page-title").textContent = "Access Restricted";
    document.getElementById("view-root").innerHTML =
      `<div class="no-access"><div class="lock">🔒</div>
       <h3>Access Restricted</h3>
       <p>Your role (<strong>${UI.esc(session.role)}</strong>) does not have permission to view the ${UI.esc(key)} module.</p></div>`;
  }

  // ---------- Automation / Alerts Engine ----------
  function computeAlerts() {
    const alerts = [];

    // Contract / renewal expiry (90/60/30)
    Store.activeClients().forEach(c => {
      const d = Store.daysUntil(c.end);
      if (d !== null && d >= 0 && d <= 90) {
        const tier = d <= 30 ? 30 : d <= 60 ? 60 : 90;
        alerts.push({ type: "Contract Expiry", color: "#e0930f",
          title: `${c.name} contract expires in ${d} days`,
          desc: `${tier}-day renewal window. Package: ${c.package}. ACV ${Store.money(c.acv)}.` });
      }
    });

    // SLA breaches (open ticket older than SLA hours)
    Store.where("tickets", t => t.status === "Open" || t.status === "In Progress").forEach(t => {
      const hrsOpen = Math.floor((Date.now() - new Date(t.logged)) / 3600000);
      if (hrsOpen > (t.slaHours || 24)) {
        alerts.push({ type: "SLA Breach", color: "#e0483b",
          title: `SLA breach: ${t.id} (${t.priority})`,
          desc: `${Store.clientName(t.client)} — open ${hrsOpen}h, SLA ${t.slaHours}h. ${t.description}` });
      }
    });

    // Upcoming go-lives (<= 30 days)
    Store.where("projects", p => p.status !== "Closed").forEach(p => {
      const d = Store.daysUntil(p.goLive);
      if (d !== null && d >= 0 && d <= 30) {
        alerts.push({ type: "Upcoming Go-Live", color: "#2f6df6",
          title: `${Store.clientName(p.client)} go-live in ${d} days`,
          desc: `Project ${p.id} at ${p.progress}%. Stage: ${p.status}.` });
      }
    });

    // Open high-priority issues
    Store.where("tickets", t => (t.priority === "Critical" || t.priority === "High") && t.status !== "Resolved").forEach(t => {
      alerts.push({ type: "High Priority Issue", color: "#e0483b",
        title: `${t.priority} ticket open: ${t.id}`,
        desc: `${Store.clientName(t.client)} — ${t.description}` });
    });

    // Missing sign-offs / outstanding documents (client with no Go-Live checklist during hypercare)
    Store.where("clients", c => c.status === "Hypercare").forEach(c => {
      const hasGoLive = Store.where("documents", d => d.client === c.id && d.folder === "05 Go-Live").length > 0;
      if (!hasGoLive) {
        alerts.push({ type: "Missing Sign-Off", color: "#7a5af8",
          title: `${c.name} missing Go-Live sign-off documents`,
          desc: "Client is in Hypercare but has no documents in the 05 Go-Live folder." });
      }
    });

    // Document expiry
    Store.where("documents", d => d.expiry).forEach(d => {
      const days = Store.daysUntil(d.expiry);
      if (days !== null && days >= 0 && days <= 60) {
        alerts.push({ type: "Document Expiry", color: "#e0930f",
          title: `${d.name} expires in ${days} days`,
          desc: `${Store.clientName(d.client)} — ${d.type}.` });
      }
    });

    // At-risk clients (health)
    Store.where("healthScores", h => h.status === "At Risk").forEach(h => {
      alerts.push({ type: "At-Risk Client", color: "#e0483b",
        title: `${Store.clientName(h.client)} is At Risk`,
        desc: `Health score ${h.overall}/100. Review escalation plan.` });
    });

    return alerts;
  }

  function refreshAlerts() {
    const alerts = computeAlerts();
    const badge = document.getElementById("alert-count");
    if (alerts.length) { badge.textContent = alerts.length; badge.classList.remove("hidden"); }
    else badge.classList.add("hidden");

    document.getElementById("alerts-body").innerHTML = alerts.length
      ? alerts.map(a => `<div class="alert-item">
          <span class="dot" style="background:${a.color}"></span>
          <div><div class="a-title">${UI.esc(a.title)}</div>
          <div class="a-desc"><span class="badge b-gray" style="margin-right:6px">${UI.esc(a.type)}</span>${UI.esc(a.desc)}</div></div>
        </div>`).join("")
      : `<div class="empty">✅ No active alerts. All clear.</div>`;
  }

  function openAlerts() {
    refreshAlerts();
    document.getElementById("alerts-drawer").classList.remove("hidden");
    document.getElementById("drawer-overlay").classList.remove("hidden");
  }

  // ---------- Boot ----------
  function boot() {
    Store.load();
    initLogin();
    document.getElementById("logout-btn").onclick = logout;
    document.getElementById("alerts-btn").onclick = openAlerts;
    const existing = Store.getSession();
    if (existing && existing.role) { login(existing.role); }
  }

  return { register, currentRole, go, open, refresh, boot, refreshAlerts, computeAlerts, NAV };
})();

document.addEventListener("DOMContentLoaded", App.boot);
