const { generateEmbedding } = require('../services/groq.service');
const { searchChunks } = require('../services/vectorStore.service');

async function retrievePassages(sessionId, query, topK = 5) {
  const queryEmbedding = await generateEmbedding(query);
  const results = searchChunks(sessionId, queryEmbedding, topK);

  if (!results.length) {
    return { passages: [], message: 'No relevant passages found in uploaded documents.' };
  }

  return {
    passages: results.map(r => ({
      id: r.id,
      filename: r.filename,
      chunkIndex: r.chunk_index,
      content: r.content,
      score: Math.round(r.score * 100) / 100,
    })),
  };
}

module.exports = { retrievePassages };