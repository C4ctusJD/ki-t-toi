"use strict";

// Éléments de la page
const form = document.querySelector("#setup-form");
const game = document.querySelector("#game");
const board = document.querySelector("#board");
const turnInfo = document.querySelector("#turn-info");
const gameMessage = document.querySelector("#game-message");
const diceResult = document.querySelector("#dice-result");

const rollButton = document.querySelector("#roll-button");
const nextButton = document.querySelector("#next-button");
const restartButton = document.querySelector("#restart-button");

const manualDiceWrap = document.querySelector("#manual-dice-wrap");
const manualDice = document.querySelector("#manual-dice");

const cardBox = document.querySelector("#card-box");
const cardColor = document.querySelector("#card-color");
const cardQuestion = document.querySelector("#card-question");
const cardAnswer = document.querySelector("#card-answer");
const answerButton = document.querySelector("#answer-button");

const formMessage = document.querySelector("#form-message");

let config = null;
let cards = [];
let currentPlayer = 0;
let positions = [];
let gameOver = false;

const colorNames = {
  green: "Verte — Info ou intox ?",
  yellow: "Jaune — Parlons-en !",
  red: "Rouge — Petit défi !"
};

// Charge les cartes depuis data/questions.json
async function loadCards() {
  const response = await fetch("data/questions.json");

  if (!response.ok) {
    throw new Error("Impossible de charger data/questions.json");
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Le fichier questions.json doit contenir une liste de cartes.");
  }

  return data;
}

// Sélectionne une carte de la couleur demandée
function drawCard(color) {
  const matchingCards = cards.filter((card) => {
    const matchesColor = card.color === color;
    const matchesType =
      config.gameType === "all" ||
      !Array.isArray(card.types) ||
      card.types.includes(config.gameType);

    return matchesColor && matchesType;
  });

  // Si aucune carte ne correspond au type, on prend une carte de la couleur.
  const availableCards = matchingCards.length
    ? matchingCards
    : cards.filter((card) => card.color === color);

  if (availableCards.length === 0) {
    return null;
  }

  return availableCards[Math.floor(Math.random() * availableCards.length)];
}

// Affiche le plateau et les pions
function renderBoard() {
  board.innerHTML = "";

  for (let position = 0; position <= config.boardLength; position++) {
    const cell = document.createElement("div");

    const isStart = position === 0;
    const isFinish = position === config.boardLength;

    let color = "";
    if (!isStart && !isFinish) {
      color = config.caseColors[(position - 1) % config.caseColors.length];
    }

    cell.className = [
      "cell",
      color,
      isStart ? "start" : "",
      isFinish ? "finish" : ""
    ].filter(Boolean).join(" ");

    const number = document.createElement("span");
    number.className = "cell-number";
    number.textContent = isStart
      ? "Départ"
      : isFinish
        ? "Arrivée"
        : String(position);

    cell.appendChild(number);

    const pawns = document.createElement("div");
    pawns.className = "pawns";

    positions.forEach((playerPosition, playerIndex) => {
      if (playerPosition !== position) return;

      const pawn = document.createElement("span");
      pawn.className = "pawn";
      pawn.style.backgroundColor = config.players[playerIndex].color;
      pawn.title = config.players[playerIndex].name;
      pawn.textContent = config.players[playerIndex].name
        .charAt(0)
        .toUpperCase();

      pawns.appendChild(pawn);
    });

    cell.appendChild(pawns);
    board.appendChild(cell);
  }
}

// Met à jour l’indication du joueur actif
function updateTurnInfo() {
  const player = config.players[currentPlayer];

  turnInfo.textContent =
    `Au tour de ${player.name} — case ${positions[currentPlayer]} sur ${config.boardLength}.`;
}

// Affiche la carte tirée
function showCard(card) {
  cardBox.hidden = false;

  if (!card) {
    cardColor.textContent = "Aucune carte disponible";
    cardQuestion.textContent =
      "Ajoutez une carte de cette couleur dans data/questions.json.";
    cardAnswer.textContent = "";
    cardAnswer.hidden = true;
    answerButton.hidden = true;
    return;
  }

  cardColor.textContent = colorNames[card.color] || "Carte";
  cardQuestion.textContent = card.question || "Question manquante dans le fichier JSON.";
  cardAnswer.textContent = card.answer || "Réponse non renseignée.";
  cardAnswer.hidden = true;
  answerButton.hidden = false;
  answerButton.textContent = "Afficher la réponse";
}

