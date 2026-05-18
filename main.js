let questions = [];

// 加载题库
fetch('questions_updated.json')
  .then(response => response.json())
  .then(data => { questions = data; });

const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
recognition.lang = 'zh-CN'; // 中文语音识别
recognition.continuous = true;
recognition.interimResults = false;

const chatBox = document.getElementById('chatBox');

document.getElementById('mic').addEventListener('click', () => {
    recognition.start();
});

recognition.onresult = function(event) {
    for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
            const userSpeech = event.results[i][0].transcript.trim();
            appendMessage("你", userSpeech);
            const answer = findAnswer(userSpeech);
            appendMessage("系统", answer);
        }
    }
};

function findAnswer(userInput) {
    const normalize = s => s.toLowerCase().replace(/\W/g,'');
    const inputNorm = normalize(userInput);
    for (let q of questions) {
        if (inputNorm.includes(normalize(q.question))) {
            return q.answer;
        }
    }
    return "我已记录你的话: " + userInput;
}

function appendMessage(sender, text) {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message ' + (sender === "你" ? "user" : "bot");
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    let i = 0;
    function typeWriter() {
        if (i < text.length) {
            msgDiv.innerHTML += text.charAt(i);
            i++;
            setTimeout(typeWriter, 30);
            chatBox.scrollTop = chatBox.scrollHeight;
        }
    }
    typeWriter();
}