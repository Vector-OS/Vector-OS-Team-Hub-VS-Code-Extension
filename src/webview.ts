import * as vscode from 'vscode';
import { AppState, TeamGroup, TeamMember, TeamTask } from './models';

export function renderDashboardHtml(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, state: AppState): string {
  const nonce = getNonce();
  const teams = encodeData(state.teams);
  const users = encodeData(state.users);
  const tasks = encodeData(state.tasks);
  const currentUser = getCurrentUser(state);

  return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${panel.webview.cspSource} https:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
    <style>
      ${dashboardStyles()}
    </style>
    <title>Vector Team Hub</title>
  </head>
  <body>
    <main class="shell" data-role="${currentUser?.role ?? 'guest'}">
      <section class="hero">
        <div>
          <p class="eyebrow">Vector OS Team Hub</p>
          <h1>Plan work, keep momentum, and help the team execute day by day.</h1>
          <p class="lede">Create teams, assign dated tasks, and give members a clear daily path with analytics and guidance.</p>
        </div>
        <div class="status-card">
          <span>Active user</span>
          <strong>${currentUser ? escapeHtml(currentUser.name) : 'Not signed in'}</strong>
          <small>${currentUser ? `${escapeHtml(currentUser.role)} · ${escapeHtml(currentUser.authProviderId ?? 'local')}` : 'Sign in with Microsoft or Google to continue.'}</small>
        </div>
      </section>

      <section class="grid">
        <article class="panel form-panel">
          <h2>Quick actions</h2>
          <div class="actions">
            <button data-command="signInMicrosoft">Sign in with Microsoft</button>
            <button data-command="signInGoogle">Sign in with Google</button>
            <button data-command="signOut">Sign out</button>
            <button data-command="createTeam">Create team</button>
            <button data-command="addMember">Add member</button>
            <button data-command="assignTask">Assign task</button>
          </div>

          <div class="helper-box">
            <h3>How this helps</h3>
            <p>Work is organized by team, member, date, and priority. The dashboard highlights overdue tasks, progress, and what the next step should be.</p>
          </div>
        </article>

        <article class="panel analytics-panel">
          <h2>Task analytics</h2>
          <div class="metrics">
            ${renderMetrics(state.tasks)}
          </div>
          <div class="insight-list">
            ${renderInsights(state.tasks, state.users, state.teams)}
          </div>
        </article>
      </section>

      <section class="grid three">
        <article class="panel">
          <h2>Teams</h2>
          <div class="list">${renderTeams(state.teams, state.users, state.tasks)}</div>
        </article>
        <article class="panel">
          <h2>Members</h2>
          <div class="list">${renderMembers(state.users, state.tasks)}</div>
        </article>
        <article class="panel">
          <h2>Daily tasks</h2>
          <div class="list">${renderTasks(state.tasks, state.users, state.teams)}</div>
        </article>
      </section>
    </main>
    <script nonce="${nonce}" type="application/json" id="state-teams">${teams}</script>
    <script nonce="${nonce}" type="application/json" id="state-users">${users}</script>
    <script nonce="${nonce}" type="application/json" id="state-tasks">${tasks}</script>
    <script nonce="${nonce}">
      (() => {
        const vscode = acquireVsCodeApi();
        document.querySelectorAll('button[data-command]').forEach(button => {
          button.addEventListener('click', () => {
            vscode.postMessage({
              command: button.getAttribute('data-command'),
              value: button.getAttribute('data-value')
            });
          });
        });
      })();
    </script>
  </body>
  </html>`;
}

function renderMetrics(tasks: TeamTask[]): string {
  const done = tasks.filter(task => task.status === 'done').length;
  const doing = tasks.filter(task => task.status === 'doing').length;
  const todo = tasks.filter(task => task.status === 'todo').length;
  const overdue = tasks.filter(task => new Date(task.dueDate).getTime() < Date.now() && task.status !== 'done').length;

  return [
    metric('Done', done),
    metric('In progress', doing),
    metric('To do', todo),
    metric('Overdue', overdue)
  ].join('');
}

function renderInsights(tasks: TeamTask[], users: TeamMember[], teams: TeamGroup[]): string {
  const nextDue = [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const busiestTeam = teams
    .map(team => ({ team, count: team.taskIds.length }))
    .sort((a, b) => b.count - a.count)[0];
  const assigneeCount = users.length;

  return [
    insight('Next deadline', nextDue ? `${nextDue.title} due ${formatDate(nextDue.dueDate)}` : 'No tasks scheduled yet.'),
    insight('Team load', busiestTeam ? `${busiestTeam.team.name} has ${busiestTeam.count} tasks.` : 'No teams yet.'),
    insight('Coverage', `${assigneeCount} user${assigneeCount === 1 ? '' : 's'} ready for assignment.`)
  ].join('');
}

function renderTeams(teams: TeamGroup[], members: TeamMember[], tasks: TeamTask[]): string {
  if (!teams.length) {
    return emptyState('No teams yet', 'Create a team to start organizing work.');
  }

  return teams
    .map(team => {
      const memberNames = team.memberIds
        .map(memberId => members.find(member => member.id === memberId)?.name)
        .filter(Boolean)
        .join(', ') || 'No members yet';
      const teamTasks = tasks.filter(task => task.teamId === team.id).length;
      return `<div class="card-row"><strong>${escapeHtml(team.name)}</strong><span>${teamTasks} tasks</span><small>${escapeHtml(team.focus ?? 'General focus')} · ${escapeHtml(memberNames)}</small></div>`;
    })
    .join('');
}

function renderMembers(members: TeamMember[], tasks: TeamTask[]): string {
  if (!members.length) {
    return emptyState('No members yet', 'Add members so tasks can be assigned by owner and due date.');
  }

  return members
    .map(member => {
      const memberTasks = tasks.filter(task => task.assigneeId === member.id);
      const openCount = memberTasks.filter(task => task.status !== 'done').length;
      return `<div class="card-row"><strong>${escapeHtml(member.name)}</strong><span>${openCount} open</span><small>${escapeHtml(member.role)} · ${escapeHtml(member.authAccountLabel ?? member.username ?? 'No login linked')} · ${escapeHtml(member.email ?? 'No email provided')}</small></div>`;
    })
    .join('');
}

function renderTasks(tasks: TeamTask[], users: TeamMember[], teams: TeamGroup[]): string {
  if (!tasks.length) {
    return emptyState('No tasks yet', 'Assign the first task with a due date and priority.');
  }

  return tasks
    .slice(0, 8)
    .map(task => {
      const member = users.find(entry => entry.id === task.assigneeId);
      const team = teams.find(entry => entry.id === task.teamId);
      return `<div class="card-row task ${task.status}"><strong>${escapeHtml(task.title)}</strong><span>${task.priority}</span><small>${escapeHtml(team?.name ?? 'Unknown team')} · ${escapeHtml(member?.name ?? 'Unassigned')} · ${formatDate(task.dueDate)}</small></div>`;
    })
    .join('');
}

function metric(label: string, value: number): string {
  return `<div class="metric"><strong>${value}</strong><span>${label}</span></div>`;
}

function insight(title: string, body: string): string {
  return `<div class="insight"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(body)}</p></div>`;
}

function emptyState(title: string, body: string): string {
  return `<div class="empty"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(body)}</p></div>`;
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));
}

function getNonce(): string {
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

function encodeData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCurrentUser(state: AppState): TeamMember | undefined {
  return state.users.find(user => user.id === state.currentUserId);
}

function dashboardStyles(): string {
  return `
    :root { color-scheme: dark; }
    body {
      margin: 0;
      font-family: "Segoe UI", sans-serif;
      background: radial-gradient(circle at top left, rgba(97, 190, 255, 0.18), transparent 30%), linear-gradient(180deg, #0b1020 0%, #0f172a 100%);
      color: #e5eef8;
    }
    .shell { padding: 28px; max-width: 1380px; margin: 0 auto; }
    .hero { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(260px, 0.7fr); gap: 24px; align-items: stretch; }
    .eyebrow { text-transform: uppercase; letter-spacing: 0.24em; color: #7fc7ff; font-size: 0.72rem; margin: 0 0 10px; }
    h1 { font-size: clamp(2rem, 4vw, 4rem); line-height: 1.02; margin: 0; max-width: 12ch; }
    .lede { max-width: 60ch; color: #b7c9da; font-size: 1.02rem; margin-top: 14px; }
    .status-card, .panel { background: rgba(11, 17, 32, 0.72); border: 1px solid rgba(131, 173, 214, 0.18); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28); backdrop-filter: blur(18px); border-radius: 20px; }
    .status-card { padding: 20px; display: grid; gap: 10px; align-content: center; }
    .status-card strong { font-size: 2rem; }
    .status-card span, .status-card small, .insight p, .card-row small, .empty p { color: #9fb0c1; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin-top: 22px; }
    .grid.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .panel { padding: 20px; }
    .panel h2 { margin: 0 0 16px; font-size: 1.1rem; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; }
    button { appearance: none; border: 0; border-radius: 999px; padding: 10px 14px; font: inherit; color: #f5f9ff; background: linear-gradient(135deg, #2f7cf6, #56c3ff); cursor: pointer; }
    button:hover { filter: brightness(1.06); }
    .helper-box { margin-top: 18px; border-radius: 16px; padding: 16px; background: rgba(96, 174, 255, 0.08); border: 1px solid rgba(131, 173, 214, 0.12); }
    .metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .metric { padding: 14px; border-radius: 16px; background: rgba(255, 255, 255, 0.03); }
    .metric strong { display: block; font-size: 1.8rem; }
    .insight-list, .list { display: grid; gap: 10px; margin-top: 14px; }
    .insight, .card-row, .empty { padding: 14px; border-radius: 16px; background: rgba(255, 255, 255, 0.03); }
    .card-row { display: grid; gap: 4px; }
    .card-row span { color: #8bd1ff; font-size: 0.84rem; }
    .card-row.task.done { opacity: 0.7; }
    @media (max-width: 1024px) { .hero, .grid, .grid.three, .metrics { grid-template-columns: 1fr; } }
  `;
}