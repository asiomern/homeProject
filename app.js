/**
 * Ollama Web UI - Modern Client-Side Controller
 * Direct communication with local Ollama API (Serverless)
 */

// Default Configuration
const DEFAULT_CONFIG = {
  baseUrl: 'http://localhost:11434',
  model: 'gemma3:1b',
  systemPrompt: 'אתה עוזר AI מקצועי, אדיב ומדויק. ענה בעברית ברורה ומובנת אלא אם התבקשת אחרת.',
  num_ctx: 4096,
  temperature: 0.7,
  top_p: 0.9,
  top_k: 40,
  num_predict: 2048,
  repeat_penalty: 1.1,
  presence_penalty: 0.0,
  frequency_penalty: 0.0,
  seed: -1,
  stop: ''
};

// Application State
let appState = {
  config: { ...DEFAULT_CONFIG },
  models: [],
  messages: [], // { role: 'user' | 'assistant', content: string, stats?: object }
  isGenerating: false,
  abortController: null
};

// DOM Elements
const elements = {
  // Sidebar & Settings
  sidebar: document.getElementById('sidebar'),
  btnToggleSidebar: document.getElementById('btnToggleSidebar'),
  btnCloseSidebar: document.getElementById('btnCloseSidebar'),
  connectionDot: document.getElementById('connectionDot'),
  connectionText: document.getElementById('connectionText'),
  btnRefreshConnection: document.getElementById('btnRefreshConnection'),
  baseUrlInput: document.getElementById('baseUrlInput'),
  modelSelect: document.getElementById('modelSelect'),
  modelDetailsFamily: document.getElementById('modelFamily'),
  modelDetailsSize: document.getElementById('modelSize'),
  modelDetailsContext: document.getElementById('modelContext'),
  modelDetailsQuant: document.getElementById('modelQuant'),
  systemPrompt: document.getElementById('systemPrompt'),
  
  // Sliders & Number Badges
  numCtxInput: document.getElementById('numCtxInput'),
  numCtxVal: document.getElementById('numCtxVal'),
  tempInput: document.getElementById('tempInput'),
  tempVal: document.getElementById('tempVal'),
  topPInput: document.getElementById('topPInput'),
  topPVal: document.getElementById('topPVal'),
  topKInput: document.getElementById('topKInput'),
  topKVal: document.getElementById('topKVal'),
  maxTokensInput: document.getElementById('maxTokensInput'),
  maxTokensVal: document.getElementById('maxTokensVal'),
  repeatPenaltyInput: document.getElementById('repeatPenaltyInput'),
  repeatPenaltyVal: document.getElementById('repeatPenaltyVal'),
  presencePenaltyInput: document.getElementById('presencePenaltyInput'),
  presencePenaltyVal: document.getElementById('presencePenaltyVal'),
  frequencyPenaltyInput: document.getElementById('frequencyPenaltyInput'),
  frequencyPenaltyVal: document.getElementById('frequencyPenaltyVal'),
  seedInput: document.getElementById('seedInput'),
  stopInput: document.getElementById('stopInput'),
  btnResetSettings: document.getElementById('btnResetSettings'),

  // Header & Stats
  activeModelBadge: document.getElementById('activeModelBadge'),
  speedStatBadge: document.getElementById('speedStatBadge'),
  btnNewChat: document.getElementById('btnNewChat'),
  btnExportChat: document.getElementById('btnExportChat'),

  // Chat Area
  chatMessages: document.getElementById('chatMessages'),
  chatWrapper: document.getElementById('chatWrapper'),
  welcomeScreen: document.getElementById('welcomeScreen'),
  chatTextarea: document.getElementById('chatTextarea'),
  btnSend: document.getElementById('btnSend'),
  btnStop: document.getElementById('btnStop'),
  charCount: document.getElementById('charCount'),

  // Modal & Toast
  corsModal: document.getElementById('corsModal'),
  btnCloseModal: document.getElementById('btnCloseModal'),
  toastContainer: document.getElementById('toastContainer')
};

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  loadStoredSettings();
  initEventListeners();
  checkConnection();
  adjustTextareaHeight();
});

// Load settings from localStorage
function loadStoredSettings() {
  const saved = localStorage.getItem('ollama_ui_settings');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      appState.config = { ...DEFAULT_CONFIG, ...parsed };
    } catch (e) {
      console.warn('Failed to parse saved settings', e);
    }
  }
  updateUIFromConfig();
}

