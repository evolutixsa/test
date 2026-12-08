/* ============================================================
   Module: Client Management (with unified 360 detail view)
   ============================================================ */
(function () {
  const MOD = "clients";
  const STATUSES = ["Active", "Implementing", "Hypercare", "Support", "Renewal Pending", "Offboarded"];
  const SEGMENTS = ["SMB", "Mid-Market", "Enterprise"];
  const PACKAGES = ["EVOLUTIX Essential", "EVOLUTIX Growth", "EVOLUTIX Professional", "EVOLUTIX Enterprise"];
  const INDUSTRIES = ["Schools", "School Groups", "SMEs", "Professional Services", "Non-Profit", "Healthcare", "Corporate", "Government", "Education", "Technology", "Financial Services", "Retail", "Logistics", "Manufacturing", "Other"];
  let filter = { q: "", status: "" };
  let activeTab = "overview";

  function fields(rec) {
    rec = rec || {};
    return [
      { name: "name", label: "Client Name", value: rec.name, required: true },
      { name: "industry", label: "Industry", type: "select", options: INDUSTRIES, value: rec.industry },
      { name: "segment", label: "Segment", type: "select", options: SEGMENTS, value: rec.segment },
      { name: "status", label: "Status", type: "select", options: STATUSES, value: rec.status || "Implementing" },
      { name: "reg", label: "Company Registration Number", value: rec.reg },
      { name: "tax", label: "Tax Number", value: rec.tax },
      { name: "website", label: "Website", value: rec.website },
      { name: "package", label: "Plan", type: "select", options: PACKAGES, value: rec.package },
      { name: "employees", label: "Employee Count", type: "number", value: rec.employees, hint: "Drives per-employee subscription" },
      { name: "implementationFee", label: "Implementation Fee (once-off, R)", type: "number", value: rec.implementationFee },
      { name: "contractMonths", label: "Contract Term (months)", type: "number", value: rec.contractMonths },
      { name: "physical", label: "Physical Address", value: rec.physical, full: true },
      { name: "billing", label: "Billing Address", value: rec.billing, full: true },
      { name: "monthlyFee", label: "Monthly Fee (R)", type: "number", value: rec.monthlyFee },
      { name: "start", label: "Contract Start Date", type: "date", value: rec.start },
      { name: "end", label: "Contract End Date", type: "date", value: rec.end }
    ];
  }

  function list() {
    let rows = Store.all("clients");
    if (filter.q) { const q = filter.q.toLowerCase(); rows = rows.filter(r => (r.name + r.industry).toLowerCase().includes(q)); }
    if (filter.status) rows = rows.filter(r => r.status === filter.status);
    return rows;
  }

  function render() {
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const toolbar = `<div class="toolbar">
      <input type="search" id="cli-q" placeholder="Search clients…" value="${UI.esc(filter.q)}"/>
      <select id="cli-status"><option value="">All statuses</option>${STATUSES.map(s => `<option${filter.status === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <div class="spacer"></div>
      ${canCreate ? `<button class="btn btn-ghost btn-sm" onclick="BOSImport.importWithConfirm()" title="Import clients from the EVOLUTIX HCM SaaS Operating System">⇩ Import from HCM SaaS OS</button>` : ""}
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Clients.add()">+ New Client</button>` : ""}
    </div>`;

    const cols = [
      { key: "id", label: "ID" },
      { key: "name", label: "Client" },
      { key: "industry", label: "Industry" },
      { key: "segment", label: "Segment", render: r => UI.badge(r.segment) },
      { key: "package", label: "Plan", render: r => UI.badge(r.package) },
      { key: "employees", label: "Emp", render: r => r.employees != null ? r.employees : "—" },
      { key: "monthlyFee", label: "Monthly Sub", render: r => Store.money(r.monthlyFee) },
      { key: "acv", label: "ARR", render: r => Store.money(r.acv) },
      { key: "end", label: "Contract End", render: r => UI.fmtDate(r.end) },
      { key: "status", label: "Status", render: r => UI.badge(r.status) }
    ];
    const actions = (r) =>
      UI.actionBtn("Open", `App.open('clients','${r.id}')`, MOD, "view") +
      UI.actionBtn("Edit", `Clients.edit('${r.id}')`, MOD, "edit") +
      UI.actionBtn("Delete", `Clients.del('${r.id}')`, MOD, "delete", true);

    return toolbar + UI.table(cols, list(), { rowClick: "Clients.openRow", actions });
  }

  function afterRender() {
    const q = document.getElementById("cli-q");
    if (q) q.oninput = (e) => { filter.q = e.target.value; App.refresh(); document.getElementById("cli-q").focus(); };
    const s = document.getElementById("cli-status");
    if (s) s.onchange = (e) => { filter.status = e.target.value; App.refresh(); };
  }

  function add() { UI.openModal("New Client", UI.form(fields(), "cli-form"), true); bind(); }
  function edit(id) { UI.openModal("Edit Client", UI.form(fields(Store.find("clients", id)), "cli-form"), true); bind(id); }
  function bind(id) {
    document.getElementById("cli-form").onsubmit = (e) => {
      e.preventDefault();
      const data = UI.readForm("cli-form");
      // Hybrid model: monthly subscription = max(perEmployee x employees, minMonthly)
      const PLAN_RATES = {
        "EVOLUTIX Essential": { pe: 49, min: 999 },
        "EVOLUTIX Growth": { pe: 79, min: 2999 },
        "EVOLUTIX Professional": { pe: 99, min: 4999 },
        "EVOLUTIX Enterprise": { pe: 129, min: 10000 }
      };
      const rate = PLAN_RATES[data.package];
      if (rate && data.employees) {
        data.monthlyFee = Math.max(rate.pe * data.employees, rate.min);
      }
      data.acv = (data.monthlyFee || 0) * 12;
      data.contractValue = (data.implementationFee || 0) + (data.monthlyFee || 0) * (data.contractMonths || 36);
      if (id) { Store.update("clients", id, data); UI.toast("Client updated"); }
      else { data.id = Store.nextId("CLI"); Store.insert("clients", data); UI.toast("Client created"); }
      UI.closeModal(); App.refresh(); App.refreshAlerts();
    };
  }
  function del(id) {
    if (confirm("Delete this client and all linked records will remain but be orphaned. Continue?")) {
      Store.remove("clients", id); UI.toast("Client deleted"); App.refresh();
    }
  }

  // ---------- 360 Detail view ----------
  function detail(id) {
    const c = Store.find("clients", id);
    if (!c) return `<div class="empty">Client not found.</div>`;
    activeTab = "overview";
    const health = Store.where("healthScores", h => h.client === id)[0];
    const back = `<button class="btn btn-ghost btn-sm" onclick="App.go('clients')">← Back to Clients</button>`;
    const ring = health ? healthRing(health) : "";

    return `${back}
      <div class="detail-head" style="margin-top:14px">
        <div>
          <h2>${UI.esc(c.name)}</h2>
          <div class="detail-meta">${UI.esc(c.id)} · ${UI.esc(c.industry)} · ${UI.esc(c.segment)} · ${UI.badge(c.status)}</div>
        </div>
        <div style="display:flex;gap:14px;align-items:center">
          ${ring}
          ${UI.actionBtn("Edit Client", `Clients.edit('${id}')`, MOD, "edit")}
        </div>
      </div>
      <div class="tabs" id="cli-tabs">
        ${tabBtn("overview", "Overview", id)}
        ${tabBtn("contacts", "Contacts", id)}
        ${tabBtn("documents", "Documents", id)}
        ${tabBtn("projects", "Projects", id)}
        ${tabBtn("support", "Support", id)}
        ${tabBtn("success", "Success & Renewal", id)}
      </div>
      <div id="cli-tab-body">${tabBody("overview", id)}</div>`;
  }

  function tabBtn(key, label, id) {
    return `<button class="tab${activeTab === key ? " active" : ""}" onclick="Clients.tab('${key}','${id}')">${label}</button>`;
  }
  function tab(key, id) {
    activeTab = key;
    document.querySelectorAll("#cli-tabs .tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll("#cli-tabs .tab").forEach(b => { if (b.textContent.toLowerCase().startsWith(key.slice(0, 4))) {} });
    // simplest: re-render tabs + body
    document.getElementById("cli-tabs").innerHTML =
      tabBtn("overview", "Overview", id) + tabBtn("contacts", "Contacts", id) +
      tabBtn("documents", "Documents", id) + tabBtn("projects", "Projects", id) +
      tabBtn("support", "Support", id) + tabBtn("success", "Success & Renewal", id);
    document.getElementById("cli-tab-body").innerHTML = tabBody(key, id);
  }

  function kv(k, v) { return `<div class="kv"><span class="k">${k}</span><span class="v">${v || "—"}</span></div>`; }

  function tabBody(key, id) {
    const c = Store.find("clients", id);
    if (key === "overview") {
      return `<div class="panel"><div class="panel-head"><h3>Client Profile</h3></div><div class="panel-body">
        <div class="kv-grid">
          ${kv("Company Reg No.", UI.esc(c.reg))}
          ${kv("Tax Number", UI.esc(c.tax))}
          ${kv("Website", c.website ? `<a href="https://${UI.esc(c.website)}" target="_blank">${UI.esc(c.website)}</a>` : "—")}
          ${kv("Plan", UI.esc(c.package))}
          ${kv("Employees", c.employees != null ? UI.esc(c.employees) : "—")}
          ${kv("Services Purchased", UI.esc(c.services))}
          ${kv("Implementation Fee (once-off)", c.implementationFee != null ? Store.money(c.implementationFee) : "—")}
          ${kv("Monthly Subscription", Store.money(c.monthlyFee))}
          ${kv("Annual Recurring Revenue", Store.money(c.acv))}
          ${kv("Contract Term", c.contractMonths ? c.contractMonths + " months" : "—")}
          ${kv("Total Contract Value", c.contractValue != null ? Store.money(c.contractValue) : "—")}
          ${kv("Contract Start", UI.fmtDate(c.start))}
          ${kv("Contract End", UI.fmtDate(c.end))}
          ${kv("Physical Address", UI.esc(c.physical))}
          ${kv("Billing Address", UI.esc(c.billing))}
        </div></div></div>`;
    }
    if (key === "contacts") return Contacts.embedForClient(id);
    if (key === "documents") return Documents.embedForClient(id);
    if (key === "projects") return Projects.embedForClient(id);
    if (key === "support") return Support.embedForClient(id);
    if (key === "success") return Success.embedForClient(id);
    return "";
  }

  function healthRing(h) {
    const color = h.overall >= 75 ? "#17a673" : h.overall >= 60 ? "#e0930f" : "#e0483b";
    return `<div style="text-align:center">
      <div class="health-ring" style="background:${color}">${h.overall}</div>
      <div style="font-size:11px;margin-top:4px;color:#5a6a85">${h.status}</div>
    </div>`;
  }

  function openRow(id) { App.open("clients", id); }

  window.Clients = { add, edit, del, tab, openRow };
  App.register(MOD, { render, afterRender, detail, subtitle: "Central client register and 360° client view" });
})();
