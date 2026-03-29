"use strict";

/* ═══════════════════════════════════════════
   API CONFIGURATION
   ═══════════════════════════════════════════ */
const API_BASE = "";

const LENDER_OFFERS = [
  {
    name: "SoFi",
    bg: "#00A8E0",
    apr: "8.99%",
    save: "$892/yr",
    badge: "Best Rate",
  },
  {
    name: "Upstart",
    bg: "#6C47FF",
    apr: "9.40%",
    save: "$780/yr",
    badge: "",
  },
  {
    name: "Best Egg",
    bg: "#F5A623",
    apr: "10.49%",
    save: "$641/yr",
    badge: "Fast Funding",
  },
  {
    name: "LendingClub",
    bg: "#4285F4",
    apr: "11.20%",
    save: "$510/yr",
    badge: "",
  },
];

let currentEmail = "",
  currentProfile = null;

/* ── Panel helpers ── */
const panels = [
  "panelEmail",
  "panelChecking",
  "panelFound",
  "panelNew",
  "panelSending",
  "panelWelcome",
];
function showPanel(id) {
  panels.forEach((p) => {
    const el = document.getElementById(p);
    if (el) el.classList.toggle("active", p === id);
  });
}

/* ── Validation ── */
function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/* ══════════════════════════════════════════
   STEP 1 → Check email
   ══════════════════════════════════════════ */
function checkEmail() {
  const input = document.getElementById("sfEmailInput");
  const err = document.getElementById("sfEmailErr");
  const btn = document.getElementById("sfEmailBtn");
  const email = input.value.trim().toLowerCase();

  if (!isEmail(email)) {
    input.classList.add("err");
    err.style.display = "block";
    input.focus();
    return;
  }
  input.classList.remove("err");
  err.style.display = "none";
  currentEmail = email;
  btn.disabled = true;

  document.getElementById("s2EmailDisplay").textContent = email;
  showPanel("panelChecking");

  const steps = ["chk1", "chk2", "chk3"];
  let si = 0;
  const iv = setInterval(() => {
    if (si > 0)
      document.getElementById(steps[si - 1]).classList.add("done");
    if (si < steps.length) {
      document.getElementById(steps[si]).classList.add("active");
      si++;
    }
  }, 500);

  fetch(API_BASE + "/api/check-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email }),
  })
    .then((res) => {
      if (!res.ok) {
        return res.text().then((t) => {
          throw new Error("Server error " + res.status + ": " + t);
        });
      }
      return res.json();
    })
    .then((data) => {
      clearInterval(iv);
      steps.forEach((s) => {
        document.getElementById(s).classList.add("done");
        document.getElementById(s).classList.remove("active");
      });
      setTimeout(() => {
        if (data.exists) {
          const u = data.user;
          const profile = {
            firstName: u.first_name,
            lastName: u.last_name || "",
            zip: u.zip_code,
            phone: u.phone || "Not provided",
            credit: u.credit_score || "—",
            loanAmt: u.loan_amount || "—",
            state: "—",
          };
          currentProfile = profile;
          showFoundPanel(profile, email);
        } else {
          showNewPanel(email);
        }
      }, 300);
    })
    .catch((fetchErr) => {
      clearInterval(iv);
      console.error("[checkEmail] error:", fetchErr);
      steps.forEach((s) => {
        const el = document.getElementById(s);
        el.classList.remove("done", "active");
      });
      setTimeout(() => {
        btn.disabled = false;
        showPanel("panelEmail");
        err.textContent = "Unable to reach server. Please try again.";
        err.style.display = "block";
      }, 300);
    });
}

/* ══════════════════════════════════════════
   STEP 2A → Email FOUND: show welcome back
   ══════════════════════════════════════════ */
function showFoundPanel(p, email) {
  const fi = p.firstName ? p.firstName[0] : "";
  const li = p.lastName ? p.lastName[0] : "";
  const initials = (fi + li).toUpperCase() || "?";
  document.getElementById("s3Avatar").textContent = initials;
  document.getElementById("s3Name").textContent =
    `Welcome back, ${p.firstName}!`;
  document.getElementById("s3EmailTag").textContent = email;

  document.getElementById("s3ProfileGrid").innerHTML = `
    <div class="s3-pitem"><div class="s3-pkey">Name</div><div class="s3-pval">${p.firstName} ${p.lastName}</div></div>
    <div class="s3-pitem"><div class="s3-pkey">ZIP</div><div class="s3-pval">${p.zip} · ${p.state}</div></div>
    <div class="s3-pitem"><div class="s3-pkey">Credit</div><div class="s3-pval">${p.credit}</div></div>
    <div class="s3-pitem"><div class="s3-pkey">Loan Need</div><div class="s3-pval">${p.loanAmt}</div></div>
  `;
  showPanel("panelFound");
}

