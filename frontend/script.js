// script.js (frontend)
(function () {
  // small helper: show / hide tabs
  function showTab(tab) {
    document.querySelectorAll(".tab-content").forEach(div => div.classList.add("hidden"));
    const el = document.getElementById(tab);
    if (el) el.classList.remove("hidden");
    // update buttons active classes
    document.querySelectorAll(".tab-btn").forEach(b => {
      b.classList.remove("active", "bg-green-600", "text-white");
      if (b.dataset.tab === tab) {
        b.classList.add("active", "bg-green-600", "text-white");
      } else {
        b.classList.add("bg-gray-700", "text-gray-200");
      }
    });
  }

  // Bind tab buttons
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      showTab(btn.dataset.tab);
    });
  });

  // Monaco Editor init (if you use Monaco)
  if (typeof require !== "undefined") {
    require.config({ paths: { vs: "https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs" }});
    require(["vs/editor/editor.main"], function () {
      window.editor = monaco.editor.create(document.getElementById("editor"), {
        value: `// Write your code here\nconsole.log("Hello, CodePlay!");`,
        language: "javascript",
        theme: "vs-dark",
        automaticLayout: true,
        fontSize: 14,
        minimap: { enabled: false }
      });
    });
  }

  // Utility to get editor content (works with Monaco or fallback)
  function getEditorValue() {
    if (window.editor && typeof window.editor.getValue === "function") {
      return window.editor.getValue();
    }
    // fallback: plain div textContent
    const el = document.getElementById("editor");
    return el ? el.textContent || el.innerText || "" : "";
  }

  const runBtn = document.getElementById("runBtn");
  const resetBtn = document.getElementById("resetBtn");
  const outputBox = document.getElementById("output");
  const errorBox = document.getElementById("errors");

  async function runOnce() {
    const code = getEditorValue();
    const language = document.getElementById("lang")?.innerText || "javascript";
    const input = document.getElementById("inputArea")?.value || "";

    // disable button to avoid repeated clicks
    runBtn.disabled = true;
    runBtn.classList.add("opacity-60", "cursor-not-allowed");
    outputBox.innerText = "Running...";
    errorBox.innerText = "";

    try {
      const resp = await fetch("http://localhost:3000/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, code, input })
      });

      const result = await resp.json();

      if (result.error) {
        outputBox.innerText = "";
        errorBox.innerText = "❌ " + result.error;
        showTab("errors");
      } else {
        outputBox.innerText = result.stdout || "";
        errorBox.innerText = result.stderr || "";
        if (result.stderr && String(result.stderr).trim() !== "") {
          showTab("errors");
        } else {
          showTab("output");
        }
      }
    } catch (err) {
      outputBox.innerText = "";
      errorBox.innerText = "❌ Could not connect to backend: " + (err.message || err);
      showTab("errors");
    } finally {
      runBtn.disabled = false;
      runBtn.classList.remove("opacity-60", "cursor-not-allowed");
    }
  }

  // Bind Run & Reset
  runBtn.addEventListener("click", runOnce);

  resetBtn.addEventListener("click", () => {
    if (window.editor && typeof window.editor.setValue === "function") {
      window.editor.setValue(`// Write your code here\nconsole.log("Hello, CodePlay!");`);
    } else {
      const el = document.getElementById("editor");
      if (el) el.textContent = `// Write your code here\nconsole.log("Hello, CodePlay!");`;
    }
    document.getElementById("inputArea").value = "";
    outputBox.innerText = "";
    errorBox.innerText = "";
    showTab("output");
  });

  // keyboard shortcut (Ctrl+R) to run
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "r") {
      e.preventDefault();
      if (!runBtn.disabled) runOnce();
    }
  });

  // show default tab
  showTab("output");
})();
// ---------------- Font settings ----------------
const fontSizeSelect = document.getElementById("fontSizeSelect");
const fontFamilySelect = document.getElementById("fontFamilySelect");
const autoSaveToggle = document.getElementById("autoSaveToggle");

// Font size change handler
if (fontSizeSelect) {
  fontSizeSelect.addEventListener("change", e => {
    document.body.style.fontSize = e.target.value;
  });
}

// Font family change handler
if (fontFamilySelect) {
  fontFamilySelect.addEventListener("change", e => {
    document.body.style.fontFamily = e.target.value;
  });
}

// Auto-save toggle handler
if (autoSaveToggle) {
  autoSaveToggle.addEventListener("change", e => {
    console.log("Auto save is " + (e.target.checked ? "ON" : "OFF"));
  });
}
// ---------------- Theme switch ----------------
function switchMonacoTheme(theme) {
  let monacoTheme = "vs-dark"; // default dark theme
  
  if (theme === "light") monacoTheme = "vs";
  if (theme === "high-contrast") monacoTheme = "hc-black";
  
  if (window.editor) {
    monaco.editor.setTheme(monacoTheme);
  }
}

