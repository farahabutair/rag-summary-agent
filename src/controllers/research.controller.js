const { v4: uuidv4 } = require('uuid');
const { ingestDocument } = require('../services/ingestion.service');
const { runAgent } = require('../services/agent.service');
const {
  getDocumentsBySession,
  getAllSessions,
  deleteSession,
} = require('../services/vectorStore.service');
const { initSSE, sendSSE, closeSSE } = require('../utils/sse');
const logger = require('../utils/logger');

async function createSession(req, res) {
  try {
    const sessionId = uuidv4();
    res.json({ sessionId });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ error: err.message });
  }
}

async function uploadDocuments(req, res) {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });
    if (!req.files || !req.files.length)
      return res.status(400).json({ error: 'No files uploaded' });

    const results = [];
    for (const file of req.files) {
      const result = await ingestDocument(
        file.path,
        file.originalname,
        file.mimetype,
        sessionId
      );
      results.push(result);
    }

    res.json({ success: true, documents: results });
  } catch (err) {
    logger.error(err.message);
    res.status(500).json({ error: err.message });
  }
}
async function askQuestion(req, res) {
  try {
    const { sessionId, question } = req.body;
    if (!sessionId || !question)
      return res.status(400).json({ error: 'sessionId and question are required' });

    initSSE(res);

    try {
      await runAgent(sessionId, question, (step) => {
        sendSSE(res, 'step', step);
      });
    } catch (agentErr) {
      logger.error('Agent error: ' + agentErr.message);
      sendSSE(res, 'step', { type: 'final_answer', content: 'Agent error: ' + agentErr.message });
    }

    closeSSE(res);
  } catch (err) {
    logger.error(err.message);
    sendSSE(res, 'error', { message: err.message });
    closeSSE(res);
  }
}

async function getDocuments(req, res) {
  try {
    const { sessionId } = req.params;
    const docs = getDocumentsBySession(sessionId);
    res.json({ documents: docs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getSessions(req, res) {
  try {
    const sessions = getAllSessions();
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteSessionHandler(req, res) {
  try {
    const { sessionId } = req.params;
    deleteSession(sessionId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createSession,
  uploadDocuments,
  askQuestion,
  getDocuments,
  getSessions,
  deleteSession: deleteSessionHandler,
};