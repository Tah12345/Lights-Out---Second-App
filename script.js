// ===============================================
// Lights Out — Hard Puzzle (Web App)
// ===============================================

const gridEl = document.getElementById('grid');
const timeEl = document.getElementById('time');
const movesEl = document.getElementById('moves');
const bestEl = document.getElementById('best');

const startBtn = document.getElementById('start');
const newBtn = document.getElementById('new');
const resetBtn = document.getElementById('reset');
const undoBtn = document.getElementById('undo');

const sizeSel = document.getElementById('size');
const scrambleSel = document.getElementById('scramble');

const overlayEl = document.getElementById('overlay');
const resultTextEl = document.getElementById('result-text');
const finalTimeEl = document.getElementById('final-time');
const finalMovesEl = document.getElementById('final-moves');
const finalSizeEl = document.getElementById('final-size');
const playAgainBtn = document.getElementById('play-again');
const closeModalBtn = document.getElementById('close-modal');

const STORAGE_KEY = 'lightsout_best_v1';

// สถานะเกม
let N = 7;                       // ขนาดบอร์ด
let scrambleMoves = 30;          // จำนวนคลิกสุ่มตอนสร้างด่าน
let board = [];                  // กระดานปัจจุบัน (0=ปิด, 1=เปิด)
let initialBoard = [];           // เก็บสภาพเริ่มเกม เพื่อ reset
let moveStack = [];              // สำหรับ undo (เก็บตำแหน่งที่คลิก)
let moves = 0;                   // จำนวนคลิก
let started = false;             // เริ่มจับเวลาแล้วหรือยัง
let running = false;             // อยู่ในสถานะเล่นอยู่
let timerId = null;
let startTime = 0;

function getBest(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  }catch{ return null; }
}
function setBest(best){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(best));
}
function renderBest(){
  const best = getBest();
  bestEl.textContent = best ? `${best.time} • ${best.moves} คลิก` : '—';
}

// ยูทิลิตี้
function now(){ return Date.now(); }
function formatTime(ms){
  const t = Math.floor(ms/1000);
  const m = String(Math.floor(t/60)).padStart(2,'0');
  const s = String(t%60).padStart(2,'0');
  return `${m}:${s}`;
}
function startTimer(){
  stopTimer();
  startTime = now();
  timerId = setInterval(() => {
    timeEl.textContent = formatTime(now() - startTime);
  }, 250);
}
function stopTimer(){
  if(timerId){ clearInterval(timerId); timerId = null; }
}

function cloneBoard(b){ return b.map(row => row.slice()); }

function inBounds(r,c){ return r>=0 && r<N && c>=0 && c<N; }
function toggleCell(b, r, c){
  if(!inBounds(r,c)) return;
  b[r][c] = b[r][c] ? 0 : 1;
}
function applyMove(b, r, c){
  toggleCell(b, r, c);
  toggleCell(b, r-1, c);
  toggleCell(b, r+1, c);
  toggleCell(b, r, c-1);
  toggleCell(b, r, c+1);
}
function isSolved(b){
  for(let r=0;r<N;r++) for(let c=0;c<N;c++){
    if(b[r][c] === 1) return false;
  }
  return true;
}

function randomInt(n){ return Math.floor(Math.random()*n); }

function generatePuzzle(){
  // เริ่มจากบอร์ดว่าง (ปิดหมด)
  board = Array.from({length:N}, () => Array(N).fill(0));
  // ใช้การคลิกสุ่ม k ครั้ง เพื่อสร้างด่านที่ "แก้ได้แน่นอน"
  for(let i=0;i<scrambleMoves;i++){
    const r = randomInt(N), c = randomInt(N);
    applyMove(board, r, c);
  }
  initialBoard = cloneBoard(board);
  moveStack = [];
  moves = 0;
  movesEl.textContent = '0';
  // รีเซ็ตเวลา/สถานะ
  started = false;
  running = false;
  stopTimer();
  timeEl.textContent = '00:00';
}

function setGridSizeVars(){
  gridEl.style.setProperty('--n', N);
}

function buildGrid(){
  gridEl.innerHTML = '';
  for(let r=0;r<N;r++){
    for(let c=0;c<N;c++){
      const btn = document.createElement('button');
      btn.className = 'cell off';
      btn.type = 'button';
      btn.setAttribute('role', 'gridcell');
      btn.setAttribute('aria-label', `แถว ${r+1} คอลัมน์ ${c+1}`);
      btn.dataset.r = r;
      btn.dataset.c = c;
      btn.addEventListener('click', onCellClick);
      gridEl.appendChild(btn);
    }
  }
  syncBoardToUI();
}

