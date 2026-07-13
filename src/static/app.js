document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const messageDiv = document.getElementById("message");
  const registrationModal = document.getElementById("registration-modal");
  const modalActivityName = document.getElementById("modal-activity-name");
  const signupForm = document.getElementById("signup-form");
  const activityInput = document.getElementById("activity");
  const closeRegistrationModal = document.querySelector(".close-modal");

  const searchInput = document.getElementById("activity-search");
  const searchButton = document.getElementById("search-button");
  const categoryFilters = document.querySelectorAll(".category-filter");
  const dayFilters = document.querySelectorAll(".day-filter");
  const timeFilters = document.querySelectorAll(".time-filter");

  const loginButton = document.getElementById("login-button");
  const manageAnnouncementsButton = document.getElementById("manage-announcements-button");
  const userInfo = document.getElementById("user-info");
  const displayName = document.getElementById("display-name");
  const logoutButton = document.getElementById("logout-button");
  const loginModal = document.getElementById("login-modal");
  const loginForm = document.getElementById("login-form");
  const closeLoginModal = document.querySelector(".close-login-modal");
  const loginMessage = document.getElementById("login-message");

  const announcementsList = document.getElementById("announcements-list");
  const announcementsModal = document.getElementById("announcements-modal");
  const closeAnnouncementsModal = document.querySelector(".close-announcements-modal");
  const announcementAdminList = document.getElementById("announcement-admin-list");
  const announcementForm = document.getElementById("announcement-form");
  const announcementFormTitle = document.getElementById("announcement-form-title");
  const announcementIdInput = document.getElementById("announcement-id");
  const announcementMessageInput = document.getElementById("announcement-message");
  const announcementStartsAtInput = document.getElementById("announcement-starts-at");
  const announcementExpiresAtInput = document.getElementById("announcement-expires-at");
  const announcementAdminMessage = document.getElementById("announcement-admin-message");
  const resetAnnouncementFormButton = document.getElementById("reset-announcement-form");

  const activityTypes = {
    sports: { label: "Sports", color: "#e8f5e9", textColor: "#2e7d32" },
    arts: { label: "Arts", color: "#f3e5f5", textColor: "#7b1fa2" },
    academic: { label: "Academic", color: "#e3f2fd", textColor: "#1565c0" },
    community: { label: "Community", color: "#fff3e0", textColor: "#e65100" },
    technology: { label: "Technology", color: "#e8eaf6", textColor: "#3949ab" },
  };

  let allActivities = {};
  let managedAnnouncements = [];
  let currentFilter = "all";
  let searchQuery = "";
  let currentDay = "";
  let currentTimeRange = "";
  let currentUser = null;

  const timeRanges = {
    morning: { start: "06:00", end: "08:00" },
    afternoon: { start: "15:00", end: "18:00" },
    weekend: { days: ["Saturday", "Sunday"] },
  };

  function initializeFilters() {
    const activeDayFilter = document.querySelector(".day-filter.active");
    if (activeDayFilter) {
      currentDay = activeDayFilter.dataset.day;
    }

    const activeTimeFilter = document.querySelector(".time-filter.active");
    if (activeTimeFilter) {
      currentTimeRange = activeTimeFilter.dataset.time;
    }
  }

  function toDateInputValue(value) {
    if (!value) {
      return "";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toISOString().slice(0, 10);
  }

  function formatAnnouncementDate(value) {
    if (!value) {
      return "Not set";
    }

    const date = new Date(value);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function buildAnnouncementPayload() {
    const expiresDate = announcementExpiresAtInput.value;
    const startsDate = announcementStartsAtInput.value;

    return {
      message: announcementMessageInput.value.trim(),
      starts_at: startsDate ? `${startsDate}T00:00:00` : null,
      expires_at: `${expiresDate}T23:59:59`,
    };
  }

  function isAnnouncementActive(announcement) {
    const now = new Date();
    const startsAt = announcement.starts_at ? new Date(announcement.starts_at) : null;
    const expiresAt = new Date(announcement.expires_at);

    const started = !startsAt || startsAt <= now;
    return started && expiresAt >= now;
  }

  function showLoginMessage(text, type) {
    loginMessage.textContent = text;
    loginMessage.className = `message ${type}`;
    loginMessage.classList.remove("hidden");
  }

  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function showAnnouncementAdminMessage(text, type) {
    announcementAdminMessage.textContent = text;
    announcementAdminMessage.className = `message ${type}`;
    announcementAdminMessage.classList.remove("hidden");
  }

  function clearAnnouncementForm() {
    announcementIdInput.value = "";
    announcementMessageInput.value = "";
    announcementStartsAtInput.value = "";
    announcementExpiresAtInput.value = "";
    announcementFormTitle.textContent = "Add Announcement";
  }

  function setAnnouncementForm(announcement) {
    announcementIdInput.value = announcement.id;
    announcementMessageInput.value = announcement.message;
    announcementStartsAtInput.value = toDateInputValue(announcement.starts_at);
    announcementExpiresAtInput.value = toDateInputValue(announcement.expires_at);
    announcementFormTitle.textContent = "Edit Announcement";
  }

  function updateAuthBodyClass() {
    if (currentUser) {
      document.body.classList.remove("not-authenticated");
    } else {
      document.body.classList.add("not-authenticated");
    }
  }

  function openRegistrationModal(activityName) {
    modalActivityName.textContent = activityName;
    activityInput.value = activityName;
    registrationModal.classList.remove("hidden");
    setTimeout(() => {
      registrationModal.classList.add("show");
    }, 10);
  }

  function closeRegistrationModalHandler() {
    registrationModal.classList.remove("show");
    setTimeout(() => {
      registrationModal.classList.add("hidden");
      signupForm.reset();
    }, 300);
  }

  function openLoginModal() {
    loginModal.classList.remove("hidden");
    loginModal.classList.add("show");
    loginMessage.classList.add("hidden");
    loginForm.reset();
  }

  function closeLoginModalHandler() {
    loginModal.classList.remove("show");
    setTimeout(() => {
      loginModal.classList.add("hidden");
      loginForm.reset();
    }, 300);
  }

  function openAnnouncementsModal() {
    if (!currentUser) {
      showMessage("Sign in to manage announcements.", "error");
      return;
    }

    announcementsModal.classList.remove("hidden");
    announcementsModal.classList.add("show");
    announcementAdminMessage.classList.add("hidden");
    clearAnnouncementForm();
    fetchAllAnnouncements();
  }

  function closeAnnouncementsModalHandler() {
    announcementsModal.classList.remove("show");
    setTimeout(() => {
      announcementsModal.classList.add("hidden");
      clearAnnouncementForm();
      announcementAdminMessage.classList.add("hidden");
    }, 300);
  }

  function updateAuthUI() {
    if (currentUser) {
      loginButton.classList.add("hidden");
      manageAnnouncementsButton.classList.remove("hidden");
      userInfo.classList.remove("hidden");
      displayName.textContent = currentUser.display_name;
    } else {
      loginButton.classList.remove("hidden");
      manageAnnouncementsButton.classList.add("hidden");
      userInfo.classList.add("hidden");
      displayName.textContent = "";
      if (announcementsModal.classList.contains("show")) {
        closeAnnouncementsModalHandler();
      }
    }

    updateAuthBodyClass();
    fetchActivities();
  }

  function checkAuthentication() {
    const savedUser = localStorage.getItem("currentUser");
    if (savedUser) {
      try {
        currentUser = JSON.parse(savedUser);
        updateAuthUI();
        validateUserSession(currentUser.username);
      } catch (error) {
        console.error("Error parsing saved user", error);
        logout();
      }
    }

    updateAuthBodyClass();
  }

  async function validateUserSession(username) {
    try {
      const response = await fetch(`/auth/check-session?username=${encodeURIComponent(username)}`);
      if (!response.ok) {
        logout();
        return;
      }

      const userData = await response.json();
      currentUser = userData;
      localStorage.setItem("currentUser", JSON.stringify(userData));
      updateAuthUI();
    } catch (error) {
      console.error("Error validating session:", error);
    }
  }

  async function login(username, password) {
    try {
      const response = await fetch(
        `/auth/login?username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
        { method: "POST" }
      );

      const data = await response.json();
      if (!response.ok) {
        showLoginMessage(data.detail || "Invalid username or password", "error");
        return false;
      }

      currentUser = data;
      localStorage.setItem("currentUser", JSON.stringify(data));
      updateAuthUI();
      closeLoginModalHandler();
      showMessage(`Welcome, ${currentUser.display_name}!`, "success");
      return true;
    } catch (error) {
      console.error("Error during login:", error);
      showLoginMessage("Login failed. Please try again.", "error");
      return false;
    }
  }

  function logout() {
    currentUser = null;
    localStorage.removeItem("currentUser");
    updateAuthUI();
    showMessage("You have been logged out.", "info");
  }

  function showLoadingSkeletons() {
    activitiesList.innerHTML = "";
    for (let i = 0; i < 9; i += 1) {
      const skeletonCard = document.createElement("div");
      skeletonCard.className = "skeleton-card";
      skeletonCard.innerHTML = `
        <div class="skeleton-line skeleton-title"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line skeleton-text short"></div>
        <div style="margin-top: 8px;">
          <div class="skeleton-line" style="height: 6px;"></div>
          <div class="skeleton-line skeleton-text short" style="height: 8px; margin-top: 3px;"></div>
        </div>
        <div style="margin-top: auto;">
          <div class="skeleton-line" style="height: 24px; margin-top: 8px;"></div>
        </div>
      `;
      activitiesList.appendChild(skeletonCard);
    }
  }

  function formatSchedule(details) {
    if (details.schedule_details) {
      const days = details.schedule_details.days.join(", ");
      const formatTime = (time24) => {
        const [hours, minutes] = time24.split(":").map((num) => parseInt(num, 10));
        const period = hours >= 12 ? "PM" : "AM";
        const displayHours = hours % 12 || 12;
        return `${displayHours}:${minutes.toString().padStart(2, "0")} ${period}`;
      };

      return `${days}, ${formatTime(details.schedule_details.start_time)} - ${formatTime(details.schedule_details.end_time)}`;
    }

    return details.schedule;
  }

  function getActivityType(activityName, description) {
    const name = activityName.toLowerCase();
    const desc = description.toLowerCase();

    if (name.includes("soccer") || name.includes("basketball") || name.includes("sport") || name.includes("fitness") || desc.includes("team") || desc.includes("game") || desc.includes("athletic")) {
      return "sports";
    }
    if (name.includes("art") || name.includes("music") || name.includes("theater") || name.includes("drama") || desc.includes("creative") || desc.includes("paint")) {
      return "arts";
    }
    if (name.includes("science") || name.includes("math") || name.includes("academic") || name.includes("study") || name.includes("olympiad") || desc.includes("learning") || desc.includes("education") || desc.includes("competition")) {
      return "academic";
    }
    if (name.includes("volunteer") || name.includes("community") || desc.includes("service") || desc.includes("volunteer")) {
      return "community";
    }
    if (name.includes("computer") || name.includes("coding") || name.includes("tech") || name.includes("robotics") || desc.includes("programming") || desc.includes("technology") || desc.includes("digital") || desc.includes("robot")) {
      return "technology";
    }

    return "academic";
  }

  async function fetchActivities() {
    showLoadingSkeletons();

    try {
      const queryParams = [];
      if (currentDay) {
        queryParams.push(`day=${encodeURIComponent(currentDay)}`);
      }

      if (currentTimeRange && currentTimeRange !== "weekend") {
        const range = timeRanges[currentTimeRange];
        if (range) {
          queryParams.push(`start_time=${encodeURIComponent(range.start)}`);
          queryParams.push(`end_time=${encodeURIComponent(range.end)}`);
        }
      }

      const queryString = queryParams.length ? `?${queryParams.join("&")}` : "";
      const response = await fetch(`/activities${queryString}`);
      allActivities = await response.json();
      displayFilteredActivities();
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  function renderActivityCard(name, details) {
    const activityCard = document.createElement("div");
    activityCard.className = "activity-card";

    const totalSpots = details.max_participants;
    const takenSpots = details.participants.length;
    const spotsLeft = totalSpots - takenSpots;
    const capacityPercentage = (takenSpots / totalSpots) * 100;
    const isFull = spotsLeft <= 0;
    const capacityStatusClass = isFull ? "capacity-full" : capacityPercentage >= 75 ? "capacity-near-full" : "capacity-available";

    const activityType = getActivityType(name, details.description);
    const typeInfo = activityTypes[activityType];

    activityCard.innerHTML = `
      <span class="activity-tag" style="background-color: ${typeInfo.color}; color: ${typeInfo.textColor}">
        ${typeInfo.label}
      </span>
      <h4>${name}</h4>
      <p>${details.description}</p>
      <p class="tooltip">
        <strong>Schedule:</strong> ${formatSchedule(details)}
        <span class="tooltip-text">Regular meetings at this time throughout the semester</span>
      </p>
      <div class="capacity-container ${capacityStatusClass}">
        <div class="capacity-bar-bg"><div class="capacity-bar-fill" style="width: ${capacityPercentage}%"></div></div>
        <div class="capacity-text"><span>${takenSpots} enrolled</span><span>${spotsLeft} spots left</span></div>
      </div>
      <div class="participants-list">
        <h5>Current Participants:</h5>
        <ul>
          ${details.participants
            .map((email) => `
              <li>
                ${email}
                ${currentUser ? `<span class="delete-participant tooltip" data-activity="${name}" data-email="${email}">✖<span class="tooltip-text">Unregister this student</span></span>` : ""}
              </li>`)
            .join("")}
        </ul>
      </div>
      <div class="activity-card-actions">
        ${currentUser
          ? `<button class="register-button" data-activity="${name}" ${isFull ? "disabled" : ""}>${isFull ? "Activity Full" : "Register Student"}</button>`
          : `<div class="auth-notice">Teachers can register students.</div>`}
      </div>
    `;

    activityCard.querySelectorAll(".delete-participant").forEach((button) => {
      button.addEventListener("click", handleUnregister);
    });

    if (currentUser && !isFull) {
      activityCard.querySelector(".register-button").addEventListener("click", () => {
        openRegistrationModal(name);
      });
    }

    activitiesList.appendChild(activityCard);
  }

  function displayFilteredActivities() {
    activitiesList.innerHTML = "";
    const filteredActivities = {};

    Object.entries(allActivities).forEach(([name, details]) => {
      const activityType = getActivityType(name, details.description);
      if (currentFilter !== "all" && activityType !== currentFilter) {
        return;
      }

      if (currentTimeRange === "weekend" && details.schedule_details) {
        const isWeekendActivity = details.schedule_details.days.some((day) => timeRanges.weekend.days.includes(day));
        if (!isWeekendActivity) {
          return;
        }
      }

      const searchableContent = [name.toLowerCase(), details.description.toLowerCase(), formatSchedule(details).toLowerCase()].join(" ");
      if (searchQuery && !searchableContent.includes(searchQuery.toLowerCase())) {
        return;
      }

      filteredActivities[name] = details;
    });

    if (!Object.keys(filteredActivities).length) {
      activitiesList.innerHTML = `<div class="no-results"><h4>No activities found</h4><p>Try adjusting your search or filter criteria</p></div>`;
      return;
    }

    Object.entries(filteredActivities).forEach(([name, details]) => {
      renderActivityCard(name, details);
    });
  }

  async function fetchActiveAnnouncements() {
    try {
      const response = await fetch("/announcements");
      if (!response.ok) {
        throw new Error("Unable to load announcements");
      }

      const announcements = await response.json();
      renderActiveAnnouncements(announcements);
    } catch (error) {
      announcementsList.innerHTML = "<p class=\"announcement-empty\">Unable to load announcements at the moment.</p>";
      console.error("Error fetching announcements:", error);
    }
  }

  function renderActiveAnnouncements(announcements) {
    announcementsList.innerHTML = "";

    if (!announcements.length) {
      announcementsList.innerHTML = "<p class=\"announcement-empty\">No active announcements right now.</p>";
      return;
    }

    announcements.forEach((announcement) => {
      const item = document.createElement("article");
      item.className = "announcement-item";
      item.innerHTML = `
        <p>${announcement.message}</p>
        <div class="announcement-meta">
          <span>Starts: ${announcement.starts_at ? formatAnnouncementDate(announcement.starts_at) : "Now"}</span>
          <span>Expires: ${formatAnnouncementDate(announcement.expires_at)}</span>
        </div>
      `;
      announcementsList.appendChild(item);
    });
  }

  async function fetchAllAnnouncements() {
    if (!currentUser) {
      return;
    }

    try {
      const response = await fetch(`/announcements/all?teacher_username=${encodeURIComponent(currentUser.username)}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to load announcements");
      }

      managedAnnouncements = result;
      renderAnnouncementAdminList();
    } catch (error) {
      announcementAdminList.innerHTML = "<p class=\"announcement-empty\">Could not load announcements.</p>";
      showAnnouncementAdminMessage(error.message || "Failed to load announcements", "error");
    }
  }

  function renderAnnouncementAdminList() {
    announcementAdminList.innerHTML = "";
    if (!managedAnnouncements.length) {
      announcementAdminList.innerHTML = "<p class=\"announcement-empty\">No announcements yet. Add your first one.</p>";
      return;
    }

    managedAnnouncements.forEach((announcement) => {
      const row = document.createElement("div");
      row.className = `announcement-admin-item ${isAnnouncementActive(announcement) ? "is-active" : "is-inactive"}`;
      row.innerHTML = `
        <div>
          <p class="announcement-admin-message">${announcement.message}</p>
          <p class="announcement-admin-dates">${announcement.starts_at ? `Starts ${formatAnnouncementDate(announcement.starts_at)}` : "Starts immediately"} · Expires ${formatAnnouncementDate(announcement.expires_at)}</p>
        </div>
        <div class="announcement-admin-actions">
          <button type="button" class="announcement-edit-button" data-id="${announcement.id}">Edit</button>
          <button type="button" class="announcement-delete-button" data-id="${announcement.id}">Delete</button>
        </div>
      `;

      row.querySelector(".announcement-edit-button").addEventListener("click", () => {
        setAnnouncementForm(announcement);
      });

      row.querySelector(".announcement-delete-button").addEventListener("click", () => {
        showConfirmationDialog(
          "Delete this announcement?",
          () => deleteAnnouncement(announcement.id)
        );
      });

      announcementAdminList.appendChild(row);
    });
  }

  async function saveAnnouncement(event) {
    event.preventDefault();
    if (!currentUser) {
      showAnnouncementAdminMessage("Sign in to manage announcements.", "error");
      return;
    }

    const payload = buildAnnouncementPayload();
    if (!payload.message) {
      showAnnouncementAdminMessage("Message is required.", "error");
      return;
    }

    if (announcementStartsAtInput.value && announcementExpiresAtInput.value && announcementStartsAtInput.value > announcementExpiresAtInput.value) {
      showAnnouncementAdminMessage("Start date must be before expiration date.", "error");
      return;
    }

    const announcementId = announcementIdInput.value;
    const endpoint = announcementId
      ? `/announcements/${encodeURIComponent(announcementId)}?teacher_username=${encodeURIComponent(currentUser.username)}`
      : `/announcements?teacher_username=${encodeURIComponent(currentUser.username)}`;
    const method = announcementId ? "PUT" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Failed to save announcement");
      }

      showAnnouncementAdminMessage(announcementId ? "Announcement updated." : "Announcement created.", "success");
      clearAnnouncementForm();
      await fetchAllAnnouncements();
      await fetchActiveAnnouncements();
    } catch (error) {
      showAnnouncementAdminMessage(error.message || "Failed to save announcement", "error");
    }
  }

  async function deleteAnnouncement(announcementId) {
    if (!currentUser) {
      showAnnouncementAdminMessage("Sign in to manage announcements.", "error");
      return;
    }

    try {
      const response = await fetch(
        `/announcements/${encodeURIComponent(announcementId)}?teacher_username=${encodeURIComponent(currentUser.username)}`,
        { method: "DELETE" }
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Failed to delete announcement");
      }

      showAnnouncementAdminMessage("Announcement deleted.", "success");
      if (announcementIdInput.value === announcementId) {
        clearAnnouncementForm();
      }
      await fetchAllAnnouncements();
      await fetchActiveAnnouncements();
    } catch (error) {
      showAnnouncementAdminMessage(error.message || "Failed to delete announcement", "error");
    }
  }

  function showConfirmationDialog(message, confirmCallback) {
    let confirmDialog = document.getElementById("confirm-dialog");
    if (!confirmDialog) {
      confirmDialog = document.createElement("div");
      confirmDialog.id = "confirm-dialog";
      confirmDialog.className = "modal hidden";
      confirmDialog.innerHTML = `
        <div class="modal-content">
          <h3>Confirm Action</h3>
          <p id="confirm-message"></p>
          <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;">
            <button id="cancel-button" class="cancel-btn">Cancel</button>
            <button id="confirm-button" class="confirm-btn">Confirm</button>
          </div>
        </div>
      `;
      document.body.appendChild(confirmDialog);

      const cancelBtn = confirmDialog.querySelector("#cancel-button");
      const confirmBtn = confirmDialog.querySelector("#confirm-button");
      cancelBtn.style.backgroundColor = "#f1f1f1";
      cancelBtn.style.color = "#333";
      confirmBtn.style.backgroundColor = "#dc3545";
      confirmBtn.style.color = "white";
    }

    document.getElementById("confirm-message").textContent = message;
    confirmDialog.classList.remove("hidden");
    setTimeout(() => confirmDialog.classList.add("show"), 10);

    const cancelButton = document.getElementById("cancel-button");
    const confirmButton = document.getElementById("confirm-button");
    const newCancelButton = cancelButton.cloneNode(true);
    const newConfirmButton = confirmButton.cloneNode(true);
    cancelButton.parentNode.replaceChild(newCancelButton, cancelButton);
    confirmButton.parentNode.replaceChild(newConfirmButton, confirmButton);

    newCancelButton.addEventListener("click", () => {
      confirmDialog.classList.remove("show");
      setTimeout(() => confirmDialog.classList.add("hidden"), 300);
    });

    newConfirmButton.addEventListener("click", () => {
      confirmCallback();
      confirmDialog.classList.remove("show");
      setTimeout(() => confirmDialog.classList.add("hidden"), 300);
    });
  }

  async function handleUnregister(event) {
    if (!currentUser) {
      showMessage("You must be logged in as a teacher to unregister students.", "error");
      return;
    }

    const activity = event.target.dataset.activity;
    const email = event.target.dataset.email;

    showConfirmationDialog(`Are you sure you want to unregister ${email} from ${activity}?`, async () => {
      try {
        const response = await fetch(
          `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}&teacher_username=${encodeURIComponent(currentUser.username)}`,
          { method: "POST" }
        );

        const result = await response.json();
        if (response.ok) {
          showMessage(result.message, "success");
          fetchActivities();
        } else {
          showMessage(result.detail || "An error occurred", "error");
        }
      } catch (error) {
        showMessage("Failed to unregister. Please try again.", "error");
        console.error("Error unregistering:", error);
      }
    });
  }

  loginButton.addEventListener("click", openLoginModal);
  manageAnnouncementsButton.addEventListener("click", openAnnouncementsModal);
  logoutButton.addEventListener("click", logout);
  closeLoginModal.addEventListener("click", closeLoginModalHandler);
  closeRegistrationModal.addEventListener("click", closeRegistrationModalHandler);
  closeAnnouncementsModal.addEventListener("click", closeAnnouncementsModalHandler);
  announcementForm.addEventListener("submit", saveAnnouncement);
  resetAnnouncementFormButton.addEventListener("click", clearAnnouncementForm);

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    await login(username, password);
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentUser) {
      showMessage("You must be logged in as a teacher to register students.", "error");
      return;
    }

    const email = document.getElementById("email").value;
    const activity = activityInput.value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}&teacher_username=${encodeURIComponent(currentUser.username)}`,
        { method: "POST" }
      );
      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        closeRegistrationModalHandler();
        fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  searchInput.addEventListener("input", (event) => {
    searchQuery = event.target.value;
    displayFilteredActivities();
  });

  searchButton.addEventListener("click", (event) => {
    event.preventDefault();
    searchQuery = searchInput.value;
    displayFilteredActivities();
  });

  categoryFilters.forEach((button) => {
    button.addEventListener("click", () => {
      categoryFilters.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      currentFilter = button.dataset.category;
      displayFilteredActivities();
    });
  });

  dayFilters.forEach((button) => {
    button.addEventListener("click", () => {
      dayFilters.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      currentDay = button.dataset.day;
      fetchActivities();
    });
  });

  timeFilters.forEach((button) => {
    button.addEventListener("click", () => {
      timeFilters.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");
      currentTimeRange = button.dataset.time;
      fetchActivities();
    });
  });

  window.addEventListener("click", (event) => {
    if (event.target === loginModal) {
      closeLoginModalHandler();
    }
    if (event.target === registrationModal) {
      closeRegistrationModalHandler();
    }
    if (event.target === announcementsModal) {
      closeAnnouncementsModalHandler();
    }

    const confirmDialog = document.getElementById("confirm-dialog");
    if (confirmDialog && event.target === confirmDialog) {
      confirmDialog.classList.remove("show");
      setTimeout(() => confirmDialog.classList.add("hidden"), 300);
    }
  });

  window.activityFilters = {
    setDayFilter(day) {
      currentDay = day;
      dayFilters.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.day === day);
      });
      fetchActivities();
    },
    setTimeRangeFilter(timeRange) {
      currentTimeRange = timeRange;
      timeFilters.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.time === timeRange);
      });
      fetchActivities();
    },
  };

  checkAuthentication();
  initializeFilters();
  fetchActivities();
  fetchActiveAnnouncements();
});
