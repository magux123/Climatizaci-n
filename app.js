const STORAGE_KEY = "climaAgendaJobs";
const $ = (id) => document.getElementById(id);

let jobs = loadJobs();
let currentDate = new Date();
let currentView = "day";

function loadJobs() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveJobs() { localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs)); }
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function formatLong(date) {
  return new Intl.DateTimeFormat("es-AR", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(date);
}
function formatShort(date) {
  return new Intl.DateTimeFormat("es-AR", { day:"numeric", month:"short" }).format(date);
}
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}
function startOfWeek(date) {
  const result = new Date(date);
  const day = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - day);
  result.setHours(0,0,0,0);
  return result;
}
function shiftDate(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
function render() {
  $("viewEyebrow").textContent = currentView === "day" ? "AGENDA DEL DÍA" : "AGENDA SEMANAL";
  $("dateTitle").textContent = currentView === "day"
    ? (dateKey(currentDate) === dateKey(new Date()) ? "Hoy" : formatLong(currentDate))
    : `Semana del ${formatShort(startOfWeek(currentDate))}`;
  $("dateSubtitle").textContent = currentView === "day"
    ? formatLong(currentDate)
    : `${formatShort(startOfWeek(currentDate))} al ${formatShort(shiftDate(startOfWeek(currentDate), 6))}`;
  document.querySelectorAll(".view-tab").forEach(btn => btn.classList.toggle("active", btn.dataset.view === currentView));

  const visibleDates = currentView === "day"
    ? [new Date(currentDate)]
    : Array.from({length:7}, (_, i) => shiftDate(startOfWeek(currentDate), i));
  const visibleKeys = visibleDates.map(dateKey);
  const visibleJobs = jobs.filter(job => visibleKeys.includes(job.date));
  $("jobsCount").textContent = visibleJobs.length;
  $("pendingCount").textContent = visibleJobs.filter(job => job.status === "pending").length;
  $("doneCount").textContent = visibleJobs.filter(job => job.status === "done").length;

  const content = $("agendaContent");
  if (currentView === "week") {
    content.innerHTML = `<div class="week-grid">${visibleDates.map(date => {
      const key = dateKey(date);
      const hasJobs = jobs.some(job => job.date === key);
      const selected = key === dateKey(currentDate);
      return `<button class="week-day ${selected ? "selected" : ""} ${hasJobs ? "has-jobs" : ""}" data-date="${key}" type="button">
        <small>${new Intl.DateTimeFormat("es-AR",{weekday:"short"}).format(date).replace(".","")}</small>
        <strong>${date.getDate()}</strong></button>`;
    }).join("")}</div>`;
  } else {
    content.innerHTML = "";
  }

  const groups = visibleDates.map(date => {
    const key = dateKey(date);
    const dayJobs = jobs.filter(job => job.date === key).sort((a,b) => a.time.localeCompare(b.time));
    if (!dayJobs.length) return "";
    return `<section class="day-group">
      ${currentView === "week" ? `<div class="day-group-title">${escapeHTML(formatLong(date))}<span>${dayJobs.length} trabajo${dayJobs.length === 1 ? "" : "s"}</span></div>` : ""}
      ${dayJobs.map(jobCard).join("")}
    </section>`;
  }).join("");

  if (!visibleJobs.length) {
    content.insertAdjacentHTML("beforeend", `<div class="empty-state">
      <div class="empty-icon">＋</div>
      <h3>No hay trabajos agendados</h3>
      <p>Cuando agregues una instalación, reparación o service, vas a poder verla en esta agenda.</p>
    </div>`);
  } else {
    content.insertAdjacentHTML("beforeend", groups);
  }
}
function jobCard(job) {
  const statusLabel = job.status === "done" ? "Finalizado" : "Pendiente";
  return `<article class="job-card" data-job="${job.id}">
    <div class="job-time">${escapeHTML(job.time)}</div>
    <div class="job-main">
      <p class="job-client">${escapeHTML(job.client)}</p>
      <p class="job-service">${escapeHTML(job.service)}</p>
      ${job.address ? `<p class="job-detail">⌖ ${escapeHTML(job.address)}</p>` : ""}
      ${job.phone ? `<p class="job-detail">☎ ${escapeHTML(job.phone)}</p>` : ""}
      ${job.price ? `<p class="job-detail">💰 $${Number(job.price).toLocaleString("es-AR")}</p>` : ""}
      ${job.notes ? `<p class="job-detail">${escapeHTML(job.notes)}</p>` : ""}
    </div>
    <span class="job-status ${job.status}">${statusLabel}</span>
  </article>`;
}
function openDialog(job = null) {
  $("jobForm").reset();
  $("jobId").value = job?.id || "";
  $("dialogTitle").textContent = job ? "Editar trabajo" : "Nuevo trabajo";
  $("deleteBtn").hidden = !job;
  $("client").value = job?.client || "";
  $("phone").value = job?.phone || "";
  $("service").value = job?.service || "Instalación";
  $("address").value = job?.address || "";
  $("date").value = job?.date || dateKey(currentDate);
  $("time").value = job?.time || "09:00";
  $("price").value = job?.price || "";
  $("status").value = job?.status || "pending";
  $("notes").value = job?.notes || "";
  $("jobDialog").showModal();
}
function closeDialog() { $("jobDialog").close(); }

$("addBtn").addEventListener("click", () => openDialog());
$("closeDialog").addEventListener("click", closeDialog);
$("todayBtn").addEventListener("click", () => { currentDate = new Date(); render(); });
$("prevBtn").addEventListener("click", () => {
  currentDate = shiftDate(currentDate, currentView === "day" ? -1 : -7); render();
});
$("nextBtn").addEventListener("click", () => {
  currentDate = shiftDate(currentDate, currentView === "day" ? 1 : 7); render();
});
document.querySelectorAll(".view-tab").forEach(btn => btn.addEventListener("click", () => {
  currentView = btn.dataset.view; render();
}));
$("agendaContent").addEventListener("click", event => {
  const dayButton = event.target.closest(".week-day");
  if (dayButton) {
    currentDate = parseDate(dayButton.dataset.date);
    currentView = "day";
    render();
    return;
  }
  const card = event.target.closest(".job-card");
  if (card) {
    const job = jobs.find(item => item.id === card.dataset.job);
    if (job) openDialog(job);
  }
});
$("jobForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("jobId").value || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  const job = {
    id, client:$("client").value.trim(), phone:$("phone").value.trim(),
    service:$("service").value, address:$("address").value.trim(),
    date:$("date").value, time:$("time").value, price:$("price").value,
    status:$("status").value, notes:$("notes").value.trim()
  };
  const index = jobs.findIndex(item => item.id === id);
  if (index >= 0) jobs[index] = job; else jobs.push(job);
  saveJobs();
  currentDate = parseDate(job.date);
  closeDialog();
  render();
});
$("deleteBtn").addEventListener("click", () => {
  const id = $("jobId").value;
  if (!id || !confirm("¿Querés eliminar este trabajo?")) return;
  jobs = jobs.filter(job => job.id !== id);
  saveJobs();
  closeDialog();
  render();
});
$("jobDialog").addEventListener("click", event => {
  if (event.target === $("jobDialog")) closeDialog();
});

render();
