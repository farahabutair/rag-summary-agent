const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const EMBED_MODEL = 'llama-3.3-70b-versatile';
const CHAT_MODEL  = 'llama-3.3-70b-versatile';

async function generateEmbedding(text) {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/);
  const vocab = {};
  words.forEach(w => { vocab[w] = (vocab[w] || 0) + 1; });
  const vector = new Array(512).fill(0);
  words.forEach(w => {
    let hash = 0;
    for (let i = 0; i < w.length; i++) {
      hash = (hash * 31 + w.charCodeAt(i)) % 512;
    }
    vector[Math.abs(hash)] += vocab[w];
  });
  const mag = Math.sqrt(vector.reduce((s, v) => s + v * v, 0)) || 1;
  return vector.map(v => v / mag);
}

async function chatCompletion(messages, systemPrompt) {
  const response = await groq.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
    temperature: 0.2,
    max_tokens: 2048,
  });
  return response.choices[0].message.content;
}

async function streamChatCompletion(messages, systemPrompt, onChunk) {
  const stream = await groq.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
    temperature: 0.2,
    max_tokens: 2048,
    stream: true,
  });

  let full = '';
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content || '';
    full += text;
    if (text) onChunk(text);
  }
  return full;
}

module.exports = { generateEmbedding, chatCompletion, streamChatCompletion };