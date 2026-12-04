const CLICKSAUDE_CONFIG = {
  adminPassword: "admin123",
  storageKey: "clicksaude_triage_v2",
  cloudConfigKey: "clicksaude_supabase_cfg",
  doctorName: "Dr. Henrique Alencar",
  clinicName: "ClickSaúde"
};

let currentFilter = "all";

// Animação de Abertura + ScrollTrigger
window.addEventListener("DOMContentLoaded", () => {
  const loader = document.getElementById("intro-loader");
  const bar = document.getElementById("loader-bar");

  if (bar) {
    setTimeout(() => {
      bar.style.width = "100%";
    }, 80);
  }

  setTimeout(() => {
    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => loader.remove(), 450);
    }

    if (window.gsap) {
      gsap.from(".hero-animate", {
        y: 22,
        opacity: 0,
        duration: 0.75,
        stagger: 0.15,
        ease: "power3.out"
      });

      if (window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        gsap.utils.toArray(".reveal-up").forEach((el) => {
          gsap.from(el, {
            scrollTrigger: {
              trigger: el,
              start: "top 88%"
            },
            y: 24,
            opacity: 0,
            duration: 0.65,
            ease: "power2.out"
          });
        });
      }
    }
  }, 850);

  if (window.location.hash === "#admin") {
    openAdminGate();
  }
});

// Máscaras automáticas para celular e CPF
const phoneInput = document.getElementById("patient-whatsapp");
if (phoneInput) {
  phoneInput.addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 11);
    if (v.length > 6) {
      v = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
    } else if (v.length > 2) {
      v = `(${v.slice(0, 2)}) ${v.slice(2)}`;
    } else if (v.length > 0) {
      v = `(${v}`;
    }
    e.target.value = v;
  });
}

const cpfInput = document.getElementById("patient-cpf");
if (cpfInput) {
  cpfInput.addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 11);
    if (v.length > 9) {
      v = `${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6, 9)}-${v.slice(9)}`;
    } else if (v.length > 6) {
      v = `${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6)}`;
    } else if (v.length > 3) {
      v = `${v.slice(0, 3)}.${v.slice(3)}`;
    }
    e.target.value = v;
  });
}

function getSubmissions() {
  try {
    return JSON.parse(localStorage.getItem(CLICKSAUDE_CONFIG.storageKey)) || [];
  } catch {
    return [];
  }
}

function saveSubmissions(list) {
  localStorage.setItem(CLICKSAUDE_CONFIG.storageKey, JSON.stringify(list));
}

function getCloudConfig() {
  try {
    return JSON.parse(localStorage.getItem(CLICKSAUDE_CONFIG.cloudConfigKey)) || null;
  } catch {
    return null;
  }
}

function toggleCloudModal() {
  const box = document.getElementById("cloud-config-box");
  box.classList.toggle("hidden");
  const cfg = getCloudConfig();
  if (cfg) {
    document.getElementById("sb-url").value = cfg.url || "";
    document.getElementById("sb-key").value = cfg.key || "";
  }
}

function saveCloudConfig() {
  const url = document.getElementById("sb-url").value.trim().replace(/\/$/, "");
  const key = document.getElementById("sb-key").value.trim();
  if (!url || !key) {
    alert("Preencha URL e Anon Key do Supabase.");
    return;
  }
  localStorage.setItem(CLICKSAUDE_CONFIG.cloudConfigKey, JSON.stringify({ url, key }));
  alert("Conexão Supabase salva com sucesso!");
  toggleCloudModal();
  renderAdminDashboard();
}

async function pushToCloud(record) {
  const cfg = getCloudConfig();
  if (!cfg || !cfg.url || !cfg.key) return;
  try {
    await fetch(`${cfg.url}/rest/v1/triagens`, {
      method: "POST",
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal"
      },
      body: JSON.stringify(record)
    });
  } catch (err) {
    console.warn("Falha ao sincronizar com Supabase:", err);
  }
}

function formatWhatsAppNumber(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") ? digits : "55" + digits;
}

// Envio do Formulário
const triageForm = document.getElementById("triage-form");
const triageSuccess = document.getElementById("triage-success");

triageForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const protocolId = "CS-" + Date.now().toString().slice(-6);
  const newSubmission = {
    id: protocolId,
    createdAt: new Date().toLocaleString("pt-BR"),
    name: document.getElementById("patient-name").value.trim(),
    whatsapp: document.getElementById("patient-whatsapp").value.trim(),
    cpf: document.getElementById("patient-cpf").value.trim() || "Não informado",
    age: document.getElementById("patient-age").value.trim(),
    need: document.getElementById("patient-need").value,
    duration: document.getElementById("symptom-duration").value,
    daysNeeded: document.getElementById("days-needed").value,
    symptoms: document.getElementById("patient-symptoms").value.trim(),
    status: "pending"
  };

  const list = getSubmissions();
  list.unshift(newSubmission);
  saveSubmissions(list);
  await pushToCloud(newSubmission);

  document.getElementById("success-protocol").textContent = protocolId;
  triageForm.classList.add("hidden");
  triageSuccess.classList.remove("hidden");
});

function resetTriageForm() {
  triageForm.reset();
  triageSuccess.classList.add("hidden");
  triageForm.classList.remove("hidden");
}

// Admin Login & Dashboard
function openAdminGate() {
  document.getElementById("admin-login-error").classList.add("hidden");
  document.getElementById("admin-password").value = "";
  document.getElementById("admin-login-modal").classList.remove("hidden");
}

function closeAdminGate() {
  document.getElementById("admin-login-modal").classList.add("hidden");
}