function syncBoardToUI(){
  const cells = gridEl.querySelectorAll('.cell');
  let idx = 0;
  for(let r=0;r<N;r++){
    for(let c=0;c<N;c++){
      const el = cells[idx++];
      el.classList.toggle('on', board[r][c] === 1);
      el.classList.toggle('off', board[r][c] === 0);
    }
  }
}

function onCellClick(e){
  if(!running) return;                  // ยังไม่กดเริ่มเกม
  if(isSolved(board)) return;           // จบแล้วไม่ต้องรับคลิก

  const el = e.currentTarget;
  const r = Number(el.dataset.r);
  const c = Number(el.dataset.c);

  if(!started){
    started = true;
    startTimer();
  }

  applyMove(board, r, c);
  moveStack.push([r,c]);
  moves++;
  movesEl.textContent = String(moves);
  syncBoardToUI();

  if(isSolved(board)){
    // ชนะ!
    stopTimer();
    showWin();
  }
}

function showWin(){
  const elapsed = now() - startTime;
  finalTimeEl.textContent = formatTime(elapsed);
  finalMovesEl.textContent = String(moves);
  finalSizeEl.textContent = `${N}×${N}`;
  resultTextEl.textContent = `คุณปิดไฟทั้งหมดได้สำเร็จ! 🎯`;

  // อัปเดตสถิติที่ดีที่สุด
  const prev = getBest();
  if(!prev || elapsed < prev.ms || (elapsed === prev.ms && moves < prev.moves)){
    setBest({ time: formatTime(elapsed), moves, ms: elapsed });
  }
  renderBest();

  overlayEl.hidden = false;
}

function startGame(){
  running = true;
  // ไม่สับด่านใหม่อัตโนมัติ เพื่อให้ผู้เล่นเริ่มจากด่านที่เห็นอยู่
  startBtn.disabled = true;
  newBtn.disabled = true;
  sizeSel.disabled = true;
  scrambleSel.disabled = true;
  gridEl.classList.remove('disabled');
}

function resetGame(){
  board = cloneBoard(initialBoard);
  moveStack = [];
  moves = 0;
  movesEl.textContent = '0';
  started = false;
  stopTimer();
  timeEl.textContent = '00:00';
  syncBoardToUI();
}

function undo(){
  if(!moveStack.length) return;
  const [r,c] = moveStack.pop();
  applyMove(board, r, c); // การคลิกซ้ำตำแหน่งเดิม = ย้อนกลับ
  moves--;
  if(moves < 0) moves = 0;
  movesEl.textContent = String(moves);
  syncBoardToUI();
}

function newPuzzle(){
  // ปลดล็อกตัวเลือก แล้วสุ่มใหม่
  startBtn.disabled = false;
  newBtn.disabled = false;
  sizeSel.disabled = false;
  scrambleSel.disabled = false;
  gridEl.classList.add('disabled');

  generatePuzzle();
  syncBoardToUI();
}

// ปุ่ม/เหตุการณ์
startBtn.addEventListener('click', startGame);
newBtn.addEventListener('click', newPuzzle);
resetBtn.addEventListener('click', resetGame);
undoBtn.addEventListener('click', undo);

sizeSel.addEventListener('change', () => {
  N = Number(sizeSel.value);
  setGridSizeVars();
  newPuzzle();
});
scrambleSel.addEventListener('change', () => {
  scrambleMoves = Number(scrambleSel.value);
  newPuzzle();
});

playAgainBtn.addEventListener('click', () => {
  overlayEl.hidden = true;
  // เริ่มด่านใหม่และเริ่มเล่นทันที
  newPuzzle();
  startGame();
});
closeModalBtn.addEventListener('click', () => {
  overlayEl.hidden = true;
});

// เริ่มต้น
function init(){
  renderBest();
  N = Number(sizeSel.value);
  scrambleMoves = Number(scrambleSel.value);
  setGridSizeVars();
  buildGrid();
  generatePuzzle();
  gridEl.classList.add('disabled'); // ต้องกด "เริ่มเกม" ก่อน
}
init();
