const STORAGE_JOBS = "tjt_jobs";
const STORAGE_SKILLS = "tjt_skills";

let jobs = JSON.parse(localStorage.getItem(STORAGE_JOBS)) || [];
let mySkills = JSON.parse(localStorage.getItem(STORAGE_SKILLS)) || [];

const mySkillsInput = document.getElementById("my-skills-input");
const saveSkillsBtn = document.getElementById("save-skills-btn");
const jobForm = document.getElementById("job-form");
const jobsList = document.getElementById("jobs-list");
const searchInput = document.getElementById("search-input");
const filterStatus = document.getElementById("filter-status");

mySkillsInput.value = mySkills.join(", ");

function normalizeSkills(text) {
  return [...new Set(
    text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  )];
}

function calculateMatch(requirements) {
  if (!requirements.length) return { percent: 0, matched: [], missing: [] };

  const userSet = new Set(mySkills.map((s) => s.toLowerCase()));
  const matched = [];
  const missing = [];

  requirements.forEach((req) => {
    if (userSet.has(req.toLowerCase())) {
      matched.push(req);
    } else {
      missing.push(req);
    }
  });

  const percent = Math.round((matched.length / requirements.length) * 100);
  return { percent, matched, missing };
}

function saveData() {
  localStorage.setItem(STORAGE_JOBS, JSON.stringify(jobs));
  localStorage.setItem(STORAGE_SKILLS, JSON.stringify(mySkills));
}

function updateStats() {
  document.getElementById("stat-total").textContent = jobs.length;
  document.getElementById("stat-applied").textContent = jobs.filter((j) => j.status === "Aplicada").length;
  document.getElementById("stat-interview").textContent = jobs.filter((j) => j.status === "Entrevista").length;

  const avg = jobs.length
    ? Math.round(jobs.reduce((acc, j) => acc + calculateMatch(j.requirements).percent, 0) / jobs.length)
    : 0;
  document.getElementById("stat-avg-match").textContent = `${avg}%`;
}

function renderJobs() {
  const search = searchInput.value.trim().toLowerCase();
  const statusFilter = filterStatus.value;

  const filtered = jobs.filter((job) => {
    const matchText =
      job.company.toLowerCase().includes(search) ||
      job.role.toLowerCase().includes(search);
    const matchStatus = statusFilter === "Todas" || job.status === statusFilter;
    return matchText && matchStatus;
  });

  updateStats();

  if (!filtered.length) {
    jobsList.innerHTML = `<p class="empty-state">Nenhuma vaga encontrada. Cadastre sua primeira vaga acima!</p>`;
    return;
  }

  jobsList.innerHTML = filtered
    .map((job) => {
      const { percent, matched, missing } = calculateMatch(job.requirements);
      const okTags = matched.map((t) => `<span class="tag tag-ok">✓ ${t}</span>`).join("");
      const missTags = missing.map((t) => `<span class="tag tag-missing">✗ ${t}</span>`).join("");

      return `
        <article class="job-item">
          <div class="job-top">
            <div>
              <strong>${job.role}</strong> — ${job.company}
              <div class="subtitle">${job.modality} ${job.link ? `· <a href="${job.link}" target="_blank" rel="noopener">Abrir vaga</a>` : ""}</div>
            </div>
            <span class="match-badge">${percent}% match</span>
          </div>
          <div class="tags">${okTags}${missTags}</div>
          <div class="job-actions">
            <select onchange="changeStatus('${job.id}', this.value)">
              ${["Salva", "Aplicada", "Entrevista", "Recusada", "Proposta"]
                .map((s) => `<option value="${s}" ${job.status === s ? "selected" : ""}>${s}</option>`)
                .join("")}
            </select>
            <button class="btn-delete" onclick="deleteJob('${job.id}')">Excluir</button>
          </div>
        </article>
      `;
    })
    .join("");
}

window.changeStatus = function (id, newStatus) {
  jobs = jobs.map((j) => (j.id === id ? { ...j, status: newStatus } : j));
  saveData();
  renderJobs();
};

window.deleteJob = function (id) {
  jobs = jobs.filter((j) => j.id !== id);
  saveData();
  renderJobs();
};

saveSkillsBtn.addEventListener("click", () => {
  mySkills = normalizeSkills(mySkillsInput.value);
  saveData();
  renderJobs();
});

jobForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const newJob = {
    id: crypto.randomUUID(),
    company: document.getElementById("company").value.trim(),
    role: document.getElementById("role").value.trim(),
    modality: document.getElementById("modality").value,
    status: document.getElementById("status").value,
    link: document.getElementById("link").value.trim(),
    requirements: normalizeSkills(document.getElementById("requirements").value),
  };

  jobs.unshift(newJob);
  saveData();
  jobForm.reset();
  renderJobs();
});

searchInput.addEventListener("input", renderJobs);
filterStatus.addEventListener("change", renderJobs);

renderJobs();