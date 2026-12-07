
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");

const message = document.getElementById("message");
const messageTitle = document.getElementById("messageTitle");
const messageText = document.getElementById("messageText");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const pauseBtn = document.getElementById("pauseBtn");
const difficulty = document.getElementById("difficulty");

const cell = 25;
const total = 24;

let snake;
let food;
let direction;
let nextDirection;

let score = 0;
let best = Number(localStorage.getItem("snakeBest")) || 0;

let gameInterval = null;
let running = false;
let paused = false;

let audioContext;

// SOUND SYSTEM
function playSound(frequency, duration, type = "sine") {
    try {
        audioContext ||= new (
            window.AudioContext || window.webkitAudioContext
        )();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.15, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
        console.log("Audio unavailable");
    }
}

function foodSound() {
    playSound(700, 0.12);
}

function overSound() {
    playSound(180, 0.5, "triangle");
}

// INITIAL SETTINGS
bestText.innerText = best;

// RESET GAME
function resetGame() {
    clearInterval(gameInterval);

    snake = [
        { x: 12, y: 12 },
        { x: 11, y: 12 },
        { x: 10, y: 12 }
    ];

    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };

    score = 0;
    paused = false;

    scoreText.innerText = score;
    pauseBtn.innerText = "⏸ PAUSE GAME";

    createFood();
    drawGame();
}

// CREATE FOOD
function createFood() {
    do {
        food = {
            x: Math.floor(Math.random() * total),
            y: Math.floor(Math.random() * total)
        };
    } while (
        snake.some(part =>
            part.x === food.x && part.y === food.y
        )
    );
}

// DRAW BOARD
function drawBoard() {
    ctx.fillStyle = "#10251c";
    ctx.fillRect(0, 0, 600, 600);

    ctx.strokeStyle = "#244536";
    ctx.lineWidth = 1;

    for (let i = 0; i <= total; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, 600);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(600, i * cell);
        ctx.stroke();
    }
}