// Save settings to localStorage
function saveSettings() {
  localStorage.setItem('ollama_ui_settings', JSON.stringify(appState.config));
}

// Sync UI inputs with appState.config
function updateUIFromConfig() {
  const c = appState.config;
  if (elements.baseUrlInput) elements.baseUrlInput.value = c.baseUrl;
  if (elements.systemPrompt) elements.systemPrompt.value = c.systemPrompt;
  if (elements.numCtxInput) {
    elements.numCtxInput.value = c.num_ctx;
    elements.numCtxVal.textContent = Number(c.num_ctx).toLocaleString();
  }
  if (elements.tempInput) {
    elements.tempInput.value = c.temperature;
    elements.tempVal.textContent = Number(c.temperature).toFixed(2);
  }
  if (elements.topPInput) {
    elements.topPInput.value = c.top_p;
    elements.topPVal.textContent = Number(c.top_p).toFixed(2);
  }
  if (elements.topKInput) {
    elements.topKInput.value = c.top_k;
    elements.topKVal.textContent = c.top_k;
  }
  if (elements.maxTokensInput) {
    elements.maxTokensInput.value = c.num_predict;
    elements.maxTokensVal.textContent = c.num_predict === -1 ? 'ללא הגבלה' : Number(c.num_predict).toLocaleString();
  }
  if (elements.repeatPenaltyInput) {
    elements.repeatPenaltyInput.value = c.repeat_penalty;
    elements.repeatPenaltyVal.textContent = Number(c.repeat_penalty).toFixed(2);
  }
  if (elements.presencePenaltyInput) {
    elements.presencePenaltyInput.value = c.presence_penalty;
    elements.presencePenaltyVal.textContent = Number(c.presence_penalty).toFixed(1);
  }
  if (elements.frequencyPenaltyInput) {
    elements.frequencyPenaltyInput.value = c.frequency_penalty;
    elements.frequencyPenaltyVal.textContent = Number(c.frequency_penalty).toFixed(1);
  }
  if (elements.seedInput) elements.seedInput.value = c.seed;
  if (elements.stopInput) elements.stopInput.value = c.stop;
  if (elements.activeModelBadge) elements.activeModelBadge.textContent = c.model;
}

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */

function initEventListeners() {
  // Sidebar Toggle
  elements.btnToggleSidebar.addEventListener('click', () => {
    elements.sidebar.classList.toggle('open');
  });

  elements.btnCloseSidebar.addEventListener('click', () => {
    elements.sidebar.classList.remove('open');
  });

  // Connection check
  elements.btnRefreshConnection.addEventListener('click', () => {
    checkConnection(true);
  });

  elements.baseUrlInput.addEventListener('change', (e) => {
    appState.config.baseUrl = e.target.value.trim().replace(/\/+$/, '');
    saveSettings();
    checkConnection(true);
  });

  // Model Selection
  elements.modelSelect.addEventListener('change', (e) => {
    appState.config.model = e.target.value;
    elements.activeModelBadge.textContent = appState.config.model;
    updateModelDetailsView();
    saveSettings();
    showToast(`מודל הוחלף ל-${appState.config.model}`);
  });

  // System Prompt
  elements.systemPrompt.addEventListener('input', (e) => {
    appState.config.systemPrompt = e.target.value;
    saveSettings();
  });

  // Quick system prompts chips
  document.querySelectorAll('.prompt-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const prompt = chip.dataset.prompt;
      elements.systemPrompt.value = prompt;
      appState.config.systemPrompt = prompt;
      saveSettings();
      showToast('הוראת המערכת עודכנה');
    });
  });

  // Sliders Two-way Binding
  setupSlider(elements.numCtxInput, elements.numCtxVal, 'num_ctx', val => Number(val).toLocaleString());
  setupSlider(elements.tempInput, elements.tempVal, 'temperature', val => Number(val).toFixed(2));
  setupSlider(elements.topPInput, elements.topPVal, 'top_p', val => Number(val).toFixed(2));
  setupSlider(elements.topKInput, elements.topKVal, 'top_k', val => val);
  setupSlider(elements.maxTokensInput, elements.maxTokensVal, 'num_predict', val => val === '-1' ? 'ללא הגבלה' : Number(val).toLocaleString());
  setupSlider(elements.repeatPenaltyInput, elements.repeatPenaltyVal, 'repeat_penalty', val => Number(val).toFixed(2));
  setupSlider(elements.presencePenaltyInput, elements.presencePenaltyVal, 'presence_penalty', val => Number(val).toFixed(1));
  setupSlider(elements.frequencyPenaltyInput, elements.frequencyPenaltyVal, 'frequency_penalty', val => Number(val).toFixed(1));

  // Temperature Presets
  document.querySelectorAll('.preset-temp').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = parseFloat(btn.dataset.val);
      elements.tempInput.value = val;
      elements.tempVal.textContent = val.toFixed(2);
      appState.config.temperature = val;
      document.querySelectorAll('.preset-temp').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      saveSettings();
    });
  });

  // Context Presets
  document.querySelectorAll('.preset-ctx').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = parseInt(btn.dataset.val, 10);
      elements.numCtxInput.value = val;
      elements.numCtxVal.textContent = val.toLocaleString();
      appState.config.num_ctx = val;
      document.querySelectorAll('.preset-ctx').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      saveSettings();
    });
  });

  // Other inputs
  elements.seedInput.addEventListener('change', (e) => {
    appState.config.seed = parseInt(e.target.value, 10) || -1;
    saveSettings();
  });

  elements.stopInput.addEventListener('change', (e) => {
    appState.config.stop = e.target.value;
    saveSettings();
  });

  // Reset Button
  elements.btnResetSettings.addEventListener('click', () => {
    if (confirm('האם לאפס את כל הפרמטרים לברירת המחדל?')) {
      appState.config = { ...DEFAULT_CONFIG, model: appState.config.model };
      updateUIFromConfig();
      saveSettings();
      showToast('ההגדרות אופסו לברירת המחדל');
    }
  });

  // Chat Area Inputs
  elements.chatTextarea.addEventListener('input', () => {
    adjustTextareaHeight();
    const len = elements.chatTextarea.value.length;
    elements.charCount.textContent = `${len} תווים`;
  });

  elements.chatTextarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  });

  elements.btnSend.addEventListener('click', handleSendMessage);
  elements.btnStop.addEventListener('click', handleStopGeneration);

  // New Chat
  elements.btnNewChat.addEventListener('click', () => {
    if (appState.messages.length > 0 && confirm('האם לנקות את השיחה הנוכחית?')) {
      clearChat();
    }
  });

  // Export Chat
  elements.btnExportChat.addEventListener('click', exportChatHistory);

  // Welcome Cards click
  document.querySelectorAll('.welcome-card').forEach(card => {
    card.addEventListener('click', () => {
      const prompt = card.dataset.prompt;
      if (prompt) {
        elements.chatTextarea.value = prompt;
        adjustTextareaHeight();
        handleSendMessage();
      }
    });
  });

  // Modal Close
  elements.btnCloseModal.addEventListener('click', () => {
    elements.corsModal.classList.remove('active');
  });

  elements.corsModal.addEventListener('click', (e) => {
    if (e.target === elements.corsModal) {
      elements.corsModal.classList.remove('active');
    }
  });
}

function setupSlider(inputEl, valEl, configKey, formatter) {
  if (!inputEl) return;
  inputEl.addEventListener('input', (e) => {
    const val = e.target.value;
    valEl.textContent = formatter(val);
    appState.config[configKey] = parseFloat(val);
    saveSettings();
  });
}

function adjustTextareaHeight() {
  const el = elements.chatTextarea;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 200) + 'px';
}

/* ==========================================================================
   OLLAMA API CALLS & CONNECTION
   ========================================================================== */

