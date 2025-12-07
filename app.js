// ============================================
// APPLICATION VOTENOW - Gestion des élections
// ============================================

// Configuration et constantes
const CONFIG = {
  STORAGE_KEY: "election_voters",
  VOTE_DELAY: 500,
};

// État de l'application
let candidatesList = [
  { id: 1, name: "Candidat 1", slogan: "Pour une classe unie", votes: 0 },
  { id: 2, name: "Candidat 2", slogan: "L'avenir, c'est nous", votes: 0 },
];

// Gestion du stockage local des votants
const StorageManager = {
  getVoters: function () {
    try {
      const data = localStorage.getItem(CONFIG.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Erreur lors de la lecture du stockage:", error);
      return [];
    }
  },

  saveVoters: function (voters) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(voters));
    } catch (error) {
      console.error("Erreur lors de la sauvegarde:", error);
    }
  },

  voterExists: function (voterId) {
    return this.getVoters().includes(voterId);
  },

  addVoter: function (voterId) {
    const voters = this.getVoters();
    voters.push(voterId);
    this.saveVoters(voters);
  },
};

// Références aux éléments du DOM
const DOM = {
  sections: {
    home: document.getElementById("home-section"),
    vote: document.getElementById("vote-section"),
    results: document.getElementById("results-section"),
    admin: document.getElementById("admin-section"),
  },

  navigation: {
    btnHome: document.getElementById("btn-home"),
    btnVote: document.getElementById("btn-vote"),
    btnResults: document.getElementById("btn-results"),
    btnAdmin: document.getElementById("btn-admin"),
  },

  forms: {
    vote: document.getElementById("vote-form"),
    candidate: document.getElementById("candidate-form"),
  },

  lists: {
    candidates: document.getElementById("candidate-list"),
    adminCandidates: document.getElementById("admin-candidate-list"),
    voteCandidates: document.getElementById("vote-candidates"),
    resultsBody: document.getElementById("results-body"),
  },

  messages: {
    vote: document.getElementById("vote-message"),
    winner: document.getElementById("winner"),
  },
};

// Gestion de la navigation entre sections
const Navigation = {
  showSection: function (targetSection) {
    Object.values(DOM.sections).forEach((section) => {
      section.classList.add("hidden");
    });
    Object.values(DOM.navigation).forEach((btn) => {
      btn.classList.remove("active");
    });
    targetSection.classList.remove("hidden");
  },

  setActiveButton: function (button) {
    button.classList.add("active");
  },

  init: function () {
    DOM.navigation.btnHome.addEventListener("click", () => {
      this.showSection(DOM.sections.home);
      this.setActiveButton(DOM.navigation.btnHome);
    });

    DOM.navigation.btnVote.addEventListener("click", () => {
      this.showSection(DOM.sections.vote);
      this.setActiveButton(DOM.navigation.btnVote);
    });

    DOM.navigation.btnResults.addEventListener("click", () => {
      Results.update();
      Navigation.showSection(DOM.sections.results);
      Navigation.setActiveButton(DOM.navigation.btnResults);
    });

    DOM.navigation.btnAdmin.addEventListener("click", () => {
      this.showSection(DOM.sections.admin);
      this.setActiveButton(DOM.navigation.btnAdmin);
    });
  },
};

// Rendu des listes de candidats
const CandidateRenderer = {
  renderHomeList: function () {
    DOM.lists.candidates.innerHTML = "";
    candidatesList.forEach((candidate) => {
      const listItem = document.createElement("li");
      listItem.innerHTML = `
        <strong>${candidate.name}</strong>
        <p>${candidate.slogan}</p>
      `;
      DOM.lists.candidates.appendChild(listItem);
    });
  },

  renderAdminList: function () {
    DOM.lists.adminCandidates.innerHTML = "";
    candidatesList.forEach((candidate) => {
      const listItem = document.createElement("li");
      listItem.className = "admin-item";

      const info = document.createElement("div");
      info.className = "admin-info";
      info.innerHTML = `
        <strong>${candidate.name}</strong>
        <small>${candidate.slogan}</small>
      `;

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn-delete";
      deleteBtn.textContent = "Supprimer";
      deleteBtn.addEventListener("click", () =>
        CandidateManager.delete(candidate.id)
      );

      listItem.appendChild(info);
      listItem.appendChild(deleteBtn);
      DOM.lists.adminCandidates.appendChild(listItem);
    });
  },

  renderVoteOptions: function () {
    DOM.lists.voteCandidates.innerHTML = "";
    candidatesList.forEach((candidate) => {
      const label = document.createElement("label");
      label.className = "vote-option";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "candidate";
      radio.value = candidate.id;

      const labelText = document.createElement("span");
      labelText.innerHTML = `${candidate.name} <em>${candidate.slogan}</em>`;

      label.appendChild(radio);
      label.appendChild(labelText);
      DOM.lists.voteCandidates.appendChild(label);
    });
  },

  renderAll: function () {
    this.renderHomeList();
    this.renderAdminList();
    this.renderVoteOptions();
  },
};

