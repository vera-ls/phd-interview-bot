let questions = [];

// 加载题库
fetch('questions.json')
  .then(response => response.json())
  .then(data => { questions = data; });

// 语音识别
const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
recognition.lang = 'en-US';
recognition.continuous = false;

document.getElementById('mic').addEventListener('click', () => {
    recognition.start();
});

recognition.onresult = function(event) {
    const userQuestion = event.results[0][0].transcript.toLowerCase();
    const answer = matchAnswer(userQuestion);
    displayAnswer(answer);
};

function matchAnswer(userQuestion) {
    for (let q of questions) {
        if (userQuestion.includes(q.question)) {
            return q.answer;
        }
    }
    return "抱歉，我还没有这个问题的答案。";
}

function displayAnswer(answer) {
    const chatBox = document.getElementById('chatBox');
    const msg = document.createElement('div');
    msg.className = 'message bot';
    chatBox.appendChild(msg);

    let i = 0;
    function typeWriter() {
        if (i < answer.length) {
            msg.innerHTML += answer.charAt(i);
            i++;
            setTimeout(typeWriter, 30);
        }
    }
    typeWriter();
}