function openAuthModal() {
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.add("open");
}

function closeAuthModal() {
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.remove("open");
}

async function signInWithGoogle() {
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.href }
  });
  if (error) showAuthError(error.message);
}

async function signInWithEmail(email, password) {
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    showAuthError(error.message);
    return;
  }
  closeAuthModal();
}

async function signUpWithEmail(email, password) {
  const { error } = await supabaseClient.auth.signUp({ email, password });
  if (error) {
    showAuthError(error.message);
    return;
  }
  showAuthError("Check your email to confirm your account.");
}

async function signOutUser() {
  await supabaseClient.auth.signOut();
  window.location.reload();
}

function showAuthError(message) {
  const box = document.getElementById("authFeedback");
  if (box) box.textContent = message;
}

function toggleAuthMode() {
  const panel = document.getElementById("authPanel");
  panel.classList.toggle("signup-mode");
  const title = document.getElementById("authTitle");
  const submitBtn = document.getElementById("authSubmitBtn");
  const switchText = document.getElementById("authSwitchText");
  if (panel.classList.contains("signup-mode")) {
    title.textContent = "Create your account";
    submitBtn.textContent = "Sign up";
    switchText.innerHTML = 'Already have an account? <span onclick="toggleAuthMode()">Sign in</span>';
  } else {
    title.textContent = "Sign in to Autohive";
    submitBtn.textContent = "Sign in";
    switchText.innerHTML = 'New here? <span onclick="toggleAuthMode()">Create an account</span>';
  }
}

function initAuthForm() {
  const form = document.getElementById("authForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;
    const panel = document.getElementById("authPanel");
    if (panel.classList.contains("signup-mode")) {
      signUpWithEmail(email, password);
    } else {
      signInWithEmail(email, password);
    }
  });

  const googleBtn = document.getElementById("googleSignInBtn");
  if (googleBtn) googleBtn.addEventListener("click", signInWithGoogle);

  const closeBtn = document.getElementById("authCloseBtn");
  if (closeBtn) closeBtn.addEventListener("click", closeAuthModal);
}

async function renderAccountArea() {
  const { data } = await supabaseClient.auth.getUser();
  const user = data ? data.user : null;
  const area = document.getElementById("accountArea");
  if (!area) return;

  if (user) {
    const label = user.user_metadata && user.user_metadata.full_name
      ? user.user_metadata.full_name
      : user.email;
    area.innerHTML = `
      <div class="account-chip">
        <span class="account-name">${label}</span>
        <button class="btn-ghost" id="signOutBtn">Sign out</button>
      </div>
    `;
    document.getElementById("signOutBtn").addEventListener("click", signOutUser);
  } else {
    area.innerHTML = `<button class="btn-gold" id="openAuthBtn">Sign in</button>`;
    document.getElementById("openAuthBtn").addEventListener("click", openAuthModal);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initAuthForm();
  renderAccountArea();
  supabaseClient.auth.onAuthStateChange(() => {
    renderAccountArea();
  });
});