/* ══════════════════════════════════════════
   STEP 2B → Email NOT FOUND: show new form
   ══════════════════════════════════════════ */
function showNewPanel(email) {
  document.getElementById("s4EmailShow").textContent = email;
  showPanel("panelNew");
}

/* ══════════════════════════════════════════
   NEW USER: Validate + build profile
   ══════════════════════════════════════════ */
function submitNewUser() {
  const fn = document.getElementById("s4First").value.trim();
  const ln = document.getElementById("s4Last").value.trim();
  const zip = document.getElementById("s4Zip").value.trim();
  const cr = document.getElementById("s4Credit").value;
  const la = document.getElementById("s4Loan").value;
  const con = document.getElementById("s4Consent").checked;
  const err = document.getElementById("s4Err");

  ["s4First", "s4Last", "s4Zip", "s4Credit", "s4Loan"].forEach((id) => {
    document
      .getElementById(id)
      .classList.toggle("err", !document.getElementById(id).value.trim());
  });

  if (!fn || !ln || zip.length < 5 || !cr || !la || !con) {
    err.textContent = !con
      ? "Please check the consent box to continue."
      : "Please fill in all required fields (First name, Last name, ZIP, Credit score, Loan amount).";
    err.style.display = "block";
    return;
  }
  err.style.display = "none";

  const phone = document.getElementById("s4Phone").value.trim() || null;

  fetch(API_BASE + "/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: currentEmail,
      first_name: fn,
      last_name: ln || null,
      phone: phone,
      zip_code: zip,
      credit_score: cr,
      loan_amount: la,
    }),
  })
    .then((res) => {
      if (res.status === 409) {
        err.textContent = "This email is already registered.";
        err.style.display = "block";
        throw new Error("duplicate");
      }
      return res.json();
    })
    .then((data) => {
      const u = data.user;
      currentProfile = {
        firstName: u.first_name,
        lastName: u.last_name || "",
        zip: u.zip_code,
        phone: u.phone || "Not provided",
        credit: u.credit_score || "—",
        loanAmt: u.loan_amount || "—",
        state: "—",
      };
      sendToLender();
    })
    .catch((e) => {
      if (e.message !== "duplicate")
        console.error("Registration error:", e);
    });
}

/* ══════════════════════════════════════════
   SEND TO LENDER (both paths)
   ══════════════════════════════════════════ */
function sendToLender() {
  showPanel("panelSending");
  const msgs = [
    ["Sending your profile to lenders…", "Matching with 300+ lenders"],
    ["Calculating your best APR…", "Running rate comparison engine"],
    ["Fetching personalized offers…", "Almost there!"],
  ];
  let mi = 0;
  const iv = setInterval(() => {
    mi++;
    if (mi < msgs.length) {
      document.getElementById("s5Title").textContent = msgs[mi][0];
      document.getElementById("s5Sub").textContent = msgs[mi][1];
    }
  }, 700);

  setTimeout(() => {
    clearInterval(iv);
    showWelcomeScreen();
  }, 2200);
}

/* ══════════════════════════════════════════
   WELCOME BACK SCREEN + OFFERS
   ══════════════════════════════════════════ */
function showWelcomeScreen() {
  const name = currentProfile ? currentProfile.firstName : "there";
  const ref =
    "ERS-" + Math.random().toString(36).substr(2, 8).toUpperCase();
  const time = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  document.getElementById("wbHi").innerHTML = `Hey, <em>${name}!</em> 👋`;
  document.getElementById("wbMsg").textContent =
    `We found 12 matched offers. Data sent at ${time}.`;
  document.getElementById("wbRef").textContent =
    `Lead ref: ${ref} · Soft pull only · Sent to 12 lenders`;

  document.getElementById("wbOffers").innerHTML = LENDER_OFFERS.map(
    (o, i) => `
    <div class="offer-row${i === 0 ? " best" : ""}" onclick="alert('In production: redirect to ${o.name} with pre-filled lead data attached (ref: ${ref})')">
      <div class="or-left">
        <div class="or-logo" style="background:${o.bg}">${o.name.slice(0, 2).toUpperCase()}</div>
        <div>
          <div class="or-name">${o.name}</div>
          ${o.badge ? `<div class="or-badge">${o.badge}</div>` : ""}
        </div>
      </div>
      <div class="or-right">
        <div class="or-apr${i === 0 ? " best" : ""}">${o.apr} APR</div>
        <div class="or-save">Save ${o.save}</div>
      </div>
    </div>`,
  ).join("");

  showPanel("panelWelcome");
}

/* ══════════════════════════════════════════
   RESET FORM
   ══════════════════════════════════════════ */
