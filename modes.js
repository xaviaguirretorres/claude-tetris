'use strict';

// Modos de juego y menú inicial
const MODES = {
  classic:   { id: 'classic',   extended: false, powerups: false, abilities: false },
  arcade:    { id: 'arcade',    extended: true,  powerups: true,  abilities: true },
  challenge: { id: 'challenge', extended: false, powerups: false, abilities: false },
};

let mode = MODES.classic;
let challengeId = null;
let inMenu = false;

function showMenu() {
  inMenu = true;
  cancelAnimationFrame(animId);
  overlay.classList.add('hidden');
  menuEl.classList.remove('hidden');
  modeListEl.classList.remove('hidden');
  challengeListEl.classList.add('hidden');
}

function startGame(modeId, id = null) {
  mode = MODES[modeId];
  challengeId = id;
  inMenu = false;
  menuEl.classList.add('hidden');
  applyPanel();
  init();
}

// Muestra en el panel solo lo que usa el modo activo
function applyPanel() {
  challengeSection.classList.toggle('hidden', mode.id !== 'challenge');
  abilitySection.classList.toggle('hidden', !mode.abilities);
  abilityHelpEl.classList.toggle('hidden', !mode.abilities);
}
