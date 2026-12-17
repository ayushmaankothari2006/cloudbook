/**
 * CloudBook Auth Page Controller (shared by auth.html, login.html, signup.html)
 * Connects to Supabase project: cloudbook (skngeodqgsiwykauvcsi)
 */
let isRedirecting = false;
let isRecoveryFlow = false;
let pendingVerifyEmail = '';
let countdownInterval = null;
let countdownSecs = 30;

function showAuthFeedback(message, type = 'error') {
  const banner = document.getElementById('authFeedbackBanner');
  if (!banner) return;

  if (!message) {
    banner.classList.add('hidden');
    banner.textContent = '';
    return;
  }

  banner.classList.remove('hidden');
  const styles =
    type === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : type === 'info'
      ? 'bg-purple-50 border-purple-200 text-purple-900'
      : 'bg-red-50 border-red-200 text-red-700';

  banner.className = `text-xs rounded-lg px-3.5 py-2.5 border mb-4 font-medium ${styles}`;
  banner.textContent = message;
}

function setSubmitLoading(btnId, loading, idleText) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = loading;
  if (loading) {
    btn.innerHTML = `
      <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline-block" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <span>Connecting...</span>
    `;
  } else {
    btn.innerHTML = `<span>${idleText}</span>`;
  }
}

function goToMainPage() {
  if (isRedirecting) return;
  isRedirecting = true;
  window.location.href = 'index.html';
}

function switchView(viewName, opts = {}) {
  if (!opts.keepBanner) showAuthFeedback('');
  document.querySelectorAll('.auth-view').forEach((v) => v.classList.add('hidden'));
  const tabLogIn = document.getElementById('tabLogIn');
  const tabSignUp = document.getElementById('tabSignUp');
  const tabSwitcher = document.getElementById('authTabSwitcher');

  if (viewName === 'login') {
    document.getElementById('viewLogIn')?.classList.remove('hidden');
    tabSwitcher?.classList.remove('hidden');
    tabLogIn?.classList.add('active');
    tabSignUp?.classList.remove('active');
  } else if (viewName === 'signup') {
    document.getElementById('viewSignUp')?.classList.remove('hidden');
    tabSwitcher?.classList.remove('hidden');
    tabSignUp?.classList.add('active');
    tabLogIn?.classList.remove('active');
  } else if (viewName === 'verify') {
    document.getElementById('viewVerify')?.classList.remove('hidden');
    tabSwitcher?.classList.add('hidden');
    const emailInput = document.getElementById('signupEmail') || document.getElementById('loginEmail');
    const resolvedEmail = pendingVerifyEmail || (emailInput ? emailInput.value.trim() : '');
    if (resolvedEmail) {
      pendingVerifyEmail = resolvedEmail;
      const disp = document.getElementById('displayVerifyEmail');
      if (disp) disp.innerText = resolvedEmail;
    }
    startResendCountdown();
  } else if (viewName === 'forgot') {
    document.getElementById('viewForgotPassword')?.classList.remove('hidden');
    tabSwitcher?.classList.add('hidden');
    const loginVal = document.getElementById('loginEmail')?.value.trim();
    const resetEl = document.getElementById('resetEmail');
    if (resetEl && loginVal && !resetEl.value) resetEl.value = loginVal;
    resetEl?.focus();
  } else if (viewName === 'updatePassword') {
    document.getElementById('viewUpdatePassword')?.classList.remove('hidden');
    tabSwitcher?.classList.add('hidden');
    document.getElementById('updateNewPassword')?.focus();
  }
}

