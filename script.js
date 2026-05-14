const STORAGE_KEY = "planora-appointments";
const bookingForm = document.querySelector("#bookingForm");
const formMessage = document.querySelector("#formMessage");
const appointmentList = document.querySelector("#appointmentList");
const availabilityText = document.querySelector("#availabilityText");
const daySummary = document.querySelector("#daySummary");
const filterDate = document.querySelector("#filterDate");
const appointmentDate = document.querySelector("#appointmentDate");
const appointmentTime = document.querySelector("#appointmentTime");
const duration = document.querySelector("#duration");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector("#navLinks");

function generateId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `planora-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

const defaultAppointments = [
  {
    id: generateId(),
    clientName: "Maya Patel",
    clientEmail: "maya@example.com",
    projectType: "Project kickoff",
    appointmentDate: getDateOffset(1),
    appointmentTime: "09:00",
    duration: 60,
    notes: "Initial planning and goals alignment.",
  },
  {
    id: generateId(),
    clientName: "Jordan Lee",
    clientEmail: "jordan@example.com",
    projectType: "Roadmap session",
    appointmentDate: getDateOffset(2),
    appointmentTime: "13:30",
    duration: 90,
    notes: "Quarterly roadmap prioritization.",
  },
];

function getDateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function loadAppointments() {
  const savedAppointments = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  if (savedAppointments) {
    return savedAppointments;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultAppointments));
  return defaultAppointments;
}

function saveAppointments(appointments) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

let appointments = loadAppointments();

function minutesFromTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function formatTimeRange(appointment) {
  const startMinutes = minutesFromTime(appointment.appointmentTime);
  const endMinutes = startMinutes + Number(appointment.duration);
  const start = new Date(`${appointment.appointmentDate}T${appointment.appointmentTime}`);
  const end = new Date(`${appointment.appointmentDate}T00:00:00`);
  end.setMinutes(endMinutes);

  const formatter = new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  });

  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

function hasConflict(candidate, ignoreId = null) {
  const candidateStart = minutesFromTime(candidate.appointmentTime);
  const candidateEnd = candidateStart + Number(candidate.duration);

  return appointments.some((appointment) => {
    if (appointment.id === ignoreId || appointment.appointmentDate !== candidate.appointmentDate) {
      return false;
    }

    const bookedStart = minutesFromTime(appointment.appointmentTime);
    const bookedEnd = bookedStart + Number(appointment.duration);
    return candidateStart < bookedEnd && candidateEnd > bookedStart;
  });
}

function setMessage(message, type) {
  formMessage.textContent = message;
  formMessage.className = `form-message ${type}`;
}

function getFormAppointment() {
  return {
    clientName: document.querySelector("#clientName").value.trim(),
    clientEmail: document.querySelector("#clientEmail").value.trim(),
    projectType: document.querySelector("#projectType").value,
    appointmentDate: appointmentDate.value,
    appointmentTime: appointmentTime.value,
    duration: Number(duration.value),
    notes: document.querySelector("#notes").value.trim(),
  };
}

function validateAppointment(appointment) {
  if (!appointment.clientName || !appointment.clientEmail || !appointment.appointmentDate || !appointment.appointmentTime) {
    return "Please fill in your name, email, day, and start time.";
  }

  const start = minutesFromTime(appointment.appointmentTime);
  const end = start + Number(appointment.duration);
  if (start < 8 * 60 || end > 18 * 60) {
    return "Please choose a time between 8:00 AM and 6:00 PM.";
  }

  const selectedDate = new Date(`${appointment.appointmentDate}T${appointment.appointmentTime}`);
  if (selectedDate < new Date()) {
    return "Please choose a future appointment time.";
  }

  if (hasConflict(appointment)) {
    return "That time overlaps an existing booking. Please choose another slot.";
  }

  return "";
}

function renderAppointments() {
  const activeFilter = filterDate.value;
  const visibleAppointments = appointments
    .filter((appointment) => !activeFilter || appointment.appointmentDate === activeFilter)
    .sort((a, b) => `${a.appointmentDate} ${a.appointmentTime}`.localeCompare(`${b.appointmentDate} ${b.appointmentTime}`));

  if (!visibleAppointments.length) {
    appointmentList.innerHTML = `<div class="empty-state">No appointments are booked${activeFilter ? " for this day" : ""}. Choose a day and time above to schedule one.</div>`;
    return;
  }

  appointmentList.innerHTML = visibleAppointments
    .map(
      (appointment) => `
        <article class="appointment-card">
          <header>
            <div>
              <h3>${escapeHtml(appointment.projectType)}</h3>
              <p>${escapeHtml(appointment.clientName)} · ${escapeHtml(appointment.clientEmail)}</p>
            </div>
            <button class="btn btn-danger" type="button" data-cancel-id="${escapeHtml(appointment.id)}">Cancel</button>
          </header>
          <div class="appointment-meta">
            <span>📅 ${formatDate(appointment.appointmentDate)}</span>
            <span>🕒 ${formatTimeRange(appointment)}</span>
            <span>⏱ ${appointment.duration} minutes</span>
          </div>
          ${appointment.notes ? `<p>${escapeHtml(appointment.notes)}</p>` : ""}
        </article>
      `,
    )
    .join("");
}

function renderDaySummary() {
  const selectedDate = appointmentDate.value || filterDate.value;
  if (!selectedDate) {
    daySummary.textContent = "Choose a date to preview that day's bookings.";
    return;
  }

  const dayAppointments = appointments
    .filter((appointment) => appointment.appointmentDate === selectedDate)
    .sort((a, b) => a.appointmentTime.localeCompare(b.appointmentTime));

  if (!dayAppointments.length) {
    daySummary.textContent = `${formatDate(selectedDate)} is fully open from 8:00 AM to 6:00 PM.`;
    return;
  }

  daySummary.innerHTML = `<strong>${formatDate(selectedDate)}</strong><br>${dayAppointments
    .map((appointment) => `${formatTimeRange(appointment)} — ${escapeHtml(appointment.projectType)}`)
    .join("<br>")}`;
}

function checkAvailability() {
  const appointment = getFormAppointment();
  if (!appointment.appointmentDate || !appointment.appointmentTime) {
    availabilityText.textContent = "Select a day and start time to check availability.";
    return;
  }

  const conflict = hasConflict(appointment);
  availabilityText.textContent = conflict
    ? "Booked: that slot overlaps another Planora appointment."
    : "Open: this appointment slot is available.";
  availabilityText.style.color = conflict ? "var(--danger)" : "var(--accent)";
  renderDaySummary();
}

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const appointment = getFormAppointment();
  const error = validateAppointment(appointment);

  if (error) {
    setMessage(error, "error");
    checkAvailability();
    return;
  }

  appointments = [...appointments, { ...appointment, id: generateId() }];
  saveAppointments(appointments);
  bookingForm.reset();
  appointmentDate.value = getDateOffset(1);
  setMessage("Your Planora appointment is booked! You can see it in the schedule below.", "success");
  availabilityText.textContent = "Appointment booked successfully. Select another slot to keep planning.";
  availabilityText.style.color = "var(--accent)";
  renderAppointments();
  renderDaySummary();
});

document.querySelector("#checkAvailability").addEventListener("click", checkAvailability);

appointmentList.addEventListener("click", (event) => {
  const cancelButton = event.target.closest("[data-cancel-id]");
  if (!cancelButton) {
    return;
  }

  appointments = appointments.filter((appointment) => appointment.id !== cancelButton.dataset.cancelId);
  saveAppointments(appointments);
  renderAppointments();
  renderDaySummary();
});

filterDate.addEventListener("change", () => {
  renderAppointments();
  renderDaySummary();
});

appointmentDate.addEventListener("change", renderDaySummary);
appointmentTime.addEventListener("change", checkAvailability);
duration.addEventListener("change", checkAvailability);

document.querySelector("#showAll").addEventListener("click", () => {
  filterDate.value = "";
  renderAppointments();
});

document.querySelector("#clearBookings").addEventListener("click", () => {
  if (!appointments.length || !confirm("Clear all Planora bookings in this browser?")) {
    return;
  }

  appointments = [];
  saveAppointments(appointments);
  renderAppointments();
  renderDaySummary();
});

document.querySelectorAll("[data-scroll-target]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(`#${button.dataset.scrollTarget}`).scrollIntoView({ behavior: "smooth" });
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

appointmentDate.min = new Date().toISOString().split("T")[0];
filterDate.min = new Date().toISOString().split("T")[0];
appointmentDate.value = getDateOffset(1);
appointmentTime.value = "10:00";
renderAppointments();
renderDaySummary();
