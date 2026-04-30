// On récupère le formulaire et tous les champs dont on a besoin
const form = document.getElementById("panel-register");
const inputName = document.getElementById("register-name");
const inputEmail = document.getElementById("register-email");
const inputPassword = document.getElementById("register-password");
const inputConfirm = document.getElementById("register-confirm");

// Affiche un message d'erreur sous le champ concerné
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

// Supprime toutes les erreurs affichées précédemment
function clearErrors() {
    document.querySelectorAll(".error-message").forEach(el => el.remove());
    document.querySelectorAll(".input-error").forEach(el => el.classList.remove("input-error"));
}

// Vérifie si l'email est dans un format valide
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// On écoute le clic sur le bouton S'inscrire
form.addEventListener("submit", function (e) {
    e.preventDefault(); // Empêche le rechargement de la page
    clearErrors();       // On repart d'une page sans erreurs

    let valid = true;    // On suppose que tout est valide, jusqu'à preuve du contraire

    // Vérification du nom d'utilisateur
    if (inputName.value.trim() === "") {
        showError(inputName, "Le nom d'utilisateur est requis.");
        valid = false;
    } else if (inputName.value.trim().length < 3) {
        showError(inputName, "Le nom d'utilisateur doit contenir au moins 3 caractères.");
        valid = false;
    }

    // Vérification de l'email
    if (inputEmail.value.trim() === "") {
        showError(inputEmail, "L'adresse e-mail est requise.");
        valid = false;
    }
    else if (!isValidEmail(inputEmail.value.trim())) {
        showError(inputEmail, "L'adresse e-mail n'est pas valide.");
        valid = false;
    }

    // Vérification du mot de passe
    if (inputPassword.value.trim() === "") {
        showError(inputPassword, "Le mot de passe est requis.");
        valid = false;
    } else if (inputPassword.value.length < 6) {
        showError(inputPassword, "Le mot de passe doit contenir au moins 6 caractères.");
        valid = false;
    }

    // Vérification de la confirmation du mot de passe
    if (inputConfirm.value.trim() === "") {
        showError(inputConfirm, "Veuillez confirmer votre mot de passe.");
        valid = false;
    } else if (inputConfirm.value !== inputPassword.value) {
        showError(inputConfirm, "Les mots de passe ne correspondent pas.");
        valid = false;
    }

    // Si tout est valide, on peut rediriger vers la page d'accueil
    if (valid) {
        window.location.href = "accueil.html";
    }
});