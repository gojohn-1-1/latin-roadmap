(function () {
  var R = window.ROADMAP;
  var svgNS = "http://www.w3.org/2000/svg";
  var state = {
    done: {},
    notes: emptyNotes(),
    duolingoUnit: "",
    saving: "checking",
  };

  function $(id) {
    return document.getElementById(id);
  }

  function store() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }

  function probeStorage() {
    var s = store();
    if (!s) return "session";
    try {
      s.setItem(R.storageKey + ":probe", "1");
      s.removeItem(R.storageKey + ":probe");
      return "saved";
    } catch (e) {
      return "session";
    }
  }

  function knownIds() {
    var ids = {};
    R.allItems.forEach(function (item) {
      ids[item.id] = true;
    });
    return ids;
  }

  function normalizeDone(raw) {
    var ids = knownIds();
    var src = raw;
    if (raw && typeof raw === "object" && raw.done && typeof raw.done === "object" && !Array.isArray(raw.done)) {
      src = raw.done;
    }
    var done = {};
    if (Array.isArray(src)) {
      src.forEach(function (id) {
        if (ids[id]) done[id] = true;
      });
      return done;
    }
    if (!src || typeof src !== "object") return done;
    Object.keys(src).forEach(function (id) {
      if (ids[id] && src[id]) done[id] = true;
    });
    return done;
  }

  function emptyNotes() {
    return { "0": [], "1": [], "2": [], "3": [], "4": [] };
  }

  function todayISO() {
    var d = new Date();
    var month = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + "-" + (month < 10 ? "0" : "") + month + "-" + (day < 10 ? "0" : "") + day;
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "n-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function normalizeNotes(raw) {
    var notes = emptyNotes();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return notes;
    Object.keys(notes).forEach(function (phase) {
      var list = raw[phase];
      if (!Array.isArray(list)) return;
      list.forEach(function (note) {
        if (!note || typeof note !== "object") return;
        var text = typeof note.text === "string" ? note.text.trim() : "";
        if (!text) return;
        if (text.length > 4000) text = text.slice(0, 4000);
        var date = typeof note.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(note.date) ? note.date : todayISO();
        var id = typeof note.id === "string" && note.id.trim() ? note.id.trim() : makeId();
        notes[phase].push({ id: id, date: date, text: text });
      });
    });
    return notes;
  }

  function normalizeUnit(v) {
    if (typeof v !== "string") return "";
    var text = v.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
    if (text.length > 80) text = text.slice(0, 80);
    return text;
  }

  function notesFor(phaseId) {
    var list = state.notes[String(phaseId)];
    return Array.isArray(list) ? list : [];
  }

  function noteTotal() {
    var count = 0;
    Object.keys(state.notes).forEach(function (key) {
      count += state.notes[key].length;
    });
    return count;
  }

  function readRecord() {
    var empty = { done: {}, notes: emptyNotes(), duolingoUnit: "" };
    if (state.saving !== "saved") return empty;
    var s = store();
    if (!s) return empty;
    try {
      var raw = s.getItem(R.storageKey);
      if (!raw) return empty;
      var parsed = JSON.parse(raw);
      return {
        done: normalizeDone(parsed),
        notes: normalizeNotes(parsed && parsed.notes),
        duolingoUnit: normalizeUnit(parsed && parsed.duolingoUnit),
      };
    } catch (e) {
      return empty;
    }
  }

  function persist() {
    if (state.saving !== "saved") return;
    var s = store();
    if (!s) return;
    try {
      var out = {};
      Object.keys(state.done).forEach(function (id) {
        if (state.done[id]) out[id] = true;
      });
      s.setItem(R.storageKey, JSON.stringify({ done: out, notes: state.notes, duolingoUnit: state.duolingoUnit }));
    } catch (e) {
      state.saving = "session";
      renderSaveNote();
    }
  }

  function isDone(id) {
    return !!state.done[id];
  }

  function counts() {
    var total = R.allItems.length;
    var done = 0;
    R.allItems.forEach(function (item) {
      if (isDone(item.id)) done += 1;
    });
    return { done: done, total: total, left: total - done };
  }

  function renderProgress() {
    var c = counts();
    var line = c.done + " of " + c.total + " milestones done, " + c.left + " remaining.";
    $("progress").textContent = line;
    var doneEl = $("kpi-done");
    var leftEl = $("kpi-left");
    var totalEl = $("kpi-total");
    if (doneEl) doneEl.textContent = String(c.done);
    if (leftEl) leftEl.textContent = String(c.left);
    if (totalEl) totalEl.textContent = String(c.total);
    var planLine = $("plan-progress");
    if (planLine) planLine.textContent = c.done + " of " + c.total + " done";
    renderDashboard(c);
    document.querySelectorAll("[data-phase-count]").forEach(function (el) {
      var phase = R.phases[Number(el.getAttribute("data-phase-count"))];
      if (!phase) return;
      var n = phase.items.filter(function (item) { return isDone(item.id); }).length;
      var total = phase.items.length;
      el.textContent = n + " of " + total;
      el.setAttribute("aria-label", n + " of " + total + " milestones in " + phaseTitle(phase));
    });
  }

  var CHECKS = [
    [2027, 0, 24, "January 24, 2027"],
    [2027, 3, 18, "April 18, 2027"],
    [2027, 8, 12, "September 12, 2027"],
    [2028, 2, 26, "March 26, 2028"],
    [2028, 8, 24, "September 24, 2028"]
  ];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function setDone(id, on) {
    if (on) state.done[id] = true;
    else delete state.done[id];
    persist();
    document.querySelectorAll("#phase-list input, #tlm-list input").forEach(function (input) {
      if (input.getAttribute("data-id") === id) input.checked = !!on;
    });
    renderProgress();
  }

  function parsePoint(token, isEnd) {
    var text = String(token || "").trim();
    var numeric = text.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
    if (numeric) return new Date(2000 + Number(numeric[3]), Number(numeric[1]) - 1, Number(numeric[2]));
    var month = text.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(\d{2})$/);
    if (month) {
      var index = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }[month[1]];
      var year = 2000 + Number(month[2]);
      return isEnd ? new Date(year, index + 1, 0) : new Date(year, index, 1);
    }
    return null;
  }

  function phaseRange(phase) {
    var parts = phase.dates.split(/\s+[–-]\s+/);
    return { start: parsePoint(parts[0], false), end: parsePoint(parts[1] || parts[0], true) };
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function formatRange(phase) {
    var bounds = phaseRange(phase);
    var start = bounds.start;
    var end = bounds.end;
    if (!start || !end) return phase.dates;
    if (/[A-Za-z]{3}-\d{2}/.test(phase.dates)) {
      return MONTHS[start.getMonth()] + " " + start.getDate() + ", " + start.getFullYear() + " – " + MONTHS[end.getMonth()] + " " + end.getFullYear();
    }
    if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
      return MONTHS[start.getMonth()] + " " + start.getDate() + "–" + end.getDate() + ", " + start.getFullYear();
    }
    if (start.getFullYear() === end.getFullYear()) {
      return MONTHS[start.getMonth()] + " " + start.getDate() + " – " + MONTHS[end.getMonth()] + " " + end.getDate() + ", " + start.getFullYear();
    }
    return MONTHS[start.getMonth()] + " " + start.getDate() + ", " + start.getFullYear() + " – " + MONTHS[end.getMonth()] + " " + end.getDate() + ", " + end.getFullYear();
  }

  var PHASE_ROMAN = ["0", "I", "II", "III", "IV"];

  function phaseParts(phase) {
    var match = phase.name.match(/^(\d+)\s+(.*)$/);
    if (!match) return null;
    var n = Number(match[1]);
    return {
      arabic: match[1],
      roman: PHASE_ROMAN[n] || match[1],
      name: match[2],
    };
  }

  function phaseTitle(phase) {
    var parts = phaseParts(phase);
    if (!parts) return phase.name;
    return "Phase " + parts.roman + " · " + parts.name;
  }

  function phaseAccessibleName(phase) {
    var parts = phaseParts(phase);
    if (!parts) return phase.name;
    return "Phase " + parts.arabic + ", " + parts.name;
  }

  function fillPhaseHeading(el, phase) {
    var parts = phaseParts(phase);
    el.textContent = "";
    if (!parts) {
      el.textContent = phase.name;
      return;
    }
    el.setAttribute("aria-label", phaseAccessibleName(phase));
    var num = document.createElement("span");
    num.className = "phase-roman";
    num.setAttribute("aria-hidden", "true");
    num.textContent = parts.roman;
    el.appendChild(num);
    el.appendChild(document.createTextNode(" " + parts.name));
  }

  function todayDate() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function calendarDays(from, to) {
    var start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    var end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    var sign = 1;
    if (end < start) {
      var swap = start;
      start = end;
      end = swap;
      sign = -1;
    }
    var days = 0;
    while (start.getFullYear() !== end.getFullYear() || start.getMonth() !== end.getMonth() || start.getDate() !== end.getDate()) {
      start.setDate(start.getDate() + 1);
      days += 1;
    }
    return days * sign;
  }

  function currentPhase(today) {
    var found = null;
    R.phases.forEach(function (phase) {
      var bounds = phaseRange(phase);
      if (bounds.start && bounds.end && today >= bounds.start && today <= bounds.end) found = phase;
    });
    if (found) return found;
    var first = phaseRange(R.phases[0]);
    var last = phaseRange(R.phases[R.phases.length - 1]);
    if (first.start && today < first.start) return R.phases[0];
    if (last.end && today > last.end) return null;
    var latest = R.phases[0];
    R.phases.forEach(function (phase) {
      var bounds = phaseRange(phase);
      if (bounds.start && today >= bounds.start) latest = phase;
    });
    return latest;
  }

  function setRing(id, done, total, label) {
    var ring = $(id);
    if (!ring) return;
    var arc = ring.querySelector(".ring-arc");
    var circ = 2 * Math.PI * 15;
    var frac = total ? Math.max(0, Math.min(1, done / total)) : 0;
    if (arc) {
      arc.setAttribute("stroke-dasharray", circ.toFixed(2));
      arc.setAttribute("stroke-dashoffset", (circ * (1 - frac)).toFixed(2));
    }
    ring.setAttribute("aria-label", label);
  }

  function renderDashboard(c) {
    var today = todayDate();
    var phase = currentPhase(today);
    var nameEl = $("now-name");
    var dateEl = $("now-dates");
    if (phase) {
      if (nameEl) {
        nameEl.textContent = phaseTitle(phase);
        nameEl.setAttribute("aria-label", phaseAccessibleName(phase));
      }
      if (dateEl) dateEl.textContent = formatRange(phase);
      var phaseDone = phase.items.filter(function (item) { return isDone(item.id); }).length;
      var phaseTotal = phase.items.length;
      var phaseNum = $("phase-done");
      var phaseDen = $("phase-total");
      if (phaseNum) phaseNum.textContent = String(phaseDone);
      if (phaseDen) phaseDen.textContent = String(phaseTotal);
      setRing("phase-ring", phaseDone, phaseTotal, phaseDone + " of " + phaseTotal + " milestones in " + phaseAccessibleName(phase));
    } else {
      if (nameEl) {
        nameEl.textContent = "After the plan";
        nameEl.removeAttribute("aria-label");
      }
      if (dateEl) dateEl.textContent = "The September 2028 plan has ended.";
      setRing("phase-ring", 0, 1, "The September 2028 plan has ended.");
    }
    setRing("all-ring", c.done, c.total, c.done + " of " + c.total + " milestones");

    document.querySelectorAll("[data-phase-link]").forEach(function (link) {
      var on = phase && String(phase.id) === link.getAttribute("data-phase-link");
      link.classList.toggle("is-now", !!on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    var pin = $("today-pin");
    if (pin) {
      var start = phaseRange(R.phases[0]).start;
      var end = phaseRange(R.phases[R.phases.length - 1]).end;
      if (!start || !end || today < start) {
        pin.hidden = true;
      } else {
        var span = calendarDays(start, end);
        var soFar = calendarDays(start, today);
        var frac = span ? Math.max(0, Math.min(1, soFar / span)) : 0;
        pin.style.left = (frac * 100) + "%";
        pin.hidden = false;
      }
    }

    var slot = $("next-slot");
    if (slot) {
      var keepFocus = document.activeElement && document.activeElement.id === "next-tick";
      var next = null;
      R.allItems.some(function (item) {
        if (!isDone(item.id)) { next = item; return true; }
        return false;
      });
      slot.textContent = "";
      if (!next) {
        var doneNote = document.createElement("p");
        doneNote.textContent = "All " + c.total + " milestones are ticked.";
        slot.appendChild(doneNote);
      } else {
        var label = document.createElement("label");
        label.className = "tick next-tick";
        var input = document.createElement("input");
        input.type = "checkbox";
        input.id = "next-tick";
        input.setAttribute("data-id", next.id);
        input.setAttribute("aria-describedby", "next-text");
        input.addEventListener("change", function () {
          setDone(next.id, input.checked);
          setMessage("");
        });
        var span = document.createElement("span");
        span.id = "next-text";
        span.textContent = next.text;
        label.appendChild(input);
        label.appendChild(span);
        slot.appendChild(label);
        if (keepFocus) input.focus();
      }
    }
    var checkEl = $("next-check");
    if (checkEl) {
      var upcoming = null;
      CHECKS.some(function (row) {
        var when = new Date(row[0], row[1], row[2]);
        if (when >= today) { upcoming = { when: when, label: row[3] }; return true; }
        return false;
      });
      if (!upcoming) {
        checkEl.textContent = "No further progress check is scheduled.";
      } else {
        var days = calendarDays(today, upcoming.when);
        var remain = days === 0 ? "Today." : days === 1 ? "1 day remaining." : days + " days remaining.";
        checkEl.textContent = "Next progress check: " + upcoming.label + ". " + remain;
      }
    }
  }

  function renderSaveNote() {
    var el = $("save-note");
    if (state.saving === "saved") {
      el.textContent = "Ticks, study notes, and the saved Duolingo unit are saved in this browser, on this device only. Export keeps a file that can be imported in another browser.";
    } else if (state.saving === "session") {
      el.textContent = "This browser does not allow saving, so ticks, study notes, and the saved Duolingo unit last only until the page reloads. Export can still download a file of the ticks, notes, and Duolingo unit on this screen.";
    } else {
      el.textContent = "";
    }
  }

  function setMessage(text) {
    var el = $("tick-message");
    el.textContent = text || "";
    el.hidden = !text;
  }

  function isTlm(item) {
    return item.id.indexOf("tlm") === 0;
  }

  var mileFilter = "all";

  function applyMileFilter(next) {
    mileFilter = next === "language" || next === "tlm" ? next : "all";
    var root = $("phase-list");
    if (root) root.setAttribute("data-mile-filter", mileFilter);
    document.querySelectorAll(".mile-filter [data-filter]").forEach(function (btn) {
      var on = btn.getAttribute("data-filter") === mileFilter;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function renderAims(phase) {
    var aims = phase.aims;
    if (!aims) return null;
    var details = document.createElement("details");
    details.className = "fold aim-fold start-closed";
    var summary = document.createElement("summary");
    var head = document.createElement("span");
    head.className = "sec-head";
    var heading = document.createElement("h4");
    heading.textContent = "Aims";
    head.appendChild(heading);
    summary.appendChild(head);
    details.appendChild(summary);
    if (aims.when) {
      var when = document.createElement("p");
      when.textContent = aims.when;
      details.appendChild(when);
    }
    var notes = document.createElement("ul");
    notes.className = "tuft";
    (aims.points || []).forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      notes.appendChild(li);
    });
    details.appendChild(notes);
    return details;
  }

  function renderDuolingo(phase) {
    var d = phase.duolingo;
    if (!d) return null;
    var box = document.createElement("section");
    box.className = "duo-block";
    box.setAttribute("aria-label", "Duolingo in this phase");
    var h = document.createElement("h4");
    h.textContent = "Duolingo in this phase";
    box.appendChild(h);
    [["How to use it in lessons", d.use], ["Approximate topics", d.topics], ["Variety and scope", d.scope]].forEach(function (pair) {
      var p = document.createElement("p");
      var b = document.createElement("strong");
      b.textContent = pair[0] + ". ";
      p.appendChild(b);
      p.appendChild(document.createTextNode(pair[1]));
      box.appendChild(p);
    });
    return box;
  }

  function renderDuoUnit() {
    var input = $("duo-unit-input");
    var status = $("duo-unit-status");
    if (input) input.value = state.duolingoUnit;
    if (!status) return;
    status.textContent = state.duolingoUnit
      ? "Saved: " + state.duolingoUnit + ". Stored in this browser only."
      : "";
  }

  function saveDuoUnit(raw) {
    var next = normalizeUnit(raw);
    state.duolingoUnit = next;
    var input = $("duo-unit-input");
    if (input) input.value = next;
    persist();
    var status = $("duo-unit-status");
    if (!status) return;
    status.textContent = next
      ? "Saved: " + next + ". Stored in this browser only."
      : "Cleared.";
  }

  function clearDuoUnit() {
    state.duolingoUnit = "";
    var input = $("duo-unit-input");
    if (input) input.value = "";
    persist();
    var status = $("duo-unit-status");
    if (status) status.textContent = "Cleared.";
  }

  function formatNoteDate(iso) {
    var parts = String(iso || "").split("-");
    var month = MONTHS[Number(parts[1]) - 1];
    if (!month || parts.length < 3) return iso;
    return month + " " + Number(parts[2]) + ", " + parts[0];
  }

  function renderStudyNotes(phase) {
    var key = String(phase.id);
    var details = document.createElement("details");
    details.className = "study-notes start-closed";
    details.id = "notes-" + key;
    var summary = document.createElement("summary");
    details.appendChild(summary);

    var form = document.createElement("div");
    form.className = "note-form";
    var label = document.createElement("label");
    label.className = "note-label";
    var labelText = document.createElement("span");
    labelText.textContent = "Note";
    var area = document.createElement("textarea");
    area.rows = 3;
    area.maxLength = 4000;
    area.id = "note-input-" + key;
    label.appendChild(labelText);
    label.appendChild(area);
    var save = document.createElement("button");
    save.type = "button";
    save.className = "note-save";
    save.textContent = "Save note";
    var status = document.createElement("p");
    status.className = "note-status";
    status.setAttribute("role", "status");
    var list = document.createElement("ul");
    list.className = "note-list";
    form.appendChild(label);
    form.appendChild(save);
    form.appendChild(status);
    details.appendChild(form);
    details.appendChild(list);

    function paintList() {
      var notes = notesFor(key);
      summary.textContent = notes.length > 0 ? "Study Notes (" + notes.length + ")" : "Study Notes";
      list.textContent = "";
      notes.forEach(function (note) {
        var li = document.createElement("li");
        var date = document.createElement("p");
        date.className = "note-date";
        date.textContent = formatNoteDate(note.date);
        var body = document.createElement("p");
        body.className = "note-text";
        body.textContent = note.text;
        var del = document.createElement("button");
        del.type = "button";
        del.className = "note-delete";
        del.textContent = "Delete";
        del.setAttribute("aria-label", "Delete note from " + formatNoteDate(note.date));
        del.addEventListener("click", function () {
          state.notes[key] = notesFor(key).filter(function (item) { return item.id !== note.id; });
          persist();
          paintList();
          status.textContent = "";
        });
        li.appendChild(date);
        li.appendChild(body);
        li.appendChild(del);
        list.appendChild(li);
      });
    }

    save.addEventListener("click", function () {
      var text = area.value.trim();
      if (!text) {
        status.textContent = "Write a note before saving.";
        area.focus();
        return;
      }
      var next = notesFor(key).slice();
      next.unshift({ id: makeId(), date: todayISO(), text: text });
      state.notes[key] = next;
      persist();
      area.value = "";
      status.textContent = "";
      paintList();
    });

    paintList();
    return details;
  }

  function renderPhases() {
    var root = $("phase-list");
    var tlmBox = $("tlm-list");
    root.textContent = "";
    if (tlmBox) tlmBox.textContent = "";
    R.phases.forEach(function (phase) {
      var tlm = phase.items.filter(isTlm);
      var art = document.createElement("article");
      art.className = "stop-panel";
      art.id = "phase-" + phase.id;
      var head = document.createElement("div");
      head.className = "phase-head";
      var titles = document.createElement("div");
      var kicker = document.createElement("p");
      kicker.className = "kicker-small";
      kicker.textContent = phase.dates + " · " + phase.level;
      var title = document.createElement("h3");
      fillPhaseHeading(title, phase);
      titles.appendChild(kicker);
      titles.appendChild(title);
      var count = document.createElement("p");
      count.className = "phase-count";
      count.setAttribute("data-phase-count", String(phase.id));
      head.appendChild(titles);
      head.appendChild(count);
      var list = document.createElement("ul");
      list.className = "ticks";
      phase.items.forEach(function (item) {
        list.appendChild(tickItem(item, { mark: true }));
      });
      art.appendChild(head);
      art.appendChild(list);
      var duo = renderDuolingo(phase);
      if (duo) art.appendChild(duo);
      var aims = renderAims(phase);
      if (aims) art.appendChild(aims);
      art.appendChild(renderStudyNotes(phase));
      root.appendChild(art);
      if (tlmBox && tlm.length) {
        var block = document.createElement("div");
        block.className = "tlm-phase";
        var h = document.createElement("h3");
        fillPhaseHeading(h, phase);
        var ul = document.createElement("ul");
        ul.className = "ticks";
        tlm.forEach(function (item) { ul.appendChild(tickItem(item)); });
        block.appendChild(h);
        block.appendChild(ul);
        tlmBox.appendChild(block);
      }
    });
    applyMileFilter(mileFilter);
    renderProgress();
    renderDuoUnit();
  }

  function tickItem(item, opts) {
    var li = document.createElement("li");
    li.className = "tick-row";
    li.setAttribute("data-kind", isTlm(item) ? "tlm" : "language");
    var label = document.createElement("label");
    label.className = "tick";
    var input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("data-id", item.id);
    input.checked = isDone(item.id);
    input.addEventListener("change", function () {
      setDone(item.id, input.checked);
      setMessage("");
    });
    var span = document.createElement("span");
    if (opts && opts.mark && isTlm(item)) {
      var strand = document.createElement("span");
      strand.className = "strand-mark";
      strand.textContent = "TLM";
      span.appendChild(strand);
    }
    span.appendChild(document.createTextNode(item.text));
    label.appendChild(input);
    label.appendChild(span);
    li.appendChild(label);
    return li;
  }

  function exportTicks() {
    var done = {};
    R.allItems.forEach(function (item) {
      done[item.id] = !!state.done[item.id];
    });
    var payload = {
      name: "Joyce Latin roadmap",
      version: 3,
      saved: new Date().toISOString(),
      done: done,
      notes: state.notes,
      duolingoUnit: state.duolingoUnit,
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "joyce-latin-roadmap-ticks.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    setMessage("Exported joyce-latin-roadmap-ticks.json.");
  }

  function importTicks(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        var next = normalizeDone(parsed);
        var any = false;
        R.allItems.forEach(function (item) {
          if (
            Object.prototype.hasOwnProperty.call(parsed, item.id) ||
            (parsed && parsed.done && Object.prototype.hasOwnProperty.call(parsed.done, item.id)) ||
            Array.isArray(parsed)
          ) {
            any = true;
          }
        });
        if (!parsed || typeof parsed !== "object" || (!parsed.done && !Array.isArray(parsed) && !any)) {
          throw new Error("unrecognized");
        }
        state.done = next;
        if (parsed && Object.prototype.hasOwnProperty.call(parsed, "notes")) {
          state.notes = normalizeNotes(parsed.notes);
        }
        var restoredUnit = false;
        if (parsed && Object.prototype.hasOwnProperty.call(parsed, "duolingoUnit")) {
          state.duolingoUnit = normalizeUnit(parsed.duolingoUnit);
          restoredUnit = state.duolingoUnit.length > 0;
        }
        persist();
        renderPhases();
        var c = counts();
        setMessage("Imported. " + c.done + " of " + c.total + " milestones done, " + c.left + " remaining. " + noteTotal() + " study notes." + (restoredUnit ? " Duolingo unit restored." : ""));
      } catch (e) {
        setMessage("That file could not be read as roadmap ticks.");
      }
    };
    reader.onerror = function () {
      setMessage("That file could not be read as roadmap ticks.");
    };
    reader.readAsText(file);
  }

  function clearTicks() {
    var c = counts();
    var notes = noteTotal();
    if (c.done === 0 && notes === 0 && !state.duolingoUnit) {
      setMessage("There are no ticks, study notes, or a saved Duolingo unit to clear.");
      return;
    }
    if (!window.confirm("Clear all ticks, study notes, and the saved Duolingo unit in this browser?")) return;
    state.done = {};
    state.notes = emptyNotes();
    state.duolingoUnit = "";
    persist();
    renderPhases();
    setMessage("Ticks, study notes, and the saved Duolingo unit cleared in this browser.");
  }

  var TABS = ["overview", "plan", "prayers", "resources", "tlm", "reading"];
  var TAB_KEY = R.tabKey;
  var SECTIONS = {
    aim: "overview",
    levels: "overview",
    estimate: "overview",
    week: "overview",
    open: "overview",
    roadmap: "plan",
    milestones: "plan",
    checks: "plan",
    formulas: "prayers",
    faith: "prayers",
    reference: "prayers",
    books: "resources",
    duolingo: "resources",
    online: "resources",
    links: "resources",
    "tlm-grid": "tlm",
    "tlm-vocab": "tlm",
    "tlm-protocol": "tlm",
    "tlm-tracked": "tlm",
    "tlm-list": "tlm",
    "reading-gap": "reading",
    specimens: "reading",
    scholastic: "reading"
  };
  var menuOpen = false;
  var lockY = 0;
  var scrollMode = "top";

  function readTabMemory() {
    try {
      var value = localStorage.getItem(TAB_KEY);
      if (TABS.indexOf(value) >= 0) return value;
    } catch (e) { /* keep the default */ }
    return "overview";
  }

  function rememberTab(id) {
    try { localStorage.setItem(TAB_KEY, id); } catch (e) { /* private mode */ }
  }

  function resolveHash(hash) {
    var id = (hash || "").replace(/^#/, "");
    if (!id || id === "top" || id === "panel-overview") return null;
    if (TABS.indexOf(id) >= 0) return { tab: id, anchor: "" };
    if (id === "phase-plans") return { tab: "plan", anchor: "milestones" };
    if (/^phase-[0-4]$/.test(id)) return { tab: "plan", anchor: id };
    if (SECTIONS[id]) return { tab: SECTIONS[id], anchor: id };
    return null;
  }

  function applyScroll() {
    if (scrollMode && scrollMode !== "top") {
      var target = document.getElementById(scrollMode);
      if (target) {
        var details = target.closest("details");
        if (details) details.open = true;
        target.scrollIntoView({ block: "start" });
        var bar = document.querySelector(".site-header");
        var barBottom = bar ? bar.getBoundingClientRect().bottom : 0;
        var top = target.getBoundingClientRect().top;
        if (top < barBottom + 8) window.scrollBy(0, top - barBottom - 12);
        return;
      }
    }
    window.scrollTo(0, 0);
  }

  function showTab(id, anchor, deferScroll) {
    if (TABS.indexOf(id) < 0) id = "overview";
    TABS.forEach(function (name) {
      var panel = $("panel-" + name);
      var tab = $("tab-" + name);
      var jumps = document.querySelector('[data-jumps="' + name + '"]');
      var on = name === id;
      if (panel) {
        if (on) {
          panel.removeAttribute("hidden");
          if (name !== "overview") {
            Array.prototype.forEach.call(panel.querySelectorAll("details"), function (details) {
              if (details.classList.contains("start-closed")) return;
              details.open = true;
            });
          }
        } else {
          panel.setAttribute("hidden", "");
        }
      }
      if (tab) {
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      }
      if (jumps) {
        if (on) jumps.removeAttribute("hidden");
        else jumps.setAttribute("hidden", "");
      }
    });
    var label = $("tab-" + id);
    var current = $("current-tab");
    if (current && label) current.textContent = label.textContent.replace(/\s+/g, " ").trim();
    rememberTab(id);
    scrollMode = anchor || "top";
    if (!deferScroll && !menuOpen) applyScroll();
    refreshMenuCrest();
  }

  function backgroundNodes() {
    return [document.querySelector(".bar-brand"), document.querySelector(".current-tab"), document.querySelector(".page"), document.querySelector(".to-top")];
  }

  function lockScroll() {
    lockY = window.scrollY || window.pageYOffset || 0;
    document.body.style.top = "-" + lockY + "px";
    document.body.classList.add("menu-open");
  }

  function unlockScroll() {
    document.body.classList.remove("menu-open");
    document.body.style.top = "";
  }

  function openMenu() {
    var drawer = $("site-menu");
    var btn = $("menu-btn");
    if (!drawer || menuOpen) return;
    menuOpen = true;
    lockScroll();
    drawer.inert = false;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    btn.setAttribute("aria-expanded", "true");
    backgroundNodes().forEach(function (node) { if (node) node.inert = true; });
    var selected = document.querySelector('[role="tab"][aria-selected="true"]');
    if (selected) selected.focus();
  }

  function closeMenu(returnFocus, skipScroll) {
    var drawer = $("site-menu");
    var btn = $("menu-btn");
    if (!drawer || !menuOpen) return;
    menuOpen = false;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    drawer.inert = true;
    btn.setAttribute("aria-expanded", "false");
    backgroundNodes().forEach(function (node) { if (node) node.inert = false; });
    unlockScroll();
    if (!skipScroll) applyScroll();
    if (returnFocus) btn.focus();
    refreshMenuCrest();
  }

  function focusableInDrawer() {
    var root = document.querySelector(".drawer-panel");
    if (!root) return [];
    return Array.prototype.filter.call(root.querySelectorAll("a[href], button:not([disabled])"), function (el) {
      return !el.closest("[hidden]");
    });
  }

  function moveTab(step) {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
    var current = document.querySelector('[role="tab"][aria-selected="true"]');
    var index = tabs.indexOf(current);
    if (index < 0) index = 0;
    var next = tabs[(index + step + tabs.length) % tabs.length];
    var id = next.getAttribute("data-tab");
    if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
    showTab(id, "", true);
    next.focus();
  }

  function onRoute() {
    var found = resolveHash(location.hash);
    if (!found) {
      var remembered = readTabMemory();
      history.replaceState(null, "", "#" + remembered);
      showTab(remembered, "", false);
      return;
    }
    if (menuOpen) closeMenu(true, true);
    showTab(found.tab, found.anchor, false);
  }

  function bindMenu() {
    var drawer = $("site-menu");
    var btn = $("menu-btn");
    if (!drawer || !btn) return;
    drawer.inert = true;
    btn.addEventListener("click", function () {
      if (menuOpen) closeMenu(true);
      else openMenu();
    });
    $("menu-close").addEventListener("click", function () { closeMenu(true); });
    $("menu-overlay").addEventListener("click", function () { closeMenu(true); });
    document.querySelectorAll('[role="tab"]').forEach(function (tab) {
      tab.addEventListener("click", function () {
        var id = tab.getAttribute("data-tab");
        if (location.hash === "#" + id) {
          showTab(id, "", true);
          closeMenu(true);
        } else {
          location.hash = id;
        }
      });
    });
    document.addEventListener("keydown", function (event) {
      if (!menuOpen) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        if (event.target && event.target.getAttribute("role") === "tab") {
          event.preventDefault();
          moveTab(1);
        }
        return;
      }
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        if (event.target && event.target.getAttribute("role") === "tab") {
          event.preventDefault();
          moveTab(-1);
        }
        return;
      }
      if (event.key === "Home" || event.key === "End") {
        if (event.target && event.target.getAttribute("role") === "tab") {
          event.preventDefault();
          var tabs = document.querySelectorAll('[role="tab"]');
          var current = document.querySelector('[role="tab"][aria-selected="true"]');
          var index = Array.prototype.indexOf.call(tabs, current);
          var dest = event.key === "Home" ? 0 : tabs.length - 1;
          moveTab(dest - index);
        }
        return;
      }
      if (event.key !== "Tab") return;
      var items = focusableInDrawer();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    window.addEventListener("hashchange", onRoute);
    bindSwipe();
  }

  function bindSwipe() {
    var drawer = $("site-menu");
    var panel = document.querySelector(".drawer-panel");
    var overlay = $("menu-overlay");
    if (!drawer || !panel || !overlay || !("ontouchstart" in window)) return;
    var g = null;

    function scrollsSideways(el) {
      for (; el && el !== document.body; el = el.parentElement) {
        if (el.scrollWidth > el.clientWidth + 1) {
          var ox = window.getComputedStyle(el).overflowX;
          if (ox === "auto" || ox === "scroll") return true;
        }
      }
      return false;
    }

    function blocked(target) {
      return !!(target && target.closest && target.closest("input, select, textarea, [contenteditable]"));
    }

    function setOffset(px) {
      var w = g.width;
      var x = Math.max(-w, Math.min(0, px));
      panel.style.transform = "translateX(" + x + "px)";
      overlay.style.opacity = String((w + x) / w);
    }

    function clear() {
      drawer.classList.remove("is-dragging");
      panel.style.transform = "";
      overlay.style.opacity = "";
    }

    document.addEventListener("touchstart", function (e) {
      g = null;
      if (e.touches.length !== 1 || blocked(e.target)) return;
      var t = e.touches[0];
      if (!menuOpen) {
        if (scrollsSideways(e.target)) return;
      } else if (!drawer.contains(e.target)) {
        return;
      }
      g = { x: t.clientX, y: t.clientY, t: Date.now(), opening: !menuOpen,
            width: panel.offsetWidth || Math.min(360, window.innerWidth - 40),
            active: false, dx: 0, lastX: t.clientX, lastT: Date.now(), v: 0 };
    }, { passive: true });

    document.addEventListener("touchmove", function (e) {
      if (!g || e.touches.length !== 1) return;
      var t = e.touches[0];
      var dx = t.clientX - g.x;
      var dy = t.clientY - g.y;
      if (!g.active) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        var sideways = Math.abs(dx) > Math.abs(dy) * 1.3;
        var rightWay = g.opening ? dx > 0 : dx < 0;
        if (!sideways || !rightWay) { g = null; return; }
        g.active = true;
        g.x = t.clientX;
        dx = 0;
        drawer.classList.add("is-dragging");
      }
      var now = Date.now();
      if (now > g.lastT) g.v = (t.clientX - g.lastX) / (now - g.lastT);
      g.lastX = t.clientX;
      g.lastT = now;
      g.dx = dx;
      if (e.cancelable) e.preventDefault();
      setOffset(g.opening ? dx - g.width : dx);
    }, { passive: false });

    function finish(cancelled) {
      if (!g) return;
      var was = g;
      g = null;
      if (!was.active) return;
      var far = Math.abs(was.dx) > was.width * 0.35;
      var quick = Math.abs(was.v) > 0.45;
      var go = !cancelled && (was.opening ? (far || (quick && was.v > 0)) : (far || (quick && was.v < 0)));
      clear();
      if (go) {
        if (was.opening) openMenu();
        else closeMenu(true, true);
      }
    }

    document.addEventListener("touchend", function () { finish(false); });
    document.addEventListener("touchcancel", function () { finish(true); });
  }

  function bind() {
    document.querySelectorAll("[data-phase]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-phase]").forEach(function (other) {
          other.setAttribute("aria-pressed", other === btn ? "true" : "false");
        });
        var panel = document.getElementById("phase-" + btn.getAttribute("data-phase"));
        if (panel) panel.scrollIntoView({ block: "start" });
      });
    });
    document.querySelectorAll(".mile-filter [data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyMileFilter(btn.getAttribute("data-filter"));
      });
    });
    $("export-ticks").addEventListener("click", exportTicks);
    $("import-file").addEventListener("change", function (event) {
      var file = event.target.files && event.target.files[0];
      event.target.value = "";
      if (file) importTicks(file);
    });
    $("clear-ticks").addEventListener("click", clearTicks);
    var duoForm = $("duo-unit-form");
    if (duoForm) {
      duoForm.addEventListener("submit", function (event) {
        event.preventDefault();
        saveDuoUnit($("duo-unit-input").value);
      });
    }
    var duoClear = $("duo-unit-clear");
    if (duoClear) duoClear.addEventListener("click", clearDuoUnit);
    bindMenu();
    window.addEventListener("storage", function (event) {
      if (event.key !== R.storageKey) return;
      var record = readRecord();
      state.done = record.done;
      state.notes = record.notes;
      state.duolingoUnit = record.duolingoUnit;
      renderPhases();
      renderDuoUnit();
    });
  }

  function stackTables() {
    Array.prototype.forEach.call(document.querySelectorAll("table"), function (table) {
      var heads = Array.prototype.map.call(table.querySelectorAll("thead th"), function (th) {
        return th.textContent.replace(/\s+/g, " ").trim();
      });
      Array.prototype.forEach.call(table.querySelectorAll("tbody tr"), function (tr) {
        Array.prototype.forEach.call(tr.children, function (cell, i) {
          if (heads[i]) cell.setAttribute("data-label", heads[i]);
        });
      });
    });
  }

  var menuCrestBanner = null;
  var menuCrestLockup = null;
  var menuCrestObserver = null;

  function bannerIsInView() {
    if (!menuCrestBanner) return false;
    var rect = menuCrestBanner.getBoundingClientRect();
    var viewH = window.innerHeight || document.documentElement.clientHeight || 0;
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < viewH;
  }

  function syncMenuCrest() {
    if (!menuCrestBanner || !menuCrestLockup) return;
    menuCrestLockup.classList.toggle("is-shown", !bannerIsInView());
  }

  function refreshMenuCrest() {
    if (menuCrestObserver && menuCrestBanner) {
      menuCrestObserver.unobserve(menuCrestBanner);
      menuCrestObserver.observe(menuCrestBanner);
    }
    syncMenuCrest();
    var started = Date.now();
    function follow() {
      syncMenuCrest();
      if (Date.now() - started < 700) window.requestAnimationFrame(follow);
    }
    window.requestAnimationFrame(follow);
  }

  function bindMenuCrest() {
    menuCrestBanner = document.querySelector(".header-main");
    menuCrestLockup = document.querySelector(".menu-lockup");
    if (!menuCrestBanner || !menuCrestLockup) return;
    if ("IntersectionObserver" in window) {
      menuCrestObserver = new IntersectionObserver(function () {
        syncMenuCrest();
      }, { threshold: 0 });
      menuCrestObserver.observe(menuCrestBanner);
    }
    window.addEventListener("scroll", syncMenuCrest, { passive: true });
    window.addEventListener("resize", syncMenuCrest);
    if ("onscrollend" in window) window.addEventListener("scrollend", syncMenuCrest);
    syncMenuCrest();
  }

  var PHRASE_RATE_KEY = R.rateKey;
  var phraseRate = 1;
  var phraseToken = 0;

  function phraseAudio() {
    return $("phrase-audio");
  }

  function readPhraseRate() {
    try {
      if (localStorage.getItem(PHRASE_RATE_KEY) === "0.8") return 0.8;
    } catch (e) { /* keep 1× */ }
    return 1;
  }

  function svgIcon(className, nodeName, attrs) {
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var shape = document.createElementNS(svgNS, nodeName);
    Object.keys(attrs).forEach(function (key) {
      shape.setAttribute(key, attrs[key]);
    });
    svg.appendChild(shape);
    return svg;
  }

  function clearPhraseUi() {
    Array.prototype.forEach.call(document.querySelectorAll(".play-btn[aria-pressed='true']"), function (btn) {
      btn.setAttribute("aria-pressed", "false");
      var playLabel = btn.getAttribute("data-play-label");
      if (playLabel) btn.setAttribute("aria-label", playLabel);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".is-playing"), function (row) {
      row.classList.remove("is-playing");
    });
  }

  function enforcePhraseRate() {
    var audio = phraseAudio();
    if (!audio) return;
    audio.preservesPitch = true;
    if (audio.playbackRate !== phraseRate) audio.playbackRate = phraseRate;
  }

  function stopPhrase() {
    phraseToken += 1;
    var audio = phraseAudio();
    if (audio) {
      audio.pause();
      try { audio.currentTime = 0; } catch (e) { /* not seekable yet */ }
    }
    clearPhraseUi();
  }

  function playPhrase(btn, line) {
    var src = line.getAttribute("data-audio");
    var audio = phraseAudio();
    if (!src || !audio) return;
    audio.pause();
    var token = ++phraseToken;
    clearPhraseUi();
    btn.setAttribute("aria-pressed", "true");
    var phrase = line.getAttribute("data-phrase") || "";
    if (phrase) btn.setAttribute("aria-label", "Stop Latin audio for " + phrase);
    var row = line.closest("tr");
    var card = line.closest(".prayer-card");
    if (row) row.classList.add("is-playing");
    if (card) card.classList.add("is-playing");
    if (!row && !card) line.classList.add("is-playing");
    if (audio.getAttribute("data-src") !== src) {
      audio.setAttribute("data-src", src);
      audio.src = new URL(src, document.baseURI).href;
    }
    try { audio.currentTime = 0; } catch (e) { /* load resets it */ }
    enforcePhraseRate();
    var pending = audio.play();
    if (pending && pending.then) {
      pending.then(function () {
        if (token !== phraseToken) return;
        enforcePhraseRate();
      }).catch(function (err) {
        if (token !== phraseToken) return;
        if (err && err.name === "AbortError") return;
        stopPhrase();
      });
    }
  }

  function applyPhraseRate(next, persist) {
    phraseRate = next === 0.8 ? 0.8 : 1;
    enforcePhraseRate();
    Array.prototype.forEach.call(document.querySelectorAll(".speed-switch [data-rate]"), function (btn) {
      var on = Number(btn.getAttribute("data-rate")) === phraseRate;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (!persist) return;
    try { localStorage.setItem(PHRASE_RATE_KEY, String(phraseRate)); } catch (e) { /* private mode */ }
  }

  function mountPlayButton(line) {
    if (line.querySelector(".play-btn")) return;
    var phrase = line.getAttribute("data-phrase") || "";
    var playLabel = "Play Latin audio for " + phrase;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "play-btn";
    btn.setAttribute("data-play-label", playLabel);
    btn.setAttribute("aria-label", playLabel);
    btn.setAttribute("aria-pressed", "false");
    btn.appendChild(svgIcon("icon-play", "path", { fill: "currentColor", d: "M9.2 6.2v11.6l8.2-5.8z" }));
    btn.appendChild(svgIcon("icon-stop", "rect", { fill: "currentColor", x: "7.2", y: "7.2", width: "9.6", height: "9.6" }));
    line.insertBefore(btn, line.firstChild);
    btn.addEventListener("click", function () {
      if (btn.getAttribute("aria-pressed") === "true") stopPhrase();
      else playPhrase(btn, line);
    });
  }

  function bindPhraseAudio() {
    var audio = phraseAudio();
    if (!audio) return;
    phraseRate = readPhraseRate();
    audio.preservesPitch = true;
    audio.playbackRate = phraseRate;
    audio.addEventListener("loadedmetadata", enforcePhraseRate);
    audio.addEventListener("play", enforcePhraseRate);
    audio.addEventListener("ended", stopPhrase);
    audio.addEventListener("error", function () {
      if (!audio.getAttribute("data-src")) return;
      stopPhrase();
    });
    Array.prototype.forEach.call(document.querySelectorAll(".phrase-line[data-audio]"), mountPlayButton);
    Array.prototype.forEach.call(document.querySelectorAll(".speed-switch [data-rate]"), function (btn) {
      btn.addEventListener("click", function () {
        applyPhraseRate(Number(btn.getAttribute("data-rate")), true);
      });
    });
    applyPhraseRate(phraseRate, false);
  }

  function bindToTop() {
    var btn = document.querySelector(".to-top");
    if (!btn) return;
    var onScroll = function () {
      btn.hidden = window.scrollY < 500;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function bindVisualViewport() {
    var root = document.documentElement;
    var apply = function () {
      var vv = window.visualViewport;
      var height = vv && vv.height ? vv.height : window.innerHeight;
      if (!height) return;
      root.style.setProperty("--app-height", height + "px");
    };
    apply();
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", apply);
      window.visualViewport.addEventListener("scroll", apply);
    }
  }

  function openAllFolds() {
    document.querySelectorAll("details").forEach(function (details) {
      details.open = true;
    });
  }

  function bindPrint() {
    window.addEventListener("beforeprint", openAllFolds);
    if (!window.matchMedia) return;
    var mq = window.matchMedia("print");
    var onChange = function (event) {
      if (event.matches) openAllFolds();
    };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
    if (mq.matches) openAllFolds();
  }

  function init() {
    document.documentElement.classList.add("js");
    state.saving = probeStorage();
    var record = readRecord();
    state.done = record.done;
    state.notes = record.notes;
    state.duolingoUnit = record.duolingoUnit;
    stackTables();
    bindToTop();
    bindVisualViewport();
    bindMenuCrest();
    bindPhraseAudio();
    bind();
    bindPrint();
    renderSaveNote();
    renderPhases();
    onRoute();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
