"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const store_1 = require("./store");
const webview_1 = require("./webview");
const taskWebview_1 = require("./taskWebview");
function activate(context) {
    const store = new store_1.TeamStore(context);
    let dashboardPanel;
    const sidebarProvider = new TeamSidebarProvider(store);
    const refresh = async () => {
        if (dashboardPanel) {
            dashboardPanel.webview.html = (0, webview_1.renderDashboardHtml)(dashboardPanel, context.extensionUri, store.getState());
        }
        await sidebarProvider.refresh();
    };
    const openDashboard = () => {
        if (dashboardPanel) {
            dashboardPanel.reveal(vscode.ViewColumn.One);
            return;
        }
        dashboardPanel = vscode.window.createWebviewPanel('vectorTeamHubDashboard', 'Vector Team Hub', vscode.ViewColumn.One, {
            enableScripts: true,
            retainContextWhenHidden: true
        });
        dashboardPanel.webview.html = (0, webview_1.renderDashboardHtml)(dashboardPanel, context.extensionUri, store.getState());
        dashboardPanel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'openDashboard':
                    openDashboard();
                    return;
                case 'signInMicrosoft':
                    await signInWithProvider(store, refresh, 'microsoft');
                    return;
                case 'signInGoogle':
                    await signInWithProvider(store, refresh, 'google');
                    return;
                case 'signIn':
                    await promptSignIn(store, refresh);
                    return;
                case 'signOut':
                    await store.signOut();
                    await refresh();
                    vscode.window.showInformationMessage('Signed out.');
                    return;
                case 'createTeam':
                    if (!(await requireAdmin(store))) {
                        return;
                    }
                    await promptCreateTeam(store, refresh);
                    return;
                case 'addMember':
                    if (!(await requireAdmin(store))) {
                        return;
                    }
                    await promptAddMember(store, refresh);
                    return;
                case 'assignTask':
                    if (!(await requireAdmin(store))) {
                        return;
                    }
                    await promptAssignTask(store, refresh);
                    return;
                default:
                    return;
            }
        });
        dashboardPanel.onDidDispose(() => {
            dashboardPanel = undefined;
        });
    };
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('vectorTeamHubSidebar', sidebarProvider), vscode.commands.registerCommand('vectorTeamHub.openDashboard', openDashboard), vscode.commands.registerCommand('vectorTeamHub.signIn', async () => {
        await promptSignIn(store, refresh);
    }), vscode.commands.registerCommand('vectorTeamHub.signInMicrosoft', async () => {
        await signInWithProvider(store, refresh, 'microsoft');
    }), vscode.commands.registerCommand('vectorTeamHub.signInGoogle', async () => {
        await signInWithProvider(store, refresh, 'google');
    }), vscode.commands.registerCommand('vectorTeamHub.signOut', async () => {
        await store.signOut();
        await refresh();
        vscode.window.showInformationMessage('Signed out.');
    }), vscode.commands.registerCommand('vectorTeamHub.createTeam', async () => {
        if (!(await requireAdmin(store))) {
            return;
        }
        await promptCreateTeam(store, refresh);
    }), vscode.commands.registerCommand('vectorTeamHub.addMember', async () => {
        if (!(await requireAdmin(store))) {
            return;
        }
        await promptAddMember(store, refresh);
    }), vscode.commands.registerCommand('vectorTeamHub.assignTask', async () => {
        if (!(await requireAdmin(store))) {
            return;
        }
        await promptAssignTask(store, refresh);
    }), vscode.commands.registerCommand('vectorTeamHub.openAdminQuickPick', async () => {
        const choice = await vscode.window.showQuickPick([
            { label: 'Sign in with Microsoft', value: 'signinMicrosoft' },
            { label: 'Sign in with Google', value: 'signinGoogle' },
            { label: 'Sign out', value: 'signout' },
            { label: 'Open dashboard', value: 'dashboard' },
            { label: 'Create team', value: 'team' },
            { label: 'Add member', value: 'member' },
            { label: 'Assign task', value: 'task' },
            { label: 'Open Task Creator UI', value: 'taskUi' }
        ], { placeHolder: 'Choose a Vector Team Hub action' });
        switch (choice?.value) {
            case 'signinMicrosoft':
                await signInWithProvider(store, refresh, 'microsoft');
                return;
            case 'signinGoogle':
                await signInWithProvider(store, refresh, 'google');
                return;
            case 'signout':
                await store.signOut();
                await refresh();
                return;
            case 'dashboard':
                openDashboard();
                return;
            case 'team':
                if (!(await requireAdmin(store))) {
                    return;
                }
                await promptCreateTeam(store, refresh);
                return;
            case 'member':
                if (!(await requireAdmin(store))) {
                    return;
                }
                await promptAddMember(store, refresh);
                return;
            case 'task':
                if (!(await requireAdmin(store))) {
                    return;
                }
                await promptAssignTask(store, refresh);
                return;
            case 'taskUi':
                if (!(await requireAdmin(store))) {
                    return;
                }
                openTaskCreator();
                return;
            default:
                return;
        }
    }));
    const openTaskCreator = () => {
        const panel = vscode.window.createWebviewPanel('vectorTeamHubTaskCreator', 'Create Task', vscode.ViewColumn.One, { enableScripts: true });
        panel.webview.html = (0, taskWebview_1.renderTaskCreatorHtml)(panel, context.extensionUri, store.getState());
        panel.webview.onDidReceiveMessage(async (message) => {
            if (message.command === 'submitTask') {
                const p = message.payload;
                if (!p.title || !p.dueDate) {
                    vscode.window.showWarningMessage('Please provide a title and due date.');
                    return;
                }
                await store.assignTask({
                    title: p.title,
                    description: p.description ?? '',
                    dueDate: p.dueDate,
                    teamId: p.teamId,
                    assigneeId: p.assigneeId,
                    priority: p.priority,
                    status: p.status,
                    notes: analyzeTask(p.title, p.description ?? '', p.dueDate, p.priority)
                });
                await refresh();
                vscode.window.showInformationMessage(`Created task ${p.title}.`);
            }
        });
    };
}
function deactivate() { }
class TeamSidebarProvider {
    store;
    view;
    constructor(store) {
        this.store = store;
    }
    resolveWebviewView(webviewView) {
        this.view = webviewView;
        webviewView.webview.options = { enableScripts: true };
        webviewView.webview.html = this.render();
    }
    async refresh() {
        if (this.view) {
            this.view.webview.html = this.render();
        }
    }
    render() {
        const state = this.store.getState();
        const teamCount = state.teams.length;
        const memberCount = state.users.length;
        const openTasks = state.tasks.filter(task => task.status !== 'done').length;
        const nextTask = [...state.tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
        const nonce = Math.random().toString(36).slice(2);
        const currentUser = this.store.getCurrentUser(state);
        return `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 12px; }
          .tile { background: var(--vscode-editor-background); border: 1px solid var(--vscode-panel-border); border-radius: 12px; padding: 12px; margin-bottom: 10px; }
          h2, h3 { margin: 0 0 8px 0; }
          .stat { display: flex; justify-content: space-between; margin: 6px 0; }
          .muted { opacity: 0.8; }
          .list { display: grid; gap: 8px; }
        </style>
      </head>
      <body>
        <div class="tile">
          <h2>Vector Team Hub</h2>
          <div class="muted">${currentUser ? `${currentUser.name} · ${currentUser.role}` : 'Not signed in'}</div>
        </div>
        <div class="tile">
          <h3>Overview</h3>
          <div class="stat"><span>Teams</span><strong>${teamCount}</strong></div>
          <div class="stat"><span>Members</span><strong>${memberCount}</strong></div>
          <div class="stat"><span>Open tasks</span><strong>${openTasks}</strong></div>
        </div>
        <div class="tile">
          <h3>Next task</h3>
          <div class="muted">${nextTask ? `${nextTask.title} · ${new Date(nextTask.dueDate).toLocaleDateString()}` : 'Nothing scheduled yet'}</div>
        </div>
        <div class="tile">
          <h3>Actions</h3>
          <div class="list">
            <button data-command="signInMicrosoft">Sign in with Microsoft</button>
            <button data-command="signInGoogle">Sign in with Google</button>
            <button data-command="signOut">Sign out</button>
            <button data-command="openDashboard">Open dashboard</button>
          </div>
        </div>
        <script nonce="${nonce}">
          (() => {
            const vscode = acquireVsCodeApi();
            document.querySelectorAll('button[data-command]').forEach(button => {
              button.addEventListener('click', () => {
                vscode.postMessage({ command: button.getAttribute('data-command') });
              });
            });
          })();
        </script>
      </body>
      </html>`;
    }
}
async function promptCreateTeam(store, refresh) {
    const name = await vscode.window.showInputBox({ prompt: 'Team name', placeHolder: 'Delivery Team' });
    if (!name) {
        return;
    }
    const focus = await vscode.window.showInputBox({ prompt: 'Team focus', placeHolder: 'Ship sprint work and unblock issues' });
    await store.createTeam(name, focus ?? undefined);
    await refresh();
    vscode.window.showInformationMessage(`Created team ${name}.`);
}
async function promptAddMember(store, refresh) {
    const state = store.getState();
    const name = await vscode.window.showInputBox({ prompt: 'Member name', placeHolder: 'Ariana Patel' });
    if (!name) {
        return;
    }
    const email = await vscode.window.showInputBox({ prompt: 'Member email', placeHolder: 'ariana@company.com' });
    const role = await vscode.window.showQuickPick(['member', 'admin'], { placeHolder: 'Member role' });
    if (!role) {
        return;
    }
    const team = await pickTeam(state);
    await store.addMember({ name, email: email ?? undefined, teamId: team?.id, role: role });
    await refresh();
    vscode.window.showInformationMessage(`Added member ${name}.`);
}
async function promptSignIn(store, refresh) {
    try {
        const provider = await vscode.window.showQuickPick([
            { label: 'Microsoft / Entra ID', value: 'microsoft' },
            { label: 'Google', value: 'google' }
        ], { placeHolder: 'Choose an organization sign-in provider' });
        if (!provider) {
            return;
        }
        await signInWithProvider(store, refresh, provider.value);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'Sign-in failed.';
        vscode.window.showErrorMessage(message);
    }
}
async function signInWithProvider(store, refresh, providerId) {
    try {
        const session = await vscode.authentication.getSession(providerId, getScopes(providerId), {
            createIfNone: {
                detail: 'Use your organization account to sign in to Vector Team Hub.'
            },
            clearSessionPreference: true
        });
        if (!session) {
            return;
        }
        await store.linkExternalIdentity(providerId, session);
        await refresh();
        const user = store.getCurrentUser();
        vscode.window.showInformationMessage(`Signed in as ${user?.name ?? session.account.label}.`);
    }
    catch (error) {
        const providerName = providerId === 'microsoft' ? 'Microsoft / Entra ID' : 'Google';
        const message = error instanceof Error ? error.message : 'Sign-in failed.';
        vscode.window.showErrorMessage(`${providerName} sign-in failed: ${message}`);
    }
}
async function requireAdmin(store) {
    const currentUser = store.getCurrentUser();
    if (!currentUser) {
        vscode.window.showWarningMessage('Sign in first.');
        return false;
    }
    if (currentUser.role !== 'admin') {
        vscode.window.showWarningMessage('Admin access required for this action.');
        return false;
    }
    return true;
}
async function ensureInitialAdmin(store, refresh) {
    const state = store.getState();
    if (state.users.length === 0) {
        void refresh();
    }
}
async function promptAssignTask(store, refresh) {
    const state = store.getState();
    const teams = state.teams;
    const members = state.users;
    if (!teams.length || !members.length) {
        vscode.window.showWarningMessage('Create at least one team and one member before assigning tasks.');
        return;
    }
    const title = await vscode.window.showInputBox({ prompt: 'Task title', placeHolder: 'Review sprint backlog' });
    if (!title) {
        return;
    }
    const description = await vscode.window.showInputBox({ prompt: 'Task description', placeHolder: 'Summarize blockers and priorities' });
    const dueDate = await vscode.window.showInputBox({ prompt: 'Due date', placeHolder: '2026-05-25' });
    if (!dueDate) {
        return;
    }
    const team = await pickTeam(state);
    const assignee = await pickMember(state);
    const priority = await vscode.window.showQuickPick(['low', 'medium', 'high'], { placeHolder: 'Priority' });
    const status = await vscode.window.showQuickPick(['todo', 'doing', 'done'], { placeHolder: 'Status' });
    if (!team || !assignee || !priority || !status) {
        return;
    }
    await store.assignTask({
        title,
        description: description ?? '',
        teamId: team.id,
        assigneeId: assignee.id,
        dueDate,
        priority: priority,
        status: status,
        notes: analyzeTask(title, description ?? '', dueDate, priority)
    });
    await refresh();
    vscode.window.showInformationMessage(`Assigned ${title} to ${assignee.name}.`);
}
async function pickTeam(state) {
    return vscode.window.showQuickPick(state.teams.map(team => ({ label: team.name, description: team.focus, id: team.id })), { placeHolder: 'Select a team' }).then(choice => (choice ? { id: choice.id, name: choice.label } : undefined));
}
async function pickMember(state) {
    return vscode.window.showQuickPick(state.users.map(member => ({ label: member.name, description: `${member.role} · ${member.authAccountLabel ?? member.email ?? 'No email'}`, id: member.id })), { placeHolder: 'Select a member' }).then(choice => (choice ? { id: choice.id, name: choice.label } : undefined));
}
function getScopes(providerId) {
    if (providerId === 'microsoft') {
        return ['openid', 'profile', 'email'];
    }
    return ['openid', 'profile', 'email'];
}
function analyzeTask(title, description, dueDate, priority) {
    const text = `${title} ${description}`.toLowerCase();
    const signals = [
        text.includes('block') ? 'Has blocker risk' : 'No blocker language detected',
        priority === 'high' ? 'High priority needs daily check-in' : 'Standard cadence is fine',
        new Date(dueDate).getTime() - Date.now() < 1000 * 60 * 60 * 24 * 2 ? 'Due soon: break into next actions' : 'Date window is comfortable'
    ];
    return signals.join('. ');
}
//# sourceMappingURL=extension.js.map