(() => {
  const MAX_GUESSES = 6;

  function getTodaysWord() {
    const epoch = new Date(2024, 0, 1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayIndex = Math.floor((today - epoch) / 86400000);
    return WORDS[dayIndex % WORDS.length];
  }

  const answer = getTodaysWord().toUpperCase();
  const WORD_LENGTH = answer.length;

  // Adapt tile size to word length so the grid always fits the screen
  const tileSize = Math.max(28, Math.min(80, Math.floor(350 / WORD_LENGTH)));
  const fontSize = Math.max(0.85, tileSize / 38);
  document.documentElement.style.setProperty('--tile-size', tileSize + 'px');
  document.documentElement.style.setProperty('--tile-font', fontSize + 'rem');

  let currentRow = 0;
  let currentCol = 0;
  let currentGuess = [];
  let gameOver = false;
  const keyStates = {};

  const board = document.getElementById('board');
  const keyboard = document.getElementById('keyboard');
  const messageEl = document.getElementById('message');
  const newGameBtn = document.getElementById('new-game-btn');

  // Build 6 × WORD_LENGTH grid
  const tiles = [];
  for (let r = 0; r < MAX_GUESSES; r++) {
    const row = document.createElement('div');
    row.className = 'row';
    row.style.gridTemplateColumns = `repeat(${WORD_LENGTH}, var(--tile-size))`;
    const rowTiles = [];
    for (let c = 0; c < WORD_LENGTH; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      row.appendChild(tile);
      rowTiles.push(tile);
    }
    board.appendChild(row);
    tiles.push(rowTiles);
  }

  // Build keyboard (Catalan-friendly layout)
  const rows = [
    ['Q','W','E','R','T','Y','U','I','O','P'],
    ['A','S','D','F','G','H','J','K','L','Ç'],
    ['ENTER','Z','X','C','V','B','N','M','⌫'],
  ];
  rows.forEach(keys => {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    keys.forEach(k => {
      const btn = document.createElement('button');
      btn.className = 'key' + (k === 'ENTER' || k === '⌫' ? ' wide' : '');
      btn.textContent = k;
      btn.dataset.key = k;
      btn.addEventListener('click', () => handleKey(k));
      rowEl.appendChild(btn);
    });
    keyboard.appendChild(rowEl);
  });

  function showMessage(text, duration = 1800) {
    messageEl.textContent = text;
    messageEl.classList.add('show');
    if (duration > 0) {
      setTimeout(() => messageEl.classList.remove('show'), duration);
    }
  }

  function handleKey(key) {
    if (gameOver) return;
    if (key === '⌫' || key === 'BACKSPACE') {
      deleteLetter();
    } else if (key === 'ENTER') {
      submitGuess();
    } else if (key.length === 1 && /^[A-ZÀÈÉÍÏÓÒÚÜÇ]$/i.test(key)) {
      addLetter(key.toUpperCase());
    }
  }

  function addLetter(letter) {
    if (currentCol >= WORD_LENGTH) return;
    const tile = tiles[currentRow][currentCol];
    tile.textContent = letter;
    tile.classList.add('filled');
    currentGuess.push(letter);
    currentCol++;
  }

  function deleteLetter() {
    if (currentCol === 0) return;
    currentCol--;
    currentGuess.pop();
    const tile = tiles[currentRow][currentCol];
    tile.textContent = '';
    tile.classList.remove('filled');
  }

  function submitGuess() {
    if (currentCol < WORD_LENGTH) {
      shakeRow(currentRow);
      showMessage('Falta lletra!', 1000);
      return;
    }

    const guess = currentGuess.join('');
    const allValid = new Set(
      [...WORDS, ...VALID_GUESSES].map(w => w.toUpperCase()).filter(w => w.length === WORD_LENGTH)
    );
    if (!allValid.has(guess)) {
      shakeRow(currentRow);
      showMessage('Paraula no vàlida', 1200);
      return;
    }

    revealRow(currentRow, guess);
  }

  function revealRow(row, guess) {
    const result = scoreGuess(guess, answer);
    const rowTiles = tiles[row];

    result.forEach((state, i) => {
      setTimeout(() => {
        const tile = rowTiles[i];
        tile.classList.add('revealed', state);
        updateKey(guess[i], state);
      }, i * 300);
    });

    const delay = WORD_LENGTH * 300 + 200;
    setTimeout(() => {
      if (guess === answer) {
        board.children[row].classList.add('win');
        const msgs = ['Excel·lent! 🌟', 'Perfecte! 🎉', 'Increïble! 🚀', 'Molt bé! 👏', 'Guanyat! 🏆', 'De justícia! 😅'];
        showMessage(msgs[row] || 'Guanyat! 🏆', 0);
        gameOver = true;
        newGameBtn.style.display = 'inline-block';
      } else {
        currentRow++;
        currentCol = 0;
        currentGuess = [];
        if (currentRow >= MAX_GUESSES) {
          showMessage('La paraula era: ' + answer, 0);
          gameOver = true;
          newGameBtn.style.display = 'inline-block';
        }
      }
    }, delay);
  }

  function scoreGuess(guess, target) {
    const result = Array(WORD_LENGTH).fill('absent');
    const targetLeft = target.split('');
    const guessLeft = guess.split('');

    for (let i = 0; i < WORD_LENGTH; i++) {
      if (guessLeft[i] === targetLeft[i]) {
        result[i] = 'correct';
        targetLeft[i] = null;
        guessLeft[i] = null;
      }
    }
    for (let i = 0; i < WORD_LENGTH; i++) {
      if (guessLeft[i] === null) continue;
      const idx = targetLeft.indexOf(guessLeft[i]);
      if (idx !== -1) {
        result[i] = 'present';
        targetLeft[idx] = null;
      }
    }
    return result;
  }

  function updateKey(letter, state) {
    const priority = { correct: 3, present: 2, absent: 1 };
    const current = keyStates[letter] || '';
    if ((priority[state] || 0) > (priority[current] || 0)) {
      keyStates[letter] = state;
      const btn = keyboard.querySelector(`[data-key="${letter}"]`);
      if (btn) {
        btn.classList.remove('correct', 'present', 'absent');
        btn.classList.add(state);
      }
    }
  }

  function shakeRow(row) {
    const rowEl = board.children[row];
    rowEl.classList.add('shake');
    rowEl.addEventListener('animationend', () => rowEl.classList.remove('shake'), { once: true });
  }

  newGameBtn.addEventListener('click', () => location.reload());

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Enter') handleKey('ENTER');
    else if (e.key === 'Backspace') handleKey('BACKSPACE');
    else handleKey(e.key.toUpperCase());
  });
})();
