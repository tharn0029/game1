
// Simple Phaser prototype for Cipher Cards (core loop)
// Board: 4x4 grid of colored tiles. Click tile to select.
// Cards: assign to 3 slots. Apply deck to run actions in order.
// Author: ChatGPT-guided prototype

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 640,
  height: 640,
  backgroundColor: '#071129',
  scene: {
    preload: preload,
    create: create,
    update: update
  }
};

const game = new Phaser.Game(config);

const GRID = { rows:4, cols:4, size:120, padding:20 };
const COLORS = ['#ff6b6b','#4ecdc4','#ffe66d','#9b7bff'];
let boardState = []; // row-major color index
let selected = {r:0,c:0};
let cellGraphics = []; // store rectangle game objects

// Simple card definitions for prototype
const CARD_DEFS = [
  { id:'flip', name:'Flip Color', desc:'Advance selected tile color by 1.' },
  { id:'shiftRow', name:'Shift Row', desc:'Shift selected tile row right by 1.' },
  { id:'clearColor', name:'Clear Color', desc:'Change all tiles of the selected color to random.' },
  { id:'rotate2', name:'Rotate 2x2', desc:'Rotate 2x2 block starting at selected tile.' },
  { id:'fill', name:'Flood Fill', desc:'Flood-fill selected tile color to entire board.' },
  { id:'random', name:'Randomize', desc:'Randomize the board slightly.' }
];

let selectedCardId = null;
let deckSlots = [null,null,null];
let applyInProgress = false;
let sceneRef;

// Utility helpers
function randInt(n){ return Math.floor(Math.random()*n); }
function inBounds(r,c){ return r>=0 && c>=0 && r<GRID.rows && c<GRID.cols; }

function preload(){ /* no assets */ }

function create(){
  sceneRef = this;
  // Initialize board state
  initBoard();
  drawBoard(this);
  setupUI();
  updateStatus('Click a tile to select it. Assign cards to slots then Apply Deck.');
}

function update(){ /* empty */ }

function initBoard(){
  boardState = [];
  for(let r=0;r<GRID.rows;r++){
    let row=[];
    for(let c=0;c<GRID.cols;c++){
      row.push(randInt(COLORS.length));
    }
    boardState.push(row);
  }
  selected = {r:0,c:0};
}

// Render grid as Phaser Graphics rectangles
function drawBoard(scene){
  // Clear previous graphics
  if(cellGraphics.length) cellGraphics.forEach(g=>g.destroy());
  cellGraphics = [];
  const startX = (config.width - (GRID.cols*GRID.size + (GRID.cols-1)*10))/2;
  const startY = 20;
  for(let r=0;r<GRID.rows;r++){
    for(let c=0;c<GRID.cols;c++){
      const x = startX + c*(GRID.size+10);
      const y = startY + r*(GRID.size+10);
      const color = COLORS[boardState[r][c]];
      const g = scene.add.rectangle(x + GRID.size/2, y + GRID.size/2, GRID.size, GRID.size, Phaser.Display.Color.HexStringToColor(color).color);
      g.setStrokeStyle(4, 0x07233a);
      g.setInteractive();
      g.row = r; g.col = c;
      g.on('pointerdown', ()=>{
        selected.r = g.row; selected.c = g.col;
        highlightSelected();
      });
      cellGraphics.push(g);
    }
  }
  highlightSelected();
}

function highlightSelected(){
  for(const g of cellGraphics){
    if(g.row === selected.r && g.col === selected.c){
      g.setStrokeStyle(6, Phaser.Display.Color.HexStringToColor('#7c3aed').color);
    } else {
      g.setStrokeStyle(4, 0x07233a);
    }
    g.fillColor = Phaser.Display.Color.HexStringToColor(COLORS[boardState[g.row][g.col]]).color;
  }
}

function setupUI(){
  // Populate card list (DOM)
  const cardsDiv = document.getElementById('cards');
  cardsDiv.innerHTML='';
  CARD_DEFS.forEach(card=>{
    const el = document.createElement('div');
    el.className='card';
    el.dataset.cardId = card.id;
    el.innerHTML = `<strong>${card.name}</strong><br><small>${card.desc}</small>`;
    el.onclick = ()=>{
      selectCardElement(el, card.id);
    };
    cardsDiv.appendChild(el);
  });

  // Legend
  const legend = document.getElementById('legend');
  legend.innerHTML='';
  COLORS.forEach((col,idx)=>{
    const it = document.createElement('div');
    it.className='legend-item';
    it.innerHTML = `<div style="width:28px;height:20px;background:${col};border-radius:4px"></div><div>Color ${idx+1}</div>`;
    legend.appendChild(it);
  });

  // Deck slot handlers
  const slotEls = document.querySelectorAll('.slot');
  slotEls.forEach(s=>{
    s.onclick = ()=>{
      const i = parseInt(s.dataset.slot);
      // If a card currently selected, assign to slot
      if(selectedCardId){
        deckSlots[i] = selectedCardId;
        s.innerHTML = `Slot ${i+1}<br><em>${getCardName(selectedCardId)}</em>`;
        s.classList.add('active');
      } else {
        // remove card if present
        deckSlots[i] = null;
        s.innerHTML = `Slot ${i+1}<br><em>empty</em>`;
        s.classList.remove('active');
      }
    };
  });

  document.getElementById('applyDeck').onclick = ()=>{ if(!applyInProgress) applyDeck(); };
  document.getElementById('clearDeck').onclick = ()=>{ clearDeck(); };
  document.getElementById('shuffle').onclick = ()=>{ initBoard(); drawBoard(sceneRef); updateStatus('Board shuffled.'); };
  document.getElementById('reset').onclick = ()=>{ initBoard(); drawBoard(sceneRef); updateStatus('Board reset.'); };
}

