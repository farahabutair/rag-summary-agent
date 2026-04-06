const { retrievePassages } = require('../tools/retrieve.tool');
const { getDocumentMetadata } = require('../tools/metadata.tool');
const { quoteEvidence } = require('../tools/quote.tool');
const logger = require('../utils/logger');

async function runTool(toolName, params, sessionId) {
  logger.info(`Running tool: ${toolName} with params: ${JSON.stringify(params)}`);

  if (toolName === 'retrieve_passages') {
    return await retrievePassages(sessionId, params.query || '', params.topK || 5);
  }

  if (toolName === 'get_document_metadata') {
    return getDocumentMetadata(sessionId);
  }

  if (toolName === 'quote_evidence') {
    return quoteEvidence(params.passageId, params.claim);
  }

  return { error: `Unknown tool: ${toolName}` };
}

module.exports = { runTool };