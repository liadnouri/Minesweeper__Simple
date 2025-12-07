const gridElement = document.getElementById('grid');
const statusElement = document.getElementById('status');
const timerElement = document.getElementById('timer'); 
const width = 8;
const mineCount = 10;
let squares = [];
let isGameOver = false;

// --- Timer Variables ---
let seconds = 0;
let timerInterval = null; 

// --- Sound Functionality ---

// Generates and plays a short beep sound
function playSound(type) {
    // We use a simple frequency-based sound generation for maximum compatibility
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    // Set sound properties based on the action
    switch(type) {
        case 'click':
            oscillator.frequency.setValueAtTime(440, context.currentTime);
            gainNode.gain.setValueAtTime(0.5, context.currentTime);
            break;
        case 'flag':
            oscillator.frequency.setValueAtTime(600, context.currentTime);
            gainNode.gain.setValueAtTime(0.4, context.currentTime);
            break;
        case 'mine':
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(100, context.currentTime);
            gainNode.gain.setValueAtTime(0.8, context.currentTime);
            break;
        case 'win':
            oscillator.frequency.setValueAtTime(880, context.currentTime);
            gainNode.gain.setValueAtTime(0.6, context.currentTime);
            break;
    }

    oscillator.start();
    // Stop sound quickly
    gainNode.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.15);
    oscillator.stop(context.currentTime + 0.15);
}

// --- Timer Functions ---

function startTimer() {
    // Clear any existing timer to prevent double-counting
    clearInterval(timerInterval); 
    seconds = 0;
    timerElement.innerHTML = 'Time: 0';
    
    // Start a new interval that executes every 1000 milliseconds (1 second)
    timerInterval = setInterval(() => {
        seconds++;
        timerElement.innerHTML = `Time: ${seconds}`;
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
}

// --- Game Logic ---

document.addEventListener('DOMContentLoaded', () => {
    initGame();
});

function initGame() {
    // Reset state
    gridElement.innerHTML = '';
    squares = [];
    isGameOver = false;
    statusElement.innerHTML = 'Good Luck!';
    statusElement.style.color = 'black';
    
    // START THE TIMER
    startTimer(); 

    // 1. Create the shuffled game array with random mines
    const minesArray = Array(mineCount).fill('mine');
    const emptyArray = Array(width * width - mineCount).fill('valid');
    const gameArray = emptyArray.concat(minesArray);
    
    const shuffledArray = gameArray.sort(() => Math.random() - 0.5);

    // 2. Create the grid squares
    for (let i = 0; i < width * width; i++) {
        const square = document.createElement('div');
        square.setAttribute('id', i);
        square.classList.add('cell');
        square.classList.add(shuffledArray[i]);
        
        square.addEventListener('click', () => click(square));
        
        // Right click to flag (prevents browser context menu)
        square.oncontextmenu = function(e) {
            e.preventDefault();
            addFlag(square);
        }

        gridElement.appendChild(square);
        squares.push(square);
    }

    // 3. Add numbers (calculate adjacent mines)
    for (let i = 0; i < squares.length; i++) {
        let total = 0;
        const isLeftEdge = (i % width === 0);
        const isRightEdge = (i % width === width - 1);

        if (squares[i].classList.contains('valid')) {
            // Check all 8 surrounding neighbors
            
            // West
            if (i > 0 && !isLeftEdge && squares[i - 1].classList.contains('mine')) total++;
            // North-East
            if (i > 9 && !isRightEdge && squares[i + 1 - width].classList.contains('mine')) total++;
            // North
            if (i > 10 && squares[i - width].classList.contains('mine')) total++;
            // North-West
            if (i > 11 && !isLeftEdge && squares[i - 1 - width].classList.contains('mine')) total++;
            // East
            if (i < 63 && !isRightEdge && squares[i + 1].classList.contains('mine')) total++;
            // South-West
            if (i < 56 && !isLeftEdge && squares[i - 1 + width].classList.contains('mine')) total++;
            // South-East
            if (i < 54 && !isRightEdge && squares[i + 1 + width].classList.contains('mine')) total++;
            // South
            if (i < 55 && squares[i + width].classList.contains('mine')) total++;

            squares[i].setAttribute('data', total); 
        }
    }
}

// Handle Left Click
function click(square) {
    let currentId = square.id;

    if (isGameOver) return;
    if (square.classList.contains('revealed') || square.classList.contains('flag')) return;

    if (square.classList.contains('mine')) {
        gameOver();
        playSound('mine');
    } else {
        playSound('click');
        let total = square.getAttribute('data');
        if (total != 0) {
            square.classList.add('revealed');
            square.innerHTML = total;
            square.setAttribute('data-num', total); 
            checkForWin();
            return;
        }
        checkSquare(square, currentId); // Flood fill (recursion)
    }
    square.classList.add('revealed');
    checkForWin();
}

// Flood Fill Algorithm (Recursion)
function checkSquare(square, currentId) {
    const isLeftEdge = (currentId % width === 0);
    const isRightEdge = (currentId % width === width - 1);

    setTimeout(() => {
        if (isLeftEdge && isRightEdge) return; 
        
        // This simulates a click on all 8 neighbors
        
        // West
        if (currentId > 0 && !isLeftEdge) {
            const newId = squares[parseInt(currentId) - 1].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // North-East
        if (currentId > 9 && !isRightEdge) {
            const newId = squares[parseInt(currentId) + 1 - width].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // North
        if (currentId > 10) {
            const newId = squares[parseInt(currentId - width)].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // North-West
        if (currentId > 11 && !isLeftEdge) {
            const newId = squares[parseInt(currentId) - 1 - width].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // East
        if (currentId < 63 && !isRightEdge) {
            const newId = squares[parseInt(currentId) + 1].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // South-West
        if (currentId < 56 && !isLeftEdge) {
            const newId = squares[parseInt(currentId) - 1 + width].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // South-East
        if (currentId < 54 && !isRightEdge) {
            const newId = squares[parseInt(currentId) + 1 + width].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
        // South
        if (currentId < 55) {
            const newId = squares[parseInt(currentId) + width].id;
            const newSquare = document.getElementById(newId);
            click(newSquare);
        }
    }, 10);
}

// Handle Right Click (Flagging)
function addFlag(square) {
    if (isGameOver) return;
    if (!square.classList.contains('revealed')) {
        if (square.classList.contains('flag')) {
            square.classList.remove('flag');
            square.innerHTML = '';
        } else {
            square.classList.add('flag');
            square.innerHTML = '🚩';
            playSound('flag');
        }
    }
}

// Game Over Logic
function gameOver() {
    stopTimer(); // STOP THE TIMER ON LOSS
    statusElement.innerHTML = 'Game Over! 💥';
    statusElement.style.color = 'red';
    isGameOver = true;

    // Reveal all mines
    squares.forEach(square => {
        if (square.classList.contains('mine')) {
            square.innerHTML = '💣';
            square.classList.add('revealed');
            square.style.backgroundColor = '#e74c3c';
        }
    });
}

// Check for Win
function checkForWin() {
    let revealedCount = 0;
    for (let i = 0; i < squares.length; i++) {
         if (squares[i].classList.contains('revealed')) revealedCount++;
    }

    if (width * width - revealedCount === mineCount) {
        stopTimer(); // STOP THE TIMER ON WIN
        statusElement.innerHTML = `You Win! 🎉 Time: ${seconds} seconds`;
        statusElement.style.color = 'green';
        isGameOver = true;
        playSound('win');
    }
}