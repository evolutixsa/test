/* ============================================================
   Module: Implementation Project Management
   Includes embedded Requirements Register and Change Control.
   ============================================================ */
(function () {
  const MOD = "projects";
  const STAGES = ["Discovery", "Design", "Configuration", "Migration", "UAT", "Training", "Go-Live", "Hypercare", "Closed"];
  const PACKAGES = ["EVOLUTIX Essential", "EVOLUTIX Growth", "EVOLUTIX Professional", "EVOLUTIX Enterprise"];
  const REQ_TYPES = ["Business", "Functional", "Non-Functional", "Reports", "Integration"];
  const REQ_STATUS = ["Proposed", "Approved", "In Progress", "Ready for Testing", "Tested", "Closed"];
  const CR_STATUS = ["Proposed", "Under Review", "Approved", "Rejected", "Implemented", "Closed"];
  let filter = { q: "", status: "" };
  let detailTab = "overview";

  function fields(rec) {
    rec = rec || {};
    const clients = Store.all("clients");
    return [
      { name: "client", label: "Client", type: "select", options: clients.map(c => c.id), value: rec.client, required: true, hint: "Client ID" },
      { name: "package", label: "Package", type: "select", options: PACKAGES, value: rec.package },
      { name: "lead", label: "Project Lead", value: rec.lead },
      { name: "ba", label: "Business Analyst", value: rec.ba },
      { name: "start", label: "Start Date", type: "date", value: rec.start },
      { name: "goLive", label: "Target Go-Live", type: "date", value: rec.goLive },
      { name: "status", label: "Status", type: "select", options: STAGES, value: rec.status || "Discovery" },
      { name: "progress", label: "Progress %", type: "number", value: rec.progress || 0 }
    ];
  }

  function render() {
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    let rows = Store.all("projects");
    if (filter.q) { const q = filter.q.toLowerCase(); rows = rows.filter(r => Store.clientName(r.client).toLowerCase().includes(q)); }
    if (filter.status) rows = rows.filter(r => r.status === filter.status);

    const toolbar = `<div class="toolbar">
      <input type="search" id="prj-q" placeholder="Search by client…" value="${UI.esc(filter.q)}"/>
      <select id="prj-status"><option value="">All stages</option>${STAGES.map(s => `<option${filter.status === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <div class="spacer"></div>
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Projects.add()">+ New Project</button>` : ""}
    </div>`;

    const cols = projCols();
    const actions = (r) =>
      UI.actionBtn("Open", `App.open('projects','${r.id}')`, MOD, "view") +
      UI.actionBtn("Edit", `Projects.edit('${r.id}')`, MOD, "edit") +
      UI.actionBtn("Delete", `Projects.del('${r.id}')`, MOD, "delete", true);

    return toolbar + UI.table(cols, rows, { rowClick: "Projects.openRow", actions });
  }

  function projCols() {
    return [
      { key: "id", label: "Project ID" },
      { key: "client", label: "Client", render: r => Store.clientName(r.client) },
      { key: "package", label: "Package" },
      { key: "lead", label: "Lead" },
      { key: "ba", label: "BA" },
      { key: "goLive", label: "Target Go-Live", render: r => UI.fmtDate(r.goLive) },
      { key: "progress", label: "Progress", render: r => `<div class="progress"><span style="width:${r.progress || 0}%"></span></div><span style="font-size:11px">${r.progress || 0}%</span>` },
      { key: "status", label: "Stage", render: r => UI.badge(r.status) }
    ];
  }

  function afterRender() {
    const q = document.getElementById("prj-q");
    if (q) q.oninput = (e) => { filter.q = e.target.value; App.refresh(); document.getElementById("prj-q").focus(); };
    const s = document.getElementById("prj-status");
    if (s) s.onchange = (e) => { filter.status = e.target.value; App.refresh(); };
  }
  function openRow(id) { App.open("projects", id); }

  function add() { UI.openModal("New Project", UI.form(fields(), "prj-form"), true); bind(); }
  function edit(id) { UI.openModal("Edit Project", UI.form(fields(Store.find("projects", id)), "prj-form"), true); bind(id); }
  function bind(id) {
    document.getElementById("prj-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("prj-form");
      if (id) { Store.update("projects", id, d); UI.toast("Project updated"); }
      else { d.id = Store.nextId("PRJ"); Store.insert("projects", d); UI.toast("Project created"); }
      UI.closeModal(); App.refresh(); App.refreshAlerts();
    };
  }
  function del(id) { if (confirm("Delete this project?")) { Store.remove("projects", id); App.refresh(); } }

  // ---------- Detail ----------
  function detail(id) {
    const p = Store.find("projects", id);
    if (!p) return `<div class="empty">Project not found.</div>`;
    detailTab = "overview";
    return `<button class="btn btn-ghost btn-sm" onclick="App.go('projects')">← Back to Projects</button>
      <div class="detail-head" style="margin-top:14px">
        <div><h2>${UI.esc(Store.clientName(p.client))} Implementation</h2>
          <div class="detail-meta">${UI.esc(p.id)} · ${UI.esc(p.package)} · Lead: ${UI.esc(p.lead || "—")} · ${UI.badge(p.status)}</div></div>
        ${UI.actionBtn("Edit Project", `Projects.edit('${id}')`, MOD, "edit")}
      </div>
      <div class="tabs" id="prj-tabs">${tabButtons(id)}</div>
      <div id="prj-tab-body">${tabBody("overview", id)}</div>`;
  }

  function tabButtons(id) {
    const t = [["overview", "Overview"], ["requirements", "Requirements"], ["changes", "Change Control"], ["raid", "RAID Log"]];
    return t.map(([k, l]) => `<button class="tab${detailTab === k ? " active" : ""}" onclick="Projects.tab('${k}','${id}')">${l}</button>`).join("");
  }
  function tab(key, id) {
    detailTab = key;
    document.getElementById("prj-tabs").innerHTML = tabButtons(id);
    document.getElementById("prj-tab-body").innerHTML = tabBody(key, id);
  }

  function kv(k, v) { return `<div class="kv"><span class="k">${k}</span><span class="v">${v || "—"}</span></div>`; }

  function tabBody(key, id) {
    const p = Store.find("projects", id);
    if (key === "overview") {
      return `<div class="panel"><div class="panel-head"><h3>Project Overview</h3></div><div class="panel-body">
        <div class="kv-grid">
          ${kv("Client", Store.clientName(p.client))}
          ${kv("Package", p.package)}
          ${kv("Project Lead", p.lead)}
          ${kv("Business Analyst", p.ba)}
          ${kv("Start Date", UI.fmtDate(p.start))}
          ${kv("Target Go-Live", UI.fmtDate(p.goLive))}
          ${kv("Current Stage", UI.badge(p.status))}
          ${kv("Progress", `${p.progress || 0}%`)}
        </div>
        <div style="margin-top:18px"><div class="progress" style="height:12px"><span style="width:${p.progress || 0}%"></span></div></div>
      </div></div>
      <div class="panel"><div class="panel-head"><h3>Implementation Stage Flow</h3></div><div class="panel-body">
        <div class="pill-row">${STAGES.map(s => `<span class="badge ${s === p.status ? "b-blue" : "b-gray"}">${s}</span>`).join(" → ")}</div>
      </div></div>`;
    }
    if (key === "requirements") return requirementsView(id);
    if (key === "changes") return changesView(id);
    if (key === "raid") return raidView(id);
    return "";
  }

  // ---------- Requirements ----------
  function requirementsView(projectId) {
    const rows = Store.where("requirements", r => r.project === projectId);
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const cols = [
      { key: "id", label: "Req ID" },
      { key: "title", label: "Requirement" },
      { key: "type", label: "Type", render: r => UI.badge(r.type) },
      { key: "owner", label: "Owner" },
      { key: "status", label: "Status", render: r => UI.badge(r.status) }
    ];
    const actions = (r) => UI.actionBtn("Edit", `Projects.editReq('${r.id}')`, MOD, "edit") + UI.actionBtn("Delete", `Projects.delReq('${r.id}','${projectId}')`, MOD, "delete", true);
    const head = `<div class="panel-head"><h3>Requirements Register (${rows.length})</h3>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Projects.addReq('${projectId}')">+ Requirement</button>` : ""}</div>`;
    return `<div class="panel">${head}</div>${UI.table(cols, rows, { actions })}`;
  }
  function reqFields(rec, projectId) {
    rec = rec || {};
    return [
      { name: "title", label: "Requirement", value: rec.title, required: true, full: true },
      { name: "type", label: "Type", type: "select", options: REQ_TYPES, value: rec.type },
      { name: "status", label: "Status", type: "select", options: REQ_STATUS, value: rec.status || "Proposed" },
      { name: "owner", label: "Owner", value: rec.owner }
    ];
  }
  function addReq(projectId) { UI.openModal("New Requirement", UI.form(reqFields(null, projectId), "req-form")); bindReq(null, projectId); }
  function editReq(id) { const r = Store.find("requirements", id); UI.openModal("Edit Requirement", UI.form(reqFields(r), "req-form")); bindReq(id, r.project); }
  function bindReq(id, projectId) {
    document.getElementById("req-form").onsubmit = (e) => {
      e.preventDefault(); const d = UI.readForm("req-form");
      if (id) Store.update("requirements", id, d);
      else { d.id = Store.nextId("REQ"); d.project = projectId; Store.insert("requirements", d); }
      UI.closeModal(); tab("requirements", projectId); UI.toast("Requirement saved");
    };
  }
  function delReq(id, projectId) { if (confirm("Delete requirement?")) { Store.remove("requirements", id); tab("requirements", projectId); } }

  // ---------- Change Control ----------
  function changesView(projectId) {
    const rows = Store.where("changeRequests", r => r.project === projectId);
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const cols = [
      { key: "number", label: "CR #" },
      { key: "description", label: "Description" },
      { key: "costImpact", label: "Cost Impact", render: r => Store.money(r.costImpact) },
      { key: "timelineImpact", label: "Timeline Impact" },
      { key: "status", label: "Status", render: r => UI.badge(r.status) }
    ];
    const actions = (r) => UI.actionBtn("Edit", `Projects.editCR('${r.id}')`, MOD, "edit") + UI.actionBtn("Delete", `Projects.delCR('${r.id}','${projectId}')`, MOD, "delete", true);
    const head = `<div class="panel-head"><h3>Change Request Register (${rows.length})</h3>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Projects.addCR('${projectId}')">+ Change Request</button>` : ""}</div>`;
    return `<div class="panel">${head}</div>${UI.table(cols, rows, { actions })}`;
  }
  function crFields(rec) {
    rec = rec || {};
    return [
      { name: "number", label: "Change Request Number", value: rec.number, required: true },
      { name: "status", label: "Status", type: "select", options: CR_STATUS, value: rec.status || "Proposed" },
      { name: "description", label: "Description", type: "textarea", value: rec.description, full: true },
      { name: "costImpact", label: "Cost Impact (R)", type: "number", value: rec.costImpact },
      { name: "timelineImpact", label: "Timeline Impact", value: rec.timelineImpact }
    ];
  }
  function addCR(projectId) {
    const next = "CR-" + String(Store.where("changeRequests", () => true).length + 1).padStart(3, "0");
    UI.openModal("New Change Request", UI.form(crFields({ number: next }), "cr-form")); bindCR(null, projectId);
  }
  function editCR(id) { const r = Store.find("changeRequests", id); UI.openModal("Edit Change Request", UI.form(crFields(r), "cr-form")); bindCR(id, r.project); }
  function bindCR(id, projectId) {
    document.getElementById("cr-form").onsubmit = (e) => {
      e.preventDefault(); const d = UI.readForm("cr-form");
      if (id) Store.update("changeRequests", id, d);
      else { d.id = Store.nextId("CHG"); d.project = projectId; Store.insert("changeRequests", d); }
      UI.closeModal(); tab("changes", projectId); UI.toast("Change request saved");
    };
  }
  function delCR(id, projectId) { if (confirm("Delete change request?")) { Store.remove("changeRequests", id); tab("changes", projectId); } }

  // ---------- RAID (Risks, Assumptions, Issues, Dependencies) stored on project ----------
  function raidView(projectId) {
    const p = Store.find("projects", projectId);
    p.raid = p.raid || { risks: [], issues: [], dependencies: [], milestones: [] };
    const section = (title, key, color) => {
      const items = p.raid[key] || [];
      const list = items.length ? items.map((it, i) =>
        `<div class="alert-item"><span class="dot" style="background:${color}"></span>
          <div style="flex:1"><div class="a-title">${UI.esc(it)}</div></div>
          ${UI.actionBtn("Remove", `Projects.raidRemove('${projectId}','${key}',${i})`, MOD, "edit", true)}
        </div>`).join("") : `<div style="color:#5a6a85;font-size:12px;padding:6px 0">None recorded.</div>`;
      const canEdit = RBAC.can(App.currentRole(), MOD, "edit");
      return `<div class="panel"><div class="panel-head"><h3>${title} (${items.length})</h3>
        ${canEdit ? `<button class="btn btn-ghost btn-sm" onclick="Projects.raidAdd('${projectId}','${key}','${title}')">+ Add</button>` : ""}</div>
        <div class="panel-body">${list}</div></div>`;
    };
    return `<div class="grid-2">
      ${section("Risks", "risks", "#e0483b")}
      ${section("Issues", "issues", "#e0930f")}
      ${section("Dependencies", "dependencies", "#2f6df6")}
      ${section("Milestones", "milestones", "#17a673")}
    </div>`;
  }
  function raidAdd(projectId, key, title) {
    const val = prompt("Add " + title.replace(/s$/, "") + ":");
    if (!val) return;
    const p = Store.find("projects", projectId);
    p.raid = p.raid || { risks: [], issues: [], dependencies: [], milestones: [] };
    p.raid[key] = p.raid[key] || [];
    p.raid[key].push(val);
    Store.update("projects", projectId, { raid: p.raid });
    tab("raid", projectId); App.refreshAlerts();
  }
  function raidRemove(projectId, key, idx) {
    const p = Store.find("projects", projectId);
    p.raid[key].splice(idx, 1);
    Store.update("projects", projectId, { raid: p.raid });
    tab("raid", projectId);
  }

  // embed for client detail
  function embedForClient(clientId) {
    const rows = Store.where("projects", p => p.client === clientId);
    const actions = (r) => UI.actionBtn("Open", `App.open('projects','${r.id}')`, MOD, "view");
    const head = `<div class="panel-head"><h3>Implementation Projects (${rows.length})</h3></div>`;
    return `<div class="panel">${head}</div>${UI.table(projCols(), rows, { actions })}`;
  }

  window.Projects = { add, edit, del, openRow, tab, addReq, editReq, delReq, addCR, editCR, delCR, raidAdd, raidRemove, embedForClient };
  App.register(MOD, { render, afterRender, detail, subtitle: "Implementation delivery, requirements, change control & RAID" });
})();
