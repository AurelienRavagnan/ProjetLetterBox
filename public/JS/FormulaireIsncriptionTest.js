const form = document.getElementById("panel-register");
const inputName = document.getElementById("register-name");
const inputEmail = document.getElementById("register-email");
const inputPassword = document.getElementById("register-password");
const inputConfirm = document.getElementById("register-confirm");

// ── HELPERS LOCALSTORAGE ──
function getUtilisateurs() {
    return JSON.parse(localStorage.getItem("utilisateurs") || "[]");
}

function saveUtilisateurs(utilisateurs) {
    localStorage.setItem("utilisateurs", JSON.stringify(utilisateurs));
}

// ── AFFICHAGE ERREURS ──
function showError(input, message) {
    const group = input.closest(".form-group");
    const existing = group.querySelector(".error-message");
    if (!existing) {
        const error = document.createElement("span");
        error.classList.add("error-message");
        error.textContent = message;
        group.appendChild(error);
    }
    input.classList.add("input-error");
}

function clearErrors() {
    document.querySelectorAll(".error-message").forEach(el => el.remove());
    document.querySelectorAll(".input-error").forEach(el => el.classList.remove("input-error"));
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ── SOUMISSION ──
form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();

    let valid = true;

    if (inputName.value.trim() === "") {
        showError(inputName, "Le nom d'utilisateur est requis.");
        valid = false;
    } else if (inputName.value.trim().length < 3) {
        showError(inputName, "Le nom d'utilisateur doit contenir au moins 3 caractères.");
        valid = false;
    }

    if (inputEmail.value.trim() === "") {
        showError(inputEmail, "L'adresse e-mail est requise.");
        valid = false;
    } else if (!isValidEmail(inputEmail.value.trim())) {
        showError(inputEmail, "L'adresse e-mail n'est pas valide.");
        valid = false;
    }

    if (inputPassword.value.trim() === "") {
        showError(inputPassword, "Le mot de passe est requis.");
        valid = false;
    } else if (inputPassword.value.length < 6) {
        showError(inputPassword, "Le mot de passe doit contenir au moins 6 caractères.");
        valid = false;
    }

    if (inputConfirm.value.trim() === "") {
        showError(inputConfirm, "Veuillez confirmer votre mot de passe.");
        valid = false;
    } else if (inputConfirm.value !== inputPassword.value) {
        showError(inputConfirm, "Les mots de passe ne correspondent pas.");
        valid = false;
    }

    if (!valid) return;

    // Vérifie si l'email est déjà utilisé
    const utilisateurs = getUtilisateurs();
    const emailExistant = utilisateurs.find(u => u.email === inputEmail.value.trim());
    if (emailExistant) {
        showError(inputEmail, "Cette adresse e-mail est déjà utilisée.");
        return;
    }

    // Crée et sauvegarde l'utilisateur
    const nouvelUtilisateur = {
        id: Date.now(),
        nom: inputName.value.trim(),
        email: inputEmail.value.trim(),
        mot_de_passe: inputPassword.value
    };

    utilisateurs.push(nouvelUtilisateur);
    saveUtilisateurs(utilisateurs);


    window.location.href = "index.html";
});