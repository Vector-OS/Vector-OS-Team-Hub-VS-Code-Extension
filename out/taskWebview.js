"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderTaskCreatorHtml = renderTaskCreatorHtml;
function renderTaskCreatorHtml(panel, extensionUri, state) {
    const nonce = getNonce();
    const teams = encodeData(state.teams);
    const users = encodeData(state.users);
    return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
    <title>Task Creator</title>
    <style>
      body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 18px; }
      label { display:block; margin-top:8px; font-size:0.9rem; }
      input, textarea, select { width:100%; padding:8px; margin-top:6px; border-radius:6px; border:1px solid rgba(128,128,128,0.14); background:var(--vscode-editor-background); color:var(--vscode-foreground); }
      button { margin-top:12px; padding:10px 14px; border-radius:8px; border:0; background:linear-gradient(90deg,#2f7cf6,#56c3ff); color:white; cursor:pointer; }
    </style>
  </head>
  <body>
    <h2>Create Task</h2>
    <label>Title<input id="title" /></label>
    <label>Description<textarea id="description" rows="4"></textarea></label>
    <label>Due date<input id="dueDate" placeholder="YYYY-MM-DD" /></label>
    <label>Team<select id="team"></select></label>
    <label>Assignee<select id="assignee"></select></label>
    <label>Priority<select id="priority"><option>low</option><option selected>medium</option><option>high</option></select></label>
    <label>Status<select id="status"><option selected>todo</option><option>doing</option><option>done</option></select></label>
    <button id="submit">Create Task</button>

    <script nonce="${nonce}">
      const teams = ${teams};
      const users = ${users};
      const teamEl = document.getElementById('team');
      const assigneeEl = document.getElementById('assignee');

      (teams || []).forEach(t => { const opt = document.createElement('option'); opt.value = t.id; opt.textContent = t.name; teamEl.appendChild(opt); });
      (users || []).forEach(u => { const opt = document.createElement('option'); opt.value = u.id; opt.textContent = u.name; assigneeEl.appendChild(opt); });

      const vscode = acquireVsCodeApi();
      document.getElementById('submit').addEventListener('click', () => {
        const payload = {
          title: document.getElementById('title').value,
          description: document.getElementById('description').value,
          dueDate: document.getElementById('dueDate').value,
          teamId: document.getElementById('team').value || undefined,
          assigneeId: document.getElementById('assignee').value || undefined,
          priority: document.getElementById('priority').value,
          status: document.getElementById('status').value
        };
        vscode.postMessage({ command: 'submitTask', payload });
      });
    </script>
  </body>
  </html>`;
}
function getNonce() {
    return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}
function encodeData(value) {
    return JSON.stringify(value).replace(/</g, '\\u003c');
}
//# sourceMappingURL=taskWebview.js.map