/* ============================================================
   Module: Contact Management (multiple contacts per client)
   ============================================================ */
(function () {
  const MOD = "contacts";
  const DEPTS = ["Executive", "Finance", "Human Resources", "Operations", "Technology", "Administration", "Procurement", "Other"];
  let filter = { q: "", client: "" };

  function fields(rec, clientId) {
    rec = rec || {};
    const clientOptions = Store.all("clients").map(c => c.name);
    const clientIds = Store.all("clients");
    return [
      { name: "client", label: "Client", type: "select",
        options: clientIds.map(c => c.id),
        value: clientId || rec.client, required: true,
        hint: "Contact belongs to this client" },
      { name: "name", label: "Contact Name", value: rec.name, required: true },
      { name: "position", label: "Position", value: rec.position },
      { name: "email", label: "Email", type: "email", value: rec.email },
      { name: "cell", label: "Cell Number", value: rec.cell },
      { name: "dept", label: "Department", type: "select", options: DEPTS, value: rec.dept },
      { name: "sponsor", label: "Sponsor", type: "checkbox", checkLabel: "Executive Sponsor", value: rec.sponsor },
      { name: "decisionMaker", label: "Decision Maker", type: "checkbox", checkLabel: "Decision Maker", value: rec.decisionMaker },
      { name: "hr", label: "HR Administrator", type: "checkbox", checkLabel: "HR Administrator", value: rec.hr },
      { name: "finance", label: "Finance Contact", type: "checkbox", checkLabel: "Finance Contact", value: rec.finance },
      { name: "billing", label: "Billing Contact", type: "checkbox", checkLabel: "Billing Contact", value: rec.billing }
    ];
  }

  function tagsFor(r) {
    const t = [];
    if (r.sponsor) t.push(`<span class="badge b-purple">Sponsor</span>`);
    if (r.decisionMaker) t.push(`<span class="badge b-blue">Decision Maker</span>`);
    if (r.hr) t.push(`<span class="badge b-amber">HR</span>`);
    if (r.finance) t.push(`<span class="badge b-green">Finance</span>`);
    if (r.billing) t.push(`<span class="badge b-gray">Billing</span>`);
    return `<div class="pill-row">${t.join("")}</div>`;
  }

  function render() {
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const clients = Store.all("clients");
    const toolbar = `<div class="toolbar">
      <input type="search" id="con-q" placeholder="Search contacts…" value="${UI.esc(filter.q)}"/>
      <select id="con-client"><option value="">All clients</option>${clients.map(c => `<option value="${c.id}"${filter.client === c.id ? " selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select>
      <div class="spacer"></div>
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Contacts.add()">+ New Contact</button>` : ""}
    </div>`;

    let rows = Store.all("contacts");
    if (filter.q) { const q = filter.q.toLowerCase(); rows = rows.filter(r => (r.name + r.email + (r.position || "")).toLowerCase().includes(q)); }
    if (filter.client) rows = rows.filter(r => r.client === filter.client);

    const cols = baseCols();
    const actions = (r) =>
      UI.actionBtn("Edit", `Contacts.edit('${r.id}')`, MOD, "edit") +
      UI.actionBtn("Delete", `Contacts.del('${r.id}')`, MOD, "delete", true);
    return toolbar + UI.table(cols, rows, { actions });
  }

  function baseCols(hideClient) {
    const cols = [
      { key: "name", label: "Name" },
      { key: "position", label: "Position" },
      { key: "email", label: "Email" },
      { key: "cell", label: "Cell" },
      { key: "dept", label: "Department" },
      { key: "roles", label: "Roles", render: r => tagsFor(r) }
    ];
    if (!hideClient) cols.splice(1, 0, { key: "client", label: "Client", render: r => Store.clientName(r.client) });
    return cols;
  }

  function afterRender() {
    const q = document.getElementById("con-q");
    if (q) q.oninput = (e) => { filter.q = e.target.value; App.refresh(); document.getElementById("con-q").focus(); };
    const c = document.getElementById("con-client");
    if (c) c.onchange = (e) => { filter.client = e.target.value; App.refresh(); };
  }

  function add(clientId) { UI.openModal("New Contact", UI.form(fields(null, clientId), "con-form"), true); bind(null, clientId); }
  function edit(id) { UI.openModal("Edit Contact", UI.form(fields(Store.find("contacts", id)), "con-form"), true); bind(id); }
  function bind(id, clientId) {
    document.getElementById("con-form").onsubmit = (e) => {
      e.preventDefault();
      const data = UI.readForm("con-form");
      if (id) { Store.update("contacts", id, data); UI.toast("Contact updated"); }
      else { data.id = Store.nextId("CON"); Store.insert("contacts", data); UI.toast("Contact added"); }
      UI.closeModal();
      if (clientId || (id && Store.find("contacts", id))) { Clients.tab("contacts", data.client || clientId); }
      else App.refresh();
    };
  }
  function del(id) {
    const rec = Store.find("contacts", id); const cli = rec ? rec.client : null;
    if (confirm("Delete this contact?")) {
      Store.remove("contacts", id); UI.toast("Contact deleted");
      if (document.getElementById("cli-tab-body")) Clients.tab("contacts", cli); else App.refresh();
    }
  }

  // embed for client detail
  function embedForClient(clientId) {
    const rows = Store.where("contacts", c => c.client === clientId);
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const head = `<div class="panel-head"><h3>Contacts (${rows.length})</h3>
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Contacts.add('${clientId}')">+ Add Contact</button>` : ""}</div>`;
    const actions = (r) =>
      UI.actionBtn("Edit", `Contacts.edit('${r.id}')`, MOD, "edit") +
      UI.actionBtn("Delete", `Contacts.del('${r.id}')`, MOD, "delete", true);
    const tbl = UI.table(baseCols(true), rows, { actions });
    return `<div class="panel">${head}</div>${tbl}`;
  }

  window.Contacts = { add, edit, del, embedForClient };
  App.register(MOD, { render, afterRender, subtitle: "Manage stakeholder contacts across all clients" });
})();
