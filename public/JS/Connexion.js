const form = document.getElementById("panel-login");
const inputEmail = document.getElementById("login-email");
const inputPassword = document.getElementById("login-password");

// ── HELPERS ERREURS ──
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

// ── CONNEXION ──
form.addEventListener("submit", async function (e) {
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

    if (!valid) return;

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                email: inputEmail.value.trim(),
                mot_de_passe: inputPassword.value
            })
        });

        const data = await response.json();

        if (!response.ok) {
            showError(inputEmail, data.message);
            return;
        }

        // Sauvegarde l'utilisateur connecté et le token en session
        sessionStorage.setItem("utilisateur_connecte", JSON.stringify(data.utilisateur));
        if (data.token) {
            sessionStorage.setItem("auth_token", data.token);
        }
        allerVers("accueil");

    } catch (err) {
        console.error("Erreur de connexion :", err);
        showError(inputEmail, "Une erreur est survenue. Réessayez.");
    }
});

// ── MODAL RÉINITIALISATION MOT DE PASSE ──
const modal = document.getElementById("forgot-modal");
const openBtn = document.getElementById("open-forgot");
const closeBtn = document.getElementById("close-modal");
const cancelBtn = document.getElementById("cancel-modal");
const sendBtn = document.getElementById("send-reset");
const successMsg = document.getElementById("success-msg");
const forgotEmail = document.getElementById("forgot-email");
const newPasswordGroup = document.getElementById("new-password-group");
const forgotNewPassword = document.getElementById("forgot-new-password");
const forgotConfirmPassword = document.getElementById("forgot-confirm-password");

function openModal() {
    modal.classList.add("active");
    forgotEmail.value = "";
    forgotEmail.classList.remove("input-error");
    forgotNewPassword.value = "";
    forgotConfirmPassword.value = "";
    forgotNewPassword.classList.remove("input-error");
    forgotConfirmPassword.classList.remove("input-error");
    successMsg.style.display = "none";
    newPasswordGroup.style.display = "none";
    sendBtn.textContent = "Vérifier";
}

function closeModal() {
    modal.classList.remove("active");
}

openBtn.addEventListener("click", openModal);
closeBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
});

sendBtn.addEventListener("click", async () => {
    successMsg.style.display = "none";

    // Étape 2 — changer le mot de passe
    if (newPasswordGroup.style.display === "flex") {
        const newPwd = forgotNewPassword.value.trim();
        const confirmPwd = forgotConfirmPassword.value.trim();

        forgotNewPassword.classList.remove("input-error");
        forgotConfirmPassword.classList.remove("input-error");

        if (newPwd.length < 6) {
            forgotNewPassword.classList.add("input-error");
            successMsg.style.display = "block";
            successMsg.style.color = "#e05c5c";
            successMsg.textContent = "Le mot de passe doit contenir au moins 6 caractères.";
            return;
        }

        if (newPwd !== confirmPwd) {
            forgotConfirmPassword.classList.add("input-error");
            successMsg.style.display = "block";
            successMsg.style.color = "#e05c5c";
            successMsg.textContent = "Les mots de passe ne correspondent pas.";
            return;
        }

        try {
            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: forgotEmail.value.trim(),
                    nouveau_mot_de_passe: newPwd
                })
            });

            const data = await response.json();

            if (!response.ok) {
                successMsg.style.display = "block";
                successMsg.style.color = "#e05c5c";
                successMsg.textContent = data.message;
                return;
            }

            successMsg.style.display = "block";
            successMsg.style.color = "#6fcf6f";
            successMsg.textContent = "✓ Mot de passe mis à jour avec succès !";
            setTimeout(closeModal, 2000);

        } catch (err) {
            console.error("Erreur reset password :", err);
        }

        return;
    }

    // Étape 1 — vérifier l'email
    const email = forgotEmail.value.trim();

    if (email === "" || !isValidEmail(email)) {
        forgotEmail.classList.add("input-error");
        return;
    }

    forgotEmail.classList.remove("input-error");

    try {
        const response = await fetch("/api/auth/check-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email })
        });

        const data = await response.json();

        if (!response.ok) {
            forgotEmail.classList.add("input-error");
            successMsg.style.display = "block";
            successMsg.style.color = "#e05c5c";
            successMsg.textContent = data.message;
            return;
        }

        // Email trouvé → afficher les champs nouveau mot de passe
        newPasswordGroup.style.display = "flex";
        sendBtn.textContent = "Réinitialiser";

    } catch (err) {
        console.error("Erreur vérification email :", err);
    }
});