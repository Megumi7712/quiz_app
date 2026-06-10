const subjects = [
  {
    name: "地理",
    csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS7GjdSsIKcD0zii6uxB-QHUaLapdLlBI55oFc5Xfs9M-Wk3ph_ObI92Vov44N8oRnLKInmWKi6KAmc/pub?gid=0&single=true&output=csv"
  },
  {
    name: "歴史",
    csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS7GjdSsIKcD0zii6uxB-QHUaLapdLlBI55oFc5Xfs9M-Wk3ph_ObI92Vov44N8oRnLKInmWKi6KAmc/pub?gid=2060378781&single=true&output=csv"
  },
  {
    name: "理科",
    csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vS7GjdSsIKcD0zii6uxB-QHUaLapdLlBI55oFc5Xfs9M-Wk3ph_ObI92Vov44N8oRnLKInmWKi6KAmc/pub?gid=785295172&single=true&output=csv"
  }
];

// CSV URLを入れる前でも動作確認できるサンプルデータ
const sampleData = {
  "地理": [
    {
      id: 1,
      unit: "日本の地形",
      question: "日本で一番大きい平野は？",
      answer: "関東平野",
      question_image: "",
      answer_image: ""
    },
    {
      id: 2,
      unit: "都道府県",
      question: "日本で一番面積が大きい都道府県は？",
      answer: "北海道",
      question_image: "",
      answer_image: ""
    }
  ],
  "歴史": [
    {
      id: 1,
      unit: "弥生時代",
      question: "日本で稲作が広まった時代は？",
      answer: "弥生時代",
      question_image: "",
      answer_image: ""
    },
    {
      id: 2,
      unit: "飛鳥時代",
      question: "大化の改新が始まった年は？",
      answer: "645年",
      question_image: "",
      answer_image: ""
    }
  ],
  "理科": [
    {
      id: 1,
      unit: "植物",
      question: "花粉がつくられる部分は？",
      answer: "やく",
      question_image: "",
      answer_image: ""
    },
    {
      id: 2,
      unit: "植物",
      question: "植物が光を使って養分をつくるはたらきは？",
      answer: "光合成",
      question_image: "",
      answer_image: ""
    }
  ]
};

let currentSubject = subjects[0].name;
let allQuizData = [];
let quizData = [];
let currentIndex = 0;
let orderPointer = 0;
let usedRandomIndexes = [];
let mode = "order";
let reviewMode = "all";

const subjectSelect = document.getElementById("subjectSelect");

const reviewButtons = document.querySelectorAll(".review");
const resetRatingsBtn = document.getElementById("resetRatingsBtn");

const countAll = document.getElementById("countAll");
const countPerfect = document.getElementById("countPerfect");
const countGood = document.getElementById("countGood");
const countWeak = document.getElementById("countWeak");
const countBad = document.getElementById("countBad");

const orderModeBtn = document.getElementById("orderModeBtn");
const randomModeBtn = document.getElementById("randomModeBtn");

const unitLabel = document.getElementById("unitLabel");
const countLabel = document.getElementById("countLabel");

const questionElement = document.getElementById("question");
const questionImageElement = document.getElementById("questionImage");
const showAnswerBtn = document.getElementById("showAnswerBtn");

const answerArea = document.getElementById("answerArea");
const answerElement = document.getElementById("answer");
const answerImageElement = document.getElementById("answerImage");

const ratingButtons = document.querySelectorAll(".rating");

init();

function init() {
  setupSubjectSelect();
  setupEvents();
  loadSubject(currentSubject);
}

function setupSubjectSelect() {
  subjectSelect.innerHTML = "";

  subjects.forEach(subject => {
    const option = document.createElement("option");
    option.value = subject.name;
    option.textContent = subject.name;
    subjectSelect.appendChild(option);
  });

  subjectSelect.value = currentSubject;
}

function setupEvents() {
  subjectSelect.addEventListener("change", () => {
    currentSubject = subjectSelect.value;
    loadSubject(currentSubject);
  });

  reviewButtons.forEach(button => {
    button.addEventListener("click", () => {
      reviewMode = button.dataset.review;
      setActiveReviewButton();
      applyReviewFilter();
      resetQuestionOrder();

      if (quizData.length === 0) {
        showMessage("この評価の問題はまだありません");
        return;
      }

      showQuestion();
    });
  });

  resetRatingsBtn.addEventListener("click", () => {
    resetRatingsForCurrentSubject();
  });

  orderModeBtn.addEventListener("click", () => {
    setMode("order");
  });

  randomModeBtn.addEventListener("click", () => {
    setMode("random");
  });

  showAnswerBtn.addEventListener("click", showAnswer);

  ratingButtons.forEach(button => {
    button.addEventListener("click", () => {
      const rating = button.dataset.rating;
      saveRating(rating);
      goToNextQuestion();
    });
  });
}