function togglePasswordVisibility(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const showing = input.type === 'text';
  input.type = showing ? 'password' : 'text';
  if (btnEl) {
    btnEl.innerHTML = showing
      ? '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>'
      : '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  }
}

function startResendCountdown() {
  clearInterval(countdownInterval);
  countdownSecs = 30;
  const el = document.getElementById('resendCountdown');
  if (el) el.innerText = '00:30';

  countdownInterval = setInterval(() => {
    if (!el) return;
    if (countdownSecs > 0) {
      countdownSecs--;
      el.innerText = '00:' + String(countdownSecs).padStart(2, '0');
    } else {
      clearInterval(countdownInterval);
      el.innerHTML = `<button type="button" onclick="handleResendOtp()" class="underline cursor-pointer">Resend now</button>`;
    }
  }, 1000);
}

async function handleResendOtp() {
  if (!pendingVerifyEmail) {
    showAuthFeedback('Enter your email address in Sign Up first.', 'error');
    return;
  }
  const { error } = await window.CloudBookSupabase.resendSignupOtp(pendingVerifyEmail);
  if (error) {
    showAuthFeedback(error.message || 'Could not resend verification code.', 'error');
    return;
  }
  showAuthFeedback(`Verification code resent to ${pendingVerifyEmail}.`, 'success');
  startResendCountdown();
}

async function handleSignUpSubmit(e) {
  if (e) e.preventDefault();
  showAuthFeedback('');

  const name = document.getElementById('signupName')?.value.trim() || '';
  const usernameRaw = document.getElementById('signupUsername')?.value.trim() || '';
  const username = usernameRaw.toLowerCase();
  const email = document.getElementById('signupEmail')?.value.trim() || '';
  const password = document.getElementById('signupPassword')?.value || '';
  const confirmPassword = document.getElementById('signupConfirmPassword')?.value || '';

  if (!name) {
    showAuthFeedback('Please enter your full name.');
    return false;
  }
  if (!window.CloudBookSupabase?.isValidUsername?.(username)) {
    showAuthFeedback('Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.');
    return false;
  }
  if (!email) {
    showAuthFeedback('Please enter your email address.');
    return false;
  }
  if (password.length < 6) {
    showAuthFeedback('Password must be at least 6 characters.');
    return false;
  }
  if (password !== confirmPassword) {
    showAuthFeedback('Passwords do not match.');
    return false;
  }

  setSubmitLoading('btnSignUpSubmit', true, 'Sign Up');
  const { data, error } = await window.CloudBookSupabase.signUp({ name, username, email, password });
  setSubmitLoading('btnSignUpSubmit', false, 'Sign Up');

  if (error) {
    showAuthFeedback(error.message || 'Sign up failed.');
    return false;
  }

  if (data?.session) {
    goToMainPage();
    return false;
  }

  pendingVerifyEmail = email;
  switchView('verify', { keepBanner: true });
  showAuthFeedback('Account created! Enter the 6-digit code sent to your email or confirm via the email link.', 'info');
  return false;
}

async function handleLogInSubmit(e) {
  if (e) e.preventDefault();
  showAuthFeedback('');

  const identifier = document.getElementById('loginEmail')?.value.trim() || '';
  const password = document.getElementById('loginPassword')?.value || '';
  const remember = document.getElementById('loginRememberMe')?.checked !== false;

  if (!identifier || !password) {
    showAuthFeedback('Please enter both your username/email and password.');
    return false;
  }

  setSubmitLoading('btnLogInSubmit', true, 'Log In');
  const { data, error } = await window.CloudBookSupabase.signIn({ identifier, password, remember });
  setSubmitLoading('btnLogInSubmit', false, 'Log In');

  if (error) {
    if (error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message || '')) {
      pendingVerifyEmail = error.email || (identifier.includes('@') ? identifier : '');
      switchView('verify', { keepBanner: true });
      showAuthFeedback('Please verify your email first. Enter your 6-digit code or click Resend.', 'info');
      return false;
    }
    showAuthFeedback(error.message || 'Invalid username/email or password.');
    return false;
  }

  if (data?.session) {
    goToMainPage();
  }
  return false;
}

async function handleVerifySubmit(e) {
  if (e) e.preventDefault();
  showAuthFeedback('');

  const boxes = Array.from(document.querySelectorAll('#otpContainer .otp-box'));
  const token = boxes.map((b) => b.value.trim()).join('');

  if (token.length !== 6) {
    showAuthFeedback('Please enter the 6-digit verification code.');
    return false;
  }
  if (!pendingVerifyEmail) {
    showAuthFeedback('Missing email address for verification. Please sign up again.');
    return false;
  }

  setSubmitLoading('btnVerifySubmit', true, 'Verify & Continue');
  const { data, error } = await window.CloudBookSupabase.verifyEmailOtp({
    email: pendingVerifyEmail,
    token
  });
  setSubmitLoading('btnVerifySubmit', false, 'Verify & Continue');

  if (error) {
    showAuthFeedback(error.message || 'Invalid or expired verification code.');
    return false;
  }

  if (data?.session) {
    goToMainPage();
  } else {
    switchView('login', { keepBanner: true });
    showAuthFeedback('Email verified! Please log in with your password.', 'success');
  }
  return false;
}

function handleForgotPassword() {
  switchView('forgot');
}

async function handleResetPasswordSubmit(e) {
  if (e) e.preventDefault();
  showAuthFeedback('');
  const email = document.getElementById('resetEmail')?.value.trim() || '';
  if (!email) {
    showAuthFeedback('Please enter your account email address.');
    return false;
  }
  setSubmitLoading('btnResetSubmit', true, 'Send Reset Link');
  const { error } = await window.CloudBookSupabase.resetPassword(email);
  setSubmitLoading('btnResetSubmit', false, 'Send Reset Link');

  if (error) {
    showAuthFeedback(error.message || 'Could not send reset email.');
    return false;
  }
  showAuthFeedback(`Password reset link sent to ${email}. Check your inbox.`, 'success');
  return false;
}

