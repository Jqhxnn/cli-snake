#!/usr/bin/env node

'use strict';

const readline = require('readline');

let width = 24;
let height = 12;
const tickMs = 180;

let snake;
let direction;
let nextDirection;
let food;
let score;
let gameOver;
let timer;
let turnQueued = false;

function randomPosition() {
  let position;

  do {
    position = {
      x: Math.floor(Math.random() * width),
      y: Math.floor(Math.random() * height),
    };
  } while (snake.some((segment) => segment.x === position.x && segment.y === position.y));

  return position;
}

function reset() {
  const startX = Math.floor(width / 2);
  const startY = Math.floor(height / 2);
  snake = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  gameOver = false;
  turnQueued = false;
  food = randomPosition();
  render();
}

function samePosition(a, b) {
  return a.x === b.x && a.y === b.y;
}

function setDirection(next) {
  if (turnQueued) {
    return;
  }

  if (next.x + nextDirection.x === 0 && next.y + nextDirection.y === 0) {
    return;
  }

  nextDirection = next;
  turnQueued = true;
}

function tick() {
  direction = nextDirection;
  turnQueued = false;

  const head = snake[0];
  const newHead = {
    x: head.x + direction.x,
    y: head.y + direction.y,
  };

  const ateFood = samePosition(newHead, food);
  const bodyToCheck = ateFood ? snake : snake.slice(0, -1);

  if (
    newHead.x < 0 ||
    newHead.x >= width ||
    newHead.y < 0 ||
    newHead.y >= height ||
    bodyToCheck.some((segment) => samePosition(segment, newHead))
  ) {
    gameOver = true;
    clearInterval(timer);
    render();
    return;
  }

  snake.unshift(newHead);

  if (ateFood) {
    score += 1;
    food = randomPosition();
  } else {
    snake.pop();
  }

  render();
}

function render() {
  const lines = [];
  const boardWidth = width + 2;
  const boardHeight = height + 9;
  const leftPadding = Math.max(0, Math.floor((process.stdout.columns - boardWidth) / 2));
  const topPadding = Math.max(0, Math.floor((process.stdout.rows - boardHeight) / 2));
  const indent = ' '.repeat(leftPadding);
  const titleIndent = ' '.repeat(Math.max(0, leftPadding - 1));

  lines.push('\n'.repeat(topPadding));
  lines.push(titleIndent + '   _____             __      ');
  lines.push(titleIndent + '  / ___/____  ____ _/ /_____ ');
  lines.push(titleIndent + '  \\__ \\/ __ \\/ __ `/ //_/ _ \\');
  lines.push(titleIndent + ' ___/ / / / / /_/ / ,< /  __/');
  lines.push(titleIndent + '/____/_/ /_/\\__,_/_/|_|\\___/ ');
  lines.push(indent + '+' + '-'.repeat(width) + '+');
  lines.push(indent + `Score: ${score}`);
  lines.push(indent + '+' + '-'.repeat(width) + '+');

  for (let y = 0; y < height; y += 1) {
    let row = indent + '|';

    for (let x = 0; x < width; x += 1) {
      const position = { x, y };

      if (snake[0] && samePosition(snake[0], position)) {
        row += 'O';
      } else if (snake.some((segment) => samePosition(segment, position))) {
        row += 'o';
      } else if (samePosition(food, position)) {
        row += '*';
      } else {
        row += ' ';
      }
    }

    row += '|';
    lines.push(row);
  }

  lines.push(indent + '+' + '-'.repeat(width) + '+');

  if (gameOver) {
    lines.push(indent + 'Game over! Press R to restart or Q to quit.');
  } else {
    lines.push(indent + 'WASD / Arrow keys to move, Q to quit');
  }

  process.stdout.write('\x1b[H\x1b[2J' + lines.join('\n'));
}

function quit() {
  clearInterval(timer);

  if (process.stdin.isTTY) {
    process.stdin.setRawMode(false);
  }

  readline.emitKeypressEvents(process.stdin);
  process.stdin.pause();
  process.stdout.write('\x1b[?25h\x1b[?1049l');
  process.exit(0);
}

function resizeBoard() {
  if (!process.stdout.isTTY) {
    return;
  }

  width = Math.max(12, Math.min(24, process.stdout.columns - 4));
  height = Math.max(6, Math.min(12, process.stdout.rows - 8));

  if (!Array.isArray(snake)) {
    reset();
    return;
  }

  snake = snake.filter((segment) => segment.x < width && segment.y < height);
  if (snake.length === 0) {
    reset();
  } else {
    render();
  }
}

process.stdin.setEncoding('utf8');

process.stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H');

if (process.stdin.isTTY) {
  readline.emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
}

process.stdin.on('keypress', (character, key) => {
  if (key?.ctrl && key.name === 'c') {
    quit();
    return;
  }

  const input = character?.toLowerCase() || key?.name;

  if (input === 'q') {
    quit();
  } else if (input === 'r' && gameOver) {
    clearInterval(timer);
    reset();
    timer = setInterval(tick, tickMs);
  } else if (!gameOver) {
    const directions = {
      w: { x: 0, y: -1 },
      up: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      down: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      left: { x: -1, y: 0 },
      d: { x: 1, y: 0 },
      right: { x: 1, y: 0 },
    };

    if (directions[input]) {
      setDirection(directions[input]);
    }
  }
});

process.on('SIGINT', quit);
process.on('SIGTERM', quit);
process.on('SIGHUP', quit);
process.on('exit', () => {
  process.stdout.write('\x1b[?25h\x1b[?1049l');
});
process.stdout.on('resize', resizeBoard);
resizeBoard();
reset();
timer = setInterval(tick, tickMs);

