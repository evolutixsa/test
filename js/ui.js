/* ============================================================
   Evolutix CRM - Shared UI utilities
   Modal, toast, table renderer, form renderer, badge helpers.
   ============================================================ */
const UI = (function () {
  function esc(s) {
    if (s === null || s === undefined) return "";
    return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  function openModal(title, bodyHtml, wide) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = bodyHtml;
    const modal = document.querySelector("#modal-overlay .modal");
    modal.classList.toggle("wide", !!wide);
    document.getElementById("modal-overlay").classList.remove("hidden");
  }
  function closeModal() { document.getElementById("modal-overlay").classList.add("hidden"); }

  function closeAlerts() {
    document.getElementById("alerts-drawer").classList.add("hidden");
    document.getElementById("drawer-overlay").classList.add("hidden");
  }

  // badge helper
  const BADGE_MAP = {
    // lead / opp
    "New": "b-gray", "Qualified": "b-blue", "Discovery Scheduled": "b-blue",
    "Proposal Sent": "b-amber", "Negotiation": "b-amber", "Closed Won": "b-green", "Closed Lost": "b-red",
    "Discovery": "b-blue", "Qualification": "b-blue", "Proposal": "b-amber",
    // SaaS plans
    "EVOLUTIX Essential": "b-gray", "EVOLUTIX Growth": "b-blue",
    "EVOLUTIX Professional": "b-purple", "EVOLUTIX Enterprise": "b-green",
    // client
    "Active": "b-green", "Implementing": "b-blue", "Hypercare": "b-purple",
    "Support": "b-blue", "Renewal Pending": "b-amber", "Offboarded": "b-gray",
    // project
    "Design": "b-blue", "Configuration": "b-blue", "Migration": "b-amber",
    "UAT": "b-amber", "Training": "b-purple", "Go-Live": "b-green", "Closed": "b-gray",
    // requirement / CR
    "Proposed": "b-gray", "Approved": "b-green", "In Progress": "b-blue",
    "Ready for Testing": "b-amber", "Tested": "b-green", "Under Review": "b-amber",
    "Rejected": "b-red", "Implemented": "b-green",
    // priority
    "Critical": "b-red", "High": "b-amber", "Medium": "b-blue", "Low": "b-gray",
    // ticket
    "Open": "b-amber", "Resolved": "b-green",
    // health
    "Healthy": "b-green", "Watch List": "b-amber", "At Risk": "b-red",
    // offboarding
    "Requested": "b-amber", "Completed": "b-green",
    "Not Started": "b-gray"
  };
  function badge(text) {
    const cls = BADGE_MAP[text] || "b-gray";
    return `<span class="badge ${cls}">${esc(text)}</span>`;
  }

  function fmtDate(s) {
    if (!s) return "—";
    const d = new Date(s);
    return d.toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" });
  }

  // ---- Table builder ----
  // cols: [{key, label, render?(row)}], rows, opts:{rowClick(id), actions(row)->html}
  function table(cols, rows, opts) {
    opts = opts || {};
    if (!rows.length) {
      return `<div class="empty"><div class="big">📭</div>No records yet.</div>`;
    }
    const head = cols.map(c => `<th>${esc(c.label)}</th>`).join("") + (opts.actions ? "<th>Actions</th>" : "");
    const body = rows.map(r => {
      const clickAttr = opts.rowClick ? ` style="cursor:pointer" onclick="${opts.rowClick}('${r.id}')"` : "";
      const cells = cols.map(c => `<td>${c.render ? c.render(r) : esc(r[c.key])}</td>`).join("");
      const act = opts.actions ? `<td><div class="row-actions" onclick="event.stopPropagation()">${opts.actions(r)}</div></td>` : "";
      return `<tr${clickAttr}>${cells}${act}</tr>`;
    }).join("");
    return `<div class="panel"><div class="table-wrap"><table class="data"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
  }

  // ---- Form builder ----
  // fields: [{name,label,type,options?,value?,required?,full?,hint?}]
  function form(fields, formId) {
    const inner = fields.map(f => {
      const req = f.required ? " required" : "";
      const val = f.value !== undefined && f.value !== null ? f.value : "";
      let control;
      if (f.type === "select") {
        control = `<select name="${f.name}"${req}>${(f.options || []).map(o =>
          `<option value="${esc(o)}"${String(o) === String(val) ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
      } else if (f.type === "textarea") {
        control = `<textarea name="${f.name}"${req}>${esc(val)}</textarea>`;
      } else if (f.type === "checkbox") {
        control = `<label style="flex-direction:row;display:flex;align-items:center;gap:8px;font-weight:400"><input type="checkbox" name="${f.name}"${val ? " checked" : ""} style="width:auto"/> ${esc(f.checkLabel || "Yes")}</label>`;
      } else {
        control = `<input type="${f.type || "text"}" name="${f.name}" value="${esc(val)}"${req}/>`;
      }
      const label = f.type === "checkbox" ? f.label : `<label>${esc(f.label)}${f.required ? " *" : ""}</label>`;
      const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : "";
      return `<div class="field${f.full ? " full" : ""}">${f.type === "checkbox" ? "" : label}${control}${hint}</div>`;
    }).join("");
    return `<form id="${formId}"><div class="form-grid">${inner}</div>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost" onclick="UI.closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Save</button>
      </div></form>`;
  }

  function readForm(formId) {
    const el = document.getElementById(formId);
    const data = {};
    el.querySelectorAll("input, select, textarea").forEach(f => {
      if (!f.name) return;
      if (f.type === "checkbox") data[f.name] = f.checked;
      else if (f.type === "number") data[f.name] = f.value === "" ? null : Number(f.value);
      else data[f.name] = f.value;
    });
    return data;
  }

  // permission-guarded action button
  function actionBtn(label, onclick, module, verb, danger) {
    const role = App.currentRole();
    if (module && verb && !RBAC.can(role, module, verb)) return "";
    return `<button class="link-btn${danger ? " danger" : ""}" onclick="${onclick}">${esc(label)}</button>`;
  }

  return { esc, toast, openModal, closeModal, closeAlerts, badge, fmtDate, table, form, readForm, actionBtn };
})();
