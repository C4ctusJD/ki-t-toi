const form = document.querySelector("#setup-form");
const game = document.querySelector("#game");
const board = document.querySelector("#board");
const turnInfo = document.querySelector("#turn-info");
const gameMessage = document.querySelector("#game-message");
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
const diceResult = document.querySelector("#dice-result");


let config;
let cards;
let currentPlayer = 0;
let positions = [];
let gameOver = false;

const colorNames = {
  green: "Verte — Info ou intox ?",
  yellow: "Jaune — Parlons-en !",
  red: "Rouge — Petit défi !"
};

async function loadCards() {
  const response = await fetch("data/questions.json");
  if (!response.ok) throw new Error("Impossible de charger data/questions.json");
  return response.json();
}

function getCardsForColor(color) {
  return cards.filter((card) =>
    card.color === color &&
    (config.gameType === "all" ||
      !card.types ||
      card.types.includes(config.gameType))
  );
}

function drawCard(color) {
  const matchingCards = getCardsForColor(color);
  const pool = matchingCards.length ? matchingCards : cards.filter((c) => c.color === color);
  if (!pool.length) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

function renderBoard() {
  board.innerHTML = "";

  for (let i = 0; i <= config.boardLength; i++) {
    const cell = document.createElement("div");
    const color = i === 0 || i === config.boardLength
      ? ""
      : config.caseColors[(i - 1) % config.caseColors.length];

    cell.className = `cell ${color} ${i === 0 ? "start" : ""} ${
      i === config.boardLength ? "finish" : ""
    }`;

    const number = document.createElement("span");
    number.className = "cell-number";
    number.textContent = i === 0 ? "Départ" : i === config.boardLength ? "Arrivée" : i;
    cell.appendChild(number);

    const pawns = document.createElement("div");
    pawns.className = "pawns";

    positions.forEach((position, playerIndex) => {
      if (position !== i) return;
      const pawn = document.createElement("span");
      pawn.className = "pawn";
      pawn.style.backgroundColor = config.players[playerIndex].color;
      pawn.title = config.players[playerIndex].name;
      pawn.textContent = config.players[playerIndex].name.slice(0, 1).toUpperCase();
      pawns.appendChild(pawn);
    });

    cell.appendChild(pawns);
    board.appendChild(cell);
  }
}

function updateTurnInfo() {
  const player = config.players[currentPlayer];
  turnInfo.textContent = `Au tour de ${player.name} — case ${positions[currentPlayer]} sur ${config.boardLength}.`;
}

function showCard(card) {
  if (!card) {
    cardBox.hidden = false;
    cardColor.textContent = "Aucune carte disponible";
    cardQuestion.textContent = "Ajoutez une carte de cette couleur dans data/questions.json.";
    cardAnswer.hidden = true;
    answerButton.hidden = true;
    return;
  }

  cardBox.hidden = false;
  cardColor.textContent = colorNames[card.color] || "Carte";
  cardQuestion.textContent = card.question;
  cardAnswer.textContent = card.answer;
  cardAnswer.hidden = true;
  answerButton.hidden = false;
  answerButton.textContent = "Afficher la réponse";
}

function advanceTurn() {
  currentPlayer = (currentPlayer + 1) % config.players.length;
  cardBox.hidden = true;
  nextButton.hidden = true;
  rollButton.hidden = false;
  gameMessage.textContent = "";
  updateTurnInfo();
}

function startGame() {
  config = JSON.parse(sessionStorage.getItem("kittoi-game-config"));
  if (!config) return;

  positions = config.players.map(() => 0);
  currentPlayer = 0;
  gameOver = false;

  form.hidden = true;
  game.hidden = false;
  manualDiceWrap.hidden = config.diceMode !== "manual";
  rollButton.hidden = false;
  nextButton.hidden = true;
  cardBox.hidden = true;
  gameMessage.textContent = "";

  renderBoard();
  updateTurnInfo();
  game.scrollIntoView({ behavior: "smooth" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const players = [...document.querySelectorAll(".player-card")].map((card, index) => ({
    name: card.querySelector('input[type="text"]').value.trim() || `Joueur ${index + 1}`,
    color: card.querySelector("select").value
  }));

  config = {
    players,
    diceMode: document.querySelector("#dice-mode").value,
    boardLength: Number(document.querySelector("#board-length").value),
    caseColors: [...document.querySelectorAll('input[name="caseColors"]:checked')]
      .map((input) => input.value),
    gameType: document.querySelector("#game-type").value
  };

  if (!config.caseColors.length) {
    document.querySelector("#form-message").textContent =
      "Choisissez au moins une couleur de cases.";
    return;
  }

  sessionStorage.setItem("kittoi-game-config", JSON.stringify(config));

  try {
    cards = await loadCards();
    startGame();
  } catch (error) {
    document.querySelector("#form-message").textContent =
      "Les cartes n’ont pas pu être chargées. Vérifiez le fichier data/questions.json.";
    console.error(error);
  }
});

rollButton.addEventListener("click", () => {
  if (gameOver) return;

  const roll = config.diceMode === "manual"
    ? Number(manualDice.value)
    : Math.floor(Math.random() * 6) + 1;

  diceResult.textContent = `🎲 Le dé indique ${roll} !`;

  const oldPosition = positions[currentPlayer];
  positions[currentPlayer] = Math.min(
    config.boardLength,
    oldPosition + roll
  );

  renderBoard();

  const player = config.players[currentPlayer];
  gameMessage.textContent =
    `${player.name} avance de ${roll} case${roll > 1 ? "s" : ""}.`;

  if (positions[currentPlayer] >= config.boardLength) {
    gameMessage.textContent = `🎉 ${player.name} a gagné la partie !`;
    gameOver = true;
    rollButton.hidden = true;
    nextButton.hidden = true;
    cardBox.hidden = true;
    return;
  }

  const color = config.caseColors[
    (positions[currentPlayer] - 1) % config.caseColors.length
  ];

  showCard(drawCard(color));
  rollButton.hidden = true;
  nextButton.hidden = false;
});

  renderBoard();

  const player = config.players[currentPlayer];
  gameMessage.textContent =
    `${player.name} avance de ${roll} case${roll > 1 ? "s" : ""}.`;

  if (positions[currentPlayer] >= config.boardLength) {
    gameMessage.textContent = `🎉 ${player.name} a gagné la partie !`;
    gameOver = true;
    rollButton.hidden = true;
    nextButton.hidden = true;
    cardBox.hidden = true;
    return;
  }

  const color = config.caseColors[(positions[currentPlayer] - 1) % config.caseColors.length];
  showCard(drawCard(color));
  rollButton.hidden = true;
  nextButton.hidden = false;
});

answerButton.addEventListener("click", () => {
  cardAnswer.hidden = false;
  answerButton.hidden = true;
});

nextButton.addEventListener("click", advanceTurn);

restartButton.addEventListener("click", () => {
  game.hidden = true;
  form.hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
});

document.querySelector("#player-count").addEventListener("change", () => {
  // La liste de joueurs est recréée par le script de la page d’accueil.
  // On laisse le formulaire gérer ce changement.
});