// DRAW FOOD
function drawFood() {
    const x = food.x * cell + cell / 2;
    const y = food.y * cell + cell / 2;

    ctx.save();

    ctx.shadowColor = "#ff3030";
    ctx.shadowBlur = 20;

    const gradient = ctx.createRadialGradient(
        x - 4, y - 5, 2,
        x, y, 12
    );

    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.3, "#ff7777");
    gradient.addColorStop(1, "#d40000");

    ctx.fillStyle = gradient;

    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#65ff65";

    ctx.beginPath();
    ctx.ellipse(x + 5, y - 10, 4, 7, -0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// DRAW SNAKE
function drawSnake() {
    snake.forEach((part, index) => {
        const x = part.x * cell + cell / 2;
        const y = part.y * cell + cell / 2;

        const radius = index === 0 ? 11 : 10;

        ctx.save();

        ctx.shadowColor = "#00ff55";
        ctx.shadowBlur = index === 0 ? 18 : 9;

        const gradient = ctx.createRadialGradient(
            x - 6, y - 7, 2,
            x, y, radius + 4
        );

        gradient.addColorStop(0, "#d4ffb8");
        gradient.addColorStop(0.25, "#68ff70");
        gradient.addColorStop(0.7, "#13b944");
        gradient.addColorStop(1, "#034d20");

        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(255,255,255,0.35)";

        ctx.beginPath();
        ctx.arc(x - 4, y - 5, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        if (index === 0) {
            drawEyes(x, y);
        }
    });
}

// DRAW EYES
function drawEyes(x, y) {
    let eye1, eye2;

    if (direction.x === 1) {
        eye1 = [x + 5, y - 5];
        eye2 = [x + 5, y + 5];
    } else if (direction.x === -1) {
        eye1 = [x - 5, y - 5];
        eye2 = [x - 5, y + 5];
    } else if (direction.y === -1) {
        eye1 = [x - 5, y - 5];
        eye2 = [x + 5, y - 5];
    } else {
        eye1 = [x - 5, y + 5];
        eye2 = [x + 5, y + 5];
    }

    [eye1, eye2].forEach(eye => {
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(eye[0], eye[1], 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#06150a";

        ctx.beginPath();
        ctx.arc(eye[0], eye[1], 1.8, 0, Math.PI * 2);
        ctx.fill();
    });
}

// DRAW GAME
function drawGame() {
    drawBoard();
    drawFood();
    drawSnake();
}

// MOVE SNAKE
function moveSnake() {
    direction = nextDirection;

    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // WALL COLLISION
    if (
        head.x < 0 ||
        head.y < 0 ||
        head.x >= total ||
        head.y >= total
    ) {
        gameOver();
        return;
    }

    const eating =
        head.x === food.x && head.y === food.y;

    // SELF COLLISION
    const body = eating ? snake : snake.slice(0, -1);

    if (body.some(part =>
        part.x === head.x && part.y === head.y
    )) {
        gameOver();
        return;
    }

    snake.unshift(head);

    if (eating) {
        foodSound();

        score += 10;
        scoreText.innerText = score;

        if (score > best) {
            best = score;
            bestText.innerText = best;
            localStorage.setItem("snakeBest", best);
        }

        createFood();
    } else {
        snake.pop();
    }

    drawGame();
}

// START / RESUME GAME
function startGame() {
    if (running && !paused) return;

    if (paused) {
        paused = false;
        pauseBtn.innerText = "⏸ PAUSE GAME";
        startBtn.innerText = "PLAYING...";

        gameInterval = setInterval(
            moveSnake,
            Number(difficulty.value)
        );

        return;
    }

    clearInterval(gameInterval);

    resetGame();

    running = true;
    paused = false;

    message.style.display = "none";
    startBtn.innerText = "PLAYING...";

    gameInterval = setInterval(
        moveSnake,
        Number(difficulty.value)
    );
}

// PAUSE GAME
function pauseGame() {
    if (!running) return;

    paused = !paused;

    if (paused) {
        clearInterval(gameInterval);
        pauseBtn.innerText = "▶ RESUME GAME";
    } else {
        pauseBtn.innerText = "⏸ PAUSE GAME";

        gameInterval = setInterval(
            moveSnake,
            Number(difficulty.value)
        );
    }
}

// GAME OVER
function gameOver() {
    clearInterval(gameInterval);

    running = false;
    paused = false;

    pauseBtn.innerText = "⏸ PAUSE GAME";

    overSound();

    message.style.display = "flex";
    messageTitle.innerText = "GAME OVER!";
    messageText.innerText = "Your Score: " + score;

    startBtn.innerText = "PLAY AGAIN";
}
// RESTART GAME
function restartGame() {
    clearInterval(gameInterval);

    running = false;
    paused = false;

    message.style.display = "none";

    startGame();
}

// KEYBOARD CONTROLS
document.addEventListener("keydown", function(event) {
    const key = event.key;

    if ([
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ].includes(key)) {
        event.preventDefault();
    }

    if (!running || paused) return;

    if (key === "ArrowUp" && direction.y !== 1) {
        nextDirection = { x: 0, y: -1 };
    }
    else if (key === "ArrowDown" && direction.y !== -1) {
        nextDirection = { x: 0, y: 1 };
    }
    else if (key === "ArrowLeft" && direction.x !== 1) {
        nextDirection = { x: -1, y: 0 };
    }
    else if (key === "ArrowRight" && direction.x !== -1) {
        nextDirection = { x: 1, y: 0 };
    }
});

// MOBILE CONTROLS
function changeDirection(dir) {
    if (!running || paused) return;

    if (dir === "up" && direction.y !== 1) {
        nextDirection = { x: 0, y: -1 };
    }
    else if (dir === "down" && direction.y !== -1) {
        nextDirection = { x: 0, y: 1 };
    }
    else if (dir === "left" && direction.x !== 1) {
        nextDirection = { x: -1, y: 0 };
    }
    else if (dir === "right" && direction.x !== -1) {
        nextDirection = { x: 1, y: 0 };
    }
}

// DIFFICULTY
difficulty.addEventListener("change", function() {
    if (running && !paused) {
        clearInterval(gameInterval);

        gameInterval = setInterval(
            moveSnake,
            Number(difficulty.value)
        );
    }
});

// BUTTONS
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);
pauseBtn.addEventListener("click", pauseGame);

// INITIAL SCREEN
resetGame();