function selectCardElement(el, cardId){
  // toggle selection highlight
  document.querySelectorAll('.card').forEach(c=>c.classList.remove('selected'));
  if(selectedCardId === cardId){
    // deselect
    selectedCardId = null;
    updateStatus('Card deselected.');
  } else {
    el.classList.add('selected');
    selectedCardId = cardId;
    updateStatus('Card selected: '+getCardName(cardId)+'. Click a slot to assign.');
  }
}

function getCardName(id){
  const cd = CARD_DEFS.find(x=>x.id===id);
  return cd ? cd.name : id;
}

function clearDeck(){
  deckSlots = [null,null,null];
  document.querySelectorAll('.slot').forEach((s,i)=>{ s.innerHTML = `Slot ${i+1}<br><em>empty</em>`; s.classList.remove('active'); });
  updateStatus('Deck cleared.');
}

// Apply deck sequentially with small delay
async function applyDeck(){
  if(deckSlots.every(s=>s===null)){ updateStatus('Deck is empty. Assign cards first.'); return; }
  applyInProgress = true;
  updateStatus('Applying deck...');
  for(let i=0;i<deckSlots.length;i++){
    const cid = deckSlots[i];
    if(!cid) continue;
    await applyCardById(cid);
    await wait(350);
    highlightSelected();
    if(checkSolved()){
      updateStatus('Solved! All tiles the same — congrats!');
      applyInProgress = false;
      return;
    }
  }
  updateStatus('Deck applied. Not solved yet.');
  applyInProgress = false;
}

// Card action implementations
async function applyCardById(id){
  switch(id){
    case 'flip':
      boardState[selected.r][selected.c] = (boardState[selected.r][selected.c] + 1) % COLORS.length;
      break;
    case 'shiftRow':
      shiftRowRight(selected.r);
      break;
    case 'clearColor':
      clearColor(boardState[selected.r][selected.c]);
      break;
    case 'rotate2':
      rotate2x2(selected.r, selected.c);
      break;
    case 'fill':
      floodFillToColor(boardState[selected.r][selected.c]);
      break;
    case 'random':
      smallRandomize();
      break;
    default:
      console.log('unknown card', id);
  }
  drawBoard(sceneRef);
}

function shiftRowRight(r){
  if(!inBounds(r,0)) return;
  const last = boardState[r][GRID.cols-1];
  for(let c=GRID.cols-1;c>0;c--) boardState[r][c] = boardState[r][c-1];
  boardState[r][0] = last;
}

function clearColor(colorIdx){
  for(let r=0;r<GRID.rows;r++) for(let c=0;c<GRID.cols;c++){
    if(boardState[r][c] === colorIdx){
      boardState[r][c] = randInt(COLORS.length);
    }
  }
}

function rotate2x2(r,c){
  if(!inBounds(r+1,c+1)) return;
  // rotate clockwise
  const a = boardState[r][c];
  const b = boardState[r][c+1];
  const c1 = boardState[r+1][c+1];
  const d = boardState[r+1][c];
  boardState[r][c] = d;
  boardState[r][c+1] = a;
  boardState[r+1][c+1] = b;
  boardState[r+1][c] = c1;
}

function floodFillToColor(targetIdx){
  for(let r=0;r<GRID.rows;r++) for(let c=0;c<GRID.cols;c++) boardState[r][c] = targetIdx;
}

function smallRandomize(){
  for(let k=0;k<3;k++){
    const r = randInt(GRID.rows), c = randInt(GRID.cols);
    boardState[r][c] = randInt(COLORS.length);
  }
}

function checkSolved(){
  const first = boardState[0][0];
  for(let r=0;r<GRID.rows;r++) for(let c=0;c<GRID.cols;c++) if(boardState[r][c] !== first) return false;
  return true;
}

function wait(ms){ return new Promise(resolve=>setTimeout(resolve, ms)); }

function updateStatus(txt){
  document.getElementById('status').innerHTML = txt;
}
