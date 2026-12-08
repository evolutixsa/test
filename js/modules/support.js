/* ============================================================
   Module: Support Management (Helpdesk with SLA tracking)
   ============================================================ */
(function () {
  const MOD = "support";
  const CATEGORIES = ["Incident", "Problem", "Enhancement", "Service Request", "Question"];
  const PRIORITIES = ["Critical", "High", "Medium", "Low"];
  const STATUSES = ["Open", "In Progress", "Resolved", "Closed"];
  // Evolutix SLA (response/resolution target hours by priority)
  const SLA = { Critical: 4, High: 8, Medium: 24, Low: 48 };
  let filter = { q: "", priority: "", status: "" };

  function slaState(t) {
    if (t.status === "Resolved" || t.status === "Closed") return { label: "Met", cls: "b-green" };
    const hrsOpen = Math.floor((Date.now() - new Date(t.logged)) / 3600000);
    const target = t.slaHours || SLA[t.priority] || 24;
    if (hrsOpen > target) return { label: "Breached", cls: "b-red" };
    if (hrsOpen > target * 0.75) return { label: "At Risk", cls: "b-amber" };
    return { label: "On Track", cls: "b-green" };
  }

  function fields(rec, clientId) {
    rec = rec || {};
    const clients = Store.all("clients");
    return [
      { name: "client", label: "Client", type: "select", options: clients.map(c => c.id), value: clientId || rec.client, required: true, hint: "Client ID" },
      { name: "contact", label: "Contact", value: rec.contact },
      { name: "category", label: "Category", type: "select", options: CATEGORIES, value: rec.category },
      { name: "priority", label: "Priority", type: "select", options: PRIORITIES, value: rec.priority || "Medium" },
      { name: "status", label: "Status", type: "select", options: STATUSES, value: rec.status || "Open" },
      { name: "assignedTo", label: "Assigned To", value: rec.assignedTo },
      { name: "description", label: "Description", type: "textarea", value: rec.description, full: true, required: true }
    ];
  }

  function render() {
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    let rows = Store.all("tickets");
    if (filter.q) { const q = filter.q.toLowerCase(); rows = rows.filter(r => (r.description + Store.clientName(r.client)).toLowerCase().includes(q)); }
    if (filter.priority) rows = rows.filter(r => r.priority === filter.priority);
    if (filter.status) rows = rows.filter(r => r.status === filter.status);

    const open = Store.where("tickets", t => t.status !== "Resolved" && t.status !== "Closed");
    const breached = Store.where("tickets", t => slaState(t).label === "Breached").length;
    const met = Store.all("tickets").filter(t => slaState(t).label === "Met").length;
    const total = Store.all("tickets").length || 1;
    const compliance = Math.round(((total - breached) / total) * 100);

    const summary = `<div class="panel"><div class="panel-body stat-inline">
      <div class="si"><div class="n">${open.length}</div><div class="l">Open Tickets</div></div>
      <div class="si"><div class="n" style="color:#e0483b">${breached}</div><div class="l">SLA Breaches</div></div>
      <div class="si"><div class="n" style="color:#17a673">${compliance}%</div><div class="l">SLA Compliance</div></div>
      <div class="si"><div class="n">${met}</div><div class="l">Resolved</div></div>
    </div></div>`;

    const toolbar = `<div class="toolbar">
      <input type="search" id="tk-q" placeholder="Search tickets…" value="${UI.esc(filter.q)}"/>
      <select id="tk-priority"><option value="">All priorities</option>${PRIORITIES.map(p => `<option${filter.priority === p ? " selected" : ""}>${p}</option>`).join("")}</select>
      <select id="tk-status"><option value="">All statuses</option>${STATUSES.map(s => `<option${filter.status === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <div class="spacer"></div>
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Support.add()">+ New Ticket</button>` : ""}
    </div>`;

    return summary + toolbar + UI.table(ticketCols(), rows, { actions: rowActions });
  }

  function ticketCols(hideClient) {
    const cols = [
      { key: "id", label: "Ticket #" },
      { key: "category", label: "Category" },
      { key: "priority", label: "Priority", render: r => UI.badge(r.priority) },
      { key: "description", label: "Description", render: r => `<span title="${UI.esc(r.description)}">${UI.esc((r.description || "").slice(0, 42))}${(r.description || "").length > 42 ? "…" : ""}</span>` },
      { key: "logged", label: "Logged", render: r => UI.fmtDate(r.logged) },
      { key: "assignedTo", label: "Assigned To" },
      { key: "sla", label: "SLA", render: r => { const s = slaState(r); return `<span class="badge ${s.cls}">${s.label}</span>`; } },
      { key: "status", label: "Status", render: r => UI.badge(r.status) }
    ];
    if (!hideClient) cols.splice(1, 0, { key: "client", label: "Client", render: r => Store.clientName(r.client) });
    return cols;
  }
  function rowActions(r) {
    return UI.actionBtn("Edit", `Support.edit('${r.id}')`, MOD, "edit") +
      (r.status !== "Resolved" ? UI.actionBtn("Resolve", `Support.resolve('${r.id}')`, MOD, "edit") : "") +
      UI.actionBtn("Delete", `Support.del('${r.id}')`, MOD, "delete", true);
  }

  function afterRender() {
    const q = document.getElementById("tk-q");
    if (q) q.oninput = (e) => { filter.q = e.target.value; App.refresh(); document.getElementById("tk-q").focus(); };
    const p = document.getElementById("tk-priority");
    if (p) p.onchange = (e) => { filter.priority = e.target.value; App.refresh(); };
    const s = document.getElementById("tk-status");
    if (s) s.onchange = (e) => { filter.status = e.target.value; App.refresh(); };
  }

  function add(clientId) { UI.openModal("New Support Ticket", UI.form(fields(null, clientId), "tk-form"), true); bind(null, clientId); }
  function edit(id) { UI.openModal("Edit Ticket", UI.form(fields(Store.find("tickets", id)), "tk-form"), true); bind(id); }
  function bind(id, clientId) {
    document.getElementById("tk-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("tk-form");
      d.slaHours = SLA[d.priority] || 24;
      if (id) { Store.update("tickets", id, d); UI.toast("Ticket updated"); }
      else { d.id = Store.nextId("TIC"); d.logged = new Date().toISOString().slice(0, 10); Store.insert("tickets", d); UI.toast("Ticket logged"); }
      UI.closeModal();
      if (document.getElementById("cli-tab-body")) Clients.tab("support", d.client || clientId); else App.refresh();
      App.refreshAlerts();
    };
  }
  function resolve(id) { Store.update("tickets", id, { status: "Resolved" }); UI.toast("Ticket resolved"); if (document.getElementById("cli-tab-body")) { const t = Store.find("tickets", id); Clients.tab("support", t.client); } else App.refresh(); App.refreshAlerts(); }
  function del(id) { if (confirm("Delete this ticket?")) { Store.remove("tickets", id); App.refresh(); } }

  function embedForClient(clientId) {
    const rows = Store.where("tickets", t => t.client === clientId);
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const head = `<div class="panel-head"><h3>Support Tickets (${rows.length})</h3>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Support.add('${clientId}')">+ New Ticket</button>` : ""}</div>`;
    return `<div class="panel">${head}</div>${UI.table(ticketCols(true), rows, { actions: rowActions })}`;
  }

  window.Support = { add, edit, resolve, del, embedForClient };
  App.register(MOD, { render, afterRender, subtitle: "Helpdesk with Evolutix SLA compliance tracking" });
})();
