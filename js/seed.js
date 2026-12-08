/* ============================================================
   Evolutix CRM - Seed Data
   Populates a rich, realistic demo dataset spanning the full
   Lead -> Client -> Implementation -> Support -> Renewal ->
   Offboarding lifecycle.
   ============================================================ */
const Seed = (function () {
  function daysFromNow(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function populate(db) {
    let c = { leads: 0, opportunities: 0, clients: 0, contacts: 0, documents: 0,
      projects: 0, requirements: 0, changeRequests: 0, tickets: 0,
      successReviews: 0, healthScores: 0, renewals: 0, offboardings: 0 };
    const id = (p) => { c[p]++; return p.toUpperCase().slice(0, 3) + "-" + String(c[p]).padStart(4, "0"); };

    // ---------------- Clients ----------------
    // Sourced from the EVOLUTIX HCM SaaS Operating System (127.0.0.1:3000),
    // aligned to the HYBRID pricing model v2.0 (useSaasStore.saasClients):
    //   Hybrid fee = Implementation (once-off) + Monthly Subscription
    //   Monthly subscription = max(plan.perEmployee x employees, plan.minMonthly)
    //   Plans: ESSENTIAL R49/emp (min 999), GROWTH R79/emp (min 2999),
    //          PROFESSIONAL R99/emp (min 4999), ENTERPRISE R129/emp (min 10000)
    // monthlyFee holds the computed monthly subscription; ACV = subscription x 12.
    const PLAN_RATES = {
      "EVOLUTIX Essential": { pe: 49, min: 999 },
      "EVOLUTIX Growth": { pe: 79, min: 2999 },
      "EVOLUTIX Professional": { pe: 99, min: 4999 },
      "EVOLUTIX Enterprise": { pe: 129, min: 10000 }
    };
    const sub = (plan, emp) => Math.max(PLAN_RATES[plan].pe * emp, PLAN_RATES[plan].min);

    const clients = [
      { name: "Bright Future Academy", industry: "Education", segment: "SMB", status: "Active",
        reg: "", tax: "", website: "",
        physical: "", billing: "",
        package: "EVOLUTIX Essential", plan: "essential", employees: 35,
        implementationFee: 22000, contractMonths: 36,
        monthlyFee: sub("EVOLUTIX Essential", 35),
        services: "EVOLUTIX Essential HCM subscription + Implementation",
        start: "2024-01-15", end: daysFromNow(40), source: "HCM SaaS OS", saasId: 1 },
      { name: "TechFlow Solutions", industry: "Technology", segment: "Mid-Market", status: "Active",
        reg: "", tax: "", website: "",
        physical: "", billing: "",
        package: "EVOLUTIX Growth", plan: "growth", employees: 180,
        implementationFee: 85000, contractMonths: 36,
        monthlyFee: sub("EVOLUTIX Growth", 180),
        services: "EVOLUTIX Growth HCM subscription + Implementation",
        start: "2024-03-01", end: daysFromNow(80), source: "HCM SaaS OS", saasId: 2 },
      { name: "National Schools Trust", industry: "Education", segment: "Enterprise", status: "Active",
        reg: "", tax: "", website: "",
        physical: "", billing: "",
        package: "EVOLUTIX Enterprise", plan: "enterprise", employees: 850,
        implementationFee: 320000, contractMonths: 60,
        monthlyFee: sub("EVOLUTIX Enterprise", 850),
        services: "EVOLUTIX Enterprise HCM subscription + Implementation",
        start: "2024-02-10", end: daysFromNow(220), source: "HCM SaaS OS", saasId: 3 },
      { name: "GreenLeaf SME", industry: "Other", segment: "SMB", status: "Active",
        reg: "", tax: "", website: "",
        physical: "", billing: "",
        package: "EVOLUTIX Essential", plan: "essential", employees: 22,
        implementationFee: 18000, contractMonths: 24,
        monthlyFee: sub("EVOLUTIX Essential", 22),
        services: "EVOLUTIX Essential HCM subscription + Implementation",
        start: "2024-04-20", end: daysFromNow(140), source: "HCM SaaS OS", saasId: 4 },
      { name: "Innovate Talent Co", industry: "Professional Services", segment: "Enterprise", status: "Active",
        reg: "", tax: "", website: "",
        physical: "", billing: "",
        package: "EVOLUTIX Professional", plan: "professional", employees: 320,
        implementationFee: 125000, contractMonths: 36,
        monthlyFee: sub("EVOLUTIX Professional", 320),
        services: "EVOLUTIX Professional HCM subscription + Implementation",
        start: "2024-05-01", end: daysFromNow(300), source: "HCM SaaS OS", saasId: 5 },
      { name: "Metro Health Group", industry: "Healthcare", segment: "Mid-Market", status: "Active",
        reg: "", tax: "", website: "",
        physical: "", billing: "",
        package: "EVOLUTIX Growth", plan: "growth", employees: 240,
        implementationFee: 110000, contractMonths: 36,
        monthlyFee: sub("EVOLUTIX Growth", 240),
        services: "EVOLUTIX Growth HCM subscription + Implementation",
        start: "2024-06-01", end: daysFromNow(400), source: "HCM SaaS OS", saasId: 6 }
    ];
    clients.forEach(x => {
      x.id = id("clients");
      x.acv = x.monthlyFee * 12;              // annual recurring (subscription)
      x.contractValue = x.implementationFee + x.monthlyFee * (x.contractMonths || 36);
      db.clients.push(x);
    });
    const CID = (n) => clients[n].id;

    // ---------------- Contacts ----------------
    const contacts = [
      { client: CID(0), name: "Lerato Mokoena", position: "Principal", email: "lerato@brightfuture.ac.za", cell: "082 111 2233", dept: "Executive", sponsor: true, decisionMaker: true, hr: true, finance: false, billing: false },
      { client: CID(0), name: "James Pillay", position: "Bursar", email: "james@brightfuture.ac.za", cell: "083 445 6677", dept: "Finance", sponsor: false, decisionMaker: false, hr: false, finance: true, billing: true },
      { client: CID(1), name: "Nadia Abrahams", position: "Head of People", email: "nadia@techflow.co.za", cell: "084 998 1122", dept: "Human Resources", sponsor: true, decisionMaker: true, hr: true, finance: false, billing: false },
      { client: CID(1), name: "Chris Adams", position: "CFO", email: "chris@techflow.co.za", cell: "083 220 4411", dept: "Finance", sponsor: false, decisionMaker: true, hr: false, finance: true, billing: true },
      { client: CID(2), name: "Thabo Dlamini", position: "Group HR Director", email: "thabo@nationalschools.org.za", cell: "081 556 7788", dept: "Human Resources", sponsor: true, decisionMaker: true, hr: true, finance: false, billing: false },
      { client: CID(3), name: "Karen Steyn", position: "Owner", email: "karen@greenleafsme.co.za", cell: "082 667 8899", dept: "Executive", sponsor: true, decisionMaker: true, hr: true, finance: true, billing: true },
      { client: CID(4), name: "Peter Botha", position: "Chief People Officer", email: "peter@innovatetalent.co.za", cell: "084 112 3344", dept: "Human Resources", sponsor: true, decisionMaker: true, hr: true, finance: false, billing: false },
      { client: CID(5), name: "Sipho Ndlovu", position: "HR Director", email: "sipho@metrohealth.co.za", cell: "082 334 5566", dept: "Human Resources", sponsor: true, decisionMaker: true, hr: true, finance: true, billing: true }
    ];
    contacts.forEach(x => { x.id = id("contacts"); db.contacts.push(x); });

    // ---------------- Leads ----------------
    const owners = ["Sarah Venter", "David Khumalo", "Priya Naidoo"];
    const leads = [
      { company: "Titan Construction", contact: "Andre Meyer", position: "MD", email: "andre@titan.co.za", phone: "011 555 0101", industry: "Construction", employees: 240, source: "Referral", status: "Qualified" },
      { company: "PureWater Utilities", contact: "Zanele Zulu", position: "Ops Director", email: "zanele@purewater.co.za", phone: "021 555 0202", industry: "Utilities", employees: 520, source: "Website", status: "Discovery Scheduled" },
      { company: "Vantage Media", contact: "Chris Adams", position: "CEO", email: "chris@vantage.co.za", phone: "031 555 0303", industry: "Media", employees: 85, source: "LinkedIn", status: "Proposal Sent" },
      { company: "Horizon Insurance", contact: "Fatima Ismail", position: "Head of Ops", email: "fatima@horizon.co.za", phone: "011 555 0404", industry: "Insurance", employees: 310, source: "Event", status: "Negotiation" },
      { company: "Summit Travel", contact: "Grant Wilson", position: "Founder", email: "grant@summit.co.za", phone: "041 555 0505", industry: "Travel", employees: 45, source: "Cold Outreach", status: "New" },
      { company: "Nexus Pharma", contact: "Dr. Amara Osei", position: "Director", email: "amara@nexuspharma.co.za", phone: "012 555 0606", industry: "Healthcare", employees: 130, source: "Referral", status: "Closed Won" },
      { company: "Quill Publishing", contact: "Ben Carter", position: "Owner", email: "ben@quill.co.za", phone: "021 555 0707", industry: "Media", employees: 30, source: "Website", status: "Closed Lost" }
    ];
    leads.forEach((x, i) => {
      x.id = id("leads");
      x.owner = owners[i % owners.length];
      x.created = daysFromNow(-(10 + i * 7));
      db.leads.push(x);
    });

    // ---------------- Opportunities ----------------
    // HCM SaaS hybrid opportunities = implementation (once-off) + annual subscription (yr1).
    const opps = [
      { client: "Titan Construction", service: "HCM SaaS + Implementation", package: "EVOLUTIX Growth", value: 290000, prob: 60, close: daysFromNow(40), stage: "Proposal" },
      { client: "PureWater Utilities", service: "HCM SaaS + Implementation", package: "EVOLUTIX Enterprise", value: 1120000, prob: 40, close: daysFromNow(70), stage: "Qualification" },
      { client: "Vantage Media", service: "HCM SaaS + Implementation", package: "EVOLUTIX Essential", value: 55000, prob: 75, close: daysFromNow(25), stage: "Proposal" },
      { client: "Horizon Insurance", service: "HCM SaaS + Implementation", package: "EVOLUTIX Professional", value: 505000, prob: 85, close: daysFromNow(15), stage: "Negotiation" },
      { client: "Nexus Pharma", service: "HCM SaaS + Implementation", package: "EVOLUTIX Growth", value: 255000, prob: 100, close: daysFromNow(-5), stage: "Closed Won" },
      { client: "Summit Travel", service: "HCM SaaS + Implementation", package: "EVOLUTIX Essential", value: 31000, prob: 20, close: daysFromNow(90), stage: "Discovery" }
    ];
    opps.forEach((x, i) => {
      x.id = id("opportunities");
      x.owner = owners[i % owners.length];
      db.opportunities.push(x);
    });

    // ---------------- Projects ----------------
    const projects = [
      { client: CID(2), package: "EVOLUTIX Enterprise", lead: "David Khumalo", ba: "Priya Naidoo", start: daysFromNow(-25), goLive: daysFromNow(35), status: "Configuration", progress: 45 },
      { client: CID(5), package: "EVOLUTIX Growth", lead: "Sarah Venter", ba: "Priya Naidoo", start: daysFromNow(-90), goLive: daysFromNow(-10), status: "Hypercare", progress: 96 },
      { client: CID(0), package: "EVOLUTIX Essential", lead: "David Khumalo", ba: "Nomsa Dube", start: daysFromNow(-300), goLive: daysFromNow(-250), status: "Closed", progress: 100 }
    ];
    projects.forEach(x => { x.id = id("projects"); db.projects.push(x); });
    const PID = (n) => projects[n].id;

    // ---------------- Requirements ----------------
    const reqs = [
      { project: PID(0), title: "Employee self-service portal", type: "Functional", status: "In Progress", owner: "Priya Naidoo" },
      { project: PID(0), title: "Payroll integration to SARS eFiling", type: "Integration", status: "Approved", owner: "David Khumalo" },
      { project: PID(0), title: "Monthly headcount report", type: "Reports", status: "Proposed", owner: "Priya Naidoo" },
      { project: PID(0), title: "System availability 99.5%", type: "Non-Functional", status: "Approved", owner: "David Khumalo" },
      { project: PID(1), title: "Fleet tracking dashboard", type: "Business", status: "Tested", owner: "Sarah Venter" },
      { project: PID(1), title: "Load booking workflow", type: "Functional", status: "Closed", owner: "Priya Naidoo" }
    ];
    reqs.forEach(x => { x.id = id("requirements"); db.requirements.push(x); });

    // ---------------- Change Requests ----------------
    const crs = [
      { project: PID(0), number: "CR-001", description: "Add EVOLUTIX Payroll add-on module", costImpact: 45000, timelineImpact: "+2 weeks", status: "Under Review" },
      { project: PID(1), description: "Additional branch / location onboarding", number: "CR-002", costImpact: 18000, timelineImpact: "+3 days", status: "Approved" }
    ];
    crs.forEach(x => { x.id = id("changeRequests"); db.changeRequests.push(x); });

    // ---------------- Support Tickets ----------------
    const tickets = [
      { client: CID(2), contact: "Thabo Dlamini", category: "Incident", priority: "Critical", description: "HCM platform login outage affecting all users", logged: daysFromNow(-1), assignedTo: "Support Team A", status: "Open", slaHours: 4 },
      { client: CID(1), contact: "Chris Adams", category: "Incident", priority: "High", description: "Payroll data export failing", logged: daysFromNow(-2), assignedTo: "Support Team B", status: "In Progress", slaHours: 8 },
      { client: CID(1), contact: "Nadia Abrahams", category: "Enhancement", priority: "Medium", description: "Request for custom headcount report layout", logged: daysFromNow(-5), assignedTo: "Support Team A", status: "Open", slaHours: 24 },
      { client: CID(0), contact: "Lerato Mokoena", category: "Problem", priority: "Low", description: "Slow dashboard loading intermittently", logged: daysFromNow(-8), assignedTo: "Support Team B", status: "Resolved", slaHours: 48 },
      { client: CID(4), contact: "Peter Botha", category: "Incident", priority: "High", description: "Cannot add new employee record", logged: daysFromNow(-3), assignedTo: "Support Team A", status: "Resolved", slaHours: 8 }
    ];
    tickets.forEach(x => { x.id = id("tickets"); db.tickets.push(x); });

    // ---------------- Health Scores ----------------
    const health = [
      { client: CID(0), adoption: 88, satisfaction: 82, support: 70, commercial: 90, engagement: 85, updated: daysFromNow(-10) },
      { client: CID(1), adoption: 75, satisfaction: 80, support: 85, commercial: 78, engagement: 72, updated: daysFromNow(-5) },
      { client: CID(2), adoption: 60, satisfaction: 55, support: 45, commercial: 80, engagement: 50, updated: daysFromNow(-3) },
      { client: CID(4), adoption: 70, satisfaction: 65, support: 72, commercial: 60, engagement: 68, updated: daysFromNow(-15) },
      { client: CID(5), adoption: 82, satisfaction: 88, support: 90, commercial: 85, engagement: 80, updated: daysFromNow(-20) }
    ];
    health.forEach(x => {
      x.id = id("healthScores");
      x.overall = Math.round((x.adoption + x.satisfaction + x.support + x.commercial + x.engagement) / 5);
      x.status = x.overall >= 75 ? "Healthy" : x.overall >= 60 ? "Watch List" : "At Risk";
      db.healthScores.push(x);
    });

    // ---------------- Success Reviews ----------------
    const reviews = [
      { client: CID(0), type: "QBR", date: daysFromNow(-30), owner: "Nomsa Dube", summary: "Strong adoption, expansion into new region discussed.", outcome: "Upsell identified" },
      { client: CID(1), type: "Customer Success Review", date: daysFromNow(-14), owner: "Nomsa Dube", summary: "Hypercare going smoothly, minor training gaps.", outcome: "Action plan agreed" },
      { client: CID(2), type: "Customer Success Review", date: daysFromNow(-7), owner: "Nomsa Dube", summary: "Recent outages hurting satisfaction. Escalation plan set.", outcome: "At-risk mitigation" }
    ];
    reviews.forEach(x => { x.id = id("successReviews"); db.successReviews.push(x); });

    // ---------------- Renewals ----------------
    const renewals = [
      { client: CID(0), end: clients[0].end, value: clients[0].acv, probability: 85, upsell: "EVOLUTIX Payroll add-on", status: "In Progress", owner: "Nomsa Dube" },
      { client: CID(1), end: clients[1].end, value: clients[1].acv, probability: 90, upsell: "Upgrade to Professional plan", status: "In Progress", owner: "Nomsa Dube" },
      { client: CID(2), end: clients[2].end, value: clients[2].acv, probability: 75, upsell: "Compliance Management module", status: "Not Started", owner: "Nomsa Dube" }
    ];
    renewals.forEach(x => { x.id = id("renewals"); db.renewals.push(x); });

    // ---------------- Offboarding ----------------
    // All HCM SaaS clients are currently Active - no offboardings in the portfolio.
    const off = [];
    off.forEach(x => { x.id = id("offboardings"); db.offboardings.push(x); });

    // ---------------- Documents ----------------
    const docFolders = Documents_FOLDER_KEYS();
    const sampleDocs = [
      { client: CID(2), folder: "02 Contracts", name: "SaaS Agreement - National Schools Trust.pdf", type: "SaaS Agreement", version: "v2.1", size: "842 KB", uploadedBy: "Sarah Venter", expiry: daysFromNow(220) },
      { client: CID(2), folder: "02 Contracts", name: "SLA - National Schools Trust.pdf", type: "SLA", version: "v1.0", size: "410 KB", uploadedBy: "Sarah Venter", expiry: daysFromNow(220) },
      { client: CID(0), folder: "06 Customer Success", name: "QBR Q2 Report - Bright Future Academy.pdf", type: "QBR", version: "v1.0", size: "1.2 MB", uploadedBy: "Nomsa Dube", expiry: null },
      { client: CID(1), folder: "02 Contracts", name: "SaaS Agreement - TechFlow Solutions.pdf", type: "SaaS Agreement", version: "v1.3", size: "756 KB", uploadedBy: "David Khumalo", expiry: daysFromNow(80) },
      { client: CID(2), folder: "07 Support", name: "Incident Log - Platform Login Outage.docx", type: "Incident", version: "v1.0", size: "88 KB", uploadedBy: "Support Team A", expiry: null },
      { client: CID(4), folder: "03 Project Documents", name: "Requirements Register - Innovate Talent Co.xlsx", type: "Requirements Register", version: "v0.9", size: "220 KB", uploadedBy: "Priya Naidoo", expiry: null },
      { client: CID(0), folder: "01 Sales", name: "Signed Proposal - Bright Future Academy.pdf", type: "Proposal", version: "v1.0", size: "980 KB", uploadedBy: "David Khumalo", expiry: null }
    ];
    sampleDocs.forEach(x => {
      x.id = id("documents");
      x.uploaded = daysFromNow(-Math.floor(Math.random() * 60) - 1);
      x.downloads = [];
      x.history = [{ version: x.version, date: x.uploaded, by: x.uploadedBy }];
      db.documents.push(x);
    });

    db.counters = {};
    Object.keys(c).forEach(k => {
      const prefix = k.toUpperCase().slice(0, 3);
      db.counters[prefix] = c[k];
    });
  }

  // folder key list also used by documents module (declared here to avoid load-order issues)
  function Documents_FOLDER_KEYS() {
    return ["01 Sales", "02 Contracts", "03 Project Documents", "04 Data Migration",
      "05 Go-Live", "06 Customer Success", "07 Support", "08 Offboarding"];
  }

  return { populate };
})();
