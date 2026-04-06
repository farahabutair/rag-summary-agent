let sessionId = getSessionId();
let retrievedPassages = [];

const EVAL_QUESTIONS = [
  "What is the main topic of the document?",
  "What are the key findings or conclusions?",
  "Who are the main people or organizations mentioned?",
  "What dates or time periods are referenced?",
  "What problems or challenges are described?",
  "What solutions or recommendations are proposed?",
  "What data or statistics are mentioned?",
  "What methodology is described?",
  "What are the limitations mentioned?",
  "What future work is suggested?",
  "What definitions are provided?",
  "What examples are given?",
  "What comparisons are made?",
  "What technologies are mentioned?",
  "What locations are referenced?",
  "What is the purpose of this document?",
  "What assumptions are made?",
  "What risks are identified?",
  "What outcomes are described?",
  "What references or sources are cited?",
];

async function init() {
  if (!sessionId) {
    const { sessionId: newId } = await API.createSession();
    setSessionId(newId);
    sessionId = newId;
  }
  updateSessionBadge();
  await loadDocuments();
  setupUploadZone();
  showEvalQuestions();
}

function updateSessionBadge() {
  const badge = document.getElementById('sessionBadge');
  badge.textContent = truncate(sessionId, 12);
}

async function loadDocuments() {
  try {
    const { documents } = await API.getDocuments(sessionId);
    renderDocList(documents);
    if (documents && documents.length) {
      document.getElementById('evalPanel').style.display = 'block';
    }
  } catch {}
}

