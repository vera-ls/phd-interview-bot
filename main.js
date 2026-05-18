let questions = [];

// 加载题库
fetch('questions_updated.json')
  .then(response => response.json())
  .then(data => { questions = data; });

// 创建语音识别对象
const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
recognition.lang = 'en-US';
recognition.continuous = true;  // 持续监听
recognition.interimResults = false; // 只要最终结果

const chatBox = document.getElementById('chatBox');

document.getElementById('mic').addEventListener('click', () => {
    recognition.start();
    appendMessage("系统", "语音识别已开启，你可以开始说话...");
});

// 当识别到语音结果
recognition.onresult = function(event) {
    for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
            const userSpeech = event.results[i][0].transcript.trim();
            // 显示用户说的内容
            appendMessage("你", userSpeech);
            // 查找匹配答案
            const answer = findAnswer(userSpeech);
            appendMessage("系统", answer);
        }
    }
};

// 匹配题库问题
function findAnswer(userInput) {
    const lowerInput = userInput.toLowerCase();
    for (let q of questions) {
        if (lowerInput.includes(q.question.toLowerCase())) {
            return q.answer;
        }
    }
    // 如果没有匹配，就记录用户内容作为回答
    return "我已记录你的话: " + userInput;
}

// 打字机效果显示消息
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