// Gestion des candidats
const CandidateManager = {
  add: function (name, slogan) {
    const trimmedName = name.trim();
    const trimmedSlogan = slogan.trim();

    if (!trimmedName || !trimmedSlogan) {
      return false;
    }

    const newId =
      candidatesList.length > 0
        ? Math.max(...candidatesList.map((c) => c.id)) + 1
        : 1;

    candidatesList.push({
      id: newId,
      name: trimmedName,
      slogan: trimmedSlogan,
      votes: 0,
    });

    return true;
  },

  delete: function (candidateId) {
    const index = candidatesList.findIndex((c) => c.id === candidateId);
    if (index > -1) {
      candidatesList.splice(index, 1);
      CandidateRenderer.renderAll();
    }
  },

  findById: function (candidateId) {
    return candidatesList.find((c) => c.id === candidateId);
  },
};

// Initialisation du formulaire d'ajout de candidat
DOM.forms.candidate.addEventListener("submit", function (e) {
  e.preventDefault();

  const nameInput = document.getElementById("candidate-name");
  const sloganInput = document.getElementById("candidate-slogan");

  if (CandidateManager.add(nameInput.value, sloganInput.value)) {
    nameInput.value = "";
    sloganInput.value = "";
    CandidateRenderer.renderAll();
  }
});

// Gestion des votes
const VoteManager = {
  castVote: function (voterId, candidateId) {
    // Validation de l'identifiant
    if (!voterId || !voterId.trim()) {
      return { success: false, message: "Veuillez saisir votre identifiant." };
    }

    // Vérification du doublon
    if (StorageManager.voterExists(voterId)) {
      return {
        success: false,
        message: "Cet identifiant a déjà participé au vote.",
      };
    }

    // Validation du candidat
    const candidate = CandidateManager.findById(candidateId);
    if (!candidate) {
      return { success: false, message: "Candidat invalide." };
    }

    // Enregistrement du vote
    candidate.votes++;
    StorageManager.addVoter(voterId);

    return { success: true, message: "Vote enregistré avec succès." };
  },
};

// Initialisation du formulaire de vote
DOM.forms.vote.addEventListener("submit", function (e) {
  e.preventDefault();

  DOM.messages.vote.textContent = "";
  DOM.messages.vote.className = "message";

  const voterIdInput = document.getElementById("voter-id");
  const voterId = voterIdInput.value.trim();

  const selectedRadio = document.querySelector(
    'input[name="candidate"]:checked'
  );
  if (!selectedRadio) {
    DOM.messages.vote.textContent = "Veuillez sélectionner un candidat.";
    DOM.messages.vote.classList.add("error");
    return;
  }

  const candidateId = parseInt(selectedRadio.value, 10);
  const result = VoteManager.castVote(voterId, candidateId);

  DOM.messages.vote.textContent = result.message;
  DOM.messages.vote.classList.add(result.success ? "success" : "error");

  if (result.success) {
    voterIdInput.value = "";
    selectedRadio.checked = false;
    setTimeout(() => Results.update(), CONFIG.VOTE_DELAY);
  }
});

// Gestion et affichage des résultats
const Results = {
  getWinner: function () {
    if (candidatesList.length === 0) return null;
    return candidatesList.reduce((winner, current) =>
      !winner || current.votes > winner.votes ? current : winner
    );
  },

  getTotalVotes: function () {
    return candidatesList.reduce((sum, candidate) => sum + candidate.votes, 0);
  },

  update: function () {
    DOM.lists.resultsBody.innerHTML = "";

    const totalVotes = this.getTotalVotes();

    candidatesList.forEach((candidate) => {
      const row = document.createElement("tr");

      const nameCell = document.createElement("td");
      nameCell.className = "results-name";
      nameCell.textContent = candidate.name;

      const votesCell = document.createElement("td");
      votesCell.className = "results-votes";
      votesCell.textContent = candidate.votes;

      const barCell = document.createElement("td");
      barCell.className = "results-bar-cell";
      const barContainer = document.createElement("div");
      barContainer.className = "bar-container";

      const barFill = document.createElement("div");
      barFill.className = "results-bar";
      const percentage =
        totalVotes > 0 ? (candidate.votes / totalVotes) * 100 : 0;
      barFill.style.width = percentage + "%";
      barFill.setAttribute("aria-label", `${percentage.toFixed(1)}%`);

      barContainer.appendChild(barFill);
      barCell.appendChild(barContainer);

      row.appendChild(nameCell);
      row.appendChild(votesCell);
      row.appendChild(barCell);

      DOM.lists.resultsBody.appendChild(row);
    });

    this.displayWinner();
  },

  displayWinner: function () {
    const totalVotes = this.getTotalVotes();
    const winner = this.getWinner();

    if (winner && totalVotes > 0) {
      DOM.messages.winner.innerHTML = `
        <div class="winner-info">
          <h3>Résultat</h3>
          <p><strong>${winner.name}</strong> est en tête avec <strong>${
        winner.votes
      }</strong> vote${winner.votes > 1 ? "s" : ""}.</p>
        </div>
      `;
    } else {
      DOM.messages.winner.innerHTML =
        '<p class="no-votes">Aucun vote enregistré pour le moment.</p>';
    }
  },
};

// Initialisation de l'application
function initializeApp() {
  CandidateRenderer.renderAll();
  Results.update();
  Navigation.init();
  Navigation.showSection(DOM.sections.home);
  Navigation.setActiveButton(DOM.navigation.btnHome);
}

// Démarrage de l'application au chargement du DOM
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp);
} else {
  initializeApp();
}