function renderDocList(docs) {
  const container = document.getElementById('docList');
  if (!docs || !docs.length) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:0.82rem; text-align:center;">
      No documents yet</p>`;
    return;
  }
  container.innerHTML = docs.map(d => `
    <div class="doc-item">
      <span class="doc-icon">${getFileIcon(d.filetype)}</span>
      <div style="flex:1; min-width:0;">
        <div style="font-weight:500; font-size:0.82rem;
          white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${escapeHtml(d.filename)}
        </div>
        <div style="color:var(--text-muted); font-size:0.72rem;">
          ${d.total_chunks} chunks
        </div>
      </div>
    </div>
  `).join('');
}

function getFileIcon(mimetype) {
  if (!mimetype) return '📄';
  if (mimetype.includes('pdf')) return '📕';
  if (mimetype.includes('word')) return '📘';
  return '📄';
}

function setupUploadZone() {
  const zone = document.getElementById('uploadZone');
  const input = document.getElementById('fileInput');
  zone.addEventListener('click', () => input.click());
  input.addEventListener('change', () => handleFiles(input.files));
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
  });
}

async function handleFiles(files) {
  if (!files.length) return;
  const progress = document.getElementById('uploadProgress');
  progress.style.display = 'flex';
  try {
    const result = await API.uploadDocuments(sessionId, files);
    if (result.success) {
      showToast(`✅ ${result.documents.length} document(s) ingested!`);
      await loadDocuments();
    } else {
      showToast(result.error || 'Upload failed', 'error');
    }
  } catch (err) {
    showToast('Upload error: ' + err.message, 'error');
  } finally {
    progress.style.display = 'none';
  }
}

function showEvalQuestions() {
  const list = document.getElementById('evalList');
  list.innerHTML = EVAL_QUESTIONS.map((q, i) => `
    <div class="eval-item">
      <span style="color:var(--text-muted); font-size:0.75rem; min-width:18px;">${i + 1}.</span>
      <span style="flex:1; font-size:0.8rem; line-height:1.4;">${escapeHtml(q)}</span>
      <button class="eval-run-btn" onclick="runEvalQuestion('${escapeHtml(q)}')">Run</button>
    </div>
  `).join('');
}

function runEvalQuestion(question) {
  document.getElementById('questionInput').value = question;
  askQuestion();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function askQuestion() {
  const input = document.getElementById('questionInput');
  const question = input.value.trim();
  if (!question) return showToast('Please enter a question', 'error');

  const askBtn = document.getElementById('askBtn');
  askBtn.disabled = true;
  askBtn.innerHTML = '<span class="spinner"></span>';

  retrievedPassages = [];

  document.getElementById('emptyState').style.display = 'none';
  document.getElementById('answerPanel').style.display = 'none';
  document.getElementById('agentSteps').style.display = 'block';
  document.getElementById('stepsList').innerHTML = '';
  document.getElementById('answerBox').innerHTML = '';

  API.askQuestion(
    sessionId,
    question,
    (step) => handleStep(step),
    () => {
      askBtn.disabled = false;
      askBtn.innerHTML = 'Ask';
    },
    (err) => {
      showToast('Error: ' + err.message, 'error');
      askBtn.disabled = false;
      askBtn.innerHTML = 'Ask';
    }
  );
}

function handleStep(step) {
  const list = document.getElementById('stepsList');

  if (step.type === 'tool_call') {
    const div = document.createElement('div');
    div.className = 'step-item tool-call';
    div.innerHTML = `
      <div class="step-label">🔧 Tool: ${escapeHtml(step.tool)}</div>
      <pre style="font-size:0.78rem; color:var(--text-muted); white-space:pre-wrap; margin-top:4px;">
${escapeHtml(JSON.stringify(step.params, null, 2))}</pre>`;
    list.appendChild(div);
  }

  if (step.type === 'tool_result') {
    // Store passages for modal lookup
    if (step.tool === 'retrieve_passages' && step.result.passages) {
      retrievedPassages = [...retrievedPassages, ...step.result.passages];
    }

    const div = document.createElement('div');
    div.className = 'step-item tool-result';
    const count = step.result.passages ? `${step.result.passages.length} passages retrieved` : 'Done';
    div.innerHTML = `<div class="step-label">✅ ${escapeHtml(step.tool)}: ${count}</div>`;
    list.appendChild(div);
  }

  if (step.type === 'final_answer') {
    document.getElementById('answerPanel').style.display = 'block';
    document.getElementById('answerBox').innerHTML = formatAnswer(step.content);
    // Scroll to answer
    document.getElementById('answerPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function formatAnswer(text) {
  // Split the text into main answer vs confidence block
  const confidenceIndex = text.search(/Confidence: (HIGH|MEDIUM|LOW)/);
  
  let mainText = confidenceIndex > -1 ? text.slice(0, confidenceIndex).trim() : text.trim();
  let confidenceBlock = confidenceIndex > -1 ? text.slice(confidenceIndex).trim() : '';

  // Format main answer — make chunks clickable
  let formatted = escapeHtml(mainText).replace(/Chunk #(\d+)/g, (match, num) => {
    const passage = retrievedPassages.find(p => p.chunkIndex === parseInt(num));
    if (passage) {
      return `<span class="chunk-tag" onclick="showChunk('${passage.id}')">${match} ↗</span>`;
    }
    return `<span class="chunk-tag" style="cursor:default;">${match}</span>`;
  });

  // Format confidence block separately
  if (confidenceBlock) {
    const levelMatch = confidenceBlock.match(/Confidence: (HIGH|MEDIUM|LOW)/);
    const noteMatch = confidenceBlock.match(/Note:\s*(.+)/s);
    const level = levelMatch ? levelMatch[1] : 'MEDIUM';
    const note = noteMatch ? noteMatch[1].trim() : '';

    formatted += `
      <div class="confidence-block">
        <span class="confidence-label ${level}">Confidence: ${level}</span>
      </div>
      ${note ? `<p class="confidence-note">📝 ${escapeHtml(note)}</p>` : ''}
    `;
  }

  return formatted;
}

function showChunk(passageId) {
  const passage = retrievedPassages.find(p => p.id === passageId);
  if (!passage) return;

  document.getElementById('modalTitle').textContent =
    `📄 ${passage.filename}`;
  document.getElementById('modalMeta').textContent =
    `Chunk #${passage.chunkIndex} · Relevance score: ${passage.score}`;
  document.getElementById('modalContent').textContent = passage.content;
  document.getElementById('chunkModal').classList.add('open');
}

function closeChunkModal() {
  document.getElementById('chunkModal').classList.remove('open');
}

function closeModal(e) {
  if (e.target.id === 'chunkModal') closeChunkModal();
}

function copyAnswer() {
  const text = document.getElementById('answerBox').innerText;
  navigator.clipboard.writeText(text);
  showToast('Answer copied!');
}

async function newSession() {
  const { sessionId: newId } = await API.createSession();
  setSessionId(newId);
  sessionId = newId;
  retrievedPassages = [];
  updateSessionBadge();
  renderDocList([]);
  document.getElementById('stepsList').innerHTML = '';
  document.getElementById('agentSteps').style.display = 'none';
  document.getElementById('answerPanel').style.display = 'none';
  document.getElementById('emptyState').style.display = 'block';
  document.getElementById('evalPanel').style.display = 'none';
  showToast('New session started!');
}

init();