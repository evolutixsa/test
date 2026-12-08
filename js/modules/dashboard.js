/* ============================================================
   Module: Executive CRM Dashboard
   ============================================================ */
(function () {
  function kpi(label, value, accent, foot) {
    return `<div class="kpi-card">
      <div class="accent" style="background:${accent}"></div>
      <div class="kpi-label">${label}</div>
      <div class="kpi-value">${value}</div>
      ${foot ? `<div class="kpi-foot">${foot}</div>` : ""}
    </div>`;
  }

  function render() {
    const leads = Store.all("leads");
    const opps = Store.all("opportunities");
    const clients = Store.all("clients");
    const activeImpl = Store.where("projects", p => p.status !== "Closed").length;
    const openTickets = Store.where("tickets", t => t.status !== "Resolved").length;
    const upcomingRenewals = Store.activeClients().filter(c => {
      const d = Store.daysUntil(c.end); return d !== null && d >= 0 && d <= 90;
    }).length;
    const atRisk = Store.where("healthScores", h => h.status === "At Risk").length;

    const kpis = `<div class="kpi-grid">
      ${kpi("Total Leads", leads.length, "#2f6df6")}
      ${kpi("Total Opportunities", opps.length, "#7a5af8")}
      ${kpi("Active Clients", Store.activeClients().length, "#17a673")}
      ${kpi("Active Implementations", activeImpl, "#0ea5b7")}
      ${kpi("MRR", Store.money(Store.mrr()), "#17a673", "Monthly recurring revenue")}
      ${kpi("ARR", Store.money(Store.arr()), "#17a673", "Annual recurring revenue")}
      ${kpi("Open Support Tickets", openTickets, "#e0483b")}
      ${kpi("Upcoming Renewals", upcomingRenewals, "#e0930f", "Within 90 days")}
      ${kpi("At-Risk Clients", atRisk, "#e0483b")}
      ${kpi("Churn Rate", Store.churnRate() + "%", "#e0930f")}
    </div>`;

    // Lead pipeline
    const leadStages = ["New", "Qualified", "Discovery Scheduled", "Proposal Sent", "Negotiation", "Closed Won", "Closed Lost"];
    const leadData = leadStages.map(s => ({ label: s.replace(" Scheduled", "").replace("Closed ", ""), value: leads.filter(l => l.status === s).length }));

    // Opportunity value by stage
    const oppStages = ["Discovery", "Qualification", "Proposal", "Negotiation", "Closed Won"];
    const oppData = oppStages.map(s => ({ label: s, value: opps.filter(o => o.stage === s).reduce((a, o) => a + o.value, 0) }));

    // Revenue by client (top active)
    const revData = Store.activeClients()
      .filter(c => c.monthlyFee > 0)
      .sort((a, b) => b.acv - a.acv).slice(0, 6)
      .map(c => ({ label: c.name.split(" ")[0], value: c.acv }));

    // Active clients by industry
    const industries = {};
    Store.activeClients().forEach(c => { industries[c.industry] = (industries[c.industry] || 0) + 1; });
    const indData = Object.keys(industries).map(k => ({ label: k, value: industries[k] }));

    // Support ticket trend (synthetic 6 mo based on current)
    const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep"];
    const ticketTrend = [4, 6, 5, 8, 7, openTickets + 3];
    const resolvedTrend = [3, 5, 5, 6, 7, Store.where("tickets", t => t.status === "Resolved").length + 4];

    // Client health trend
    const healthTrend = [68, 70, 72, 71, 74, 76];

    // Renewal forecast (next 3 quarters)
    const renewalForecast = ["Q4 '26", "Q1 '27", "Q2 '27"];
    const rfVals = [
      Store.where("renewals", r => true).reduce((a, r) => a + Math.round(r.value * r.probability / 100), 0),
      Math.round(Store.arr() * 0.4), Math.round(Store.arr() * 0.3)
    ];

    return `${kpis}
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h3>Lead Pipeline</h3></div>
          <div class="panel-body">${Charts.bars(leadData)}</div></div>
        <div class="panel"><div class="panel-head"><h3>Opportunity Value by Stage</h3></div>
          <div class="panel-body">${Charts.bars(oppData, { money: true })}</div></div>
      </div>
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h3>Revenue by Client (ACV)</h3></div>
          <div class="panel-body">${Charts.hbars(revData, { money: true })}</div></div>
        <div class="panel"><div class="panel-head"><h3>Active Clients by Industry</h3></div>
          <div class="panel-body">${Charts.donut(indData, { centerLabel: "Clients" })}</div></div>
      </div>
      <div class="grid-2">
        <div class="panel"><div class="panel-head"><h3>Support Ticket Trends</h3></div>
          <div class="panel-body">${Charts.line([
            { name: "Logged", points: ticketTrend, color: "#e0483b" },
            { name: "Resolved", points: resolvedTrend, color: "#17a673" }
          ], months)}</div></div>
        <div class="panel"><div class="panel-head"><h3>Client Health Trend</h3></div>
          <div class="panel-body">${Charts.line([
            { name: "Avg Health Score", points: healthTrend, color: "#7a5af8" }
          ], months)}</div></div>
      </div>
      <div class="panel"><div class="panel-head"><h3>Renewal Forecast (Weighted)</h3></div>
        <div class="panel-body">${Charts.bars(renewalForecast.map((l, i) => ({ label: l, value: rfVals[i] })), { money: true, color: "#e0930f" })}</div></div>
    `;
  }

  App.register("dashboard", { render, subtitle: "Executive overview across the customer lifecycle" });
})();