// Add event listeners to theme buttons
document.querySelectorAll(".theme-btn")?.forEach(button => {
  button.addEventListener("click", () => {
    switchMonacoTheme(button.getAttribute("data-theme"));
  });
});
const signInBtn = document.getElementById("signInBtn");
const authModal = document.getElementById("authModal");
const signInForm = document.getElementById("signInForm");
const signUpForm = document.getElementById("signUpForm");
const closeModal = document.getElementById("closeModal");

// ✅ Open modal (default: Sign In)
signInBtn.addEventListener("click", () => {
  authModal.classList.remove("hidden");
  signInForm.classList.remove("hidden");
  signUpForm.classList.add("hidden");
});

// ✅ Close modal
closeModal.addEventListener("click", () => {
  authModal.classList.add("hidden");
});

// ✅ Switch to Sign Up
document.getElementById("goToSignUp").addEventListener("click", (e) => {
  e.preventDefault();
  signInForm.classList.add("hidden");
  signUpForm.classList.remove("hidden");
});

// ✅ Switch to Sign In
document.getElementById("goToSignIn").addEventListener("click", (e) => {
  e.preventDefault();
  signUpForm.classList.add("hidden");
  signInForm.classList.remove("hidden");
});

// ✅ Handle Sign Up
document.querySelector("#signUpForm button").addEventListener("click", async (e) => {
  e.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value.trim();

  if (!name || !email || !password) {
    alert("Please fill all fields");
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();

    if (data.success) {
  // ✅ Clear input fields
  document.getElementById("signupName").value = "";
  document.getElementById("signupEmail").value = "";
  document.getElementById("signupPassword").value = "";

  // ✅ Switch to Sign In form automatically
  signUpForm.classList.add("hidden");
  signInForm.classList.remove("hidden");

  // ✅ Keep the modal open, so user can log in right away
  //alert("Account created successfully! Please sign in to continue.");
}
else {
      alert(data.message || "Signup failed. Try again.");
    }
  } catch (err) {
    console.error("Signup error:", err);
    alert("Server error. Try again later.");
  }
});

// Handle Sign In
document.querySelector("#signInForm button").addEventListener("click", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;

  const res = await fetch("http://localhost:3000/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

const data = await res.json();
if (data.success) {
 // alert("✅ " + data.message);

  // Use the actual user from API
  const user = data.user; // <-- make sure this exists in response
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(user));

  // Hide modal & Sign In button
  document.getElementById("authModal").classList.add("hidden");
  document.getElementById("signInBtn").style.display = "none";

  // Show profile icon
  handleLoginSuccess(user, data.token);
} else {
  alert("❌ " + data.message);
}

}); // <-- make sure this closing parenthesis is present


// Example after successful logi
function handleLoginSuccess(user, token) {
  document.getElementById("signInBtn").classList.add("hidden");

  const profileIcon = document.getElementById("profileIcon");
  profileIcon.classList.remove("hidden");
  profileIcon.textContent = user.name.charAt(0).toUpperCase();
}



//auto  show  profile
window.addEventListener("DOMContentLoaded", () => {
  const user = JSON.parse(localStorage.getItem("user"));
  if (user) {
    document.getElementById("signInBtn").classList.add("hidden");
    const profileIcon = document.getElementById("profileIcon");
    profileIcon.classList.remove("hidden");
    profileIcon.textContent = user.name.charAt(0).toUpperCase();
  }
});


//localStorage.clear();

// Toggle dropdown when profile icon is clicked
const profileIcon = document.getElementById("profileIcon");
const profileDropdown = document.getElementById("profileDropdown");

profileIcon.addEventListener("click", () => {
  profileDropdown.classList.toggle("hidden");
});

// Close dropdown if clicked outside
document.addEventListener("click", (e) => {
  if (!document.getElementById("profileContainer").contains(e.target)) {
    profileDropdown.classList.add("hidden");
  }
});

// Logout functionality
// Logout functionality
document.getElementById("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");

  // Hide profile and dropdown
  profileIcon.classList.add("hidden");
  profileDropdown.classList.add("hidden");

  // Show Sign In button again
  const signInBtn = document.getElementById("signInBtn");
  signInBtn.classList.remove("hidden");
  signInBtn.style.display = "block"; // <-- ensures it reappears even if previously set to none

  // Optional: show a quick confirmation
  // alert("You have been logged out!");
});
