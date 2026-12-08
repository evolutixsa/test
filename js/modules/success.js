/* ============================================================
   Module: Customer Success (Health Scorecards, Reviews, QBRs)
   ============================================================ */
(function () {
  const MOD = "success";
  const CATS = ["adoption", "satisfaction", "support", "commercial", "engagement"];
  const REVIEW_TYPES = ["Customer Success Review", "QBR", "Executive Business Review", "Check-in"];
  let tab = "health";

  function statusFor(overall) { return overall >= 75 ? "Healthy" : overall >= 60 ? "Watch List" : "At Risk"; }

  function render() {
    return `<div class="tabs" id="cs-tabs">
        <button class="tab${tab === "health" ? " active" : ""}" onclick="Success.switch('health')">Health Scorecards</button>
        <button class="tab${tab === "reviews" ? " active" : ""}" onclick="Success.switch('reviews')">Success Reviews & QBRs</button>
      </div><div id="cs-body">${tab === "health" ? healthView() : reviewsView()}</div>`;
  }
  function switchTab(t) { tab = t; document.getElementById("cs-body").innerHTML = t === "health" ? healthView() : reviewsView(); document.querySelectorAll("#cs-tabs .tab").forEach(b => b.classList.toggle("active", b.textContent.toLowerCase().includes(t))); }

  // ---------- Health ----------
  function healthView() {
    const scores = Store.all("healthScores");
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const dist = ["Healthy", "Watch List", "At Risk"].map(s => ({ label: s, value: scores.filter(h => h.status === s).length }));
    const avg = scores.length ? Math.round(scores.reduce((a, h) => a + h.overall, 0) / scores.length) : 0;

    const summary = `<div class="grid-2">
      <div class="panel"><div class="panel-head"><h3>Portfolio Health</h3></div><div class="panel-body">${Charts.donut(dist, { centerLabel: "Clients" })}</div></div>
      <div class="panel"><div class="panel-head"><h3>Average Health Score</h3></div><div class="panel-body" style="text-align:center;padding:30px">
        <div style="font-size:52px;font-weight:800;color:${avg >= 75 ? "#17a673" : avg >= 60 ? "#e0930f" : "#e0483b"}">${avg}</div>
        <div style="color:#5a6a85">out of 100 across ${scores.length} scored clients</div></div></div>
    </div>`;

    const toolbar = `<div class="toolbar"><div class="spacer"></div>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Success.addHealth()">+ Score Client</button>` : ""}</div>`;

    const cols = [
      { key: "client", label: "Client", render: r => Store.clientName(r.client) },
      { key: "adoption", label: "Adoption", render: r => bar(r.adoption) },
      { key: "satisfaction", label: "Satisfaction", render: r => bar(r.satisfaction) },
      { key: "support", label: "Support", render: r => bar(r.support) },
      { key: "commercial", label: "Commercial", render: r => bar(r.commercial) },
      { key: "engagement", label: "Engagement", render: r => bar(r.engagement) },
      { key: "overall", label: "Overall", render: r => `<strong>${r.overall}</strong>` },
      { key: "status", label: "Status", render: r => UI.badge(r.status) }
    ];
    const actions = (r) => UI.actionBtn("Edit", `Success.editHealth('${r.id}')`, MOD, "edit") + UI.actionBtn("Delete", `Success.delHealth('${r.id}')`, MOD, "delete", true);
    return summary + toolbar + UI.table(cols, scores, { actions });
  }
  function bar(v) {
    const color = v >= 75 ? "#17a673" : v >= 60 ? "#e0930f" : "#e0483b";
    return `<div class="progress" style="min-width:60px"><span style="width:${v}%;background:${color}"></span></div>`;
  }

  function healthFields(rec, clientId) {
    rec = rec || {};
    const clients = Store.all("clients");
    const f = [{ name: "client", label: "Client", type: "select", options: clients.map(c => c.id), value: clientId || rec.client, required: true, hint: "Client ID" }];
    CATS.forEach(c => f.push({ name: c, label: c.charAt(0).toUpperCase() + c.slice(1) + " (0-100)", type: "number", value: rec[c] !== undefined ? rec[c] : 70 }));
    return f;
  }
  function addHealth(clientId) { UI.openModal("Score Client Health", UI.form(healthFields(null, clientId), "hs-form")); bindHealth(null, clientId); }
  function editHealth(id) { UI.openModal("Edit Health Score", UI.form(healthFields(Store.find("healthScores", id)), "hs-form")); bindHealth(id); }
  function bindHealth(id, clientId) {
    document.getElementById("hs-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("hs-form");
      d.overall = Math.round(CATS.reduce((a, c) => a + (d[c] || 0), 0) / CATS.length);
      d.status = statusFor(d.overall);
      d.updated = new Date().toISOString().slice(0, 10);
      if (id) Store.update("healthScores", id, d);
      else { d.id = Store.nextId("HEA"); Store.insert("healthScores", d); }
      UI.closeModal(); UI.toast("Health score saved"); App.refreshAlerts();
      if (document.getElementById("cli-tab-body")) Clients.tab("success", d.client || clientId); else App.refresh();
    };
  }
  function delHealth(id) { if (confirm("Delete health score?")) { Store.remove("healthScores", id); App.refresh(); } }

  // ---------- Reviews / QBR ----------
  function reviewsView() {
    const rows = Store.all("successReviews");
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");
    const toolbar = `<div class="toolbar"><div class="spacer"></div>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Success.addReview()">+ New Review</button>` : ""}</div>`;
    const cols = reviewCols();
    const actions = (r) => UI.actionBtn("Edit", `Success.editReview('${r.id}')`, MOD, "edit") + UI.actionBtn("Delete", `Success.delReview('${r.id}')`, MOD, "delete", true);
    return toolbar + UI.table(cols, rows, { actions });
  }
  function reviewCols(hideClient) {
    const cols = [
      { key: "type", label: "Type", render: r => `<span class="badge ${r.type === "QBR" ? "b-purple" : "b-blue"}">${UI.esc(r.type)}</span>` },
      { key: "date", label: "Date", render: r => UI.fmtDate(r.date) },
      { key: "owner", label: "Owner" },
      { key: "summary", label: "Summary" },
      { key: "outcome", label: "Outcome", render: r => `<span class="badge b-gray">${UI.esc(r.outcome)}</span>` }
    ];
    if (!hideClient) cols.splice(0, 0, { key: "client", label: "Client", render: r => Store.clientName(r.client) });
    return cols;
  }
  function reviewFields(rec, clientId) {
    rec = rec || {};
    const clients = Store.all("clients");
    return [
      { name: "client", label: "Client", type: "select", options: clients.map(c => c.id), value: clientId || rec.client, required: true, hint: "Client ID" },
      { name: "type", label: "Review Type", type: "select", options: REVIEW_TYPES, value: rec.type },
      { name: "date", label: "Date", type: "date", value: rec.date },
      { name: "owner", label: "Owner", value: rec.owner },
      { name: "outcome", label: "Outcome", value: rec.outcome },
      { name: "summary", label: "Summary / Notes", type: "textarea", value: rec.summary, full: true }
    ];
  }
  function addReview(clientId) { UI.openModal("New Success Review", UI.form(reviewFields(null, clientId), "rv-form"), true); bindReview(null, clientId); }
  function editReview(id) { UI.openModal("Edit Review", UI.form(reviewFields(Store.find("successReviews", id)), "rv-form"), true); bindReview(id); }
  function bindReview(id, clientId) {
    document.getElementById("rv-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("rv-form");
      if (id) Store.update("successReviews", id, d);
      else { d.id = Store.nextId("SUC"); Store.insert("successReviews", d); }
      UI.closeModal(); UI.toast("Review saved");
      if (document.getElementById("cli-tab-body")) Clients.tab("success", d.client || clientId); else App.refresh();
    };
  }
  function delReview(id) { if (confirm("Delete review?")) { Store.remove("successReviews", id); App.refresh(); } }

  // ---------- embed for client ----------
  function embedForClient(clientId) {
    const health = Store.where("healthScores", h => h.client === clientId)[0];
    const reviews = Store.where("successReviews", r => r.client === clientId);
    const renewals = Store.where("renewals", r => r.client === clientId);
    const canCreate = RBAC.can(App.currentRole(), MOD, "create");

    let healthPanel;
    if (health) {
      healthPanel = `<div class="panel"><div class="panel-head"><h3>Client Health Scorecard</h3>
        <span class="sub">Updated ${UI.fmtDate(health.updated)}</span></div><div class="panel-body">
        <div class="kv-grid">
          ${CATS.map(c => `<div class="kv"><span class="k">${c}</span><div style="display:flex;align-items:center;gap:8px">${bar(health[c])}<strong>${health[c]}</strong></div></div>`).join("")}
        </div>
        <div style="margin-top:14px;font-size:15px">Overall: <strong>${health.overall}/100</strong> ${UI.badge(health.status)}</div>
        <div style="margin-top:10px">${UI.actionBtn("Update Score", `Success.editHealth('${health.id}')`, MOD, "edit")}</div>
      </div></div>`;
    } else {
      healthPanel = `<div class="panel"><div class="panel-head"><h3>Client Health Scorecard</h3></div>
        <div class="panel-body"><div class="empty">No health score yet. ${canCreate ? `<br><button class="btn btn-primary btn-sm" style="margin-top:10px" onclick="Success.addHealth('${clientId}')">Score this client</button>` : ""}</div></div></div>`;
    }

    const reviewHead = `<div class="panel-head"><h3>Success Reviews & QBRs (${reviews.length})</h3>${canCreate ? `<button class="btn btn-primary btn-sm" onclick="Success.addReview('${clientId}')">+ New Review</button>` : ""}</div>`;
    const reviewTbl = UI.table(reviewCols(true), reviews, { actions: (r) => UI.actionBtn("Edit", `Success.editReview('${r.id}')`, MOD, "edit") });

    const renewHead = `<div class="panel-head"><h3>Renewals (${renewals.length})</h3></div>`;
    const renewCols = [
      { key: "end", label: "Renewal Date", render: r => UI.fmtDate(r.end) },
      { key: "value", label: "Value", render: r => Store.money(r.value) },
      { key: "probability", label: "Probability", render: r => (r.probability || 0) + "%" },
      { key: "upsell", label: "Upsell" },
      { key: "status", label: "Status", render: r => UI.badge(r.status) }
    ];
    const renewTbl = UI.table(renewCols, renewals, {});

    return healthPanel + `<div class="panel">${reviewHead}</div>${reviewTbl}<div class="panel">${renewHead}</div>${renewTbl}`;
  }

  window.Success = { switch: switchTab, addHealth, editHealth, delHealth, addReview, editReview, delReview, embedForClient };
  App.register(MOD, { render, subtitle: "Client health scorecards, success reviews and QBRs" });
})();
