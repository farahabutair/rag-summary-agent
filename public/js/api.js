const API = {
  async createSession() {
    const res = await fetch('/api/session', { method: 'POST' });
    return res.json();
  },

  async uploadDocuments(sessionId, files) {
    const form = new FormData();
    form.append('sessionId', sessionId);
    for (const file of files) form.append('documents', file);
    const res = await fetch('/api/upload', { method: 'POST', body: form });
    return res.json();
  },

  async getDocuments(sessionId) {
    const res = await fetch(`/api/documents/${sessionId}`);
    return res.json();
  },

  async getSessions() {
    const res = await fetch('/api/sessions');
    return res.json();
  },

  async deleteSession(sessionId) {
    const res = await fetch(`/api/session/${sessionId}`, { method: 'DELETE' });
    return res.json();
  },

  askQuestion(sessionId, question, onStep, onDone, onError) {
    fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, question }),
    }).then(res => {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      function read() {
        reader.read().then(({ done, value }) => {
          if (done) { onDone(); return; }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop();
          for (const line of lines) {
            if (line.startsWith('event:')) continue;
            if (line.startsWith('data:')) {
              try {
                const data = JSON.parse(line.slice(5).trim());
                onStep(data);
              } catch {}
            }
          }
          read();
        });
      }
      read();
    }).catch(onError);
  },
};