function formatDate(iso) {
  if (!iso) return 'Unknown';
  return new Date(iso).toLocaleString();
}

function truncate(str, len = 80) {
  if (!str) return '';
  return str.length > len ? str.slice(0, len) + '...' : str;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSessionId() {
  return localStorage.getItem('ragSessionId');
}

function setSessionId(id) {
  localStorage.setItem('ragSessionId', id);
}

function showToast(msg, type = 'info') {
  const toast = document.createElement('div');
  toast.textContent = msg;
  toast.style.cssText = `
    position:fixed; bottom:24px; right:24px; padding:12px 20px;
    background:${type === 'error' ? '#ef4444' : '#6366f1'};
    color:white; border-radius:10px; font-size:0.9rem;
    z-index:9999; animation: fadeIn 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}