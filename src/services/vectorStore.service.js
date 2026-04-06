const Database = require('better-sqlite3');
const path = require('path');
const { cosineSimilarity } = require('../utils/helpers');

const DB_PATH = path.join(__dirname, '../../rag.db');
let db;

function getDB() {
  if (!db) {
    db = new Database(DB_PATH);
    db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        session_id TEXT,
        filename TEXT,
        filetype TEXT,
        total_chunks INTEGER,
        created_at TEXT
      );
      CREATE TABLE IF NOT EXISTS chunks (
        id TEXT PRIMARY KEY,
        document_id TEXT,
        session_id TEXT,
        chunk_index INTEGER,
        content TEXT,
        embedding TEXT,
        created_at TEXT
      );
    `);
  }
  return db;
}

function saveDocument(doc) {
  const db = getDB();
  db.prepare(`
    INSERT OR REPLACE INTO documents 
    (id, session_id, filename, filetype, total_chunks, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(doc.id, doc.sessionId, doc.filename, doc.filetype, doc.totalChunks, doc.createdAt);
}

function saveChunk(chunk) {
  const db = getDB();
  db.prepare(`
    INSERT OR REPLACE INTO chunks
    (id, document_id, session_id, chunk_index, content, embedding, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    chunk.id,
    chunk.documentId,
    chunk.sessionId,
    chunk.chunkIndex,
    chunk.content,
    JSON.stringify(chunk.embedding),
    chunk.createdAt
  );
}

function searchChunks(sessionId, queryEmbedding, topK = 5) {
  const db = getDB();
  const chunks = db.prepare(`
    SELECT c.*, d.filename 
    FROM chunks c
    JOIN documents d ON c.document_id = d.id
    WHERE c.session_id = ?
  `).all(sessionId);

  return chunks
    .map(c => ({
      ...c,
      score: cosineSimilarity(queryEmbedding, JSON.parse(c.embedding)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

function getDocumentsBySession(sessionId) {
  const db = getDB();
  return db.prepare(
    'SELECT * FROM documents WHERE session_id = ?'
  ).all(sessionId);
}

function getAllSessions() {
  const db = getDB();
  return db.prepare(
    'SELECT DISTINCT session_id, MIN(created_at) as created_at FROM documents GROUP BY session_id'
  ).all();
}

function deleteSession(sessionId) {
  const db = getDB();
  db.prepare('DELETE FROM chunks WHERE session_id = ?').run(sessionId);
  db.prepare('DELETE FROM documents WHERE session_id = ?').run(sessionId);
}

module.exports = {
  saveDocument,
  saveChunk,
  searchChunks,
  getDocumentsBySession,
  getAllSessions,
  deleteSession,
};