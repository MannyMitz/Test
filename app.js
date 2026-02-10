const state = {
  childName: "",
  phase: "farben", // farben -> verhalten
  round: 1,
  totalRounds: 6,
  correct: 0,
  currentSignal: "rot",
};

const prompts = {
  farben: {
    title: "2) Farben lernen",
    instruction: "Schau auf die Ampel und tippe die richtige Farbe an.",
    options: ["rot", "grün"],
  },
  verhalten: {
    title: "3) Verhalten lernen",
    instruction: "Was machst du bei dieser Ampelfarbe?",
    options: ["stehen", "gehen"],
  },
};

const expectedBehavior = {
  rot: "stehen",
  grün: "gehen",
};

const nameStep = document.getElementById("nameStep");
const gameStep = document.getElementById("gameStep");
const childNameInput = document.getElementById("childName");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const welcomeText = document.getElementById("welcomeText");
const phaseTitle = document.getElementById("phaseTitle");
const instructionText = document.getElementById("instructionText");
const feedback = document.getElementById("feedback");
const phaseLabel = document.getElementById("phaseLabel");
const scoreLabel = document.getElementById("scoreLabel");
const roundLabel = document.getElementById("roundLabel");
const answerButtons = document.getElementById("answerButtons");
const lightRed = document.getElementById("lightRed");
const lightGreen = document.getElementById("lightGreen");

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "de-DE";
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

function chooseSignal() {
  state.currentSignal = Math.random() < 0.5 ? "rot" : "grün";
  lightRed.className = `light red ${state.currentSignal === "rot" ? "on" : "off"}`;
  lightGreen.className = `light green ${state.currentSignal === "grün" ? "on" : "off"}`;
}

function renderButtons() {
  answerButtons.innerHTML = "";
  prompts[state.phase].options.forEach((option) => {
    const button = document.createElement("button");
    button.className = "answer-btn";
    button.dataset.value = option;
    button.textContent = option[0].toUpperCase() + option.slice(1);
    button.addEventListener("click", () => handleAnswer(option));
    answerButtons.appendChild(button);
  });
}

function renderTexts() {
  phaseTitle.textContent = prompts[state.phase].title;
  instructionText.textContent = prompts[state.phase].instruction;
  phaseLabel.textContent = `Phase: ${state.phase === "farben" ? "Farben" : "Verhalten"}`;
  scoreLabel.textContent = `Richtig: ${state.correct}`;
  roundLabel.textContent = `Runde: ${state.round} / ${state.totalRounds}`;
}

function nextRound() {
  state.round += 1;

  if (state.round > state.totalRounds && state.phase === "farben") {
    state.phase = "verhalten";
    state.round = 1;
    feedback.textContent = "Super! Jetzt üben wir das richtige Verhalten.";
    speak(`Super ${state.childName}! Jetzt üben wir das Verhalten.`);
    renderButtons();
  } else if (state.round > state.totalRounds && state.phase === "verhalten") {
    feedback.textContent = `Geschafft, ${state.childName}! Du bist ein Ampel-Profi!`;
    speak(`Geschafft ${state.childName}! Du bist ein Ampel Profi!`);
    return;
  }

  chooseSignal();
  renderTexts();
}

function isCorrectAnswer(answer) {
  if (state.phase === "farben") {
    return answer === state.currentSignal;
  }
  return answer === expectedBehavior[state.currentSignal];
}

function handleAnswer(answer) {
  const correct = isCorrectAnswer(answer);

  if (correct) {
    state.correct += 1;
    feedback.textContent = `Prima ${state.childName}! Das ist richtig.`;
    speak(`Prima ${state.childName}! Richtig gemacht.`);
  } else {
    const hint =
      state.phase === "farben"
        ? `Das war ${state.currentSignal}. Wir versuchen es noch einmal.`
        : `Bei ${state.currentSignal} musst du ${expectedBehavior[state.currentSignal]}. Versuchen wir es noch einmal.`;

    feedback.textContent = hint;
    speak(hint);
  }

  scoreLabel.textContent = `Richtig: ${state.correct}`;
  setTimeout(nextRound, 900);
}

function startGame() {
  const value = childNameInput.value.trim();
  state.childName = value || "Freund";
  state.phase = "farben";
  state.round = 1;
  state.correct = 0;

  nameStep.classList.add("hidden");
  gameStep.classList.remove("hidden");
  welcomeText.textContent = `Hallo ${state.childName}!`;

  renderButtons();
  chooseSignal();
  renderTexts();
  feedback.textContent = "Los geht's!";
  speak(`Hallo ${state.childName}. Los geht's mit dem Ampelspiel.`);
}

startBtn.addEventListener("click", startGame);
childNameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") startGame();
});

resetBtn.addEventListener("click", () => {
  gameStep.classList.add("hidden");
  nameStep.classList.remove("hidden");
  childNameInput.focus();
  feedback.textContent = "";
  window.speechSynthesis?.cancel();
});
