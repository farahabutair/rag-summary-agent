const { getDocumentsBySession } = require('../services/vectorStore.service');

function getDocumentMetadata(sessionId) {
  const docs = getDocumentsBySession(sessionId);

  if (!docs.length) {
    return { documents: [], message: 'No documents uploaded in this session.' };
  }

  return {
    documents: docs.map(d => ({
      id: d.id,
      filename: d.filename,
      filetype: d.filetype,
      totalChunks: d.total_chunks,
      uploadedAt: d.created_at,
    })),
  };
}

module.exports = { getDocumentMetadata };