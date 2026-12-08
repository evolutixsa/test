/* ============================================================
   Module: Lead Management
   ============================================================ */
(function () {
  const MOD = "leads";
  const STATUSES = ["New", "Qualified", "Discovery Scheduled", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"];
  const SOURCES = ["Website", "Referral", "LinkedIn", "Event", "Cold Outreach", "Partner", "Other"];
  const INDUSTRIES = ["Healthcare", "Financial Services", "Retail", "Logistics", "Mining", "Manufacturing", "Education", "Insurance", "Construction", "Utilities", "Media", "Travel", "Technology", "Other"];
  let filter = { q: "", status: "" };

  function fields(rec) {
    rec = rec || {};
    return [
      { name: "company", label: "Company Name", value: rec.company, required: true },
      { name: "contact", label: "Contact Name", value: rec.contact, required: true },
      { name: "position", label: "Position", value: rec.position },
      { name: "email", label: "Email", type: "email", value: rec.email },
      { name: "phone", label: "Phone Number", value: rec.phone },
      { name: "industry", label: "Industry", type: "select", options: INDUSTRIES, value: rec.industry },
      { name: "employees", label: "Employee Count", type: "number", value: rec.employees },
      { name: "source", label: "Source", type: "select", options: SOURCES, value: rec.source },
      { name: "status", label: "Lead Status", type: "select", options: STATUSES, value: rec.status || "New" },
      { name: "owner", label: "Assigned Owner", value: rec.owner }
    ];
  }

  function list() {
    let rows = Store.all("leads");
    if (filter.q) {
      const q = filter.q.toLowerCase();
      rows = rows.filter(r => (r.company + r.contact + r.industry).toLowerCase().includes(q));
    }
    if (filter.status) rows = rows.filter(r => r.status === filter.status);
    return rows;
  }

  function render() {
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const toolbar = `<div class="toolbar">
      <input type="search" id="lead-q" placeholder="Search company, contact, industry…" value="${UI.esc(filter.q)}"/>
      <select id="lead-status"><option value="">All statuses</option>${STATUSES.map(s => `<option${filter.status === s ? " selected" : ""}>${s}</option>`).join("")}</select>
      <div class="spacer"></div>
      ${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Leads.add()">+ New Lead</button>` : ""}
    </div>`;

    const cols = [
      { key: "id", label: "Lead ID" },
      { key: "company", label: "Company" },
      { key: "contact", label: "Contact", render: r => `${UI.esc(r.contact)}<br><span style="color:#5a6a85;font-size:11px">${UI.esc(r.position || "")}</span>` },
      { key: "industry", label: "Industry" },
      { key: "source", label: "Source" },
      { key: "status", label: "Status", render: r => UI.badge(r.status) },
      { key: "owner", label: "Owner" },
      { key: "created", label: "Created", render: r => UI.fmtDate(r.created) }
    ];
    const actions = (r) =>
      UI.actionBtn("Edit", `Leads.edit('${r.id}')`, MOD, "edit") +
      (r.status !== "Closed Won" ? UI.actionBtn("Convert", `Leads.convert('${r.id}')`, "opportunities", "create") : "") +
      UI.actionBtn("Delete", `Leads.del('${r.id}')`, MOD, "delete", true);

    return toolbar + UI.table(cols, list(), { actions });
  }

  function afterRender() {
    const q = document.getElementById("lead-q");
    if (q) q.oninput = (e) => { filter.q = e.target.value; App.refresh(); document.getElementById("lead-q").focus(); };
    const s = document.getElementById("lead-status");
    if (s) s.onchange = (e) => { filter.status = e.target.value; App.refresh(); };
  }

  function add() {
    UI.openModal("New Lead", UI.form(fields(), "lead-form"));
    bind();
  }
  function edit(id) {
    const rec = Store.find("leads", id);
    UI.openModal("Edit Lead", UI.form(fields(rec), "lead-form"));
    bind(id);
  }
  function bind(id) {
    document.getElementById("lead-form").onsubmit = (e) => {
      e.preventDefault();
      const data = UI.readForm("lead-form");
      if (id) { Store.update("leads", id, data); UI.toast("Lead updated"); }
      else {
        data.id = Store.nextId("LEA");
        data.created = new Date().toISOString().slice(0, 10);
        Store.insert("leads", data);
        UI.toast("Lead created");
      }
      UI.closeModal(); App.refresh(); App.refreshAlerts();
    };
  }

  function del(id) {
    if (confirm("Delete this lead?")) { Store.remove("leads", id); UI.toast("Lead deleted"); App.refresh(); }
  }

  function convert(id) {
    const lead = Store.find("leads", id);
    if (!lead) return;
    const opp = {
      id: Store.nextId("OPP"),
      client: lead.company,
      service: "SaaS Platform",
      package: "Growth",
      value: 0,
      prob: 50,
      close: Store.daysUntil ? new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10) : "",
      stage: "Discovery",
      owner: lead.owner
    };
    Store.insert("opportunities", opp);
    Store.update("leads", id, { status: "Qualified" });
    UI.toast(`Converted to opportunity ${opp.id}`);
    App.go("opportunities");
  }

  window.Leads = { add, edit, del, convert };
  App.register(MOD, { render, afterRender, subtitle: "Capture and qualify inbound and outbound leads" });
})();
