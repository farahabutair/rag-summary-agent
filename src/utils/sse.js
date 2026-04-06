function initSSE(res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
}

function sendSSE(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function closeSSE(res) {
  res.write(`event: done\ndata: {}\n\n`);
  res.end();
}

module.exports = { initSSE, sendSSE, closeSSE };