let questions = [];

const chatBox = document.getElementById('chatBox');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');
const statusLabel = document.getElementById('status');
const langSelect = document.getElementById('langSelect');

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {
  statusLabel.textContent = '状态：当前浏览器不支持语音识别（建议使用 Chrome）';
  startBtn.disabled = true;
}

let recognition;
let finalTranscript = '';

fetch('questions_updated.json')
  .then((response) => response.json())
  .then((data) => {
    questions = data.filter((item) => item.question && item.answer);
    appendMessage('系统', `题库已加载，共 ${questions.length} 组问答。`);
  })
  .catch(() => {
    appendMessage('系统', '题库加载失败，请检查 questions_updated.json 文件。');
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
    appendMessage('系统', `识别错误：${event.error}`);
  };

  recognition.onresult = (event) => {
    let interimText = '';

    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0].transcript.trim();

      if (event.results[i].isFinal) {
        finalTranscript = transcript;
        appendMessage('老师', finalTranscript);

        const answer = findAnswer(finalTranscript);
        appendMessage('系统回答', answer);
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
  chatBox.innerHTML = '';
});

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[“”‘’'".,!?;:()\[\]{}\-_/\\|@#$%^&*+=~`<>，。！？；：（）【】《》、\s]/g, '');
}

function findAnswer(userInput) {
  const inputNorm = normalize(userInput);

  if (!inputNorm) {
    return '我没有听清楚，请老师再说一次。';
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
    return bestMatch.answer;
  }

  return `未在题库中找到高匹配问题，已记录原句：${userInput}`;
}

function longestCommonSubstring(a, b) {
  const dp = Array(a.length + 1)
    .fill(0)
    .map(() => Array(b.length + 1).fill(0));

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

function appendMessage(sender, text) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${sender.includes('老师') ? 'user' : 'bot'}`;

  const senderLine = document.createElement('div');
  senderLine.className = 'sender';
  senderLine.textContent = sender;

  const body = document.createElement('div');
  body.className = 'body';
  body.textContent = text;

  msgDiv.appendChild(senderLine);
  msgDiv.appendChild(body);
  chatBox.appendChild(msgDiv);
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

  chatBox.scrollTop = chatBox.scrollHeight;
}