async function checkConnection(isManual = false) {
  setConnectionStatus('checking', 'בודק חיבור...');
  try {
    const response = await fetch(`${appState.config.baseUrl}/api/tags`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}`);
    }

    const data = await response.json();
    appState.models = data.models || [];
    setConnectionStatus('online', 'מחובר ל-Ollama');
    populateModelSelect(appState.models);

    if (isManual) {
      showToast('חיבור תקין ל-Ollama!');
    }
  } catch (err) {
    console.error('Ollama connection failed:', err);
    setConnectionStatus('offline', 'שגיאת חיבור');
    
    // Check if it might be CORS / null origin
    if (window.location.protocol === 'file:') {
      showCorsModal();
    } else if (isManual) {
      showToast('חיבור ל-Ollama נכשל. ודא שהשרת רץ.', 'error');
    }
  }
}

function setConnectionStatus(status, text) {
  elements.connectionDot.className = 'status-dot';
  if (status === 'online') {
    elements.connectionDot.classList.add('online');
  } else if (status === 'offline') {
    elements.connectionDot.classList.add('offline');
  }
  elements.connectionText.textContent = text;
}

function showCorsModal() {
  elements.corsModal.classList.add('active');
}

function populateModelSelect(models) {
  elements.modelSelect.innerHTML = '';
  if (!models || models.length === 0) {
    const opt = document.createElement('option');
    opt.value = appState.config.model;
    opt.textContent = `${appState.config.model} (ברירת מחדל)`;
    elements.modelSelect.appendChild(opt);
    return;
  }

  let foundSelected = false;
  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.name;
    const sizeStr = m.size ? ` (${(m.size / (1024 * 1024 * 1024)).toFixed(1)} GB)` : '';
    opt.textContent = `${m.name}${sizeStr}`;
    if (m.name === appState.config.model || m.model === appState.config.model) {
      opt.selected = true;
      foundSelected = true;
    }
    elements.modelSelect.appendChild(opt);
  });

  // If current model not in tags, still keep it as option
  if (!foundSelected) {
    const opt = document.createElement('option');
    opt.value = appState.config.model;
    opt.textContent = appState.config.model;
    opt.selected = true;
    elements.modelSelect.appendChild(opt);
  }

  elements.activeModelBadge.textContent = appState.config.model;
  updateModelDetailsView();
}

function updateModelDetailsView() {
  const current = appState.models.find(m => m.name === appState.config.model || m.model === appState.config.model);
  if (current && current.details) {
    elements.modelDetailsFamily.textContent = current.details.family || '—';
    elements.modelDetailsSize.textContent = current.details.parameter_size || '—';
    elements.modelDetailsContext.textContent = current.details.context_length ? `${Math.round(current.details.context_length / 1024)}K` : '—';
    elements.modelDetailsQuant.textContent = current.details.quantization_level || '—';
  } else {
    elements.modelDetailsFamily.textContent = 'Gemma / Llama';
    elements.modelDetailsSize.textContent = '—';
    elements.modelDetailsContext.textContent = `${Math.round(appState.config.num_ctx / 1024)}K`;
    elements.modelDetailsQuant.textContent = '—';
  }
}

/* ==========================================================================
   SENDING & STREAMING CHAT
   ========================================================================== */

async function handleSendMessage() {
  if (appState.isGenerating) return;

  const content = elements.chatTextarea.value.trim();
  if (!content) return;

  // Clear input
  elements.chatTextarea.value = '';
  adjustTextareaHeight();
  elements.charCount.textContent = '0 תווים';

  // Hide welcome screen
  if (elements.welcomeScreen) {
    elements.welcomeScreen.style.display = 'none';
  }

  // 1. Add User Message
  const userMsg = { role: 'user', content, timestamp: new Date() };
  appState.messages.push(userMsg);
  renderMessage(userMsg);

  // 2. Add Empty Assistant Message for streaming
  const assistantMsg = { role: 'assistant', content: '', timestamp: new Date() };
  appState.messages.push(assistantMsg);
  const assistantBubble = renderMessage(assistantMsg, true);

  // Set Generating state
  setGenerating(true);

  // Build payload
  const formattedMessages = [];
  if (appState.config.systemPrompt && appState.config.systemPrompt.trim()) {
    formattedMessages.push({
      role: 'system',
      content: appState.config.systemPrompt.trim()
    });
  }

  // Add conversation history
  appState.messages.slice(0, -1).forEach(m => {
    formattedMessages.push({ role: m.role, content: m.content });
  });

  // Prepare Ollama options
  const options = {
    num_ctx: parseInt(appState.config.num_ctx, 10),
    temperature: parseFloat(appState.config.temperature),
    top_p: parseFloat(appState.config.top_p),
    top_k: parseInt(appState.config.top_k, 10),
    repeat_penalty: parseFloat(appState.config.repeat_penalty),
    presence_penalty: parseFloat(appState.config.presence_penalty),
    frequency_penalty: parseFloat(appState.config.frequency_penalty)
  };

  if (appState.config.num_predict && appState.config.num_predict !== -1) {
    options.num_predict = parseInt(appState.config.num_predict, 10);
  }
  if (appState.config.seed && appState.config.seed !== -1) {
    options.seed = parseInt(appState.config.seed, 10);
  }
  if (appState.config.stop && appState.config.stop.trim()) {
    options.stop = appState.config.stop.split(',').map(s => s.trim()).filter(Boolean);
  }

  appState.abortController = new AbortController();

  let accumulatedContent = '';
  let finalStats = null;
  const startTime = performance.now();

  try {
    const response = await fetch(`${appState.config.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: appState.config.model,
        messages: formattedMessages,
        stream: true,
        options: options
      }),
      signal: appState.abortController.signal
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`שגיאת שרת (${response.status}): ${errText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // Keep uncompleted line

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const chunk = JSON.parse(line);
          if (chunk.message && chunk.message.content) {
            accumulatedContent += chunk.message.content;
            assistantMsg.content = accumulatedContent;
            updateStreamingMessage(assistantBubble, accumulatedContent);
            scrollToBottom();
          }
          if (chunk.done) {
            finalStats = {
              total_duration: chunk.total_duration,
              load_duration: chunk.load_duration,
              eval_count: chunk.eval_count,
              eval_duration: chunk.eval_duration,
              prompt_eval_count: chunk.prompt_eval_count,
              prompt_eval_duration: chunk.prompt_eval_duration
            };
          }
        } catch (e) {
          console.warn('NDJSON parsing error:', e, line);
        }
      }
    }

    // Finalize assistant message
    assistantMsg.stats = finalStats;
    finishStreamingMessage(assistantBubble, accumulatedContent, finalStats, startTime);
    scrollToBottom();

  } catch (err) {
    if (err.name === 'AbortError') {
      accumulatedContent += '\n\n*(היצירה נעצרה על ידי המשתמש)*';
      assistantMsg.content = accumulatedContent;
      finishStreamingMessage(assistantBubble, accumulatedContent, null, startTime);
    } else {
      console.error('Chat error:', err);
      const errMsg = `\n\n⚠️ **שגיאה בתקשורת עם המודל:**\n\`${err.message}\``;
      accumulatedContent += errMsg;
      assistantMsg.content = accumulatedContent;
      finishStreamingMessage(assistantBubble, accumulatedContent, null, startTime);
      showToast('שגיאה בתקשורת עם Ollama', 'error');
    }
  } finally {
    setGenerating(false);
  }
}

