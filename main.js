let questions = [];
let chatHistory = [];

const chatBox = document.getElementById('chatBox');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');
const statusLabel = document.getElementById('status');
const langSelect = document.getElementById('langSelect');
const answerMode = document.getElementById('answerMode');
const viewFilter = document.getElementById('viewFilter');
const manualInput = document.getElementById('manualInput');
const manualSubmit = document.getElementById('manualSubmit');

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  statusLabel.textContent = '状态：当前浏览器不支持语音识别（建议使用 Chrome）';
  startBtn.disabled = true;
}

let recognition;

fetch('questions_updated.json')
  .then((response) => response.json())
  .then((data) => {
    questions = data.filter((item) => item.question && item.answer);
    addMessage('system', `题库已加载，共 ${questions.length} 组问答。`);
  })
  .catch(() => {
    addMessage('system', '题库加载失败，请检查 questions_updated.json 文件。');
  });

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = langSelect.value;

  recognition.onstart = () => {
    statusLabel.textContent = '状态：识别中...';
    startBtn.disabled = true;
    stopBtn.disabled = false;
  };

  recognition.onend = () => {
    statusLabel.textContent = '状态：已停止';
    startBtn.disabled = false;
    stopBtn.disabled = true;
  };

  recognition.onerror = (event) => {
    addMessage('system', `识别错误：${event.error}`);
  };

  recognition.onresult = (event) => {
    let interimText = '';

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0].transcript.trim();

      if (event.results[i].isFinal) {
        handleQuestion(transcript);
      } else {
        interimText += transcript;
      }
    }

    renderInterim(interimText);
  };
}

startBtn.addEventListener('click', () => {
  if (!recognition) return;
  recognition.lang = langSelect.value;
  recognition.start();
});

stopBtn.addEventListener('click', () => {
  if (!recognition) return;
  recognition.stop();
});

clearBtn.addEventListener('click', () => {
  chatHistory = [];
  chatBox.innerHTML = '';
});

manualSubmit.addEventListener('click', () => {
  const text = manualInput.value.trim();
  if (!text) return;
  handleQuestion(text);
  manualInput.value = '';
});

manualInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    manualSubmit.click();
  }
});

viewFilter.addEventListener('change', () => renderHistory());
answerMode.addEventListener('change', () => renderHistory());

function handleQuestion(questionText) {
  addMessage('teacher', questionText);
  const result = findAnswer(questionText);
  const answerText = answerMode.value === 'short' ? getShortAnswer(result.answer) : result.answer;
  addMessage('system', answerText, result.question);
}

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[“”‘’'".,!?;:()\[\]{}\-_/\\|@#$%^&*+=~`<>，。！？；：（）【】《》、\s]/g, '');
}

function getShortAnswer(answer) {
  const plain = answer.replace(/中文[:：].*/s, '').trim();
  const split = plain.split(/(?<=[.!?。！？])/).filter(Boolean);
  return split.slice(0, 2).join(' ').trim() || plain.slice(0, 180);
}

function findAnswer(userInput) {
  const inputNorm = normalize(userInput);
  if (!inputNorm) {
    return { question: '', answer: '我没有听清楚，请老师再说一次。' };
  }

  let bestMatch = null;
  let bestScore = 0;

  questions.forEach((item) => {
    const qNorm = normalize(item.question);
    if (!qNorm) return;

    if (inputNorm.includes(qNorm) || qNorm.includes(inputNorm)) {
      const score = Math.min(inputNorm.length, qNorm.length) / Math.max(inputNorm.length, qNorm.length);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = item;
      }
      return;
    }

    const overlap = longestCommonSubstring(inputNorm, qNorm);
    const score = overlap / qNorm.length;

    if (score > bestScore) {
      bestScore = score;
      bestMatch = item;
    }
  });

  if (bestMatch && bestScore > 0.35) {
    return bestMatch;
  }

  return { question: '', answer: `未在题库中找到高匹配问题，已记录原句：${userInput}` };
}

function longestCommonSubstring(a, b) {
  const dp = Array(a.length + 1).fill(0).map(() => Array(b.length + 1).fill(0));
  let maxLen = 0;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        maxLen = Math.max(maxLen, dp[i][j]);
      }
    }
  }
  return maxLen;
}

function addMessage(role, text, matchedQuestion = '') {
  chatHistory.push({ role, text, matchedQuestion, time: new Date().toLocaleTimeString() });
  renderHistory();
}

function highlightKeywords(text, question) {
  if (!question) return escapeHtml(text);
  let highlighted = escapeHtml(text);
  const keywords = question.split(/[\s/]+/).map((w) => w.trim()).filter((w) => w.length >= 4).slice(0, 6);
  keywords.forEach((word) => {
    const safeWord = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    highlighted = highlighted.replace(new RegExp(safeWord, 'ig'), (m) => `<mark>${m}</mark>`);
  });
  return highlighted;
}

function renderHistory() {
  chatBox.innerHTML = '';
  const filter = viewFilter.value;

  chatHistory.forEach((msg) => {
    if (filter === 'teacher' && msg.role !== 'teacher') return;
    if (filter === 'system' && msg.role !== 'system') return;

    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${msg.role === 'teacher' ? 'user' : 'bot'}`;

    const senderLine = document.createElement('div');
    senderLine.className = 'sender';
    senderLine.textContent = `${msg.role === 'teacher' ? '老师' : '系统回答'} ${msg.time}`;

    const body = document.createElement('div');
    body.className = 'body';
    body.innerHTML = msg.role === 'system' ? highlightKeywords(msg.text, msg.matchedQuestion) : escapeHtml(msg.text);

    msgDiv.appendChild(senderLine);
    msgDiv.appendChild(body);
    chatBox.appendChild(msgDiv);
  });

  chatBox.scrollTop = chatBox.scrollHeight;
}

function renderInterim(text) {
  const existing = document.getElementById('interimLine');
  if (!text) {
    if (existing) existing.remove();
    return;
  }

  if (existing) {
    existing.textContent = `（实时识别中）${text}`;
  } else {
    const p = document.createElement('p');
    p.id = 'interimLine';
    p.className = 'interim';
    p.textContent = `（实时识别中）${text}`;
    chatBox.appendChild(p);
  }
}

function escapeHtml(str) {
  return str.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}
