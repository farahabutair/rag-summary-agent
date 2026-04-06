const Database = require('better-sqlite3');
const path = require('path');

function quoteEvidence(passageId, claim) {
  const db = new Database(path.join(__dirname, '../../rag.db'));
  const chunk = db.prepare('SELECT * FROM chunks WHERE id = ?').get(passageId);

  if (!chunk) {
    return { error: 'Passage not found.', passageId };
  }

  return {
    quote: chunk.content,
    chunkIndex: chunk.chunk_index,
    documentId: chunk.document_id,
    claim,
    citation: `[Doc: ${chunk.document_id}, Chunk #${chunk.chunk_index}]`,
  };
}

module.exports = { quoteEvidence };