function handleStopGeneration() {
  if (appState.abortController) {
    appState.abortController.abort();
  }
}

function setGenerating(isGen) {
  appState.isGenerating = isGen;
  elements.btnSend.style.display = isGen ? 'none' : 'flex';
  elements.btnStop.style.display = isGen ? 'flex' : 'none';
  elements.chatTextarea.disabled = isGen;
  if (!isGen) {
    elements.chatTextarea.focus();
  }
}

/* ==========================================================================
   UI RENDERING & MARKDOWN
   ========================================================================== */

function renderMessage(msg, isStreaming = false) {
  const row = document.createElement('div');
  row.className = `message-row ${msg.role}`;

  const isUser = msg.role === 'user';
  const avatarIcon = isUser ? '👤' : '✨';
  const senderName = isUser ? 'אתה' : (appState.config.model || 'עוזר');
  const timeStr = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  row.innerHTML = `
    <div class="message-avatar">${avatarIcon}</div>
    <div class="message-body">
      <div class="message-header">
        <span class="message-sender">${senderName}</span>
        <span class="message-time">${timeStr}</span>
      </div>
      <div class="message-bubble" dir="auto">
        ${isStreaming ? '<span class="streaming-cursor"></span>' : renderMarkdown(msg.content)}
      </div>
      <div class="message-footer">
        <div class="generation-stats"></div>
        <div class="message-actions">
          <button class="btn-msg-action btn-copy-msg" title="העתק טקסט">📋 העתק</button>
        </div>
      </div>
    </div>
  `;

  // Copy message button
  const copyBtn = row.querySelector('.btn-copy-msg');
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(msg.content).then(() => {
      showToast('התוכן הועתק ללוח!');
    });
  });

  elements.chatWrapper.appendChild(row);
  scrollToBottom();
  return row;
}

function updateStreamingMessage(rowElement, content) {
  const bubble = rowElement.querySelector('.message-bubble');
  bubble.innerHTML = renderMarkdown(content) + '<span class="streaming-cursor"></span>';
  attachCodeCopyButtons(bubble);
}