// Démarre une nouvelle partie à partir de la configuration enregistrée
function startGame() {
  const savedConfig = sessionStorage.getItem("kittoi-game-config");

  if (!savedConfig) {
    formMessage.textContent = "La configuration de la partie est introuvable.";
    return;
  }

  config = JSON.parse(savedConfig);

  positions = config.players.map(() => 0);
  currentPlayer = 0;
  gameOver = false;

  form.hidden = true;
  game.hidden = false;

  manualDiceWrap.hidden = config.diceMode !== "manual";
  rollButton.hidden = false;
  nextButton.hidden = true;
  cardBox.hidden = true;

  diceResult.textContent = "🎲 Le résultat du dé apparaîtra ici";
  gameMessage.textContent = "";

  renderBoard();
  updateTurnInfo();
  game.scrollIntoView({ behavior: "smooth" });
}

// Lance le dé et fait avancer le joueur
rollButton.addEventListener("click", () => {
  if (!config || gameOver) return;

  const roll = config.diceMode === "manual"
    ? Number(manualDice.value)
    : Math.floor(Math.random() * 6) + 1;

  diceResult.textContent = `🎲 Le dé indique ${roll} !`;

  positions[currentPlayer] = Math.min(
    config.boardLength,
    positions[currentPlayer] + roll
  );

  renderBoard();

  const player = config.players[currentPlayer];

  if (positions[currentPlayer] >= config.boardLength) {
    gameMessage.textContent = `🎉 ${player.name} a gagné la partie !`;
    gameOver = true;
    rollButton.hidden = true;
    nextButton.hidden = true;
    cardBox.hidden = true;
    updateTurnInfo();
    return;
  }

  gameMessage.textContent =
    `${player.name} avance de ${roll} case${roll > 1 ? "s" : ""}.`;

  updateTurnInfo();

  const color = config.caseColors[
    (positions[currentPlayer] - 1) % config.caseColors.length
  ];

  showCard(drawCard(color));

  rollButton.hidden = true;
  nextButton.hidden = false;
});

// Affiche la réponse de la carte
answerButton.addEventListener("click", () => {
  cardAnswer.hidden = false;
  answerButton.hidden = true;
});

// Passe au joueur suivant
nextButton.addEventListener("click", () => {
  if (!config || gameOver) return;

  currentPlayer = (currentPlayer + 1) % config.players.length;

  cardBox.hidden = true;
  nextButton.hidden = true;
  rollButton.hidden = false;
  gameMessage.textContent = "";

  updateTurnInfo();
});

// Revient à la configuration
restartButton.addEventListener("click", () => {
  game.hidden = true;
  form.hidden = false;
  formMessage.textContent = "";
  form.scrollIntoView({ behavior: "smooth" });
});

// Récupère la configuration et lance la partie
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  const playerCards = [...document.querySelectorAll(".player-card")];

  const players = playerCards.map((playerCard, index) => {
    const inputs = playerCard.querySelectorAll("input");
    const nameInput = playerCard.querySelector('input[type="text"]');
    const ageInput = playerCard.querySelector('input[type="number"]');
    const colorSelect = playerCard.querySelector("select");

    return {
      name: nameInput.value.trim() || `Joueur ${index + 1}`,
      color: colorSelect.value,
      age: ageInput.value ? Number(ageInput.value) : null
    };
  });

  const selectedColors = [
    ...document.querySelectorAll('input[name="caseColors"]:checked')
  ].map((input) => input.value);

  if (selectedColors.length === 0) {
    formMessage.textContent = "Choisissez au moins une couleur de cases.";
    return;
  }

  config = {
    players,
    diceMode: document.querySelector("#dice-mode").value,
    boardLength: Number(document.querySelector("#board-length").value),
    caseColors: selectedColors,
    gameType: document.querySelector("#game-type").value
  };

  sessionStorage.setItem("kittoi-game-config", JSON.stringify(config));

  try {
    cards = await loadCards();
    startGame();
  } catch (error) {
    formMessage.textContent =
      "Les cartes n’ont pas pu être chargées. Vérifiez data/questions.json.";
    console.error(error);
  }
});
