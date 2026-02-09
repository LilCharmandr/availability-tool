const { supabaseUrl, supabaseAnonKey } = window.APP_CONFIG || {};
const supabaseClient = supabase.createClient(supabaseUrl, supabaseAnonKey);

const routes = {
  home: document.getElementById("route-home"),
  submit: document.getElementById("route-submit"),
  view: document.getElementById("route-view")
};

const createdCalendar = document.getElementById("created-calendar");
const createdCode = document.getElementById("created-code");
const participantLink = document.getElementById("participant-link");
const organizerLink = document.getElementById("organizer-link");

const joinCodeInput = document.getElementById("join-code");
const createCalendarBtn = document.getElementById("create-calendar-btn");
const joinCalendarBtn = document.getElementById("join-calendar-btn");
const viewCalendarBtn = document.getElementById("view-calendar-btn");

const availabilityForm = document.getElementById("availability-form");
const activeCode = document.getElementById("active-code");
const participantName = document.getElementById("participant-name");
const availabilityDate = document.getElementById("availability-date");
const startTime = document.getElementById("start-time");
const endTime = document.getElementById("end-time");
const submitStatus = document.getElementById("submit-status");

const viewCode = document.getElementById("view-code");
const filterStart = document.getElementById("filter-start");
const filterEnd = document.getElementById("filter-end");
const filterStartTime = document.getElementById("filter-start-time");
const filterEndTime = document.getElementById("filter-end-time");
const refreshView = document.getElementById("refresh-view");
const availabilityList = document.getElementById("availability-list");
const viewStatus = document.getElementById("view-status");

const backButtons = [
  document.getElementById("back-home-btn"),
  document.getElementById("back-home-btn-2")
];

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

const generateCode = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const values = new Uint32Array(6);
  window.crypto.getRandomValues(values);
  return Array.from(values, (val) => alphabet[val % alphabet.length]).join("");
};

const buildHash = (route, code) => {
  const encoded = encodeURIComponent(code || "");
  return `#/${route}?code=${encoded}`;
};

const setRouteVisibility = (routeKey) => {
  Object.entries(routes).forEach(([key, element]) => {
    if (!element) return;
    element.classList.toggle("hidden", key !== routeKey);
  });
};

const parseHash = () => {
  const [path, query = ""] = window.location.hash.replace("#/", "").split("?");
  const params = new URLSearchParams(query);
  return { path: path || "home", code: params.get("code") || "" };
};

const isQuarterHour = (timeValue) => {
  if (!timeValue) return true;
  const [hours, minutes] = timeValue.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return false;
  return minutes % 15 === 0;
};

const showHome = () => {
  setRouteVisibility("home");
};

const showSubmit = (code) => {
  activeCode.textContent = code;
  setRouteVisibility("submit");
};

const showView = (code) => {
  viewCode.textContent = code;
  setRouteVisibility("view");
};

const updateCreatedLinks = (code) => {
  createdCode.textContent = code;
  participantLink.href = buildHash("submit", code);
  organizerLink.href = buildHash("view", code);
  createdCalendar.classList.remove("hidden");
};

const handleHashChange = async () => {
  const { path, code } = parseHash();
  if (path === "submit") {
    if (!code) {
      showHome();
      return;
    }
    showSubmit(code);
    return;
  }

  if (path === "view") {
    if (!code) {
      showHome();
      return;
    }
    showView(code);
    await loadAvailability(code);
    return;
  }

  showHome();
};

const validateAvailability = () => {
  if (!availabilityDate.value || !startTime.value || !endTime.value) {
    return "Please choose a date and time range.";
  }
  if (!isQuarterHour(startTime.value) || !isQuarterHour(endTime.value)) {
    return "Times must be in 15-minute increments.";
  }
  if (endTime.value <= startTime.value) {
    return "End time must be after start time.";
  }
  return "";
};

const submitAvailability = async (code) => {
  const errorMessage = validateAvailability();
  if (errorMessage) {
    submitStatus.textContent = errorMessage;
    return;
  }

  submitStatus.textContent = "Submitting...";
  const payload = {
    calendar_code: code,
    name: participantName.value.trim() || null,
    date: availabilityDate.value,
    start_time: startTime.value,
    end_time: endTime.value,
    timezone
  };

  const { error } = await supabaseClient.from("availability_entries").insert([payload]);
  if (error) {
    submitStatus.textContent = `Error: ${error.message}`;
    return;
  }

  submitStatus.textContent = "Availability saved. You can add another slot.";
  availabilityDate.value = "";
  startTime.value = "";
  endTime.value = "";
};

const getFilteredQuery = (code) => {
  let query = supabaseClient
    .from("availability_entries")
    .select("*")
    .eq("calendar_code", code)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });

  if (filterStart.value) {
    query = query.gte("date", filterStart.value);
  }
  if (filterEnd.value) {
    query = query.lte("date", filterEnd.value);
  }
  if (filterStartTime.value) {
    query = query.gte("start_time", filterStartTime.value);
  }
  if (filterEndTime.value) {
    query = query.lte("end_time", filterEndTime.value);
  }

  return query;
};

const loadAvailability = async (code) => {
  viewStatus.textContent = "Loading...";
  availabilityList.innerHTML = "";

  const { data, error } = await getFilteredQuery(code);
  if (error) {
    viewStatus.textContent = `Error: ${error.message}`;
    return;
  }

  if (!data || data.length === 0) {
    viewStatus.textContent = "No availability yet.";
    return;
  }

  viewStatus.textContent = "";
  const grouped = data.reduce((acc, entry) => {
    if (!acc[entry.date]) {
      acc[entry.date] = [];
    }
    acc[entry.date].push(entry);
    return acc;
  }, {});

  Object.entries(grouped).forEach(([date, entries]) => {
    const dayBlock = document.createElement("div");
    dayBlock.className = "availability-day";
    const title = document.createElement("h4");
    title.textContent = date;
    dayBlock.appendChild(title);

    entries.forEach((entry) => {
      const line = document.createElement("p");
      const name = entry.name ? `${entry.name} · ` : "";
      line.textContent = `${name}${entry.start_time} - ${entry.end_time} (${entry.timezone})`;
      dayBlock.appendChild(line);
    });

    availabilityList.appendChild(dayBlock);
  });
};

createCalendarBtn.addEventListener("click", () => {
  const code = generateCode();
  updateCreatedLinks(code);
});

joinCalendarBtn.addEventListener("click", () => {
  const code = joinCodeInput.value.trim().toUpperCase();
  if (!code) return;
  window.location.hash = buildHash("submit", code);
});

viewCalendarBtn.addEventListener("click", () => {
  const code = joinCodeInput.value.trim().toUpperCase();
  if (!code) return;
  window.location.hash = buildHash("view", code);
});

availabilityForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const code = activeCode.textContent;
  submitAvailability(code);
});

refreshView.addEventListener("click", () => {
  const code = viewCode.textContent;
  if (!code) return;
  loadAvailability(code);
});

backButtons.forEach((button) => {
  button.addEventListener("click", () => {
    window.location.hash = "#/";
  });
});

window.addEventListener("hashchange", handleHashChange);
handleHashChange();