function finishStreamingMessage(rowElement, content, stats, startTime) {
  const bubble = rowElement.querySelector('.message-bubble');
  bubble.innerHTML = renderMarkdown(content);
  attachCodeCopyButtons(bubble);

  // Render performance stats
  const statsContainer = rowElement.querySelector('.generation-stats');
  if (stats && stats.eval_count && stats.eval_duration) {
    const tokPerSec = (stats.eval_count / (stats.eval_duration / 1e9)).toFixed(1);
    const totalSec = (stats.total_duration / 1e9).toFixed(2);
    
    statsContainer.innerHTML = `
      <span class="stat-item" title="מהירות יצירה">⚡ ${tokPerSec} tok/s</span>
      <span class="stat-item" title="זמן כולל">⏱️ ${totalSec}s</span>
      <span class="stat-item" title="טוקנים שיוצרו">🔢 ${stats.eval_count} tokens</span>
    `;

    // Update global speed badge
    elements.speedStatBadge.textContent = `${tokPerSec} tok/s`;
  } else if (startTime) {
    const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
    statsContainer.innerHTML = `<span class="stat-item">⏱️ ${elapsed}s</span>`;
  }
}

// Markdown parser with syntax highlighting & fallback
function renderMarkdown(text) {
  if (!text) return '';

  if (window.marked && typeof window.marked.parse === 'function') {
    try {
      return window.marked.parse(text);
    } catch (e) {
      console.warn('Marked parse error, using fallback:', e);
    }
  }

  // Graceful Fallback Parser
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Code blocks: ```lang code ```
  html = html.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, (match, lang, code) => {
    return `<div class="code-block-wrapper">
      <div class="code-block-header">
        <span class="code-lang">${lang || 'code'}</span>
        <button class="btn-copy-code">העתק</button>
      </div>
      <pre><code>${code.trim()}</code></pre>
    </div>`;
  });

  // Inline code `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Bold & Italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Headings
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Blockquotes
  html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');

  // Paragraphs
  html = html.split('\n\n').map(p => {
    if (p.startsWith('<div') || p.startsWith('<h') || p.startsWith('<blockquote')) {
      return p;
    }
    return `<p>${p.replace(/\n/g, '<br>')}</p>`;
  }).join('');

  return html;
}

// Attach copy handlers to all code blocks
function attachCodeCopyButtons(container) {
  container.querySelectorAll('.btn-copy-code').forEach(btn => {
    if (btn.dataset.initialized) return;
    btn.dataset.initialized = 'true';
    btn.addEventListener('click', () => {
      const codeEl = btn.closest('.code-block-wrapper').querySelector('code');
      if (codeEl) {
        navigator.clipboard.writeText(codeEl.innerText).then(() => {
          const original = btn.innerText;
          btn.innerText = 'הועתק! ✓';
          setTimeout(() => { btn.innerText = original; }, 1800);
        });
      }
    });
  });
}

function scrollToBottom() {
  elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

/* ==========================================================================
   UTILITY ACTIONS (Export, Clear, Toast)
   ========================================================================== */

function clearChat() {
  appState.messages = [];
  elements.chatWrapper.innerHTML = '';
  if (elements.welcomeScreen) {
    elements.welcomeScreen.style.display = 'flex';
    elements.chatWrapper.appendChild(elements.welcomeScreen);
  }
  elements.speedStatBadge.textContent = '—';
  showToast('השיחה נוקתה');
}

function exportChatHistory() {
  if (appState.messages.length === 0) {
    showToast('אין הודעות לייצוא', 'error');
    return;
  }

  const exportText = appState.messages.map(m => {
    const role = m.role === 'user' ? 'משתמש' : `עוזר (${appState.config.model})`;
    return `### ${role} [${m.timestamp ? new Date(m.timestamp).toLocaleTimeString() : ''}]:\n\n${m.content}\n\n---\n`;
  }).join('\n');

  const blob = new Blob([exportText], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ollama-chat-${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('השיחה יוצאה בהצלחה!');
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = 'toast';
  const icon = type === 'error' ? '⚠️' : '✓';
  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  elements.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 250);
  }, 2500);
}

// Expose functions to window if needed
window.checkConnection = checkConnection;
window.clearChat = clearChat;