async function handleUpdatePasswordSubmit(e) {
  if (e) e.preventDefault();
  showAuthFeedback('');
  const pw = document.getElementById('updateNewPassword')?.value || '';
  const confirmPw = document.getElementById('updateConfirmPassword')?.value || '';

  if (pw.length < 6) {
    showAuthFeedback('New password must be at least 6 characters.');
    return false;
  }
  if (pw !== confirmPw) {
    showAuthFeedback('Passwords do not match.');
    return false;
  }

  setSubmitLoading('btnUpdatePwSubmit', true, 'Update Password');
  const { error } = await window.CloudBookSupabase.updatePassword(pw);
  setSubmitLoading('btnUpdatePwSubmit', false, 'Update Password');

  if (error) {
    showAuthFeedback(error.message || 'Could not update password.');
    return false;
  }
  isRecoveryFlow = false;
  goToMainPage();
  return false;
}

async function handleGoogleAuth() {
  showAuthFeedback('');
  const { error } = await window.CloudBookSupabase.signInWithGoogle();
  if (error) {
    showAuthFeedback(
      error.message || 'Google sign-in is not configured in Supabase Auth Providers yet.'
    );
  }
}

async function handleAuthSubmit(e) {
  const formId = e?.target?.id;
  if (formId === 'formSignUp') return handleSignUpSubmit(e);
  if (formId === 'formLogIn') return handleLogInSubmit(e);
  if (formId === 'formVerify') return handleVerifySubmit(e);
  if (formId === 'formResetPassword') return handleResetPasswordSubmit(e);
  if (formId === 'formUpdatePassword') return handleUpdatePasswordSubmit(e);
  return false;
}

function resolveInitialView() {
  const hash = window.location.hash || '';
  const params = new URLSearchParams(window.location.search);
  const mode = (params.get('mode') || '').toLowerCase();
  if (hash.includes('type=recovery')) {
    isRecoveryFlow = true;
    return 'updatePassword';
  }
  if (mode === 'signup' || hash === '#signup') return 'signup';
  if (mode === 'login' || hash === '#login') return 'login';
  const attr = (document.body?.dataset?.defaultView || 'login').toLowerCase();
  return attr === 'signup' ? 'signup' : 'login';
}

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const initialView = resolveInitialView();
  switchView(initialView);

  const prefillEmail = params.get('email');
  const loginInput = document.getElementById('loginEmail');
  if (prefillEmail && loginInput && !loginInput.value) {
    loginInput.value = prefillEmail;
  }

  const usernameInput = document.getElementById('signupUsername');
  const usernameStatus = document.getElementById('signupUsernameStatus');
  let usernameTimer = null;
  if (usernameInput && usernameStatus) {
    usernameInput.addEventListener('input', () => {
      clearTimeout(usernameTimer);
      const val = usernameInput.value.trim().toLowerCase();
      if (!val) {
        usernameStatus.classList.add('hidden');
        usernameStatus.textContent = '';
        return;
      }
      if (!window.CloudBookSupabase?.isValidUsername?.(val)) {
        usernameStatus.className = 'text-[11px] px-1 text-red-600';
        usernameStatus.textContent = 'Use 3-32 characters: a-z, 0-9, ., _, -';
        return;
      }
      usernameStatus.className = 'text-[11px] px-1 text-gray-500';
      usernameStatus.textContent = 'Checking username availability...';
      usernameTimer = setTimeout(async () => {
        const res = await window.CloudBookSupabase?.checkUsernameAvailable?.(val);
        if (usernameInput.value.trim().toLowerCase() !== val) return;
        if (res?.available) {
          usernameStatus.className = 'text-[11px] px-1 text-emerald-600 font-medium';
          usernameStatus.textContent = `@${val} is available`;
        } else {
          usernameStatus.className = 'text-[11px] px-1 text-red-600 font-medium';
          usernameStatus.textContent = res?.reason || `@${val} is already taken`;
        }
      }, 320);
    });
  }

  const client = window.CloudBookSupabase?.getClient?.();
  if (client) {
    client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        isRecoveryFlow = true;
        switchView('updatePassword');
      }
    });
  }

  const isAddAccount = params.get('add_account') === '1';
  if (!isRecoveryFlow && !isAddAccount && window.CloudBookSupabase) {
    const { user } = await window.CloudBookSupabase.getUser();
    if (user) {
      goToMainPage();
      return;
    }
  }

  const otpBoxes = document.querySelectorAll('#otpContainer .otp-box');
  otpBoxes.forEach((box, idx) => {
    box.addEventListener('input', () => {
      box.value = box.value.replace(/\D/g, '').slice(0, 1);
      if (box.value.length >= 1 && idx < otpBoxes.length - 1) {
        otpBoxes[idx + 1].focus();
      }
    });

    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && idx > 0) {
        otpBoxes[idx - 1].focus();
      }
    });

    box.addEventListener('paste', (e) => {
      const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
      if (pasted.length === 6) {
        e.preventDefault();
        otpBoxes.forEach((b, i) => {
          b.value = pasted[i] || '';
        });
        otpBoxes[5].focus();
      }
    });
  });
});
