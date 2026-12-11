"use strict";

const form = document.querySelector("#setup-form");
const game = document.querySelector("#game");
const board = document.querySelector("#board");
const turnInfo = document.querySelector("#turn-info");
const gameMessage = document.querySelector("#game-message");
const formMessage = document.querySelector("#form-message");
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

async function loadCards() {
  // Chemin relatif au dossier du jeu sur GitHub Pages.
  const response = await fetch("./data/questions.json");

  if (!response.ok) {
    throw new Error(`Chargement des cartes impossible (${response.status}).`);
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("questions.json doit contenir une liste de cartes.");
  }

  return data;
}

function drawCard(color) {
  const matchingCards = cards.filter((card) => {
    if (!card || card.color !== color) return false;

    return (
      config.gameType === "all" ||
      !Array.isArray(card.types) ||
      card.types.includes(config.gameType)
    );
  });

  const availableCards = matchingCards.length
    ? matchingCards
    : cards.filter((card) => card && card.color === color);

  if (availableCards.length === 0) return null;

  return availableCards[Math.floor(Math.random() * availableCards.length)];
}

function renderBoard() {
  board.replaceChildren();

  for (let position = 0; position <= config.boardLength; position++) {
    const cell = document.createElement("div");
    const isStart = position === 0;
    const isFinish = position === config.boardLength;

    const color = isStart || isFinish
      ? ""
      : config.caseColors[(position - 1) % config.caseColors.length];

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

    cell.append(number, pawns);
    board.appendChild(cell);
  }
}

function updateTurnInfo() {
  const player = config.players[currentPlayer];

  turnInfo.textContent =
    `Au tour de ${player.name} — case ${positions[currentPlayer]} sur ${config.boardLength}.`;
}

function showCard(card) {
  cardBox.hidden = false;
  cardAnswer.hidden = true;
  answerButton.hidden = false;
  answerButton.textContent = "Afficher la réponse";

  if (!card) {
    cardColor.textContent = "Pas de carte disponible";
    cardQuestion.textContent =
      "Vérifie que data/questions.json contient des cartes de cette couleur.";
    cardAnswer.textContent = "";
    answerButton.hidden = true;
    return;
  }

  cardColor.textContent = colorNames[card.color] || "Carte";
  cardQuestion.textContent = card.question || "Question manquante.";
  cardAnswer.textContent = card.answer || "Réponse non renseignée.";
}

function startGame() {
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

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  const playerCards = [...document.querySelectorAll(".player-card")];

  if (playerCards.length < 2) {
    formMessage.textContent = "Il faut au moins 2 joueurs ou équipes.";
    return;
  }

  const players = playerCards.map((playerCard, index) => {
    const nameInput = playerCard.querySelector('input[type="text"]');
    const ageInput = playerCard.querySelector('input[type="number"]');
    const colorSelect = playerCard.querySelector("select");

    return {
      name: nameInput?.value.trim() || `Joueur ${index + 1}`,
      color: colorSelect?.value || "#3985b5",
      age: ageInput?.value ? Number(ageInput.value) : null
    };
  });

  const caseColors = [
    ...document.querySelectorAll('input[name="caseColors"]:checked')
  ].map((input) => input.value);

  if (caseColors.length === 0) {
    formMessage.textContent = "Choisis au moins une couleur de cases.";
    return;
  }

  config = {
    players,
    diceMode: document.querySelector("#dice-mode").value,
    boardLength: Number(document.querySelector("#board-length").value),
    caseColors,
    gameType: document.querySelector("#game-type").value
  };

  sessionStorage.setItem("kittoi-game-config", JSON.stringify(config));

  // La partie démarre tout de suite : le chargement des cartes ne la bloque pas.
  cards = [];
  startGame();

  try {
    cards = await loadCards();
  } catch (error) {
    console.error("Erreur de chargement de questions.json :", error);
    gameMessage.textContent =
      "La partie a démarré, mais les cartes n’ont pas pu être chargées. Vérifie le fichier data/questions.json.";
  }
});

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
    gameOver = true;
    gameMessage.textContent = `🎉 ${player.name} a gagné la partie !`;
    rollButton.hidden = true;
    nextButton.hidden = true;
    cardBox.hidden = true;
    updateTurnInfo();
    return;
  }

  gameMessage.textContent =
    `${player.name} avance de ${roll} case${roll > 1 ? "s" : ""}.`;

  updateTurnInfo();

  const landedColor =
    config.caseColors[(positions[currentPlayer] - 1) % config.caseColors.length];

  showCard(drawCard(landedColor));
  rollButton.hidden = true;
  nextButton.hidden = false;
});

answerButton.addEventListener("click", () => {
  cardAnswer.hidden = false;
  answerButton.hidden = true;
});

nextButton.addEventListener("click", () => {
  if (!config || gameOver) return;

  currentPlayer = (currentPlayer + 1) % config.players.length;

  cardBox.hidden = true;
  nextButton.hidden = true;
  rollButton.hidden = false;
  gameMessage.textContent = "";
  diceResult.textContent = "🎲 À vous de lancer le dé !";

  updateTurnInfo();
});

restartButton.addEventListener("click", () => {
  game.hidden = true;
  form.hidden = false;
  formMessage.textContent = "";
  form.scrollIntoView({ behavior: "smooth" });
});
