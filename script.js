// Game State
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let gameMode = 'pvp'; // 'pvp' or 'pva'
let scores = { X: 0, O: 0, draw: 0 };

// DOM Elements
const cells = document.querySelectorAll('.cell');
const statusDisplay = document.getElementById('status');
const scoreXDisplay = document.getElementById('score-x');
const scoreODisplay = document.getElementById('score-o');
const scoreDrawDisplay = document.getElementById('score-draw');
const indicatorX = document.getElementById('indicator-x');
const indicatorO = document.getElementById('indicator-o');
const pvpBtn = document.getElementById('pvp-btn');
const pvaBtn = document.getElementById('pva-btn');
const resetBtn = document.getElementById('reset-btn');
const newGameBtn = document.getElementById('new-game-btn');

// Sound Utility (using Web Audio API for self-contained sounds)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(type) {
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'click') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, now);
        oscillator.frequency.exponentialRampToValueAtTime(0.01, now + 0.1);
        gainNode.gain.setValueAtTime(0.05, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        oscillator.start(now);
        oscillator.stop(now + 0.1);
    } else if (type === 'win') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(523.25, now); // C5
        oscillator.frequency.setValueAtTime(659.25, now + 0.1); // E5
        oscillator.frequency.setValueAtTime(783.99, now + 0.2); // G5
        gainNode.gain.setValueAtTime(0.05, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        oscillator.start(now);
        oscillator.stop(now + 0.5);
    } else if (type === 'draw') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(220, now);
        oscillator.frequency.linearRampToValueAtTime(110, now + 0.3);
        gainNode.gain.setValueAtTime(0.05, now);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        oscillator.start(now);
        oscillator.stop(now + 0.3);
    }
}

// Winning Combinations
const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Logic
function handleCellClick(clickedCellEvent) {
    const clickedCell = clickedCellEvent.target;
    const clickedCellIndex = parseInt(clickedCell.getAttribute('data-index'));

    if (board[clickedCellIndex] !== '' || !gameActive) return;

    makeMove(clickedCellIndex);

    if (gameActive && gameMode === 'pva' && currentPlayer === 'O') {
        setTimeout(makeAIMove, 600);
    }
}

function makeMove(index) {
    board[index] = currentPlayer;
    const cell = document.querySelector(`.cell[data-index="${index}"]`);
    cell.innerText = currentPlayer;
    cell.classList.add(currentPlayer.toLowerCase());
    
    playSound('click');
    checkResult();

    if (gameActive) {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateUI();
    }
}

function updateUI() {
    statusDisplay.innerText = `Your turn, Player ${currentPlayer}`;
    if (currentPlayer === 'X') {
        indicatorX.classList.add('active');
        indicatorO.classList.remove('active');
    } else {
        indicatorO.classList.add('active');
        indicatorX.classList.remove('active');
    }
}

function checkResult() {
    let roundWon = false;
    let winningLine = null;

    for (let i = 0; i < winningConditions.length; i++) {
        const [a, b, c] = winningConditions[i];
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            roundWon = true;
            winningLine = winningConditions[i];
            break;
        }
    }

    if (roundWon) {
        statusDisplay.innerText = `Victory! Player ${currentPlayer} Wins`;
        gameActive = false;
        scores[currentPlayer]++;
        updateScoreboard();
        highlightWinningCells(winningLine);
        playSound('win');
        return;
    }

    if (!board.includes('')) {
        statusDisplay.innerText = "Game Draw!";
        gameActive = false;
        scores.draw++;
        updateScoreboard();
        playSound('draw');
        return;
    }
}

function highlightWinningCells(line) {
    line.forEach(index => {
        document.querySelector(`.cell[data-index="${index}"]`).classList.add('win');
    });
}

function updateScoreboard() {
    scoreXDisplay.innerText = scores.X;
    scoreODisplay.innerText = scores.O;
    scoreDrawDisplay.innerText = scores.draw;
}

// AI Logic (Minimax)
function makeAIMove() {
    if (!gameActive) return;
    const bestMove = minimax(board, 'O').index;
    makeMove(bestMove);
}

function minimax(newBoard, player) {
    const availSpots = newBoard.map((val, idx) => val === '' ? idx : null).filter(val => val !== null);

    if (checkWin(newBoard, 'X')) return { score: -10 };
    if (checkWin(newBoard, 'O')) return { score: 10 };
    if (availSpots.length === 0) return { score: 0 };

    const moves = [];
    for (let i = 0; i < availSpots.length; i++) {
        const move = {};
        move.index = availSpots[i];
        newBoard[availSpots[i]] = player;

        if (player === 'O') {
            const result = minimax(newBoard, 'X');
            move.score = result.score;
        } else {
            const result = minimax(newBoard, 'O');
            move.score = result.score;
        }

        newBoard[availSpots[i]] = '';
        moves.push(move);
    }

    let bestMove;
    if (player === 'O') {
        let bestScore = -10000;
        for (let i = 0; i < moves.length; i++) {
            if (moves[i].score > bestScore) {
                bestScore = moves[i].score;
                bestMove = i;
            }
        }
    } else {
        let bestScore = 10000;
        for (let i = 0; i < moves.length; i++) {
            if (moves[i].score < bestScore) {
                bestScore = moves[i].score;
                bestMove = i;
            }
        }
    }

    return moves[bestMove];
}

function checkWin(currentBoard, player) {
    return winningConditions.some(condition => {
        return condition.every(index => currentBoard[index] === player);
    });
}

// Controls
function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;
    currentPlayer = 'X';
    updateUI();
    cells.forEach(cell => {
        cell.innerText = '';
        cell.classList.remove('x', 'o', 'win');
    });
}

function startNewGame() {
    scores = { X: 0, O: 0, draw: 0 };
    updateScoreboard();
    resetGame();
}

// Event Listeners
cells.forEach(cell => cell.addEventListener('click', handleCellClick));
resetBtn.addEventListener('click', resetGame);
newGameBtn.addEventListener('click', startNewGame);

pvpBtn.addEventListener('click', () => {
    gameMode = 'pvp';
    pvpBtn.classList.add('active');
    pvaBtn.classList.remove('active');
    resetGame();
});

pvaBtn.addEventListener('click', () => {
    gameMode = 'pva';
    pvaBtn.classList.add('active');
    pvpBtn.classList.remove('active');
    resetGame();
});
