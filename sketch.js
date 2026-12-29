let currentScreen = "Start";
let screenAlpha = 0;
let textAnimY = -100;
let particles = [];
let bgOffset = 0;

// Transition & input guard
let isTransitioning = false;
let transitionTimer = null;

// Confetti Timing Variables
let lastConfettiSpawnTime = 0; // Tracks the 750ms interval
let endScreenStartTime = 0;    // Tracks the total time spent on the End screen

// Score tracking
let score = 0;
let answeredQuestions = new Set();

// 4-OPTION QUIZ DATA (Q6-Q11 aligned with navigation & button IDs)
const quizData = {
  "Q6": {
    question: "Which company developed the Android operating system?",
    options: [
      { label: "A. Microsoft", target: "Wrong6", correct: false },
      { label: "B. Apple", target: "Wrong6", correct: false },
      { label: "C. Google", target: "Correct6", correct: true },
      { label: "D. IBM", target: "Wrong6", correct: false }
    ]
  },
  "Q7": {
    question: "Who wrote the book Wings of Fire?",
    options: [
      { label: "A. Dr. A. P. J. Abdul Kalam", target: "Correct7", correct: true },
      { label: "B. R. K. Narayan", target: "Wrong7", correct: false },
      { label: "C. Rabindranath Tagore", target: "Wrong7", correct: false },
      { label: "D. Ruskin Bond", target: "Wrong7", correct: false }
    ]
  },
  "Q8": {
    question: "Where were the ice sports of the Khelo India Winter Games 2026 conducted?",
    options: [
      { label: "A. Shimla", target: "Wrong8", correct: false },
      { label: "B. Leh", target: "Correct8", correct: true },
      { label: "C. Manali", target: "Wrong8", correct: false },
      { label: "D. Srinagar", target: "Wrong8", correct: false }
    ]
  },
  "Q9": {
    question: "What is the name of India's human spaceflight programme?",
    options: [
      { label: "A. Chandrayaan", target: "Wrong9", correct: false },
      { label: "B. Gaganyaan", target: "Correct9", correct: true },
      { label: "C. Aditya-L1", target: "Wrong9", correct: false },
      { label: "D. SpaDeX", target: "Wrong9", correct: false }
    ]
  },
  "Q10": {
    question: "Which Indian city hosted the first World Yogasana Championship in 2026?",
    options: [
      { label: "A. Mumbai", target: "Wrong10", correct: false },
      { label: "B. New Delhi", target: "Wrong10", correct: false },
      { label: "C. Ahmedabad", target: "Correct10", correct: true },
      { label: "D. Bengaluru", target: "Wrong10", correct: false }
    ]
  },
  "Q11": {
    question: "Which Indian woman chess player became the youngest-ever World Cup winner in 2025?",
    options: [
      { label: "A. Koneru Humpy", target: "Wrong11", correct: false },
      { label: "B. Harika Dronavalli", target: "Wrong11", correct: false },
      { label: "C. Divya Deshmukh", target: "Correct11", correct: true },
      { label: "D. R. Vaishali", target: "Wrong11", correct: false }
    ]
  }
};

const LAST_QUESTION_NUM = 11;
let activeButtons = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  textAlign(CENTER, CENTER);
  updateScreenButtons();
  screenAlpha = 255;
  textAnimY = -100;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  updateScreenButtons();
}

function draw() {
  drawEnhancedBackground();
  drawHeader();
  drawQuestionCard();

  for (let btn of activeButtons) {
    btn.updateAnimation();
    btn.draw();
  }

  // CONFETTI LOGIC ON END SCREEN
  if (currentScreen === "End") {
    let timeOnEndScreen = millis() - endScreenStartTime;

    // Only spawn new confetti bursts if under the 5000ms (5s) limit
    if (timeOnEndScreen <= 5000 && millis() - lastConfettiSpawnTime > 750) {
      spawnRandomConfettiBurst();
      lastConfettiSpawnTime = millis();
    }
  }

  // Always update & draw remaining particles so leaving End doesn't freeze them
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    particles[i].draw();
    if (particles[i].isOffScreen()) {
      particles.splice(i, 1);
    }
  }

  // Fade transition overlay (clamped to avoid negative alpha)
  if (screenAlpha > 0) {
    fill(15, 23, 42, screenAlpha);
    noStroke();
    rect(0, 0, width, height);
    screenAlpha = max(0, screenAlpha - 12);
  }
}

// Spawns a burst of confetti at a random location on screen
function spawnRandomConfettiBurst() {
  let burstX = random(width * 0.1, width * 0.9);
  let burstY = random(height * 0.1, height * 0.6);

  for (let i = 0; i < 25; i++) {
    particles.push(new ConfettiParticle(burstX, burstY));
  }
}

