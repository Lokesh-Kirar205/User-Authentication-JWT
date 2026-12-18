const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const authForm = document.getElementById('auth-form');
const formTitle = document.getElementById('form-title');
const nameGroup = document.getElementById('name-group');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('submit-btn');
const toggleMsg = document.getElementById('toggle-msg');
const toggleLink = document.getElementById('toggle-link');
const messageBox = document.getElementById('message');

const userNameEl = document.getElementById('user-name');
const jwtDisplay = document.getElementById('jwt-display');
const payloadDisplay = document.getElementById('payload-display');
const verifyBtn = document.getElementById('verify-btn');
const logoutBtn = document.getElementById('logout-btn');
const dashMessage = document.getElementById('dash-message');

let isLoginMode = true;

// Helper: Base64URL Encode
function base64UrlEncode(obj) {
  return btoa(JSON.stringify(obj))
    .replace(/=+$/, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

// Helper: Generate Mock JWT (valid for 1 hour)
function generateJWT(user) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    name: user.name,
    email: user.email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const encodedHeader = base64UrlEncode(header);
  const encodedPayload = base64UrlEncode(payload);
  const signature = base64UrlEncode({ sig: 'demo-secret-key-' + user.email });
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

// Helper: Decode JWT Payload
function decodeJWT(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch (err) {
    return null;
  }
}

function showMessage(el, text, type) {
  el.textContent = text;
  el.className = `message ${type}`;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3500);
}

// Toggle Login / Register
toggleLink.addEventListener('click', (e) => {
  e.preventDefault();
  isLoginMode = !isLoginMode;
  if (isLoginMode) {
    formTitle.textContent = 'Login';
    submitBtn.textContent = 'Login';
    nameGroup.classList.add('hidden');
    nameInput.required = false;
    toggleMsg.textContent = "Don't have an account?";
    toggleLink.textContent = 'Register';
  } else {
    formTitle.textContent = 'Register';
    submitBtn.textContent = 'Create Account';
    nameGroup.classList.remove('hidden');
    nameInput.required = true;
    toggleMsg.textContent = 'Already have an account?';
    toggleLink.textContent = 'Login';
  }
});

// Handle Form Submit
authForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = emailInput.value.trim().toLowerCase();
  const password = passwordInput.value;
  const users = JSON.parse(localStorage.getItem('users') || '[]');

  if (isLoginMode) {
    const foundUser = users.find(
      (u) => u.email === email && u.password === password
    );
    if (!foundUser) {
      showMessage(messageBox, 'Invalid email or password.', 'error');
      return;
    }
    const token = generateJWT(foundUser);
    localStorage.setItem('jwtToken', token);
    showDashboard(token);
  } else {
    const name = nameInput.value.trim();
    if (users.some((u) => u.email === email)) {
      showMessage(messageBox, 'Email already registered. Please login.', 'error');
      return;
    }
    const newUser = { name, email, password };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    showMessage(messageBox, 'Account created! You can now login.', 'success');
    authForm.reset();
    toggleLink.click();
  }
});

// Show Protected Dashboard
function showDashboard(token) {
  const payload = decodeJWT(token);
  if (!payload || payload.exp < Math.floor(Date.now() / 1000)) {
    localStorage.removeItem('jwtToken');
    authSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
    return;
  }

  userNameEl.textContent = payload.name;
  jwtDisplay.value = token;
  payloadDisplay.textContent = JSON.stringify(payload, null, 2);

  authSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
}

// Verify Token Button
verifyBtn.addEventListener('click', () => {
  const token = localStorage.getItem('jwtToken');
  const payload = decodeJWT(token);
  if (payload && payload.exp > Math.floor(Date.now() / 1000)) {
    showMessage(dashMessage, 'Token is valid and active!', 'success');
  } else {
    showMessage(dashMessage, 'Token expired or invalid!', 'error');
  }
});

// Logout Button
logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('jwtToken');
  authForm.reset();
  dashboardSection.classList.add('hidden');
  authSection.classList.remove('hidden');
  showMessage(messageBox, 'Logged out successfully.', 'success');
});

// Auto-login if valid token exists
const existingToken = localStorage.getItem('jwtToken');
if (existingToken) {
  showDashboard(existingToken);
}