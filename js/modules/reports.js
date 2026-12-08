/* ============================================================
   Module: Reporting Dashboard
   Sales / Client / Support / Customer Success / Project reports.
   ============================================================ */
(function () {
  const MOD = "reports";
  let tab = "sales";

  function render() {
    const tabs = [["sales", "Sales"], ["client", "Client"], ["support", "Support"], ["success", "Customer Success"], ["project", "Project"]];
    return `<div class="tabs" id="rep-tabs">${tabs.map(([k, l]) =>
      `<button class="tab${tab === k ? " active" : ""}" onclick="Reports.switch('${k}')">${l}</button>`).join("")}</div>
      <div id="rep-body">${body(tab)}</div>`;
  }
  function switchTab(t) {
    tab = t;
    document.querySelectorAll("#rep-tabs .tab").forEach(b => b.classList.toggle("active", b.textContent.toLowerCase().startsWith(t.slice(0, 4))));
    document.getElementById("rep-body").innerHTML = body(t);
  }

  function panel(title, inner, sub) {
    return `<div class="panel"><div class="panel-head"><h3>${title}</h3>${sub ? `<span class="sub">${sub}</span>` : ""}</div><div class="panel-body">${inner}</div></div>`;
  }

  function body(t) {
    if (t === "sales") return salesReports();
    if (t === "client") return clientReports();
    if (t === "support") return supportReports();
    if (t === "success") return successReports();
    if (t === "project") return projectReports();
  }

  // ---------- Sales ----------
  function salesReports() {
    const opps = Store.all("opportunities");
    const pipelineValue = opps.reduce((a, o) => a + (o.value || 0), 0);
    const weighted = opps.reduce((a, o) => a + Math.round((o.value || 0) * (o.prob || 0) / 100), 0);
    const won = opps.filter(o => o.stage === "Closed Won").length;
    const lost = opps.filter(o => o.stage === "Closed Lost").length;
    const closed = won + lost;
    const conversion = closed ? Math.round((won / closed) * 100) : 0;

    const leads = Store.all("leads");
    const leadWon = leads.filter(l => l.status === "Closed Won").length;
    const leadConv = leads.length ? Math.round((leadWon / leads.length) * 100) : 0;

    const byStage = ["Discovery", "Qualification", "Proposal", "Negotiation", "Closed Won"]
      .map(s => ({ label: s, value: opps.filter(o => o.stage === s).reduce((a, o) => a + o.value, 0) }));

    return `<div class="kpi-grid">
        ${kpi("Pipeline Value", Store.money(pipelineValue))}
        ${kpi("Weighted Revenue", Store.money(weighted))}
        ${kpi("Opp Win Rate", conversion + "%")}
        ${kpi("Lead Conversion", leadConv + "%")}
      </div>
      ${panel("Pipeline Value by Stage", Charts.bars(byStage, { money: true }))}
      ${panel("Conversion Funnel", Charts.hbars([
        { label: "Leads", value: leads.length },
        { label: "Qualified+", value: leads.filter(l => !["New", "Closed Lost"].includes(l.status)).length },
        { label: "Opportunities", value: opps.length },
        { label: "Closed Won", value: won }
      ]))}`;
  }

  // ---------- Client ----------
  function clientReports() {
    const active = Store.activeClients();
    const byIndustry = {};
    active.forEach(c => (byIndustry[c.industry] = (byIndustry[c.industry] || 0) + 1));
    const indData = Object.keys(byIndustry).map(k => ({ label: k, value: byIndustry[k] }));
    const revData = active.filter(c => c.acv > 0).sort((a, b) => b.acv - a.acv)
      .map(c => ({ label: c.name.split(" ")[0], value: c.acv }));

    return `<div class="kpi-grid">
        ${kpi("Active Clients", active.length)}
        ${kpi("Total MRR", Store.money(Store.mrr()))}
        ${kpi("Total ARR", Store.money(Store.arr()))}
        ${kpi("Avg Revenue/Client", Store.money(active.length ? Math.round(Store.arr() / active.length) : 0))}
      </div>
      ${panel("Active Clients by Industry", Charts.donut(indData, { centerLabel: "Clients" }))}
      ${panel("Revenue per Client (ACV)", Charts.hbars(revData, { money: true }))}`;
  }

  // ---------- Support ----------
  function supportReports() {
    const tickets = Store.all("tickets");
    const byPriority = ["Critical", "High", "Medium", "Low"].map(p => ({ label: p, value: tickets.filter(t => t.priority === p).length }));
    const SLA = { Critical: 4, High: 8, Medium: 24, Low: 48 };
    const breached = tickets.filter(t => {
      if (t.status === "Resolved" || t.status === "Closed") return false;
      const hrs = (Date.now() - new Date(t.logged)) / 3600000;
      return hrs > (t.slaHours || SLA[t.priority] || 24);
    }).length;
    const compliance = tickets.length ? Math.round(((tickets.length - breached) / tickets.length) * 100) : 100;

    return `<div class="kpi-grid">
        ${kpi("Total Tickets", tickets.length)}
        ${kpi("Open", tickets.filter(t => t.status !== "Resolved" && t.status !== "Closed").length)}
        ${kpi("SLA Compliance", compliance + "%")}
        ${kpi("SLA Breaches", breached)}
      </div>
      ${panel("Tickets by Priority", Charts.bars(byPriority))}
      ${panel("SLA Performance", Charts.donut([
        { label: "Within SLA", value: tickets.length - breached },
        { label: "Breached", value: breached }
      ], { centerLabel: "Tickets" }))}`;
  }

  // ---------- Customer Success ----------
  function successReports() {
    const scores = Store.all("healthScores");
    const dist = ["Healthy", "Watch List", "At Risk"].map(s => ({ label: s, value: scores.filter(h => h.status === s).length }));
    const renewals = Store.all("renewals");
    const renewalRisk = renewals.map(r => ({ label: Store.clientName(r.client).split(" ")[0], value: r.probability || 0 }));
    const churn = Store.churnRate();
    const churnedClients = Store.where("clients", c => c.status === "Offboarded");

    const churnRows = churnedClients.map(c => {
      const off = Store.where("offboardings", o => o.client === c.id)[0];
      return `<tr><td>${UI.esc(c.name)}</td><td>${UI.esc(c.industry)}</td><td>${off ? UI.esc(off.reason) : "—"}</td><td>${off ? UI.fmtDate(off.terminationDate) : "—"}</td></tr>`;
    }).join("") || `<tr><td colspan="4" style="color:#5a6a85">No churned clients.</td></tr>`;

    return `<div class="kpi-grid">
        ${kpi("Avg Health", scores.length ? Math.round(scores.reduce((a, h) => a + h.overall, 0) / scores.length) : 0)}
        ${kpi("At-Risk Clients", scores.filter(h => h.status === "At Risk").length)}
        ${kpi("Churn Rate", churn + "%")}
        ${kpi("Renewals in Pipeline", renewals.length)}
      </div>
      ${panel("Client Health Distribution", Charts.donut(dist, { centerLabel: "Clients" }))}
      ${panel("Renewal Probability by Client", Charts.hbars(renewalRisk))}
      ${panel("Churn Analysis", `<table class="data"><thead><tr><th>Client</th><th>Industry</th><th>Exit Reason</th><th>Date</th></tr></thead><tbody>${churnRows}</tbody></table>`)}`;
  }

  // ---------- Project ----------
  function projectReports() {
    const projects = Store.all("projects");
    const active = projects.filter(p => p.status !== "Closed");
    const goLiveSoon = projects.filter(p => { const d = Store.daysUntil(p.goLive); return p.status !== "Closed" && d !== null && d >= 0 && d <= 90; });
    const byStage = {};
    active.forEach(p => (byStage[p.status] = (byStage[p.status] || 0) + 1));
    const stageData = Object.keys(byStage).map(k => ({ label: k, value: byStage[k] }));

    let risks = 0, issues = 0;
    projects.forEach(p => { if (p.raid) { risks += (p.raid.risks || []).length; issues += (p.raid.issues || []).length; } });

    const goLiveRows = goLiveSoon.map(p => `<tr><td>${UI.esc(Store.clientName(p.client))}</td><td>${UI.fmtDate(p.goLive)}</td><td>${p.progress}%</td><td>${UI.badge(p.status)}</td></tr>`).join("")
      || `<tr><td colspan="4" style="color:#5a6a85">No go-lives in next 90 days.</td></tr>`;

    return `<div class="kpi-grid">
        ${kpi("Active Projects", active.length)}
        ${kpi("Go-Lives (90d)", goLiveSoon.length)}
        ${kpi("Open Risks", risks)}
        ${kpi("Open Issues", issues)}
      </div>
      ${panel("Active Projects by Stage", Charts.bars(stageData))}
      ${panel("Go-Live Forecast (next 90 days)", `<table class="data"><thead><tr><th>Client</th><th>Target Go-Live</th><th>Progress</th><th>Stage</th></tr></thead><tbody>${goLiveRows}</tbody></table>`)}
      ${panel("RAID Summary", Charts.hbars([{ label: "Risks", value: risks }, { label: "Issues", value: issues }]))}`;
  }

  function kpi(label, value) {
    return `<div class="kpi-card"><div class="accent" style="background:#2f6df6"></div>
      <div class="kpi-label">${label}</div><div class="kpi-value">${value}</div></div>`;
  }

  window.Reports = { switch: switchTab };
  App.register(MOD, { render, subtitle: "Cross-functional reporting across the operating model" });
})();
