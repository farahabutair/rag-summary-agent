const Groq = require('groq-sdk');
const { runTool } = require('./toolRunner.service');
const systemPrompt = require('../prompts/systemPrompt');
const logger = require('../utils/logger');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

function buildToolPrompt() {
  return `You have access to these tools. To use a tool, respond with ONLY this exact JSON (no other text):
{"tool": "retrieve_passages", "params": {"query": "your search query", "topK": 5}}
{"tool": "get_document_metadata", "params": {}}
{"tool": "quote_evidence", "params": {"passageId": "id", "claim": "claim text"}}

IMPORTANT: When calling a tool, output ONLY the JSON line, nothing else.
When you have retrieved passages and are ready to answer, write your answer in plain text with citations like [Doc: X, Chunk #Y].`;
}

async function runAgent(sessionId, userQuestion, onStep) {
  const messages = [];
  let iterations = 0;
  const MAX_ITERATIONS = 6;

  messages.push({
    role: 'user',
    content: `${buildToolPrompt()}\n\nQuestion: ${userQuestion}\n\nStart by calling retrieve_passages to search for relevant content.`,
  });

  while (iterations < MAX_ITERATIONS) {
    iterations++;
    logger.info(`Agent iteration ${iterations}`);

    let response;
    try {
      const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        temperature: 0.2,
        max_tokens: 2048,
      });
      response = completion.choices[0].message.content;
    } catch (err) {
      logger.error('Groq error: ' + err.message);
      onStep({ type: 'final_answer', content: 'Error calling Groq API: ' + err.message });
      return;
    }

    logger.info(`Response preview: ${response.slice(0, 200)}`);
    messages.push({ role: 'assistant', content: response });

    // Try to find a JSON tool call anywhere in the response
    const jsonMatch = response.match(/\{\s*"tool"\s*:\s*"[^"]+"\s*,\s*"params"\s*:\s*\{[^}]*\}\s*\}/);
    let toolCall = null;

    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.tool) toolCall = parsed;
      } catch (e) {
        logger.warn('Failed to parse tool call JSON: ' + e.message);
      }
    }

    if (toolCall) {
      logger.info(`Tool call: ${toolCall.tool}`);
      onStep({ type: 'tool_call', tool: toolCall.tool, params: toolCall.params });

      let result;
      try {
        result = await runTool(toolCall.tool, toolCall.params || {}, sessionId);
      } catch (err) {
        logger.error('Tool error: ' + err.message);
        result = { error: err.message };
      }

      onStep({ type: 'tool_result', tool: toolCall.tool, result });

      messages.push({
        role: 'user',
        content: `Tool result:\n${JSON.stringify(result, null, 2)}\n\nNow answer the question using the retrieved passages. Write your final answer in plain text with citations like [Doc: X, Chunk #Y].`,
      });
    } else {
      // Final answer
      logger.info('Final answer received');
      onStep({ type: 'final_answer', content: response });
      return;
    }
  }

  onStep({ type: 'final_answer', content: 'Maximum iterations reached. Please try a more specific question.' });
}

module.exports = { runAgent };