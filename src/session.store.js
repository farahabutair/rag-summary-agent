const sessions = new Map();

function createSession(id) {
  const session = {
    id,
    documents: [],
    chunks: [],
    createdAt: new Date().toISOString(),
  };
  sessions.set(id, session);
  return session;
}

function getSession(id) {
  return sessions.get(id) || null;
}

function deleteSession(id) {
  sessions.delete(id);
}

function getAllSessions() {
  return Array.from(sessions.values());
}

module.exports = { createSession, getSession, deleteSession, getAllSessions };