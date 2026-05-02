const form = document.getElementById("panel-login");
const inputEmail = document.getElementById("login-email");
const inputPassword = document.getElementById("login-password");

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

form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearErrors();

    let valid = true;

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

    if (valid) {
        const utilisateurs = JSON.parse(localStorage.getItem("utilisateurs") || "[]");
        const utilisateur = utilisateurs.find(
            u => u.email === inputEmail.value.trim() && u.mot_de_passe === inputPassword.value
    );

    if (!utilisateur) {
        showError(inputEmail, "Email ou mot de passe incorrect.");
    } else {
        localStorage.setItem("utilisateur_connecte", JSON.stringify(utilisateur));
        window.location.href = "accueil.html";
    }
}
});