function drawEnhancedBackground() {
  let topColor = color(15, 23, 42);
  let botColor = color(30, 41, 59);
  for (let y = 0; y < height; y++) {
    let inter = map(y, 0, height, 0, 1);
    stroke(lerpColor(topColor, botColor, inter));
    line(0, y, width, y);
  }

  stroke(255, 255, 255, 12);
  strokeWeight(1);
  let gridSize = 40;
  bgOffset = (bgOffset + 0.3) % gridSize;

  for (let x = 0; x < width; x += gridSize) {
    line(x, 0, x, height);
  }
  for (let y = bgOffset; y < height; y += gridSize) {
    line(0, y, width, y);
  }
}

function drawQuestionCard() {
  push();
  let cardW = min(550, width * 0.9);
  let cardH = max(110, height * 0.18);
  let cardX = width / 2 - cardW / 2;
  let cardY = max(72, height * 0.10); // Clears the 60px header on short viewports

  fill(30, 41, 59, 230);
  stroke(51, 65, 85);
  strokeWeight(2);
  rect(cardX, cardY, cardW, cardH, 16);

  fill(255);
  noStroke();

  if (currentScreen === "Start") {
    textSize(width < 500 ? 22 : 28);
    textStyle(BOLD);
    let targetY = cardY + cardH / 2;
    textAnimY = lerp(textAnimY, targetY, 0.1);
    text("Welcome to the Quiz!", width / 2, textAnimY);
  } else if (quizData[currentScreen]) {
    textSize(width < 500 ? 16 : 20);
    textStyle(BOLD);
    textWrap(WORD);
    text(quizData[currentScreen].question, cardX + 20, cardY + 15, cardW - 40, cardH - 30);
  } else if (currentScreen.startsWith("Correct")) {
    fill(74, 222, 128);
    textSize(width < 500 ? 24 : 32);
    textStyle(BOLD);
    text("Correct Answer!", width / 2, cardY + cardH / 2);
  } else if (currentScreen.startsWith("Wrong")) {
    fill(248, 113, 113);
    textSize(width < 500 ? 24 : 32);
    textStyle(BOLD);
    text("Incorrect Try Again!", width / 2, cardY + cardH / 2);
  } else if (currentScreen === "End") {
    fill(255);
    textSize(width < 500 ? 22 : 28);
    textStyle(BOLD);
    let total = Object.keys(quizData).length;
    text("Quiz Completed! Score: " + score + " / " + total, width / 2, cardY + cardH / 2);
  } else {
    fill(248, 113, 113);
    textSize(18);
    text("Screen not found: " + currentScreen, width / 2, cardY + cardH / 2);
  }
  pop();
}

function mousePressed() {
  if (isTransitioning) return;

  for (let btn of activeButtons) {
    if (btn.isMouseOver()) {
      if (btn.onClick) {
        btn.onClick();
      }
      triggerScreenChange(btn.target);
      break;
    }
  }
}

function triggerScreenChange(targetScreen) {
  if (transitionTimer !== null) {
    clearTimeout(transitionTimer);
  }

  isTransitioning = true;
  screenAlpha = 255;

  transitionTimer = setTimeout(() => {
    currentScreen = targetScreen;
    updateScreenButtons();

    if (currentScreen === "End") {
      particles = [];
      endScreenStartTime = millis();
      lastConfettiSpawnTime = millis();
      spawnRandomConfettiBurst();
    }

    isTransitioning = false;
    transitionTimer = null;
  }, 90);
}

function resetQuiz() {
  score = 0;
  answeredQuestions.clear();
  particles = [];
  textAnimY = -100;
}

