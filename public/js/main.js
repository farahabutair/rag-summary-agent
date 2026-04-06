async function startSession() {
  try {
    const { sessionId } = await API.createSession();
    setSessionId(sessionId);
    window.location.href = 'research.html';
  } catch (err) {
    showToast('Failed to create session', 'error');
  }
}

async function loadRecentSessions() {
  try {
    const { sessions } = await API.getSessions();
    const container = document.getElementById('recentSessions');
    if (!sessions || !sessions.length) return;

    container.innerHTML = sessions.slice(0, 5).map(s => `
      <div class="doc-item" style="justify-content:space-between;">
        <div>
          <div style="font-weight:600; font-size:0.9rem;">
            Session: ${truncate(s.session_id, 24)}
          </div>
          <div style="color:var(--text-muted); font-size:0.8rem;">
            ${formatDate(s.created_at)}
          </div>
        </div>
        <button class="btn btn-ghost" style="font-size:0.8rem;"
          onclick="resumeSession('${s.session_id}')">
          Open →
        </button>
      </div>
    `).join('');
  } catch {}
}

function resumeSession(sessionId) {
  setSessionId(sessionId);
  window.location.href = 'research.html';
}

loadRecentSessions();