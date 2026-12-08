/* ============================================================
   Module: Renewal Management
   Auto-identifies contracts expiring at 90/60/30 days,
   generates renewal tasks/reviews and a forecast dashboard.
   ============================================================ */
(function () {
  const MOD = "renewals";
  const STATUSES = ["Not Started", "In Progress", "Approved", "Renewed", "Lost"];

  // clients expiring within window who don't yet have a renewal record -> auto surface
  function upcoming() {
    return Store.activeClients().map(c => {
      const d = Store.daysUntil(c.end);
      return { client: c, days: d };
    }).filter(x => x.days !== null && x.days >= 0 && x.days <= 90)
      .sort((a, b) => a.days - b.days);
  }

  function render() {
    const canEdit = RBAC.can(App.currentRole(), MOD, "edit");
    const up = upcoming();
    const renewals = Store.all("renewals");

    // forecast: weighted renewal value grouped by 30/60/90
    const buckets = { "≤30 days": 0, "31-60 days": 0, "61-90 days": 0 };
    up.forEach(x => {
      const r = renewals.find(rr => rr.client === x.client.id);
      const prob = r ? r.probability : 60;
      const weighted = Math.round(x.client.acv * prob / 100);
      if (x.days <= 30) buckets["≤30 days"] += weighted;
      else if (x.days <= 60) buckets["31-60 days"] += weighted;
      else buckets["61-90 days"] += weighted;
    });
    const forecast = Object.keys(buckets).map(k => ({ label: k, value: buckets[k] }));
    const totalWeighted = forecast.reduce((a, b) => a + b.value, 0);

    const summary = `<div class="grid-2">
      <div class="panel"><div class="panel-head"><h3>Renewal Forecast (Weighted, next 90 days)</h3>
        <span class="sub">Total ${Store.money(totalWeighted)}</span></div>
        <div class="panel-body">${Charts.bars(forecast, { money: true, color: "#e0930f" })}</div></div>
      <div class="panel"><div class="panel-head"><h3>Expiry Windows</h3></div><div class="panel-body">
        ${tierRow("≤ 30 Days", up.filter(x => x.days <= 30), "#e0483b")}
        ${tierRow("31 - 60 Days", up.filter(x => x.days > 30 && x.days <= 60), "#e0930f")}
        ${tierRow("61 - 90 Days", up.filter(x => x.days > 60 && x.days <= 90), "#2f6df6")}
      </div></div>
    </div>`;

    // Contracts requiring attention table (auto-generated renewal tasks)
    const taskCols = [
      { key: "client", label: "Client", render: x => Store.clientName(x.client.id) },
      { key: "end", label: "Contract End", render: x => UI.fmtDate(x.client.end) },
      { key: "days", label: "Days Left", render: x => `<span class="badge ${x.days <= 30 ? "b-red" : x.days <= 60 ? "b-amber" : "b-blue"}">${x.days} days</span>` },
      { key: "acv", label: "ACV", render: x => Store.money(x.client.acv) },
      { key: "task", label: "Renewal Task", render: x => renewalRecordStatus(x.client.id) }
    ];
    const taskActions = (x) => {
      const existing = Store.where("renewals", r => r.client === x.client.id)[0];
      return existing
        ? UI.actionBtn("Manage", `Renewals.edit('${existing.id}')`, MOD, "edit")
        : UI.actionBtn("Start Renewal", `Renewals.start('${x.client.id}')`, MOD, "create");
    };
    const taskPanel = `<div class="panel"><div class="panel-head"><h3>Auto-Generated Renewal Tasks</h3>
      <span class="sub">${up.length} contracts in renewal window</span></div></div>` +
      (up.length ? UI.table(taskCols, up, { actions: taskActions }) : `<div class="panel"><div class="empty">No contracts expiring within 90 days.</div></div>`);

    // full renewal register
    const regCols = [
      { key: "client", label: "Client", render: r => Store.clientName(r.client) },
      { key: "end", label: "Renewal Date", render: r => UI.fmtDate(r.end) },
      { key: "value", label: "Value", render: r => Store.money(r.value) },
      { key: "probability", label: "Probability", render: r => (r.probability || 0) + "%" },
      { key: "weighted", label: "Weighted", render: r => `<strong>${Store.money(Math.round((r.value || 0) * (r.probability || 0) / 100))}</strong>` },
      { key: "upsell", label: "Upsell / Cross-sell" },
      { key: "status", label: "Status", render: r => UI.badge(r.status) },
      { key: "owner", label: "Owner" }
    ];
    const regActions = (r) => UI.actionBtn("Edit", `Renewals.edit('${r.id}')`, MOD, "edit") + UI.actionBtn("Delete", `Renewals.del('${r.id}')`, MOD, "delete", true);
    const regPanel = `<div class="panel"><div class="panel-head"><h3>Renewal Register</h3>
      ${canEdit ? `<button class="btn btn-primary btn-sm" onclick="Renewals.add()">+ New Renewal</button>` : ""}</div></div>` +
      UI.table(regCols, Store.all("renewals"), { actions: regActions });

    return summary + taskPanel + regPanel;
  }

  function tierRow(label, items, color) {
    return `<div class="hbar-row"><div class="hbar-lbl">${label}</div>
      <div class="hbar-track"><div class="hbar-fill" style="width:${Math.min(100, items.length * 25 + 8)}%;background:${color}">${items.length} client(s)</div></div></div>`;
  }
  function renewalRecordStatus(clientId) {
    const r = Store.where("renewals", rr => rr.client === clientId)[0];
    return r ? UI.badge(r.status) : `<span class="badge b-gray">Not Started</span>`;
  }

  function fields(rec, clientId) {
    rec = rec || {};
    const clients = Store.all("clients");
    return [
      { name: "client", label: "Client", type: "select", options: clients.map(c => c.id), value: clientId || rec.client, required: true, hint: "Client ID" },
      { name: "end", label: "Renewal Date", type: "date", value: rec.end },
      { name: "value", label: "Renewal Value (R)", type: "number", value: rec.value },
      { name: "probability", label: "Renewal Probability %", type: "number", value: rec.probability !== undefined ? rec.probability : 60 },
      { name: "status", label: "Status", type: "select", options: STATUSES, value: rec.status || "Not Started" },
      { name: "owner", label: "Owner", value: rec.owner },
      { name: "upsell", label: "Upsell Opportunities", value: rec.upsell, full: true },
      { name: "additionalModules", label: "Additional Modules", value: rec.additionalModules },
      { name: "additionalServices", label: "Additional Services", value: rec.additionalServices }
    ];
  }

  function add() { UI.openModal("New Renewal", UI.form(fields(), "rn-form"), true); bind(); }
  function edit(id) { UI.openModal("Manage Renewal", UI.form(fields(Store.find("renewals", id)), "rn-form"), true); bind(id); }
  function start(clientId) {
    const c = Store.find("clients", clientId);
    const rec = fields({ end: c.end, value: c.acv, owner: "Nomsa Dube", status: "In Progress" }, clientId);
    UI.openModal("Start Renewal — " + c.name, UI.form(rec, "rn-form"), true);
    bind();
  }
  function bind(id) {
    document.getElementById("rn-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("rn-form");
      if (id) { Store.update("renewals", id, d); UI.toast("Renewal updated"); }
      else { d.id = Store.nextId("REN"); Store.insert("renewals", d); UI.toast("Renewal task created"); }
      // reflect status on client
      if (d.status === "In Progress" || d.status === "Approved") {
        const cl = Store.find("clients", d.client);
        if (cl && cl.status === "Active") Store.update("clients", cl.id, { status: "Renewal Pending" });
      }
      UI.closeModal(); App.refresh(); App.refreshAlerts();
    };
  }
  function del(id) { if (confirm("Delete this renewal?")) { Store.remove("renewals", id); App.refresh(); } }

  window.Renewals = { add, edit, start, del };
  App.register(MOD, { render, subtitle: "Contract renewals, upsell tracking and forecast" });
})();
