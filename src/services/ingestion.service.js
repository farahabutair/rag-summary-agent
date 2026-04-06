const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const mammoth = require('mammoth');
const { chunkText } = require('../utils/helpers');
const { generateEmbedding } = require('./groq.service');
const { saveDocument, saveChunk } = require('./vectorStore.service');
const logger = require('../utils/logger');

async function extractTextFromPDF(filePath) {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(filePath));
  const doc = await pdfjsLib.getDocument({ data }).promise;
  let text = '';
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(' ') + '\n';
  }
  return text;
}

async function extractText(filePath, mimetype) {
  if (mimetype === 'application/pdf') {
    return await extractTextFromPDF(filePath);
  }
  if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }
  if (mimetype === 'text/plain') {
    return fs.readFileSync(filePath, 'utf-8');
  }
  throw new Error(`Unsupported file type: ${mimetype}`);
}

async function ingestDocument(filePath, filename, mimetype, sessionId) {
  logger.info(`Ingesting: ${filename}`);
  const text = await extractText(filePath, mimetype);
  const chunks = chunkText(text, 300, 50);
  const docId = uuidv4();

  saveDocument({
    id: docId,
    sessionId,
    filename,
    filetype: mimetype,
    totalChunks: chunks.length,
    createdAt: new Date().toISOString(),
  });

  for (let i = 0; i < chunks.length; i++) {
    const embedding = await generateEmbedding(chunks[i]);
    saveChunk({
      id: uuidv4(),
      documentId: docId,
      sessionId,
      chunkIndex: i,
      content: chunks[i],
      embedding,
      createdAt: new Date().toISOString(),
    });
  }

  logger.info(`Done ingesting ${filename}: ${chunks.length} chunks`);
  return { docId, filename, totalChunks: chunks.length };
}

module.exports = { ingestDocument };