async function loadSubject(subjectName) {
  resetState();

  const subject = subjects.find(item => item.name === subjectName);

  if (!subject) {
    showMessage("教科が見つかりません");
    return;
  }

  try {
    if (subject.csvUrl) {
      const response = await fetch(subject.csvUrl);
      const csvText = await response.text();
      allQuizData = csvToQuizData(csvText);
    } else {
      allQuizData = sampleData[subjectName] || [];
    }

    allQuizData.sort((a, b) => Number(a.id) - Number(b.id));

    updateReviewCounts();
    applyReviewFilter();
    resetQuestionOrder();

    if (quizData.length === 0) {
      showMessage("問題がありません");
      return;
    }

    showQuestion();
  } catch (error) {
    console.error(error);
    showMessage("問題データの読み込みに失敗しました");
  }
}

function resetState() {
  allQuizData = [];
  quizData = [];
  currentIndex = 0;
  orderPointer = 0;
  usedRandomIndexes = [];
  reviewMode = "all";
  setActiveReviewButton();
  answerArea.classList.add("hidden");
}

function resetQuestionOrder() {
  currentIndex = 0;
  orderPointer = 0;
  usedRandomIndexes = [];
  answerArea.classList.add("hidden");
}

function applyReviewFilter() {
  if (reviewMode === "all") {
    quizData = [...allQuizData];
    return;
  }

  const latestRatings = getLatestRatingsForCurrentSubject();

  quizData = allQuizData.filter(item => {
    const key = `${currentSubject}_${item.id}`;
    return latestRatings[key] === reviewMode;
  });
}

function setActiveReviewButton() {
  reviewButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.review === reviewMode);
  });
}

function updateReviewCounts() {
  const latestRatings = getLatestRatingsForCurrentSubject();

  const counts = {
    all: allQuizData.length,
    perfect: 0,
    good: 0,
    weak: 0,
    bad: 0
  };

  allQuizData.forEach(item => {
    const key = `${currentSubject}_${item.id}`;
    const rating = latestRatings[key];

    if (rating && counts[rating] !== undefined) {
      counts[rating]++;
    }
  });

  countAll.textContent = counts.all;
  countPerfect.textContent = counts.perfect;
  countGood.textContent = counts.good;
  countWeak.textContent = counts.weak;
  countBad.textContent = counts.bad;
}

function setMode(newMode) {
  mode = newMode;
  resetQuestionOrder();

  orderModeBtn.classList.toggle("active", mode === "order");
  randomModeBtn.classList.toggle("active", mode === "random");

  if (quizData.length > 0) {
    showQuestion();
  }
}

function showQuestion() {
  if (quizData.length === 0) {
    showMessage("問題がありません");
    return;
  }

  if (mode === "order") {
    currentIndex = orderPointer;
  } else {
    currentIndex = getRandomIndex();
  }

  const item = quizData[currentIndex];

  questionElement.textContent = item.question;
  answerElement.textContent = item.answer;

  unitLabel.textContent = item.unit ? `単元：${item.unit}` : "";
  countLabel.textContent = `${getDisplayNumber()} / ${quizData.length}`;

  answerArea.classList.add("hidden");
  answerImageElement.classList.add("hidden");

  showImage(questionImageElement, item.question_image);
}

function showAnswer() {
  const item = quizData[currentIndex];

  answerArea.classList.remove("hidden");
  showImage(answerImageElement, item.answer_image);
}

function goToNextQuestion() {
  if (reviewMode !== "all") {
    applyReviewFilter();

    if (quizData.length === 0) {
      showEndScreen("この評価の問題はなくなりました");
      return;
    }

    if (currentIndex >= quizData.length) {
      currentIndex = 0;
    }
  }

  if (mode === "order") {
    orderPointer++;

    if (orderPointer >= quizData.length) {
      showEndScreen("問題は以上です");
      return;
    }
  }

  if (mode === "random") {
    if (usedRandomIndexes.length >= quizData.length) {
      showEndScreen("問題は以上です");
      return;
    }
  }

  showQuestion();
}