document.getElementById("admin-login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (document.getElementById("admin-password").value === CLICKSAUDE_CONFIG.adminPassword) {
    closeAdminGate();
    openAdminDashboard();
  } else {
    document.getElementById("admin-login-error").classList.remove("hidden");
  }
});

function openAdminDashboard() {
  document.getElementById("admin-dashboard").classList.remove("hidden");
  renderAdminDashboard();
}

function closeAdminDashboard() {
  document.getElementById("admin-dashboard").classList.add("hidden");
}

function setAdminFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.className = btn.dataset.filter === filter
      ? "filter-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white"
      : "filter-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600";
  });
  renderAdminDashboard();
}

function updateLeadStatus(id, newStatus) {
  const list = getSubmissions().map((item) => {
    if (item.id === id) item.status = newStatus;
    return item;
  });
  saveSubmissions(list);
  renderAdminDashboard();
}

function deleteLead(id) {
  saveSubmissions(getSubmissions().filter((item) => item.id !== id));
  renderAdminDashboard();
}

function clearAllLeads() {
  if (confirm("Deseja limpar todo o histórico de triagens?")) {
    saveSubmissions([]);
    renderAdminDashboard();
  }
}

function openWhatsAppX1(id) {
  const item = getSubmissions().find((s) => s.id === id);
  if (!item) return;

  const phone = formatWhatsAppNumber(item.whatsapp);
  const statusMsg = item.status === "approved"
    ? `sua pré-avaliação foi *APROVADA* para teleconsulta com o *${CLICKSAUDE_CONFIG.doctorName}*`
    : `recebemos sua pré-avaliação`;

  const text = `Olá, *${item.name}*! Aqui é da equipe *${CLICKSAUDE_CONFIG.clinicName}*.

Analisamos sua ficha (Protocolo *${item.id}* — ${item.need}, período estimado: ${item.daysNeeded}) e ${statusMsg}.

Podemos iniciar seu atendimento agora?`;
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}

function renderAdminDashboard() {
  const list = getSubmissions();

  document.getElementById("stat-total").textContent = list.length;
  document.getElementById("stat-pending").textContent = list.filter((i) => i.status === "pending").length;
  document.getElementById("stat-approved").textContent = list.filter((i) => i.status === "approved").length;
  document.getElementById("stat-rejected").textContent = list.filter((i) => i.status === "rejected").length;

  const filtered = currentFilter === "all" ? list : list.filter((i) => i.status === currentFilter);
  const container = document.getElementById("admin-leads-list");

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
        <span class="material-symbols-outlined text-4xl text-slate-300">inbox</span>
        <p class="font-display font-bold text-slate-700">Nenhuma solicitação encontrada</p>
        <p class="text-xs text-slate-500">As fichas enviadas no formulário aparecem aqui na hora.</p>
      </div>
    `;
    return;
  }

  const badges = {
    pending: `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">Pendente</span>`,
    approved: `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Aprovado</span>`,
    rejected: `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">Recusado</span>`
  };

  container.innerHTML = filtered.map((item) => `
    <article class="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between gap-4">
      <div class="space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="font-mono text-[11px] font-bold text-slate-400">${item.id} • ${item.createdAt}</span>
            <h4 class="font-display font-extrabold text-lg text-slate-900">${item.name}</h4>
            <p class="text-xs font-bold text-brand-green">${item.whatsapp} • ${item.age} anos • CPF: ${item.cpf}</p>
          </div>
          ${badges[item.status] || badges.pending}
        </div>

        <div class="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
          <div>
            <span class="text-slate-400 block text-[11px]">Solicitação</span>
            <strong class="text-slate-800">${item.need}</strong>
          </div>
          <div>
            <span class="text-slate-400 block text-[11px]">Sintomas / Repouso</span>
            <strong class="text-slate-800">${item.duration} • ${item.daysNeeded}</strong>
          </div>
        </div>

        <p class="text-xs sm:text-sm text-slate-700 bg-brand-bg p-3 rounded-xl border border-slate-200/60 leading-relaxed">${item.symptoms}</p>
      </div>

      <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="updateLeadStatus('${item.id}', 'approved')" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
            <span class="material-symbols-outlined text-sm">check</span>
            <span>Aprovar</span>
          </button>
          <button type="button" onclick="updateLeadStatus('${item.id}', 'rejected')" class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold">
            <span class="material-symbols-outlined text-sm">close</span>
            <span>Recusar</span>
          </button>
        </div>

        <div class="flex items-center gap-1.5">
          <button type="button" onclick="openWhatsAppX1('${item.id}')" class="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#10A879] hover:bg-[#087F5B] text-white text-xs font-bold shadow-sm">
            <span class="material-symbols-outlined text-sm">chat</span>
            <span>Chamar x1</span>
          </button>
          <button type="button" onclick="deleteLead('${item.id}')" class="p-2 rounded-xl text-slate-400 hover:text-rose-600">
            <span class="material-symbols-outlined text-base">delete</span>
          </button>
        </div>
      </div>
    </article>
  `).join("");
}

function seedDemoLeads() {
  const list = getSubmissions();
  list.unshift({
    id: "CS-" + Math.floor(100000 + Math.random() * 900000),
    createdAt: new Date().toLocaleString("pt-BR"),
    name: "Rafael Oliveira (Teste)",
    whatsapp: "(11) 98888-7766",
    cpf: "321.654.987-00",
    age: "31",
    need: "Consulta + Atestado Médico",
    duration: "Hoje (menos de 24h)",
    daysNeeded: "1 dia (Hoje)",
    symptoms: "Febre de 38.2°C desde a madrugada, dor no corpo e dor de garganta.",
    status: "pending"
  });
  saveSubmissions(list);
  renderAdminDashboard();
}
