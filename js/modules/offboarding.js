/* ============================================================
   Module: Offboarding Management
   ============================================================ */
(function () {
  const MOD = "offboarding";
  const STATUSES = ["Requested", "In Progress", "Completed"];

  function render() {
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const rows = Store.all("offboardings");
    const summary = `<div class="panel"><div class="panel-body stat-inline">
      <div class="si"><div class="n">${rows.filter(r => r.status === "Requested").length}</div><div class="l">Requested</div></div>
      <div class="si"><div class="n" style="color:#e0930f">${rows.filter(r => r.status === "In Progress").length}</div><div class="l">In Progress</div></div>
      <div class="si"><div class="n" style="color:#17a673">${rows.filter(r => r.status === "Completed").length}</div><div class="l">Completed</div></div>
    </div></div>`;

    const toolbar = `<div class="toolbar"><div class="spacer"></div>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Offboarding.add()">+ New Offboarding</button>` : ""}</div>`;

    const cols = [
      { key: "id", label: "ID" },
      { key: "client", label: "Client", render: r => Store.clientName(r.client) },
      { key: "terminationDate", label: "Termination Date", render: r => UI.fmtDate(r.terminationDate) },
      { key: "reason", label: "Exit Reason" },
      { key: "checklist", label: "Exit Checklist", render: r => checklist(r) },
      { key: "status", label: "Status", render: r => UI.badge(r.status) },
      { key: "owner", label: "Owner" }
    ];
    const actions = (r) => UI.actionBtn("Edit", `Offboarding.edit('${r.id}')`, MOD, "edit") + UI.actionBtn("Delete", `Offboarding.del('${r.id}')`, MOD, "delete", true);

    return summary + toolbar + UI.table(cols, rows, { actions });
  }

  function checklist(r) {
    const item = (ok, label) => `<span class="badge ${ok ? "b-green" : "b-gray"}" style="margin:1px">${ok ? "✓" : "○"} ${label}</span>`;
    return `<div class="pill-row">${item(r.dataExport, "Data Export")}${item(r.dataDeletion, "Data Deletion")}${item(r.accessRemoval, "Access Removal")}</div>`;
  }

  function fields(rec, clientId) {
    rec = rec || {};
    const clients = Store.all("clients");
    return [
      { name: "client", label: "Client", type: "select", options: clients.map(c => c.id), value: clientId || rec.client, required: true, hint: "Client ID" },
      { name: "terminationDate", label: "Termination Date", type: "date", value: rec.terminationDate },
      { name: "status", label: "Status", type: "select", options: STATUSES, value: rec.status || "Requested" },
      { name: "owner", label: "Owner", value: rec.owner },
      { name: "reason", label: "Exit Reason", type: "textarea", value: rec.reason, full: true },
      { name: "dataExport", label: "Data Export", type: "checkbox", checkLabel: "Data export completed", value: rec.dataExport },
      { name: "dataDeletion", label: "Data Deletion", type: "checkbox", checkLabel: "Data deletion completed", value: rec.dataDeletion },
      { name: "accessRemoval", label: "Access Removal", type: "checkbox", checkLabel: "All access removed", value: rec.accessRemoval }
    ];
  }

  function add(clientId) { UI.openModal("New Offboarding", UI.form(fields(null, clientId), "off-form"), true); bind(); }
  function edit(id) { UI.openModal("Edit Offboarding", UI.form(fields(Store.find("offboardings", id)), "off-form"), true); bind(id); }
  function bind(id) {
    document.getElementById("off-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("off-form");
      if (id) { Store.update("offboardings", id, d); UI.toast("Offboarding updated"); }
      else { d.id = Store.nextId("OFF"); Store.insert("offboardings", d); UI.toast("Offboarding created"); }
      // when completed, mark client offboarded
      if (d.status === "Completed") {
        const cl = Store.find("clients", d.client);
        if (cl) Store.update("clients", cl.id, { status: "Offboarded", monthlyFee: 0, acv: 0 });
      }
      UI.closeModal(); App.refresh(); App.refreshAlerts();
    };
  }
  function del(id) { if (confirm("Delete this offboarding record?")) { Store.remove("offboardings", id); App.refresh(); } }

  window.Offboarding = { add, edit, del };
  App.register(MOD, { render, subtitle: "Manage client exit, data handling and access removal" });
})();
