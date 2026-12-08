/* ============================================================
   Evolutix CRM - HCM SaaS Operating System Client Import
   Imports the client portfolio from the EVOLUTIX HCM SaaS
   Operating System (127.0.0.1:3000), aligned to the HYBRID
   pricing model v2.0 (useSaasStore.saasClients).
   Hybrid fee = Implementation (once-off) + Monthly Subscription,
   where subscription = max(plan.perEmployee x employees, minMonthly).
   Safe to run repeatedly - clients matched by name are skipped.
   ============================================================ */
const BOSImport = (function () {

  // Hybrid pricing plans (master source from useSaasStore).
  const PLANS = {
    essential:    { name: "EVOLUTIX Essential",    perEmployee: 49,  minMonthly: 999 },
    growth:       { name: "EVOLUTIX Growth",       perEmployee: 79,  minMonthly: 2999 },
    professional: { name: "EVOLUTIX Professional", perEmployee: 99,  minMonthly: 4999 },
    enterprise:   { name: "EVOLUTIX Enterprise",   perEmployee: 129, minMonthly: 10000 }
  };

  // SaaS client portfolio exactly as held in the HCM SaaS OS store.
  const SAAS_CLIENTS = [
    { id: 1, name: "Bright Future Academy",  plan: "essential",    employees: 35,  implementationFee: 22000,  contractMonths: 36, status: "Active", industry: "Education" },
    { id: 2, name: "TechFlow Solutions",     plan: "growth",       employees: 180, implementationFee: 85000,  contractMonths: 36, status: "Active", industry: "Technology" },
    { id: 3, name: "National Schools Trust", plan: "enterprise",   employees: 850, implementationFee: 320000, contractMonths: 60, status: "Active", industry: "Education" },
    { id: 4, name: "GreenLeaf SME",          plan: "essential",    employees: 22,  implementationFee: 18000,  contractMonths: 24, status: "Active", industry: "SMEs" },
    { id: 5, name: "Innovate Talent Co",     plan: "professional", employees: 320, implementationFee: 125000, contractMonths: 36, status: "Active", industry: "Professional Services" },
    { id: 6, name: "Metro Health Group",     plan: "growth",       employees: 240, implementationFee: 110000, contractMonths: 36, status: "Active", industry: "Healthcare" }
  ];

  function segmentFor(employees) {
    if (employees <= 50) return "SMB";
    if (employees <= 250) return "Mid-Market";
    return "Enterprise";
  }
  function monthlySubscription(plan, employees) {
    const p = PLANS[plan];
    return Math.max(p.perEmployee * employees, p.minMonthly);
  }

  // Convert a SaaS portfolio client to a CRM client record.
  function toCrmClient(b) {
    const monthly = monthlySubscription(b.plan, b.employees);
    const months = b.contractMonths || 36;
    return {
      id: Store.nextId("CLI"),
      name: b.name,
      industry: b.industry || "Other",
      segment: segmentFor(b.employees),
      status: b.status === "Active" ? "Active" : "Offboarded",
      reg: "", tax: "", website: "", physical: "", billing: "",
      package: PLANS[b.plan].name,
      plan: b.plan,
      employees: b.employees,
      implementationFee: b.implementationFee,
      contractMonths: months,
      monthlyFee: monthly,
      acv: monthly * 12,
      contractValue: b.implementationFee + monthly * months,
      services: PLANS[b.plan].name + " HCM subscription + Implementation",
      start: new Date().toISOString().slice(0, 10),
      end: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10),
      source: "HCM SaaS OS",
      saasId: b.id
    };
  }

  function run(silent) {
    const existingNames = Store.all("clients").map(c => (c.name || "").toLowerCase());
    let added = 0, skipped = 0;
    SAAS_CLIENTS.forEach(b => {
      if (existingNames.includes(b.name.toLowerCase())) { skipped++; return; }
      Store.insert("clients", toCrmClient(b));
      added++;
    });
    const msg = `HCM SaaS import complete — ${added} added, ${skipped} already present.`;
    if (!silent && typeof UI !== "undefined") UI.toast(msg);
    if (typeof App !== "undefined" && App.refreshAlerts) App.refreshAlerts();
    return { added, skipped };
  }

  function importWithConfirm() {
    const existingNames = Store.all("clients").map(c => (c.name || "").toLowerCase());
    const toAdd = SAAS_CLIENTS.filter(b => !existingNames.includes(b.name.toLowerCase()));
    if (!toAdd.length) {
      UI.toast("All HCM SaaS clients are already in the CRM.");
      return;
    }
    const list = toAdd.map(b => {
      const m = monthlySubscription(b.plan, b.employees);
      return `<li>${UI.esc(b.name)} <span style="color:#5a6a85">— ${UI.esc(PLANS[b.plan].name)}, ${b.employees} emp, R ${m.toLocaleString()}/mo + R ${Number(b.implementationFee).toLocaleString()} impl</span></li>`;
    }).join("");
    UI.openModal("Import clients from EVOLUTIX HCM SaaS OS", `
      <p style="margin-bottom:12px">The following ${toAdd.length} client(s) from the EVOLUTIX HCM SaaS Operating System (hybrid pricing model) will be added to the CRM. Existing clients are skipped.</p>
      <ul style="margin:0 0 18px 18px;line-height:1.9;font-size:13.5px">${list}</ul>
      <div class="form-actions">
        <button class="btn btn-ghost" onclick="UI.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="BOSImport.confirm()">Import ${toAdd.length} client(s)</button>
      </div>`);
  }

  function confirm() {
    const res = run(true);
    UI.closeModal();
    UI.toast(`Imported ${res.added} client(s) from EVOLUTIX HCM SaaS OS.`);
    if (typeof App !== "undefined") App.go("clients");
  }

  return { run, importWithConfirm, confirm, SAAS_CLIENTS, toCrmClient, PLANS, monthlySubscription };
})();
