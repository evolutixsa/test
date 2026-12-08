/* ============================================================
   Module: Opportunity Management
   ============================================================ */
(function () {
  const MOD = "opportunities";
  const STAGES = ["Discovery", "Qualification", "Proposal", "Negotiation", "Closed Won", "Closed Lost"];
  const PACKAGES = ["EVOLUTIX Essential", "EVOLUTIX Growth", "EVOLUTIX Professional", "EVOLUTIX Enterprise"];
  const SERVICES = ["HCM SaaS Subscription", "HCM SaaS + Implementation", "Implementation", "Advisory / Consulting", "Add-On Modules"];
  let filter = { q: "", stage: "" };

  function weighted(o) { return Math.round((o.value || 0) * (o.prob || 0) / 100); }

  function fields(rec) {
    rec = rec || {};
    return [
      { name: "client", label: "Client / Prospect Name", value: rec.client, required: true },
      { name: "service", label: "Service", type: "select", options: SERVICES, value: rec.service },
      { name: "package", label: "Package", type: "select", options: PACKAGES, value: rec.package },
      { name: "value", label: "Opportunity Value (R)", type: "number", value: rec.value, required: true },
      { name: "prob", label: "Probability %", type: "number", value: rec.prob, hint: "0 - 100" },
      { name: "close", label: "Expected Close Date", type: "date", value: rec.close },
      { name: "stage", label: "Stage", type: "select", options: STAGES, value: rec.stage || "Discovery" },
      { name: "owner", label: "Assigned Owner", value: rec.owner }
    ];
  }

  function list() {
    let rows = Store.all("opportunities");
    if (filter.q) { const q = filter.q.toLowerCase(); rows = rows.filter(r => r.client.toLowerCase().includes(q)); }
    if (filter.stage) rows = rows.filter(r => r.stage === filter.stage);
    return rows;
  }

  function render() {
    const rows = list();
    const totalValue = rows.reduce((a, o) => a + (o.value || 0), 0);
    const totalWeighted = rows.reduce((a, o) => a + weighted(o), 0);
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");

    const summary = `<div class="panel"><div class="panel-body stat-inline">
      <div class="si"><div class="n">${Store.money(totalValue)}</div><div class="l">Total Pipeline Value</div></div>
      <div class="si"><div class="n">${Store.money(totalWeighted)}</div><div class="l">Weighted Revenue</div></div>
      <div class="si"><div class="n">${rows.filter(o => o.stage === "Closed Won").length}</div><div class="l">Closed Won</div></div>
    </div></div>`;

    const toolbar = `<div class="toolbar">
      <input type="search" id="opp-q" placeholder="Search client…" value="${UI.esc(filter.q)}"/>
      <select id="opp-stage"><option value="">All stages</option>${STAGES.map(s => `<option${filter.stage === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <div class="spacer"></div>
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Opps.add()">+ New Opportunity</button>` : ""}
    </div>`;

    const cols = [
      { key: "id", label: "Opp ID" },
      { key: "client", label: "Client" },
      { key: "service", label: "Service" },
      { key: "package", label: "Package", render: r => UI.badge(r.package) },
      { key: "value", label: "Value", render: r => Store.money(r.value) },
      { key: "prob", label: "Prob %", render: r => (r.prob || 0) + "%" },
      { key: "w", label: "Weighted", render: r => `<strong>${Store.money(weighted(r))}</strong>` },
      { key: "close", label: "Close", render: r => UI.fmtDate(r.close) },
      { key: "stage", label: "Stage", render: r => UI.badge(r.stage) },
      { key: "owner", label: "Owner" }
    ];
    const actions = (r) =>
      UI.actionBtn("Edit", `Opps.edit('${r.id}')`, MOD, "edit") +
      (r.stage === "Closed Won" ? UI.actionBtn("→ Client", `Opps.toClient('${r.id}')`, "clients", "create") : "") +
      UI.actionBtn("Delete", `Opps.del('${r.id}')`, MOD, "delete", true);

    return summary + toolbar + UI.table(cols, rows, { actions });
  }

  function afterRender() {
    const q = document.getElementById("opp-q");
    if (q) q.oninput = (e) => { filter.q = e.target.value; App.refresh(); document.getElementById("opp-q").focus(); };
    const s = document.getElementById("opp-stage");
    if (s) s.onchange = (e) => { filter.stage = e.target.value; App.refresh(); };
  }

  function add() { UI.openModal("New Opportunity", UI.form(fields(), "opp-form")); bind(); }
  function edit(id) { UI.openModal("Edit Opportunity", UI.form(fields(Store.find("opportunities", id)), "opp-form")); bind(id); }
  function bind(id) {
    document.getElementById("opp-form").onsubmit = (e) => {
      e.preventDefault();
      const data = UI.readForm("opp-form");
      if (id) { Store.update("opportunities", id, data); UI.toast("Opportunity updated"); }
      else { data.id = Store.nextId("OPP"); Store.insert("opportunities", data); UI.toast("Opportunity created"); }
      UI.closeModal(); App.refresh();
    };
  }
  function del(id) { if (confirm("Delete this opportunity?")) { Store.remove("opportunities", id); App.refresh(); } }

  function toClient(id) {
    const o = Store.find("opportunities", id);
    if (!o) return;
    const client = {
      id: Store.nextId("CLI"),
      name: o.client, industry: "Other", segment: "Mid-Market", status: "Implementing",
      reg: "", tax: "", website: "", physical: "", billing: "",
      package: o.package, monthlyFee: Math.round((o.value || 0) / 12),
      start: new Date().toISOString().slice(0, 10),
      end: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10)
    };
    client.acv = client.monthlyFee * 12;
    Store.insert("clients", client);
    UI.toast(`Client ${client.id} created from opportunity`);
    App.go("clients");
  }

  window.Opps = { add, edit, del, toClient };
  App.register(MOD, { render, afterRender, subtitle: "Manage the sales pipeline and weighted revenue forecast" });
})();