function getRandomIndex() {
  if (usedRandomIndexes.length === quizData.length) {
    usedRandomIndexes = [];
  }

  let randomIndex;

  do {
    randomIndex = Math.floor(Math.random() * quizData.length);
  } while (usedRandomIndexes.includes(randomIndex));

  usedRandomIndexes.push(randomIndex);
  return randomIndex;
}

function getDisplayNumber() {
  if (mode === "order") {
    return orderPointer + 1;
  }

  return usedRandomIndexes.length;
}

function saveRating(rating) {
  const item = quizData[currentIndex];

  const record = {
    subject: currentSubject,
    id: item.id,
    unit: item.unit,
    question: item.question,
    rating: rating,
    date: new Date().toISOString()
  };

  const key = "quizRatings";
  const oldRecords = JSON.parse(localStorage.getItem(key) || "[]");

  oldRecords.push(record);
  localStorage.setItem(key, JSON.stringify(oldRecords));

  updateReviewCounts();
}

function getLatestRatingsForCurrentSubject() {
  const key = "quizRatings";
  const records = JSON.parse(localStorage.getItem(key) || "[]");
  const latestRatings = {};

  records.forEach(record => {
    if (record.subject === currentSubject) {
      const ratingKey = `${record.subject}_${record.id}`;
      latestRatings[ratingKey] = record.rating;
    }
  });

  return latestRatings;
}

function resetRatingsForCurrentSubject() {
  const confirmed = confirm(`${currentSubject}の自己評価をすべてリセットしますか？`);

  if (!confirmed) {
    return;
  }

  const key = "quizRatings";
  const records = JSON.parse(localStorage.getItem(key) || "[]");

  const filteredRecords = records.filter(record => {
    return record.subject !== currentSubject;
  });

  localStorage.setItem(key, JSON.stringify(filteredRecords));

  reviewMode = "all";
  setActiveReviewButton();
  updateReviewCounts();
  applyReviewFilter();
  resetQuestionOrder();

  if (quizData.length === 0) {
    showMessage("問題がありません");
    return;
  }

  showQuestion();
}

function showImage(imageElement, imageValue) {
  if (!imageValue || imageValue.trim() === "") {
    imageElement.classList.add("hidden");
    imageElement.removeAttribute("src");
    return;
  }

  const imageSrc = getImageSrc(imageValue.trim());

  imageElement.src = imageSrc;
  imageElement.classList.remove("hidden");
}

function getImageSrc(imageValue) {
  if (
    imageValue.startsWith("http://") ||
    imageValue.startsWith("https://") ||
    imageValue.startsWith("images/")
  ) {
    return imageValue;
  }

  return `images/${imageValue}`;
}

function showMessage(message) {
  questionElement.textContent = message;
  questionImageElement.classList.add("hidden");
  answerArea.classList.add("hidden");
  unitLabel.textContent = "";
  countLabel.textContent = "";
}

function showEndScreen(message) {
  questionElement.innerHTML = `
    <div class="end-screen">
      <h2>${message}</h2>
      <p>この範囲の問題を一周しました。</p>
      <button id="restartBtn" class="restart-button">もう一度やる</button>
    </div>
  `;

  questionImageElement.classList.add("hidden");
  answerArea.classList.add("hidden");
  unitLabel.textContent = "";
  countLabel.textContent = `${quizData.length} / ${quizData.length}`;

  const restartBtn = document.getElementById("restartBtn");

  restartBtn.addEventListener("click", () => {
    resetQuestionOrder();
    showQuestion();
  });
}

function csvToQuizData(csvText) {
  const rows = parseCsv(csvText);

  if (rows.length <= 1) {
    return [];
  }

  const headers = rows[0].map(header => header.trim());
  const dataRows = rows.slice(1);

  return dataRows
    .map(row => {
      const item = {};

      headers.forEach((header, index) => {
        item[header] = row[index] ? row[index].trim() : "";
      });

      return {
        id: item.id,
        unit: item.unit,
        question: item.question,
        answer: item.answer,
        question_image: item.question_image,
        answer_image: item.answer_image
      };
    })
    .filter(item => item.id && item.question && item.answer);
}

// カンマ入りのCSVにもある程度対応する簡易CSVパーサー
function parseCsv(csvText) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"' && inQuotes && nextChar === '"') {
      cell += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }

      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (cell || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}