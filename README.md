# Evolutix CRM — Client Relationship Management & Customer Success Platform

A centralised solution for managing the entire customer lifecycle:

**Lead → Opportunity → Proposal → Client → Implementation → Go-Live → Support → Renewal → Offboarding**

Built as a zero-dependency browser application (HTML + CSS + vanilla JavaScript). No build step, no server, no installs. Data persists locally in the browser via `localStorage`.

---

## Running the app

Double-click `index.html` (or open it in any modern browser).

On the login screen, pick a role to preview the platform under that role's permissions. Everything you change (add/edit/delete records, upload documents, etc.) is saved to your browser automatically.

To reset the demo data, open the browser console and run `Store.resetAll()`, then refresh.

---

## Main navigation (the CRM module)

Dashboard · Leads · Opportunities · Clients · Contacts · Documents · Projects · Support · Customer Success · Renewals · Offboarding · Reports

---

## Architecture

| File | Responsibility |
|------|----------------|
| `index.html` | App shell, navigation, modal/drawer/toast containers |
| `css/styles.css` | All styling (theme, layout, components, charts) |
| `js/store.js` | Persistent data store (localStorage), CRUD, derived metrics (MRR/ARR/churn) |
| `js/seed.js` | Rich demo dataset spanning the full lifecycle |
| `js/rbac.js` | 8 roles with per-module view/create/edit/delete permissions |
| `js/charts.js` | Lightweight SVG/CSS charts (bar, hbar, donut, line) — no libraries |
| `js/ui.js` | Shared UI: modal, toast, table builder, form builder, badges |
| `js/app.js` | Controller: auth/session, routing, and the automation/alerts engine |
| `js/modules/*.js` | One file per functional module |

---

## Specification → implementation map (final validation)

| # | Requirement | Where |
|---|-------------|-------|
| 1 | Full lead-to-client lifecycle | Leads → `Convert` → Opportunities → `→ Client` → Clients → Projects → Support → Renewals → Offboarding |
| 2 | Client document repository | Documents module + per-client repository on the client 360 view |
| 3 | Implementation governance docs | Standard 8-folder structure (Sales, Contracts, Project, Data Migration, Go-Live, Customer Success, Support, Offboarding) |
| 4 | Customer success processes | Customer Success module: health scorecards (Adoption/Satisfaction/Support/Commercial/Engagement, 0–100, Healthy/Watch List/At Risk), Success Reviews & QBRs |
| 5 | Renewals tracked | Renewals module auto-surfaces contracts at 90/60/30 days, renewal tasks, probability, upsell, weighted forecast dashboard |
| 6 | Offboarding tracked | Offboarding module: termination date, exit reason, data export/deletion/access-removal checklist, status |
| 7 | Reporting dashboards | Reports module: Sales, Client, Support, Customer Success, Project reports |
| 8 | Role-based security | `rbac.js` — 8 roles enforced on nav, buttons, and module access |
| 9 | Documents uploaded & linked to clients | Drag & drop upload, version control, expiry alerts, download history, all scoped per client |
| 10 | Full operating model | Dashboard KPIs + automation alerts tie governance, delivery, success and support together |

### Modules in detail

- **Dashboard** — 10 KPI cards (Leads, Opportunities, Active Clients, Active Implementations, MRR, ARR, Open Tickets, Upcoming Renewals, At-Risk Clients, Churn Rate) and 7 charts (lead pipeline, opportunity value, revenue by client, clients by industry, ticket trends, health trend, renewal forecast).
- **Leads** — Full register with the 7 defined statuses; convert to opportunity.
- **Opportunities** — 6 stages; **Weighted Revenue = Value × Probability %**; promote Closed Won to a client.
- **Clients** — Register with all defined fields; 360° client view with tabs for Overview, Contacts, Documents, Projects, Support, Success & Renewal, plus a health ring.
- **Contacts** — Multiple contacts per client with Sponsor / Decision Maker / HR / Finance / Billing flags.
- **Documents** — Per-client library, standard folders, drag & drop, version control, expiry alerts, download history, permission-gated actions.
- **Projects** — Implementation register with the 9 stages; embedded **Requirements Register**, **Change Request Register**, and a **RAID Log** (Risks, Issues, Dependencies, Milestones); progress tracking.
- **Support** — Helpdesk with categories, 4 priorities, and **Evolutix SLA compliance** (Critical 4h / High 8h / Medium 24h / Low 48h) with On Track / At Risk / Breached states.
- **Customer Success** — Health scorecards and Success Reviews/QBRs.
- **Renewals** — 90/60/30-day auto detection, renewal tasks, probability, upsell/additional modules & services, weighted forecast.
- **Offboarding** — Exit workflow with data-handling checklist; completing it marks the client Offboarded.
- **Reports** — Sales, Client, Support, Customer Success (incl. churn analysis) and Project (incl. go-live forecast & RAID summary).

### Automation & alerts (bell icon, top-right)

Contract expiry · SLA breaches · upcoming go-lives · open high-priority issues · missing sign-offs · outstanding/expiring documents · at-risk clients.

---

## Future phase (designed for)

The data model and modular architecture are structured to support: multi-tenant architecture, e-signatures, Outlook/Teams/SharePoint integration, automated proposal & contract generation, and AI-powered customer health insights. Each concern is isolated (store, RBAC, modules) so these can be layered on without re-architecting.
