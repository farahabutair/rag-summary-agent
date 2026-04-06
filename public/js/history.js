async function loadHistory() {
  const container = document.getElementById('historyList');
  container.innerHTML = `<div class="empty-state">
    <div class="spinner"></div>
    <p style="margin-top:12px;">Loading...</p>
  </div>`;

  try {
    const { sessions } = await API.getSessions();

    if (!sessions || !sessions.length) {
      container.innerHTML = `<div class="empty-state">
        <div class="icon">📭</div>
        <p>No sessions found.</p>
      </div>`;
      return;
    }

    container.innerHTML = sessions.map(s => `
      <div class="card" style="margin-bottom:16px; display:flex;
        justify-content:space-between; align-items:center;">
        <div>
          <div style="font-weight:600; margin-bottom:4px;">
            🗂️ Session: <code style="font-size:0.85rem;">${escapeHtml(s.session_id)}</code>
          </div>
          <div style="color:var(--text-muted); font-size:0.85rem;">
            Created: ${formatDate(s.created_at)}
          </div>
        </div>
        <div style="display:flex; gap:10px;">
          <button class="btn btn-primary" style="font-size:0.85rem;"
            onclick="openSession('${s.session_id}')">Open</button>
          <button class="btn btn-danger" style="font-size:0.85rem;"
            onclick="removeSession('${s.session_id}', this)">Delete</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="empty-state">
      <div class="icon">⚠️</div>
      <p>Failed to load history: ${escapeHtml(err.message)}</p>
    </div>`;
  }
}

function openSession(sessionId) {
  setSessionId(sessionId);
  window.location.href = 'research.html';
}

async function removeSession(sessionId, btn) {
  btn.disabled = true;
  btn.textContent = '...';
  try {
    await API.deleteSession(sessionId);
    showToast('Session deleted');
    loadHistory();
  } catch {
    showToast('Failed to delete', 'error');
    btn.disabled = false;
    btn.textContent = 'Delete';
  }
}

loadHistory();