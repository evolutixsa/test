/* ============================================================
   Module: Document Management
   Per-client secure repository with standard folder structure,
   drag & drop, version control, expiry alerts, download history.
   ============================================================ */
(function () {
  const MOD = "documents";
  const FOLDERS = {
    "01 Sales": ["NDA", "Proposal", "Quotations"],
    "02 Contracts": ["MSA", "SaaS Agreement", "SLA", "DPA", "POPIA Documents"],
    "03 Project Documents": ["Requirements Register", "RAID Log", "Change Requests", "UAT Sign-Off"],
    "04 Data Migration": ["Data Templates", "Migration Sign-Off"],
    "05 Go-Live": ["Go-Live Checklist", "Approvals"],
    "06 Customer Success": ["Customer Success Reviews", "QBRs", "Client Health Reports"],
    "07 Support": ["Incidents", "Problems", "Enhancements"],
    "08 Offboarding": ["Exit Documents", "Data Export Confirmation"]
  };
  const FOLDER_KEYS = Object.keys(FOLDERS);
  let state = { clientId: null, folder: FOLDER_KEYS[0] };

  function render() {
    const clients = Store.all("clients");
    if (!state.clientId && clients.length) state.clientId = clients[0].id;
    const selector = `<div class="toolbar">
      <label style="font-weight:600;font-size:13px">Client Repository:</label>
      <select id="doc-client">${clients.map(c => `<option value="${c.id}"${state.clientId === c.id ? " selected" : ""}>${UI.esc(c.name)}</option>`).join("")}</select>
      <div class="spacer"></div>
    </div>`;
    return selector + `<div id="doc-repo">${repo(state.clientId)}</div>`;
  }

  function repo(clientId) {
    if (!clientId) return `<div class="empty">No clients available.</div>`;
    const canUpload = RBAC.can(App.currentRole(), MOD, "create");
    const tree = FOLDER_KEYS.map(f => {
      const count = Store.where("documents", d => d.client === clientId && d.folder === f).length;
      return `<li class="folder-item${state.folder === f ? " active" : ""}" onclick="Documents.selectFolder('${f}')">
        <span>📁 ${UI.esc(f)}</span><span class="folder-count">${count}</span></li>`;
    }).join("");

    const docs = Store.where("documents", d => d.client === clientId && d.folder === state.folder);
    const dropzone = canUpload ? `<div class="dropzone" id="dropzone">
      <div style="font-size:26px">⬆️</div>
      <strong>Drag &amp; drop files here</strong> or click to upload<br>
      <span style="font-size:12px">Files are registered with version control into “${UI.esc(state.folder)}”</span>
    </div>` : "";

    const suggested = FOLDERS[state.folder].map(t => `<span class="badge b-gray" style="margin:2px">${UI.esc(t)}</span>`).join("");

    const cols = [
      { key: "name", label: "Document", render: r => `📄 ${UI.esc(r.name)}` },
      { key: "type", label: "Type", render: r => UI.badge(r.type) },
      { key: "version", label: "Version" },
      { key: "size", label: "Size" },
      { key: "uploaded", label: "Uploaded", render: r => UI.fmtDate(r.uploaded) },
      { key: "uploadedBy", label: "By" },
      { key: "expiry", label: "Expiry", render: r => expiryCell(r) },
      { key: "dl", label: "Downloads", render: r => (r.downloads ? r.downloads.length : 0) }
    ];
    const actions = (r) =>
      UI.actionBtn("Download", `Documents.download('${r.id}')`, MOD, "view") +
      UI.actionBtn("New Version", `Documents.newVersion('${r.id}')`, MOD, "edit") +
      UI.actionBtn("History", `Documents.history('${r.id}')`, MOD, "view") +
      UI.actionBtn("Delete", `Documents.del('${r.id}')`, MOD, "delete", true);

    const list = docs.length ? UI.table(cols, docs, { actions })
      : `<div class="panel"><div class="empty"><div class="big">📂</div>No documents in this folder yet.</div></div>`;

    return `<div class="doc-layout">
      <div class="panel"><div class="panel-head"><h3>Folders</h3></div>
        <div class="panel-body"><ul class="folder-tree">${tree}</ul></div></div>
      <div>
        <div class="panel"><div class="panel-head"><h3>${UI.esc(state.folder)}</h3>
          <span class="sub">Suggested types</span></div>
          <div class="panel-body">
            <div class="pill-row" style="margin-bottom:14px">${suggested}</div>
            ${dropzone}
          </div></div>
        ${list}
      </div>
    </div>`;
  }

  function expiryCell(r) {
    if (!r.expiry) return "—";
    const d = Store.daysUntil(r.expiry);
    if (d < 0) return `<span class="badge b-red">Expired</span>`;
    if (d <= 60) return `<span class="badge b-amber">${d}d left</span>`;
    return UI.fmtDate(r.expiry);
  }

  function afterRender() {
    const sel = document.getElementById("doc-client");
    if (sel) sel.onchange = (e) => { state.clientId = e.target.value; rerender(); };
    wireDropzone();
  }

  function rerender() {
    const host = document.getElementById("doc-repo");
    if (host) { host.innerHTML = repo(state.clientId); wireDropzone(); }
    else App.refresh();
  }

  function wireDropzone() {
    const dz = document.getElementById("dropzone");
    if (!dz) return;
    dz.onclick = () => uploadDialog();
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add("drag"); };
    dz.ondragleave = () => dz.classList.remove("drag");
    dz.ondrop = (e) => {
      e.preventDefault(); dz.classList.remove("drag");
      const files = Array.from(e.dataTransfer.files);
      files.forEach(f => registerFile(f.name, humanSize(f.size)));
      UI.toast(`${files.length} file(s) uploaded`);
      rerender(); App.refreshAlerts();
    };
  }

  function selectFolder(f) { state.folder = f; rerender(); }

  function uploadDialog() {
    const types = FOLDERS[state.folder];
    const body = `<form id="doc-form"><div class="form-grid">
      <div class="field full"><label>File name *</label><input name="name" placeholder="e.g. MSA - ClientName.pdf" required/></div>
      <div class="field"><label>Document type</label><select name="type">${types.map(t => `<option>${t}</option>`).join("")}</select></div>
      <div class="field"><label>Version</label><input name="version" value="v1.0"/></div>
      <div class="field"><label>Expiry date (optional)</label><input type="date" name="expiry"/></div>
      <div class="field"><label>Size</label><input name="size" value="256 KB"/></div>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-ghost" onclick="UI.closeModal()">Cancel</button>
      <button type="submit" class="btn btn-primary">Upload</button>
    </div></form>`;
    UI.openModal("Upload to " + state.folder, body);
    document.getElementById("doc-form").onsubmit = (e) => {
      e.preventDefault();
      const d = UI.readForm("doc-form");
      registerFile(d.name, d.size, d.type, d.version, d.expiry);
      UI.closeModal(); UI.toast("Document uploaded"); rerender(); App.refreshAlerts();
    };
  }

  function registerFile(name, size, type, version, expiry) {
    const rec = {
      id: Store.nextId("DOC"), client: state.clientId, folder: state.folder,
      name, type: type || FOLDERS[state.folder][0], version: version || "v1.0",
      size: size || "—", uploaded: new Date().toISOString().slice(0, 10),
      uploadedBy: App.currentRole() && Store.getSession() ? Store.getSession().name : "User",
      expiry: expiry || null, downloads: [],
      history: [{ version: version || "v1.0", date: new Date().toISOString().slice(0, 10), by: Store.getSession().name }]
    };
    Store.insert("documents", rec);
  }

  function newVersion(id) {
    const doc = Store.find("documents", id);
    const num = (doc.history.length + 1);
    const ver = "v" + num + ".0";
    doc.history.push({ version: ver, date: new Date().toISOString().slice(0, 10), by: Store.getSession().name });
    Store.update("documents", id, { version: ver, history: doc.history, uploaded: new Date().toISOString().slice(0, 10) });
    UI.toast("New version " + ver + " registered");
    rerender();
  }

  function download(id) {
    const doc = Store.find("documents", id);
    doc.downloads = doc.downloads || [];
    doc.downloads.push({ by: Store.getSession().name, at: new Date().toISOString() });
    Store.update("documents", id, { downloads: doc.downloads });
    UI.toast("Download logged (demo). " + doc.downloads.length + " total downloads");
    rerender();
  }

  function history(id) {
    const doc = Store.find("documents", id);
    const versions = doc.history.map(h => `<tr><td>${UI.esc(h.version)}</td><td>${UI.fmtDate(h.date)}</td><td>${UI.esc(h.by)}</td></tr>`).join("");
    const dls = (doc.downloads || []).map(d => `<tr><td>${UI.esc(d.by)}</td><td>${UI.fmtDate(d.at)}</td></tr>`).join("") || `<tr><td colspan="2" style="color:#5a6a85">No downloads yet</td></tr>`;
    UI.openModal("History — " + doc.name, `
      <h4 style="margin-bottom:8px">Version Control</h4>
      <table class="data"><thead><tr><th>Version</th><th>Date</th><th>By</th></tr></thead><tbody>${versions}</tbody></table>
      <h4 style="margin:18px 0 8px">Download History</h4>
      <table class="data"><thead><tr><th>User</th><th>When</th></tr></thead><tbody>${dls}</tbody></table>
    `);
  }

  function del(id) { if (confirm("Delete this document?")) { Store.remove("documents", id); UI.toast("Deleted"); rerender(); } }

  function humanSize(bytes) {
    if (!bytes) return "—";
    const kb = bytes / 1024;
    return kb > 1024 ? (kb / 1024).toFixed(1) + " MB" : Math.round(kb) + " KB";
  }

  // embed for client detail: renders repository scoped to that client
  function embedForClient(clientId) {
    state.clientId = clientId;
    // must defer wiring until DOM injected -> hook via microtask
    setTimeout(wireDropzone, 0);
    return `<div id="doc-repo">${repo(clientId)}</div>`;
  }

  window.Documents = { selectFolder, download, newVersion, history, del, embedForClient };
  App.register(MOD, { render, afterRender, subtitle: "Secure per-client document repository with version control" });
})();