function resetForm() {
  currentEmail = "";
  currentProfile = null;
  document.getElementById("sfEmailInput").value = "";
  document.getElementById("sfEmailBtn").disabled = false;
  document.getElementById("sfEmailErr").style.display = "none";
  document.getElementById("sfEmailInput").classList.remove("err");
  ["chk1", "chk2", "chk3"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove("done", "active");
    }
  });
  showPanel("panelEmail");
}

/* ═══════════════════════════
   LOAN TABLE
   ═══════════════════════════ */
const loans = [
  {
    nm: "SoFi",
    bg: "#00A8E0",
    apr: "8.99–25.81%",
    rng: "$5K–$100K",
    cr: "680",
    spd: "Same day",
    sv: "$892",
    badge: "pill-g",
    bl: "Best Rate",
  },
  {
    nm: "Upstart",
    bg: "#6C47FF",
    apr: "7.80–35.99%",
    rng: "$1K–$50K",
    cr: "600",
    spd: "1 biz day",
    sv: "$641",
    badge: "pill-a",
    bl: "Fair Credit OK",
  },
  {
    nm: "Best Egg",
    bg: "#F5A623",
    apr: "8.99–35.99%",
    rng: "$2K–$50K",
    cr: "580",
    spd: "1–3 days",
    sv: "$488",
    badge: "pill-b",
    bl: "Fast Funding",
  },
  {
    nm: "LendingClub",
    bg: "#4285F4",
    apr: "9.57–35.99%",
    rng: "$1K–$40K",
    cr: "600",
    spd: "2–4 days",
    sv: "$512",
    badge: "",
    bl: "",
  },
  {
    nm: "Prosper",
    bg: "#E5534B",
    apr: "8.99–35.99%",
    rng: "$2K–$50K",
    cr: "560",
    spd: "1–3 days",
    sv: "$403",
    badge: "pill-a",
    bl: "Low Min Score",
  },
];
const tb = document.getElementById("loanTbody");
loans.forEach((l, i) => {
  tb.innerHTML += `<tr${i === 0 ? ' class="hl"' : ""}>
    <td><div class="td-l"><div class="td-logo" style="background:${l.bg}">${l.nm.slice(0, 2).toUpperCase()}</div><div><div class="td-nm">${l.nm}</div>${l.badge ? `<div class="td-sb"><span class="pill ${l.badge}">${l.bl}</span></div>` : ""}</div></div></td>
    <td><span class="td-apr${i === 0 ? " g" : ""}">${l.apr}</span></td>
    <td style="font-family:var(--font-m);font-size:13px;color:var(--ink2)">${l.rng}</td>
    <td style="font-family:var(--font-m);font-size:13px;color:var(--ink2)">${l.cr}+</td>
    <td style="font-size:13px;color:var(--ink2)">${l.spd}</td>
    <td><span class="td-sv">+$${l.sv}/yr</span></td>
    <td class="td-cta"><button>Apply →</button></td>
  </tr>`;
});

/* ═══════════════════════════
   TICKER
   ═══════════════════════════ */
const tickData = [
  { l: "Personal Loan avg", v: "11.14% APR", d: "dn" },
  { l: "30yr Mortgage", v: "6.82% APR", d: "up" },
  { l: "Auto Insurance avg", v: "$112/mo", d: "n" },
  { l: "Payday (14-day)", v: "391% APR", d: "n" },
  { l: "Home Insurance", v: "$1,428/yr", d: "dn" },
  { l: "HELOC", v: "8.90% APR", d: "up" },
  { l: "Credit Card avg", v: "24.6% APR", d: "up" },
  { l: "SoFi Personal", v: "8.99% APR", d: "dn" },
];
const tt = document.getElementById("tTrack");
const mk = () =>
  tickData
    .map(
      (t) =>
        `<div class="t-item"><strong>${t.l}</strong> <span class="${t.d === "dn" ? "t-up" : t.d === "up" ? "t-dn" : ""}">${t.v}</span></div>`,
    )
    .join("");
tt.innerHTML = mk() + mk();

/* ═══════════════════════════
   CHIPS
   ═══════════════════════════ */
document.querySelectorAll(".chip").forEach((c) => {
  c.addEventListener("click", function () {
    document
      .querySelectorAll(".chip")
      .forEach((x) => x.classList.remove("on"));
    this.classList.add("on");
  });
});

/* ═══════════════════════════
   SCROLL REVEAL
   ═══════════════════════════ */
const obs = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.style.opacity = "1";
        e.target.style.transform = "none";
      }
    });
  },
  { threshold: 0.08 },
);
document.querySelectorAll(".pc,.tc,.how-step").forEach((el) => {
  el.style.opacity = "0";
  el.style.transform = "translateY(18px)";
  el.style.transition =
    "opacity .55s var(--ease),transform .55s var(--ease)";
  obs.observe(el);
});
