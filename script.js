"use strict";

document.addEventListener("DOMContentLoaded", function () {
  var menuButton = document.querySelector(".menu-toggle");
  var navigation = document.querySelector(".primary-nav");

  if (menuButton && navigation) {
    menuButton.addEventListener("click", function () {
      var isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      navigation.classList.toggle("is-open", !isOpen);
    });
  }

  var tipButton = document.getElementById("new-tip");
  var tipText = document.getElementById("daily-tip");
  if (tipButton && tipText) {
    var tips = [
      "Talking, smiling and responding to your baby's sounds are wonderful ways to build connection.",
      "A few minutes of face-to-face play can be a lovely way to connect. Follow your baby's cues.",
      "You don't need special toys to play. Your voice, a smile and a safe space are a great start.",
      "It's okay to take a pause when baby needs a break. Quiet moments count, too."
    ];
    tipButton.addEventListener("click", function () {
      var currentTip = tipText.textContent;
      var nextTips = tips.filter(function (tip) { return tip !== currentTip; });
      tipText.textContent = nextTips[Math.floor(Math.random() * nextTips.length)];
    });
  }

  var ageFilter = document.getElementById("age-filter");
  var milestoneRows = document.querySelectorAll("#milestone-list tr");
  var milestoneCount = document.getElementById("milestone-count");
  if (ageFilter && milestoneRows.length && milestoneCount) {
    ageFilter.addEventListener("change", function () {
      var selectedAge = ageFilter.value;
      var visibleCount = 0;
      milestoneRows.forEach(function (row) {
        var matches = selectedAge === "all" || row.getAttribute("data-age") === selectedAge;
        row.hidden = !matches;
        if (matches) visibleCount += 1;
      });
      milestoneCount.textContent = selectedAge === "all"
        ? "Showing all " + visibleCount + " milestones"
        : "Showing " + visibleCount + " milestones";
    });
  }

  var bedtimeFilter = document.getElementById("bedtime-filter");
  var bedtimeCards = document.querySelectorAll(".bedtime-card");
  if (bedtimeFilter && bedtimeCards.length) {
    bedtimeFilter.addEventListener("change", function () {
      bedtimeCards.forEach(function (card) {
        card.hidden = bedtimeFilter.value !== "all" && card.getAttribute("data-kind") !== bedtimeFilter.value;
      });
    });
  }

  var readAloudButtons = document.querySelectorAll("[data-read-aloud]");
  var bedtimeStatus = document.getElementById("bedtime-status");
  if (readAloudButtons.length && bedtimeStatus) {
    var activeReadButton = null;
    var currentUtterance = null;

    function resetReadButton() {
      if (activeReadButton) activeReadButton.innerHTML = 'Read aloud <span aria-hidden="true">↗</span>';
      activeReadButton = null;
      currentUtterance = null;
    }

    readAloudButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== "function") {
          bedtimeStatus.textContent = "Read-aloud is not available in this browser. You can still read or sing the words together.";
          return;
        }
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          var wasActive = activeReadButton === button;
          window.speechSynthesis.cancel();
          resetReadButton();
          if (wasActive) {
            bedtimeStatus.textContent = "Read-aloud stopped.";
            return;
          }
        }
        var textElement = document.getElementById(button.getAttribute("data-read-aloud"));
        if (!textElement) {
          bedtimeStatus.textContent = "This selection could not be opened.";
          return;
        }
        var title = button.closest(".bedtime-card").querySelector("h3").textContent;
        var utterance = new window.SpeechSynthesisUtterance(textElement.innerText);
        currentUtterance = utterance;
        activeReadButton = button;
        button.textContent = "Stop reading";
        bedtimeStatus.textContent = "Reading: " + title;
        utterance.onend = function () {
          if (currentUtterance !== utterance) return;
          resetReadButton();
          bedtimeStatus.textContent = "Finished reading: " + title;
        };
        utterance.onerror = function (event) {
          if (currentUtterance !== utterance) return;
          console.warn("Bedtime read-aloud could not be completed.", event);
          resetReadButton();
          bedtimeStatus.textContent = "Read-aloud stopped or could not finish. You can still read the words on screen.";
        };
        try {
          window.speechSynthesis.speak(utterance);
        } catch (error) {
          console.warn("Bedtime read-aloud could not start.", error);
          resetReadButton();
          bedtimeStatus.textContent = "Read-aloud could not start. You can still read the words on screen.";
        }
      });
    });
  }

  var careTrackerForm = document.getElementById("care-tracker-form");
  if (careTrackerForm) {
    var careTrackerKey = "littleStepsCareLogsV1";
    var trackerLabels = {
      feeding: "Feeding",
      sleep: "Sleep",
      diaper: "Diaper change",
      pumping: "Pumping",
      medicine: "Medicine"
    };
    var careLogs = [];
    var trackerKind = document.getElementById("tracker-kind");
    var trackerFilter = document.getElementById("tracker-kind-filter");
    var trackerDateFilter = document.getElementById("tracker-date-filter");
    var trackerStatus = document.getElementById("tracker-status");

    function localDateTimeValue(date) {
      var current = date || new Date();
      return current.getFullYear() + "-" + String(current.getMonth() + 1).padStart(2, "0")
        + "-" + String(current.getDate()).padStart(2, "0") + "T"
        + String(current.getHours()).padStart(2, "0") + ":" + String(current.getMinutes()).padStart(2, "0");
    }

    function validLocalDateTime(value) {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
      var date = new Date(value);
      return Number.isFinite(date.getTime()) && localDateTimeValue(date) === value;
    }

    function validCareLog(entry) {
      if (!entry || typeof entry.id !== "string"
        || !Object.prototype.hasOwnProperty.call(trackerLabels, entry.kind)
        || !validLocalDateTime(entry.eventAt)
        || !entry.details || typeof entry.details !== "object"
        || typeof entry.note !== "string") return false;
      var details = entry.details;
      if (entry.kind === "feeding") {
        return typeof details.type === "string"
          && ["mL", "oz", "g"].indexOf(details.unit) !== -1
          && (details.amount === null || (Number.isFinite(details.amount) && details.amount > 0))
          && (details.duration === null || (Number.isInteger(details.duration) && details.duration >= 1 && details.duration <= 600));
      }
      if (entry.kind === "sleep") {
        return validLocalDateTime(details.start) && validLocalDateTime(details.end)
          && details.start === entry.eventAt && new Date(details.end) > new Date(details.start);
      }
      if (entry.kind === "diaper") {
        return typeof details.type === "string";
      }
      if (entry.kind === "pumping") {
        return ["mL", "oz"].indexOf(details.unit) !== -1
          && (details.amount === null || (Number.isFinite(details.amount) && details.amount > 0));
      }
      return typeof details.name === "string" && details.name.length > 0
        && typeof details.amount === "string";
    }

    function formatLocalDateTime(value, options) {
      if (!validLocalDateTime(value)) return "Time not available";
      return new Intl.DateTimeFormat(undefined, options || { hour: "numeric", minute: "2-digit" })
        .format(new Date(value));
    }

    function readCareLogs() {
      try {
        var stored = localStorage.getItem(careTrackerKey);
        if (!stored) return [];
        var parsed = JSON.parse(stored);
        if (!Array.isArray(parsed)) throw new Error("Saved care tracker data is not a list.");
        return parsed.filter(validCareLog);
      } catch (error) {
        console.warn("Care tracker entries could not be read.", error);
        trackerStatus.textContent = "Saved tracker data could not be read. Previous entries may be unavailable.";
        return [];
      }
    }

    function saveCareLogs() {
      try {
        localStorage.setItem(careTrackerKey, JSON.stringify(careLogs));
        return true;
      } catch (error) {
        console.warn("Care tracker entries could not be saved.", error);
        trackerStatus.textContent = "This entry could not be saved in this browser. Check storage availability and try again.";
        return false;
      }
    }

    function getSelectedDay() {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(trackerDateFilter.value)) {
        trackerDateFilter.value = localDateTimeValue().slice(0, 10);
      }
      return trackerDateFilter.value;
    }

    function entriesForDay(day) {
      return careLogs.filter(function (entry) { return entry.eventAt.slice(0, 10) === day; });
    }

    function renderTrackerSummary() {
      var dayEntries = entriesForDay(getSelectedDay());
      ["feeding", "sleep", "diaper", "pumping", "medicine"].forEach(function (kind) {
        document.getElementById("summary-" + kind).textContent = String(
          dayEntries.filter(function (entry) { return entry.kind === kind; }).length
        );
      });
    }

    function appendLogLine(container, text) {
      var line = document.createElement("p");
      line.textContent = text;
      container.appendChild(line);
    }

    function renderCareLogs() {
      var list = document.getElementById("tracker-log-list");
      var empty = document.getElementById("tracker-empty");
      var count = document.getElementById("tracker-history-count");
      var day = getSelectedDay();
      var dayEntries = entriesForDay(day);
      var kind = trackerFilter.value;
      var visibleEntries = dayEntries.filter(function (entry) {
        return kind === "all" || entry.kind === kind;
      }).sort(function (a, b) { return b.eventAt.localeCompare(a.eventAt); });
      list.replaceChildren();
      count.textContent = visibleEntries.length + (visibleEntries.length === 1 ? " entry" : " entries")
        + " for " + new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(day + "T12:00:00"));
      empty.hidden = visibleEntries.length > 0;
      empty.textContent = dayEntries.length && !visibleEntries.length
        ? "No " + (trackerLabels[kind] || "matching") + " entries for this day."
        : "Your entries will appear here. Add the first one whenever you're ready.";

      visibleEntries.forEach(function (entry) {
        var item = document.createElement("li");
        item.className = "tracker-log-item";
        var time = document.createElement("time");
        time.className = "tracker-log-time";
        time.dateTime = entry.eventAt;
        var timeText = document.createElement("strong");
        timeText.textContent = formatLocalDateTime(entry.eventAt);
        time.appendChild(timeText);

        var details = document.createElement("div");
        details.className = "tracker-log-details";
        var category = document.createElement("p");
        category.className = "tracker-log-kind";
        category.textContent = trackerLabels[entry.kind];
        details.appendChild(category);
        var heading = document.createElement("h4");
        var subline = "";
        if (entry.kind === "feeding") {
          heading.textContent = entry.details.type || "Feed";
          var portions = [];
          if (entry.details.amount !== null && entry.details.amount !== undefined) {
            portions.push(entry.details.amount + " " + entry.details.unit);
          }
          if (entry.details.duration) portions.push(entry.details.duration + " min");
          subline = portions.join(" · ");
        } else if (entry.kind === "sleep") {
          heading.textContent = "Sleep session";
          var minutes = Math.round((new Date(entry.details.end) - new Date(entry.details.start)) / 60000);
          subline = "Woke at " + formatLocalDateTime(entry.details.end) + " · "
            + Math.floor(minutes / 60) + " hr" + (minutes % 60 ? " " + minutes % 60 + " min" : "");
        } else if (entry.kind === "diaper") {
          heading.textContent = entry.details.type || "Change";
        } else if (entry.kind === "pumping") {
          heading.textContent = "Pumping session";
          if (entry.details.amount !== null && entry.details.amount !== undefined) {
            subline = entry.details.amount + " " + entry.details.unit;
          }
        } else {
          heading.textContent = entry.details.name || "Medicine recorded";
          if (entry.details.amount) subline = "Amount recorded: " + entry.details.amount;
        }
        details.appendChild(heading);
        if (subline) appendLogLine(details, subline);
        if (entry.note) appendLogLine(details, entry.note);

        var remove = document.createElement("button");
        remove.className = "tracker-remove";
        remove.type = "button";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", "Remove " + trackerLabels[entry.kind] + " entry at " + formatLocalDateTime(entry.eventAt));
        remove.setAttribute("data-remove-care-log", entry.id);
        item.append(time, details, remove);
        list.appendChild(item);
      });

      document.querySelectorAll("[data-tracker-filter]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.getAttribute("data-tracker-filter") === kind));
      });
      renderTrackerSummary();
    }

    function showTrackerFields() {
      var selected = trackerKind.value;
      careTrackerForm.querySelectorAll("[data-tracker-fields]").forEach(function (panel) {
        panel.hidden = panel.getAttribute("data-tracker-fields") !== selected;
      });
      careTrackerForm.querySelectorAll("[aria-invalid='true']").forEach(function (input) {
        input.removeAttribute("aria-invalid");
      });
      trackerStatus.textContent = "";
    }

    function validateCareEntry(kind) {
      var errors = [];
      function requireDateTime(id, label) {
        var input = document.getElementById(id);
        if (!validLocalDateTime(input.value)) {
          errors.push({ input: input, message: "Enter a valid " + label.toLowerCase() + "." });
        } else if (input.value > localDateTimeValue()) {
          errors.push({ input: input, message: label + " cannot be in the future." });
        }
      }
      function optionalPositiveNumber(id, label, maximum) {
        var input = document.getElementById(id);
        if (!input.value) return null;
        var value = Number(input.value);
        if (!Number.isFinite(value) || value <= 0 || value > maximum) {
          errors.push({ input: input, message: label + " must be greater than zero and no more than " + maximum + "." });
          return null;
        }
        return value;
      }

      if (kind === "feeding") {
        requireDateTime("feed-time", "Feed time");
        var durationInput = document.getElementById("feed-duration");
        if (durationInput.value) {
          var duration = Number(durationInput.value);
          if (!Number.isInteger(duration) || duration < 1 || duration > 600) {
            errors.push({ input: durationInput, message: "Duration must be between 1 and 600 minutes." });
          }
        }
        optionalPositiveNumber("feed-amount", "Amount", 5000);
      } else if (kind === "sleep") {
        requireDateTime("sleep-start", "Sleep start");
        requireDateTime("sleep-end", "Wake time");
        var startInput = document.getElementById("sleep-start");
        var endInput = document.getElementById("sleep-end");
        if (validLocalDateTime(startInput.value) && validLocalDateTime(endInput.value)
          && new Date(endInput.value) <= new Date(startInput.value)) {
          errors.push({ input: endInput, message: "Wake time must be after sleep start." });
        }
      } else if (kind === "diaper") {
        requireDateTime("diaper-time", "Change time");
      } else if (kind === "pumping") {
        requireDateTime("pump-time", "Pumping time");
        optionalPositiveNumber("pump-amount", "Amount", 5000);
      } else if (kind === "medicine") {
        requireDateTime("medicine-time", "Medicine time");
        var medicineName = document.getElementById("medicine-name");
        if (!medicineName.value.trim()) errors.push({ input: medicineName, message: "Enter the medicine name from the care instructions." });
      }

      careTrackerForm.querySelectorAll("input, select, textarea").forEach(function (input) {
        input.removeAttribute("aria-invalid");
      });
      errors.forEach(function (error) { error.input.setAttribute("aria-invalid", "true"); });
      if (errors.length) {
        errors[0].input.focus();
        trackerStatus.textContent = errors.map(function (error) { return error.message; }).join(" ");
        return false;
      }
      return true;
    }

    careTrackerForm.addEventListener("change", function (event) {
      if (event.target.matches("input, select, textarea")) event.target.removeAttribute("aria-invalid");
    });
    careTrackerForm.addEventListener("input", function (event) {
      if (event.target.matches("input, select, textarea")) event.target.removeAttribute("aria-invalid");
    });
    trackerKind.addEventListener("change", showTrackerFields);
    careTrackerForm.addEventListener("submit", function (event) {
      event.preventDefault();
      trackerStatus.textContent = "";
      var kind = trackerKind.value;
      if (!validateCareEntry(kind)) return;

      var entry = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        kind: kind,
        eventAt: "",
        details: {},
        note: document.getElementById("tracker-note").value.trim()
      };
      if (kind === "feeding") {
        entry.eventAt = document.getElementById("feed-time").value;
        entry.details = {
          type: document.getElementById("feed-type").value,
          amount: document.getElementById("feed-amount").value ? Number(document.getElementById("feed-amount").value) : null,
          unit: document.getElementById("feed-unit").value,
          duration: document.getElementById("feed-duration").value ? Number(document.getElementById("feed-duration").value) : null
        };
      } else if (kind === "sleep") {
        entry.eventAt = document.getElementById("sleep-start").value;
        entry.details = {
          start: document.getElementById("sleep-start").value,
          end: document.getElementById("sleep-end").value
        };
      } else if (kind === "diaper") {
        entry.eventAt = document.getElementById("diaper-time").value;
        entry.details = { type: document.getElementById("diaper-type").value };
      } else if (kind === "pumping") {
        entry.eventAt = document.getElementById("pump-time").value;
        entry.details = {
          amount: document.getElementById("pump-amount").value ? Number(document.getElementById("pump-amount").value) : null,
          unit: document.getElementById("pump-unit").value
        };
      } else {
        entry.eventAt = document.getElementById("medicine-time").value;
        entry.details = {
          name: document.getElementById("medicine-name").value.trim(),
          amount: document.getElementById("medicine-amount").value.trim()
        };
      }

      careLogs.push(entry);
      if (saveCareLogs()) {
        trackerDateFilter.value = entry.eventAt.slice(0, 10);
        trackerFilter.value = "all";
        careTrackerForm.reset();
        ["feed-time", "sleep-start", "sleep-end", "diaper-time", "pump-time", "medicine-time"].forEach(function (id) {
          document.getElementById(id).value = localDateTimeValue();
        });
        showTrackerFields();
        renderCareLogs();
        trackerStatus.textContent = trackerLabels[kind] + " entry saved on this device.";
      } else {
        careLogs = careLogs.filter(function (saved) { return saved.id !== entry.id; });
        renderCareLogs();
      }
    });

    trackerFilter.addEventListener("change", renderCareLogs);
    trackerDateFilter.addEventListener("change", renderCareLogs);
    document.querySelectorAll("[data-tracker-filter]").forEach(function (button) {
      button.addEventListener("click", function () {
        trackerFilter.value = button.getAttribute("data-tracker-filter");
        renderCareLogs();
        document.getElementById("tracker-history-title").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    document.getElementById("tracker-log-list").addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove-care-log]");
      if (!button) return;
      var removedId = button.getAttribute("data-remove-care-log");
      var previousLogs = careLogs;
      careLogs = careLogs.filter(function (entry) { return entry.id !== removedId; });
      if (saveCareLogs()) {
        renderCareLogs();
        trackerStatus.textContent = "Entry removed from this device.";
      } else {
        careLogs = previousLogs;
        renderCareLogs();
      }
    });

    var initialDateTime = localDateTimeValue();
    ["feed-time", "sleep-start", "sleep-end", "diaper-time", "pump-time", "medicine-time"].forEach(function (id) {
      var input = document.getElementById(id);
      input.value = initialDateTime;
      input.max = initialDateTime;
    });
    trackerDateFilter.value = initialDateTime.slice(0, 10);
    showTrackerFields();
    careLogs = readCareLogs();
    renderCareLogs();
  }

  var checklistInputs = document.querySelectorAll("[data-check]");
  var progressText = document.getElementById("check-progress");
  var progressBar = document.getElementById("check-progress-bar");
  var resetButton = document.getElementById("reset-checklist");
  var storageKey = "littleStepsChecklist";

  function updateChecklistProgress() {
    if (!progressText || !progressBar) return;
    var completed = Array.prototype.filter.call(checklistInputs, function (input) { return input.checked; }).length;
    progressText.textContent = completed + " of " + checklistInputs.length + " complete";
    progressBar.value = completed;
    progressBar.setAttribute("aria-label", completed + " of " + checklistInputs.length + " care reminders complete");
  }

  if (checklistInputs.length && progressText && progressBar) {
    var savedChecks = {};
    try {
      savedChecks = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
      console.warn("Saved checklist data could not be read.", error);
    }
    checklistInputs.forEach(function (input) {
      input.checked = savedChecks[input.getAttribute("data-check")] === true;
      input.addEventListener("change", function () {
        var currentChecks = {};
        checklistInputs.forEach(function (item) { currentChecks[item.getAttribute("data-check")] = item.checked; });
        try {
          localStorage.setItem(storageKey, JSON.stringify(currentChecks));
        } catch (error) {
          console.warn("Checklist changes could not be saved in this browser.", error);
        }
        updateChecklistProgress();
      });
    });
    updateChecklistProgress();
  }

  if (resetButton && checklistInputs.length) {
    resetButton.addEventListener("click", function () {
      checklistInputs.forEach(function (input) { input.checked = false; });
      try {
        localStorage.removeItem(storageKey);
      } catch (error) {
        console.warn("Saved checklist data could not be cleared.", error);
      }
      updateChecklistProgress();
    });
  }

  var messageInput = document.getElementById("message");
  var messageCount = document.getElementById("message-count");
  if (messageInput && messageCount) {
    messageInput.addEventListener("input", function () {
      messageCount.textContent = messageInput.value.length + " / 500";
    });
  }

  var questionForm = document.getElementById("question-form");
  if (questionForm) {
    var nameInput = document.getElementById("parent-name");
    var emailInput = document.getElementById("email");
    var formResult = document.getElementById("form-result");

    function setFieldError(input, errorId, message) {
      var errorElement = document.getElementById(errorId);
      errorElement.textContent = message;
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    questionForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var valid = true;
      var nameValue = nameInput.value.trim();
      var emailValue = emailInput.value.trim();
      var messageValue = messageInput.value.trim();

      if (nameValue.length < 2) {
        setFieldError(nameInput, "name-error", "Please enter at least 2 characters for your name.");
        valid = false;
      } else {
        setFieldError(nameInput, "name-error", "");
      }

      if (!emailInput.validity.valid || emailValue.length === 0) {
        setFieldError(emailInput, "email-error", "Please enter a valid email address.");
        valid = false;
      } else {
        setFieldError(emailInput, "email-error", "");
      }

      if (messageValue.length < 10) {
        setFieldError(messageInput, "message-error", "Please write at least 10 characters.");
        valid = false;
      } else {
        setFieldError(messageInput, "message-error", "");
      }

      formResult.textContent = valid
        ? "Your question looks ready to discuss with your care team. This demo did not send or save it."
        : "Please review the highlighted fields.";
      if (!valid) {
        var firstInvalid = questionForm.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
      }
    });
  }

  var profileWizard = document.getElementById("profile-wizard");
  if (profileWizard) {
    var growthStorageKey = "littleStepsGrowthTrackerV1";
    var wizardPanels = Array.prototype.slice.call(profileWizard.querySelectorAll("[data-wizard-step]"));
    var wizardIndicators = Array.prototype.slice.call(profileWizard.querySelectorAll("[data-step-indicator]"));
    var wizardStep = 1;
    var wizardNext = document.getElementById("wizard-next");
    var wizardBack = document.getElementById("wizard-back");
    var wizardSave = document.getElementById("wizard-save");
    var wizardStatus = document.getElementById("wizard-status");
    var savedProfile = document.getElementById("saved-profile");
    var profile = null;
    var immunizations = [];
    var measurements = [];
    var chartPoints = [];

    function showGrowthStatus(message) {
      var nodes = document.querySelectorAll(".growth-status, .wizard-status");
      nodes.forEach(function (node) { node.textContent = message; });
    }

    function readGrowthData() {
      try {
        var stored = localStorage.getItem(growthStorageKey);
        if (!stored) return { profile: null, immunizations: [], measurements: [] };
        var parsed = JSON.parse(stored);
        if (!parsed || typeof parsed !== "object"
          || (parsed.profile !== null && typeof parsed.profile !== "object")
          || !Array.isArray(parsed.immunizations)
          || !Array.isArray(parsed.measurements)) {
          throw new Error("Saved growth tracker data has an unexpected format.");
        }
        return parsed;
      } catch (error) {
        console.warn("Growth tracker data could not be read.", error);
        showGrowthStatus("Saved tracker data could not be read. You can continue, but previous records may be unavailable.");
        return { profile: null, immunizations: [], measurements: [] };
      }
    }

    function saveGrowthData() {
      try {
        localStorage.setItem(growthStorageKey, JSON.stringify({
          profile: profile,
          immunizations: immunizations,
          measurements: measurements
        }));
        return true;
      } catch (error) {
        console.warn("Growth tracker changes could not be saved.", error);
        showGrowthStatus("Changes could not be saved in this browser. Check storage availability and try again.");
        return false;
      }
    }

    function fieldError(input, message) {
      var errorElement = document.querySelector('[data-error-for="' + input.id + '"]');
      if (errorElement) errorElement.textContent = message;
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    function validDateValue(value) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      var parts = value.split("-").map(Number);
      var date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
      return date.getUTCFullYear() === parts[0]
        && date.getUTCMonth() === parts[1] - 1
        && date.getUTCDate() === parts[2];
    }

    function todayValue() {
      var now = new Date();
      return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")
        + "-" + String(now.getDate()).padStart(2, "0");
    }

    function parseDateValue(value) {
      var parts = value.split("-").map(Number);
      return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    }

    function formatDate(value) {
      if (!validDateValue(value)) return "Date not available";
      return new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })
        .format(parseDateValue(value));
    }

    function setWizardStep(nextStep) {
      wizardStep = nextStep;
      wizardPanels.forEach(function (panel) {
        panel.hidden = Number(panel.getAttribute("data-wizard-step")) !== wizardStep;
      });
      wizardIndicators.forEach(function (indicator) {
        var step = Number(indicator.getAttribute("data-step-indicator"));
        indicator.classList.toggle("is-current", step === wizardStep);
        indicator.classList.toggle("is-complete", step < wizardStep);
      });
      wizardBack.hidden = wizardStep === 1;
      wizardNext.hidden = wizardStep === 3;
      wizardSave.hidden = wizardStep !== 3;
      wizardStatus.textContent = "";
      if (wizardStep === 3) updateProfileReview();
    }

    function validateWizardStep(step) {
      var valid = true;
      var inputIds = step === 1 ? ["caregiver-name", "caregiver-role"] : ["child-name", "child-dob"];
      inputIds.forEach(function (id) {
        var input = document.getElementById(id);
        var value = input.value.trim();
        var message = "";
        if (!value) {
          message = "This field is required.";
        } else if (id === "caregiver-name" && value.length < 2) {
          message = "Enter at least 2 characters.";
        } else if (id === "child-dob" && !validDateValue(value)) {
          message = "Enter a valid date.";
        } else if (id === "child-dob" && value > todayValue()) {
          message = "Date of birth cannot be in the future.";
        }
        fieldError(input, message);
        if (message) valid = false;
      });
      if (!valid) {
        var firstInvalid = profileWizard.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
      }
      return valid;
    }

    function updateProfileReview() {
      document.getElementById("review-caregiver").textContent = document.getElementById("caregiver-name").value.trim();
      document.getElementById("review-role").textContent = document.getElementById("caregiver-role").value;
      document.getElementById("review-child").textContent = document.getElementById("child-name").value.trim();
      document.getElementById("review-dob").textContent = formatDate(document.getElementById("child-dob").value);
    }

    function renderProfile() {
      var setupIntro = document.getElementById("setup-intro");
      if (!profile) {
        savedProfile.hidden = true;
        setupIntro.hidden = false;
        profileWizard.hidden = false;
        document.getElementById("chart-child-name").textContent = "Your child";
        return;
      }
      document.getElementById("caregiver-name").value = profile.caregiverName;
      document.getElementById("caregiver-role").value = profile.caregiverRole;
      document.getElementById("child-name").value = profile.childName;
      document.getElementById("child-dob").value = profile.dateOfBirth;
      document.getElementById("saved-profile-title").textContent = profile.childName + "'s profile is ready";
      document.getElementById("saved-profile-detail").textContent = "Kept by " + profile.caregiverName
        + " (" + profile.caregiverRole.toLowerCase() + ") · Born " + formatDate(profile.dateOfBirth);
      document.getElementById("chart-child-name").textContent = profile.childName;
      setupIntro.hidden = true;
      profileWizard.hidden = true;
      savedProfile.hidden = false;
    }

    profileWizard.addEventListener("input", function (event) {
      if (event.target.matches("input, select")) fieldError(event.target, "");
    });

    wizardNext.addEventListener("click", async function () {
      if (!validateWizardStep(wizardStep)) return;
      wizardNext.disabled = true;
      wizardStatus.textContent = "Preparing the next step…";
      await Promise.resolve();
      setWizardStep(Math.min(3, wizardStep + 1));
      wizardNext.disabled = false;
    });

    wizardBack.addEventListener("click", async function () {
      wizardBack.disabled = true;
      wizardStatus.textContent = "Returning to the previous step…";
      await Promise.resolve();
      setWizardStep(Math.max(1, wizardStep - 1));
      wizardBack.disabled = false;
    });

    profileWizard.addEventListener("submit", function (event) {
      event.preventDefault();
      if (wizardStep !== 3) return;
      if (!validateWizardStep(1)) {
        setWizardStep(1);
        profileWizard.querySelector('[aria-invalid="true"]').focus();
        wizardStatus.textContent = "Please review the required profile details.";
        return;
      }
      if (!validateWizardStep(2)) {
        setWizardStep(2);
        profileWizard.querySelector('[aria-invalid="true"]').focus();
        wizardStatus.textContent = "Please review the required profile details.";
        return;
      }
      profile = {
        caregiverName: document.getElementById("caregiver-name").value.trim(),
        caregiverRole: document.getElementById("caregiver-role").value,
        childName: document.getElementById("child-name").value.trim(),
        dateOfBirth: document.getElementById("child-dob").value
      };
      if (saveGrowthData()) {
        renderProfile();
        renderMeasurements();
        wizardStatus.textContent = "Profile saved on this device.";
      }
    });

    document.getElementById("edit-profile").addEventListener("click", function () {
      document.getElementById("setup-intro").hidden = false;
      profileWizard.hidden = false;
      savedProfile.hidden = true;
      setWizardStep(1);
    });

    function makeEntryId() {
      return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }

    function setFormErrors(form, errors) {
      form.querySelectorAll("input, select, textarea").forEach(function (input) {
        fieldError(input, errors[input.id] || "");
      });
    }

    function renderSchedule() {
      var list = document.getElementById("schedule-list");
      var empty = document.getElementById("schedule-empty");
      var count = document.getElementById("schedule-count");
      var summary = document.getElementById("schedule-summary");
      list.replaceChildren();
      var sorted = immunizations.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
      count.textContent = String(sorted.length);
      summary.textContent = sorted.length ? sorted.length + (sorted.length === 1 ? " saved entry" : " saved entries") : "Your saved entries will appear here.";
      empty.hidden = sorted.length > 0;
      sorted.forEach(function (entry) {
        var item = document.createElement("li");
        item.className = "schedule-item";
        var date = parseDateValue(entry.date);
        var dateBlock = document.createElement("span");
        dateBlock.className = "schedule-date";
        var month = document.createElement("span");
        month.textContent = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" }).format(date);
        var day = document.createElement("strong");
        day.textContent = String(date.getUTCDate());
        dateBlock.append(month, day);
        var details = document.createElement("div");
        var name = document.createElement("h4");
        name.textContent = entry.name;
        var dateText = document.createElement("p");
        dateText.textContent = formatDate(entry.date) + (entry.note ? " · " + entry.note : "");
        var status = document.createElement("span");
        status.className = "schedule-state" + (entry.status === "completed" ? " is-complete" : "");
        status.textContent = entry.status === "completed" ? "Completed" : "Planned";
        details.append(name, dateText, status);
        var remove = document.createElement("button");
        remove.className = "entry-remove";
        remove.type = "button";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", "Remove " + entry.name + " entry");
        remove.setAttribute("data-remove-immunization", entry.id);
        item.append(dateBlock, details, remove);
        list.appendChild(item);
      });
    }

    var immunizationForm = document.getElementById("immunization-form");
    immunizationForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var nameInput = document.getElementById("vaccine-name");
      var dateInput = document.getElementById("vaccine-date");
      var noteInput = document.getElementById("vaccine-note");
      var errors = {};
      if (!nameInput.value.trim()) errors[nameInput.id] = "Enter the name provided by your care team.";
      if (!validDateValue(dateInput.value)) errors[dateInput.id] = "Enter a valid date.";
      setFormErrors(immunizationForm, errors);
      if (Object.keys(errors).length) {
        immunizationForm.querySelector('[aria-invalid="true"]').focus();
        return;
      }
      if (!profile) {
        document.getElementById("immunization-status").textContent = "Set up the child profile before adding personal reminders.";
        return;
      }
      var entry = {
        id: makeEntryId(),
        name: nameInput.value.trim(),
        date: dateInput.value,
        status: document.getElementById("vaccine-status").value,
        note: noteInput.value.trim()
      };
      immunizations.push(entry);
      if (saveGrowthData()) {
        renderSchedule();
        immunizationForm.reset();
        document.getElementById("immunization-status").textContent = "Reminder added to this device.";
      } else {
        immunizations = immunizations.filter(function (item) { return item.id !== entry.id; });
        renderSchedule();
      }
    });

    document.getElementById("schedule-list").addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove-immunization]");
      if (!button) return;
      var previous = immunizations;
      immunizations = immunizations.filter(function (entry) {
        return entry.id !== button.getAttribute("data-remove-immunization");
      });
      if (saveGrowthData()) {
        renderSchedule();
        document.getElementById("immunization-status").textContent = "Reminder removed.";
      } else {
        immunizations = previous;
        renderSchedule();
      }
    });

    var metricLabels = {
      weight: { label: "Weight", unit: "kg" },
      length: { label: "Length", unit: "cm" },
      head: { label: "Head circumference", unit: "cm" }
    };

    function ageInMonths(dateValue) {
      if (!profile || !validDateValue(dateValue) || !validDateValue(profile.dateOfBirth)) return null;
      return (parseDateValue(dateValue) - parseDateValue(profile.dateOfBirth)) / 86400000 / 30.4375;
    }

    function formatPercentile(value) {
      var number = Number(value);
      var lastTwo = Math.floor(number) % 100;
      var suffix = lastTwo >= 11 && lastTwo <= 13 ? "th"
        : Math.floor(number) % 10 === 1 ? "st"
          : Math.floor(number) % 10 === 2 ? "nd"
            : Math.floor(number) % 10 === 3 ? "rd" : "th";
      return number.toLocaleString(undefined, { maximumFractionDigits: 1 }) + suffix;
    }

    function completedAgeMonths(dateValue) {
      var value = ageInMonths(dateValue);
      if (value === null) return "—";
      return value < 0 ? "Before DOB" : Math.floor(value) + " mo";
    }

    function renderMeasurements() {
      var body = document.getElementById("measurement-list");
      var empty = document.getElementById("measurement-empty");
      var count = document.getElementById("measurement-count");
      body.replaceChildren();
      var sorted = measurements.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
      count.textContent = sorted.length + (sorted.length === 1 ? " entry" : " entries");
      empty.hidden = sorted.length > 0;
      sorted.forEach(function (entry) {
        var row = document.createElement("tr");
        var values = [
          { label: "Date", value: formatDate(entry.date) },
          { label: "Age", value: completedAgeMonths(entry.date) },
          { label: "Measurement", value: metricLabels[entry.metric].label },
          { label: "Value", value: Number(entry.value).toLocaleString(undefined, { maximumFractionDigits: 2 }) + " " + metricLabels[entry.metric].unit },
          { label: "Percentile", value: formatPercentile(entry.percentile) }
        ];
        values.forEach(function (item) {
          var cell = document.createElement("td");
          cell.textContent = item.value;
          cell.setAttribute("data-label", item.label);
          row.appendChild(cell);
        });
        var actionCell = document.createElement("td");
        var remove = document.createElement("button");
        remove.className = "entry-remove";
        remove.type = "button";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", "Remove " + metricLabels[entry.metric].label + " measurement from " + formatDate(entry.date));
        remove.setAttribute("data-remove-measurement", entry.id);
        actionCell.appendChild(remove);
        row.appendChild(actionCell);
        body.appendChild(row);
      });
      drawPercentileChart();
    }

    var measurementForm = document.getElementById("measurement-form");
    measurementForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var dateInput = document.getElementById("measurement-date");
      var valueInput = document.getElementById("measurement-value");
      var percentileInput = document.getElementById("measurement-percentile");
      var errors = {};
      if (!validDateValue(dateInput.value)) {
        errors[dateInput.id] = "Enter a valid measurement date.";
      } else if (dateInput.value > todayValue()) {
        errors[dateInput.id] = "Measurement date cannot be in the future.";
      } else if (profile && dateInput.value < profile.dateOfBirth) {
        errors[dateInput.id] = "Measurement date must be on or after the date of birth.";
      }
      var value = Number(valueInput.value);
      if (!valueInput.value || !Number.isFinite(value) || value <= 0 || value > 300) {
        errors[valueInput.id] = "Enter a measurement greater than 0 and no more than 300.";
      }
      var percentile = Number(percentileInput.value);
      if (!percentileInput.value || !Number.isFinite(percentile) || percentile < 1 || percentile > 99) {
        errors[percentileInput.id] = "Enter the percentile provided by your clinician (1–99).";
      }
      setFormErrors(measurementForm, errors);
      if (Object.keys(errors).length) {
        measurementForm.querySelector('[aria-invalid="true"]').focus();
        return;
      }
      if (!profile) {
        document.getElementById("measurement-status").textContent = "Set up the child profile before adding growth records.";
        return;
      }
      var entry = {
        id: makeEntryId(),
        date: dateInput.value,
        metric: document.getElementById("measurement-type").value,
        value: value,
        percentile: percentile
      };
      measurements.push(entry);
      if (saveGrowthData()) {
        renderMeasurements();
        measurementForm.reset();
        document.getElementById("measurement-status").textContent = "Measurement saved on this device.";
      } else {
        measurements = measurements.filter(function (item) { return item.id !== entry.id; });
        renderMeasurements();
      }
    });

    document.getElementById("measurement-list").addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove-measurement]");
      if (!button) return;
      var previous = measurements;
      measurements = measurements.filter(function (entry) {
        return entry.id !== button.getAttribute("data-remove-measurement");
      });
      if (saveGrowthData()) {
        renderMeasurements();
        document.getElementById("measurement-status").textContent = "Measurement removed.";
      } else {
        measurements = previous;
        renderMeasurements();
      }
    });

    function drawPercentileChart() {
      var canvas = document.getElementById("percentile-chart");
      var context = canvas.getContext("2d");
      var empty = document.getElementById("chart-empty");
      if (!context) {
        empty.textContent = "This browser could not display the chart. Your saved measurements are still available in the table.";
        return;
      }
      var metric = document.getElementById("chart-metric").value;
      var points = measurements.filter(function (entry) { return entry.metric === metric; })
        .map(function (entry) {
          return {
            entry: entry,
            age: ageInMonths(entry.date),
            percentile: Number(entry.percentile)
          };
        }).filter(function (point) { return point.age !== null && point.age >= 0; })
        .sort(function (a, b) { return a.age - b.age; });
      chartPoints = [];
      empty.hidden = points.length > 0;
      var rect = canvas.getBoundingClientRect();
      var width = Math.max(1, rect.width);
      var height = Math.max(1, rect.height);
      var ratio = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);

      var pad = { top: 17, right: 20, bottom: 38, left: 44 };
      var plotWidth = width - pad.left - pad.right;
      var plotHeight = height - pad.top - pad.bottom;
      if (plotWidth <= 0 || plotHeight <= 0) return;
      var maxAge = points.reduce(function (maximum, point) { return Math.max(maximum, point.age); }, 0);
      var xMax = Math.max(3, Math.ceil(maxAge / 3) * 3);
      var yTicks = [3, 10, 25, 50, 75, 90, 97];

      context.font = "10px DM Sans, Segoe UI, sans-serif";
      context.textBaseline = "middle";
      yTicks.forEach(function (tick) {
        var y = pad.top + (100 - tick) / 100 * plotHeight;
        context.beginPath();
        context.strokeStyle = tick === 50 ? "#d7c6bb" : "#eee8e3";
        context.lineWidth = tick === 50 ? 1.2 : 1;
        context.moveTo(pad.left, y);
        context.lineTo(width - pad.right, y);
        context.stroke();
        context.fillStyle = "#827982";
        context.textAlign = "right";
        context.fillText(String(tick), pad.left - 8, y);
      });
      context.beginPath();
      context.strokeStyle = "#d8d0cb";
      context.moveTo(pad.left, pad.top);
      context.lineTo(pad.left, height - pad.bottom);
      context.lineTo(width - pad.right, height - pad.bottom);
      context.stroke();

      var xStep = xMax <= 6 ? 1 : 3;
      for (var month = 0; month <= xMax; month += xStep) {
        var x = pad.left + month / xMax * plotWidth;
        context.beginPath();
        context.strokeStyle = "#f3efec";
        context.moveTo(x, pad.top);
        context.lineTo(x, height - pad.bottom);
        context.stroke();
        context.fillStyle = "#827982";
        context.textAlign = "center";
        context.fillText(String(month), x, height - pad.bottom + 14);
      }
      context.fillStyle = "#77717a";
      context.textAlign = "center";
      context.fillText("Age (months)", pad.left + plotWidth / 2, height - 8);
      context.save();
      context.translate(12, pad.top + plotHeight / 2);
      context.rotate(-Math.PI / 2);
      context.fillText("Entered percentile", 0, 0);
      context.restore();

      chartPoints = points.map(function (point) {
        return {
          x: pad.left + point.age / xMax * plotWidth,
          y: pad.top + (100 - point.percentile) / 100 * plotHeight,
          entry: point.entry
        };
      });
      if (chartPoints.length > 1) {
        context.beginPath();
        context.strokeStyle = "#b36e70";
        context.lineWidth = 2;
        chartPoints.forEach(function (point, index) {
          if (index === 0) context.moveTo(point.x, point.y);
          else context.lineTo(point.x, point.y);
        });
        context.stroke();
      }
      chartPoints.forEach(function (point) {
        context.beginPath();
        context.fillStyle = "#fff";
        context.strokeStyle = "#a45f62";
        context.lineWidth = 2;
        context.arc(point.x, point.y, 4.5, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      });
      canvas.setAttribute("aria-label", points.length
        ? metricLabels[metric].label + " percentile history, with " + points.length
          + " clinician-entered " + (points.length === 1 ? "record" : "records") + ". Read the measurement history table for details."
        : "No " + metricLabels[metric].label.toLowerCase() + " percentile records. Add clinician-provided values to plot them.");
      canvas.title = points.length + " " + metricLabels[metric].label.toLowerCase() + " record" + (points.length === 1 ? "" : "s");
    }

    document.getElementById("chart-metric").addEventListener("change", drawPercentileChart);
    var chartCanvas = document.getElementById("percentile-chart");
    chartCanvas.addEventListener("pointermove", function (event) {
      if (!chartPoints.length) return;
      var bounds = chartCanvas.getBoundingClientRect();
      var x = event.clientX - bounds.left;
      var y = event.clientY - bounds.top;
      var closest = null;
      var closestDistance = 12;
      chartPoints.forEach(function (point) {
        var distance = Math.hypot(point.x - x, point.y - y);
        if (distance < closestDistance) {
          closest = point;
          closestDistance = distance;
        }
      });
      if (closest) {
        var entry = closest.entry;
        chartCanvas.title = formatDate(entry.date) + " · " + entry.value + " "
          + metricLabels[entry.metric].unit + " · " + formatPercentile(entry.percentile) + " percentile (entered value)";
      }
    });
    chartCanvas.addEventListener("pointerleave", drawPercentileChart);

    var loaded = readGrowthData();
    profile = loaded.profile;
    immunizations = loaded.immunizations.filter(function (entry) {
      return entry && typeof entry.id === "string" && typeof entry.name === "string"
        && validDateValue(entry.date) && (entry.status === "planned" || entry.status === "completed");
    });
    measurements = loaded.measurements.filter(function (entry) {
      return entry && typeof entry.id === "string" && validDateValue(entry.date)
        && Object.prototype.hasOwnProperty.call(metricLabels, entry.metric)
        && Number.isFinite(Number(entry.value)) && Number(entry.value) > 0
        && Number.isFinite(Number(entry.percentile)) && Number(entry.percentile) >= 1 && Number(entry.percentile) <= 99;
    });
    if (profile && (typeof profile.caregiverName !== "string" || typeof profile.caregiverRole !== "string"
      || typeof profile.childName !== "string" || !validDateValue(profile.dateOfBirth)
      || profile.dateOfBirth > todayValue())) {
      profile = null;
      showGrowthStatus("The saved profile could not be validated. Please set it up again.");
    }
    document.getElementById("child-dob").max = todayValue();
    document.getElementById("measurement-date").max = todayValue();
    renderProfile();
    renderSchedule();
    renderMeasurements();

    if (window.ResizeObserver) {
      var chartObserver = new ResizeObserver(drawPercentileChart);
      chartObserver.observe(document.getElementById("percentile-chart").parentElement);
    } else {
      window.addEventListener("resize", drawPercentileChart);
    }
  }
});