function updateScreenButtons() {
  activeButtons = [];
  let btnW = min(360, width * 0.85);
  let btnH = 44;

  if (currentScreen === "Start") {
    activeButtons.push(
      new Button("button1", width / 2 - btnW / 2, height * 0.5, btnW, 50, "Start Quiz", "Q6", "#3B82F6")
    );
  } else if (quizData[currentScreen]) {
    let qKey = currentScreen;
    let opts = quizData[qKey].options;
    let startY = max(210, height * 0.35);

    opts.forEach((opt, idx) => {
      let buttonId = getButtonIdForQuestionOption(qKey, idx);
      let btn = new Button(
        buttonId,
        width / 2 - btnW / 2,
        startY + idx * (btnH + 10),
        btnW,
        btnH,
        opt.label,
        opt.target,
        "#6366F1",
        () => {
          if (opt.correct && !answeredQuestions.has(qKey)) {
            score++;
            answeredQuestions.add(qKey);
          }
        }
      );
      activeButtons.push(btn);
    });
  } else if (currentScreen.startsWith("Wrong")) {
    let qNum = currentScreen.replace("Wrong", "");
    let retryButtonId = getRetryButtonId(qNum);
    activeButtons.push(
      new Button(retryButtonId, width / 2 - btnW / 2, height * 0.5, btnW, 50, "Try Again", "Q" + qNum, "#F59E0B")
    );
  } else if (currentScreen.startsWith("Correct")) {
    let qNum = parseInt(currentScreen.replace("Correct", ""), 10);
    let nextScreen = qNum < LAST_QUESTION_NUM ? "Q" + (qNum + 1) : "End";
    let nextButtonId = getNextButtonId(qNum);

    if (qNum === LAST_QUESTION_NUM) {
      activeButtons.push(
        new Button("button18", width / 2 - btnW / 2, height * 0.44, btnW, 50, "Finish", "End", "#10B981")
      );
      activeButtons.push(
        new Button("button2", width / 2 - btnW / 2, height * 0.44 + 60, btnW, 50, "Back to Q10", "Q10", "#64748B")
      );
    } else {
      activeButtons.push(
        new Button(nextButtonId, width / 2 - btnW / 2, height * 0.5, btnW, 50, "Next Question", nextScreen, "#10B981")
      );
    }
  } else if (currentScreen === "End") {
    activeButtons.push(
      new Button("buttonRestart", width / 2 - btnW / 2, height * 0.5, btnW, 50, "Play Again", "Start", "#3B82F6", resetQuiz)
    );
  }
}

function drawHeader() {
  push();
  fill(15, 23, 42, 220);
  stroke(51, 65, 85);
  rect(0, 0, width, 60);
  fill(255);
  noStroke();
  textSize(width < 500 ? 14 : 18);
  textStyle(BOLD);
  text("App Lab Quiz (" + currentScreen + ")  |  Score: " + score, width / 2, 30);
  pop();
}

function getButtonIdForQuestionOption(q, idx) {
  const mapping = {
    "Q6": ["button41", "button39", "button40", "button44"],
    "Q7": ["button43", "button45", "button46", "button50"],
    "Q8": ["button47", "button48", "button49", "button52"],
    "Q9": ["button34", "button35", "button36", "button37"],
    "Q10": ["button3", "button4", "button5", "button6"],
    "Q11": ["button61", "button62", "button63", "button64"]
  };
  return mapping[q] ? mapping[q][idx] : "btn";
}

function getRetryButtonId(qNum) {
  const key = String(qNum);
  const mapping = {
    "6": "button59",
    "7": "button60",
    "8": "button24",
    "9": "button42",
    "10": "button51",
    "11": "button65"
  };
  return mapping[key] || "btn";
}

function getNextButtonId(qNum) {
  const num = Number(qNum);
  const mapping = { 6: "button54", 7: "button55", 8: "button56", 9: "button57", 10: "button58" };
  return mapping[num] || "btn";
}

class Button {
  constructor(id, x, y, w, h, label, target, col, onClick = null) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.label = label;
    this.target = target;
    this.col = col;
    this.onClick = onClick;
    this.currentScale = 1.0;
  }

  updateAnimation() {
    let targetScale = this.isMouseOver() ? 1.04 : 1.0;
    this.currentScale = lerp(this.currentScale, targetScale, 0.2);
  }

  draw() {
    push();
    translate(this.x + this.w / 2, this.y + this.h / 2);
    scale(this.currentScale);
    translate(-(this.w / 2), -(this.h / 2));

    stroke(255, 255, 255, 80);
    strokeWeight(1.5);
    let finalColor = color(this.col);
    if (this.currentScale > 1.01) {
      finalColor = lerpColor(color(this.col), color(255), 0.15);
    }
    fill(finalColor);

    rect(0, 0, this.w, this.h, 10);
    fill(255);
    noStroke();
    textSize(14);
    textStyle(BOLD);
    textWrap(WORD);
    text(this.label, 12, 0, this.w - 24, this.h);
    pop();
  }

  isMouseOver() {
    return (
      mouseX >= this.x &&
      mouseX <= this.x + this.w &&
      mouseY >= this.y &&
      mouseY <= this.y + this.h
    );
  }
}

class ConfettiParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = random(-7, 7);
    this.vy = random(-10, -1);
    this.w = random(6, 12);
    this.h = random(4, 8);

    let palette = [
      color(244, 63, 94),
      color(59, 130, 246),
      color(16, 185, 129),
      color(245, 158, 11),
      color(168, 85, 247)
    ];
    this.c = random(palette);

    this.rotation = random(TWO_PI);
    this.rotationSpeed = random(-0.2, 0.2);
    this.gravity = random(0.2, 0.35);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.rotation += this.rotationSpeed;
  }

  draw() {
    push();
    translate(this.x, this.y);
    rotate(this.rotation);
    fill(this.c);
    noStroke();
    rect(-this.w / 2, -this.h / 2, this.w, this.h);
    pop();
  }

  isOffScreen() {
    return this.y > height + 20;
  }
}
