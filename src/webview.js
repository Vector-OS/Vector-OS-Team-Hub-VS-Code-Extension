(() => {
  const vscode = acquireVsCodeApi();
  const state = {
    teams: JSON.parse(document.getElementById('state-teams').textContent || '[]'),
    members: JSON.parse(document.getElementById('state-members').textContent || '[]'),
    tasks: JSON.parse(document.getElementById('state-tasks').textContent || '[]')
  };

  document.querySelectorAll('button[data-command]').forEach(button => {
    button.addEventListener('click', () => {
      const command = button.getAttribute('data-command');
      const value = button.getAttribute('data-value');
      vscode.postMessage({ command, value, state });
    });
  });
})();