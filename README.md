<<<<<<< HEAD
# Vector-OS-Team-Hub-VS-Code-Extension
=======
# Vector OS Team Hub

Vector OS Team Hub is a VS Code extension that helps teams coordinate work inside the editor. It provides an admin dashboard to create teams, add members, assign tasks, and review task health. Team members get a focused view of their assigned work, with guidance and progress summaries.

## Key Features

- Admin dashboard: create teams, invite members, and manage permissions.
- Task assignment: create tasks, set due dates, priorities, and assignees.
- Sidebar view: quick access to team/task lists and filters.
- Webview dashboard: richer analytics, workload heatmap, and next steps.
- Member mode: personal task list and progress summaries.

## Quick Start

1. Install dependencies:

```powershell
npm install
```

2. Build the extension:

```powershell
npm run compile
```

3. Run in the Extension Development Host:

Open this folder in VS Code and press `F5`.

## Packaging & Publishing

- Package a VSIX locally:

```powershell
npx @vscode/vsce package
```

- Publish to the Visual Studio Marketplace (set `VSCE_PAT` first):

```powershell
$env:VSCE_PAT = 'YOUR_PERSONAL_ACCESS_TOKEN'
npx @vscode/vsce publish
```

Replace the token with a Personal Access Token from your publisher account. Do not commit the token to source control.

## Project Structure (high level)

- `src/extension.ts` — activation entrypoint and command registrations.
- `src/models.ts` — domain models for teams, members, and tasks.
- `src/store.ts` — simple local storage and persistence helpers.
- `src/webview.ts` / `webview.js` — dashboard webview code and messaging.
- `out/` — compiled JavaScript output produced by `tsc`.

## Contributing

- Create a feature branch and open a pull request with a clear description.
- Run `npm run lint` and ensure TypeScript checks pass.
- Add tests and update documentation when adding features.

## Troubleshooting

- If packaging warns about a missing license, add a `LICENSE` or `LICENSE.md` file.
- If webview content does not load, check console output in the Extension Development Host (Developer Tools).

---

For more developer-focused guidance and publishing details see `LEARN.md` in this repository.
>>>>>>> c029234 (Release v0.0.3: add Task Creator UI, docs, packaging)
