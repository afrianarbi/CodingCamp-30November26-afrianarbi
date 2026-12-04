// js/app.js — Life Dashboard

'use strict';

/* ─────────────────────────────────────────
   Storage helpers
───────────────────────────────────────── */

/**
 * Read and deserialise a value from localStorage.
 * Returns null when the key is absent or JSON is malformed.
 * @param {string} key
 * @returns {*}
 */
function storageGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Serialise and write a value to localStorage.
 * Calls showStorageError() and returns false on failure.
 * @param {string} key
 * @param {*} value
 * @returns {boolean}
 */
function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showStorageError();
    return false;
  }
}

/** Reveal the non-blocking storage-error banner. */
function showStorageError() {
  const banner = document.getElementById('storage-error-banner');
  if (banner) banner.style.display = 'block';
}

/* ─────────────────────────────────────────
   Challenge 1 — ThemeModule
   Light / Dark mode toggle, persisted to localStorage.
───────────────────────────────────────── */
const ThemeModule = {
  STORAGE_KEY: 'todo-life-dashboard:theme',

  /** @type {'dark'|'light'} */
  current: 'dark',

  /** Apply a theme to <html> and update the toggle button UI. */
  apply(theme) {
    this.current = theme;
    document.documentElement.dataset.theme = theme;
    storageSet(this.STORAGE_KEY, theme);

    const icon  = document.getElementById('theme-icon');
    const label = document.getElementById('theme-label');
    if (icon)  icon.textContent  = theme === 'dark' ? '🌙' : '☀️';
    if (label) label.textContent = theme === 'dark' ? 'Dark Mode' : 'Light Mode';
  },

  toggle() {
    this.apply(this.current === 'dark' ? 'light' : 'dark');
  },

  init() {
    const saved = storageGet(this.STORAGE_KEY);
    this.apply(saved === 'light' ? 'light' : 'dark');

    const btn = document.getElementById('theme-toggle');
    if (btn) btn.addEventListener('click', () => this.toggle());
  },
};

/* ─────────────────────────────────────────
   SettingsModule
   Controls the settings panel overlay.
   Bridges Challenges 1, 2, and 3.
───────────────────────────────────────── */
const SettingsModule = {
  init() {
    const toggleBtn = document.getElementById('settings-toggle');
    const closeBtn  = document.getElementById('settings-close');
    const panel     = document.getElementById('settings-panel');

    if (toggleBtn) toggleBtn.addEventListener('click', () => panel.classList.add('settings-panel--open'));
    if (closeBtn)  closeBtn.addEventListener('click',  () => panel.classList.remove('settings-panel--open'));

    // Close panel when clicking the backdrop (outside content box)
    if (panel) {
      panel.addEventListener('click', e => {
        if (e.target === panel) panel.classList.remove('settings-panel--open');
      });
    }

    // Escape key closes panel
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') panel.classList.remove('settings-panel--open');
    });
  },
};

/* ─────────────────────────────────────────
   GreetingModule
   Challenge 2: Custom name in greeting.
───────────────────────────────────────── */
const GreetingModule = {
  STORAGE_KEY: 'todo-life-dashboard:username',

  /** @type {HTMLElement} */ timeEl:     null,
  /** @type {HTMLElement} */ dateEl:     null,
  /** @type {HTMLElement} */ greetingEl: null,
  /** @type {HTMLElement} */ badgeEl:    null,

  /**
   * Map an integer hour (0–23) to a greeting string.
   * Pure function — exported for tests.
   * @param {number} hour
   * @returns {string}
   */
  getGreeting(hour) {
    if (hour >= 5  && hour <= 11) return 'Good Morning';
    if (hour >= 12 && hour <= 17) return 'Good Afternoon';
    if (hour >= 18 && hour <= 20) return 'Good Evening';
    return 'Good Night';
  },

  /**
   * Map an integer hour to a time-of-day emoji.
   * @param {number} hour
   * @returns {string}
   */
  getBadge(hour) {
    if (hour >= 5  && hour <= 11) return '🌤️';
    if (hour >= 12 && hour <= 17) return '☀️';
    if (hour >= 18 && hour <= 20) return '🌆';
    return '🌙';
  },

  /** Return stored username, or empty string if none saved. */
  getUsername() {
    return storageGet(this.STORAGE_KEY) || '';
  },

  /** Update all greeting DOM elements from the current time and saved name. */
  render() {
    const now      = new Date();
    const hour     = now.getHours();
    const hh       = String(hour).padStart(2, '0');
    const mm       = String(now.getMinutes()).padStart(2, '0');
    const username = this.getUsername();
    const base     = this.getGreeting(hour);

    this.timeEl.textContent     = `${hh}:${mm}`;
    this.dateEl.textContent     = now.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
    // Challenge 2: append name when set, e.g. "Good Morning, Afrian!"
    this.greetingEl.textContent = username ? `${base}, ${username}!` : base;

    if (this.badgeEl) this.badgeEl.textContent = this.getBadge(hour);
  },

  init() {
    this.timeEl     = document.getElementById('time');
    this.dateEl     = document.getElementById('date');
    this.greetingEl = document.getElementById('greeting-text');
    this.badgeEl    = document.getElementById('greeting-badge');

    // Populate name input from saved value
    const nameInput = document.getElementById('user-name-input');
    if (nameInput) {
      nameInput.value = this.getUsername();
      nameInput.addEventListener('input', () => {
        storageSet(this.STORAGE_KEY, nameInput.value.trim());
        this.render();
      });
    }

    this.render();
    setInterval(() => this.render(), 60_000);
  },
};

/* ─────────────────────────────────────────
   TimerModule
   Challenge 3: Configurable Pomodoro duration.
───────────────────────────────────────── */
const TimerModule = {
  STORAGE_KEY:   'todo-life-dashboard:timer-duration',
  DEFAULT_MINS:  25,
  CIRCUMFERENCE: 2 * Math.PI * 52,  // SVG ring r="52"

  /** @type {number} */      totalSeconds: 0,
  /** @type {number} */      remaining:    0,
  /** @type {number|null} */ intervalId:   null,

  /** @type {HTMLElement} */      displayEl: null,
  /** @type {HTMLElement} */      statusEl:  null,
  /** @type {SVGCircleElement} */ ringEl:    null,
  /** @type {HTMLButtonElement} */ btnStart: null,
  /** @type {HTMLButtonElement} */ btnStop:  null,
  /** @type {HTMLButtonElement} */ btnReset: null,

  /**
   * Convert integer seconds to "MM:SS" string.
   * Pure function — exported for tests.
   * @param {number} seconds
   * @returns {string}
   */
  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },

  /** Return the saved custom duration in minutes, or the default (25). */
  getSavedDuration() {
    const saved = storageGet(this.STORAGE_KEY);
    const mins  = Number(saved);
    return (Number.isInteger(mins) && mins >= 1 && mins <= 60) ? mins : this.DEFAULT_MINS;
  },

  /** Update the SVG ring progress and colour-stage classes. */
  updateRing() {
    if (!this.ringEl) return;

    const progress = this.remaining / this.totalSeconds;
    this.ringEl.style.strokeDashoffset = this.CIRCUMFERENCE * (1 - progress);

    this.ringEl.classList.remove('ring--warning', 'ring--danger');
    if (progress <= 0.25)      this.ringEl.classList.add('ring--danger');
    else if (progress <= 0.5)  this.ringEl.classList.add('ring--warning');
  },

  /**
   * Set the visible status badge.
   * @param {'Idle'|'Running'|'Paused'|'Done'} label
   */
  setStatus(label) {
    if (!this.statusEl) return;
    this.statusEl.textContent = label;
    this.statusEl.className   = `timer-status timer-status--${label.toLowerCase()}`;
  },

  /** Write formatted time and update the ring. */
  render() {
    this.displayEl.textContent = this.formatTime(this.remaining);
    this.updateRing();
  },

  /** Start countdown. No-op if already running. */
  start() {
    if (this.intervalId !== null) return;
    this.intervalId        = setInterval(() => this.tick(), 1000);
    this.btnStart.disabled = true;
    this.btnStop.disabled  = false;
    this.setStatus('Running');
  },

  /** Pause countdown. No-op if already stopped. */
  stop() {
    if (this.intervalId === null) return;
    clearInterval(this.intervalId);
    this.intervalId        = null;
    this.btnStart.disabled = false;
    this.btnStop.disabled  = true;
    this.setStatus('Paused');
  },

  /** Stop and restore to configured duration. */
  reset() {
    this.stop();
    this.remaining         = this.totalSeconds;
    this.btnStart.disabled = false;
    this.btnStop.disabled  = true;
    this.setStatus('Idle');
    this.render();
  },

  /** Called each second; decrements, re-renders, fires notify at zero. */
  tick() {
    this.remaining -= 1;
    this.render();

    if (this.remaining <= 0) {
      clearInterval(this.intervalId);
      this.intervalId        = null;
      this.btnStart.disabled = false;
      this.btnStop.disabled  = true;
      this.setStatus('Done');
      this.notify();
    }
  },

  /** Show a non-blocking toast when session ends. Auto-hides after 5s. */
  notify() {
    const toast = document.getElementById('timer-toast');
    if (!toast) return;
    toast.textContent = '⏰ Focus session complete! Time for a break.';
    toast.classList.add('timer-toast--visible');
    setTimeout(() => toast.classList.remove('timer-toast--visible'), 5000);
  },

  /** Inject SVG linearGradient definition into the ring element. */
  injectRingGradient() {
    const svgEl = document.querySelector('.timer-ring');
    if (!svgEl) return;

    const defs  = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const grad  = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    grad.id = 'ring-gradient';
    grad.setAttribute('x1', '0%'); grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '100%'); grad.setAttribute('y2', '100%');

    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#7c6fea');

    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#22d3ee');

    grad.append(stop1, stop2);
    defs.appendChild(grad);
    svgEl.prepend(defs);
  },

  /**
   * Challenge 3: Wire the duration input in the settings panel.
   * Changes take effect on next Reset (not mid-session).
   */
  initDurationInput() {
    const input = document.getElementById('timer-duration-input');
    if (!input) return;

    input.value = this.getSavedDuration();
    input.addEventListener('change', () => {
      const mins = Math.min(60, Math.max(1, parseInt(input.value, 10) || this.DEFAULT_MINS));
      input.value       = mins;
      storageSet(this.STORAGE_KEY, mins);
      this.totalSeconds = mins * 60;
      // Only reset display if timer is not currently running
      if (this.intervalId === null) {
        this.remaining = this.totalSeconds;
        this.render();
      }
    });
  },

  init() {
    this.displayEl = document.getElementById('timer-display');
    this.btnStart  = document.getElementById('btn-start');
    this.btnStop   = document.getElementById('btn-stop');
    this.btnReset  = document.getElementById('btn-reset');
    this.statusEl  = document.getElementById('timer-status');
    this.ringEl    = document.getElementById('ring-fill');

    this.injectRingGradient();
    this.initDurationInput();

    this.totalSeconds = this.getSavedDuration() * 60;
    this.remaining    = this.totalSeconds;

    if (this.ringEl) {
      this.ringEl.style.strokeDasharray  = this.CIRCUMFERENCE;
      this.ringEl.style.strokeDashoffset = 0;
    }

    this.render();

    this.btnStart.addEventListener('click', () => this.start());
    this.btnStop.addEventListener('click',  () => this.stop());
    this.btnReset.addEventListener('click', () => this.reset());
  },
};

/* ─────────────────────────────────────────
   TodoListModule
   Challenge 4: Prevent duplicate tasks.
   Challenge 5: Sort tasks.
───────────────────────────────────────── */
const TodoListModule = {
  STORAGE_KEY:      'todo-life-dashboard:tasks',
  SORT_STORAGE_KEY: 'todo-life-dashboard:task-sort',

  /** @type {Array<{id:string, description:string, completed:boolean, _editing?:boolean}>} */
  tasks: [],

  /**
   * Sort order: 'none' | 'az' | 'za' | 'pending-first'
   * @type {string}
   */
  sortOrder: 'none',

  /** @type {HTMLElement} */ errorEl: null,

  /**
   * Validate a task description — rejects empty / whitespace-only strings.
   * Pure function — exported for tests.
   * @param {string} text
   * @returns {boolean}
   */
  validateDescription(text) {
    return text.trim() !== '';
  },

  /**
   * Challenge 4: Check whether a description already exists (case-insensitive).
   * @param {string} description
   * @returns {boolean}
   */
  isDuplicate(description) {
    const normalised = description.trim().toLowerCase();
    return this.tasks.some(t => t.description.toLowerCase() === normalised);
  },

  /** @returns {string} */
  generateId() {
    return `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  },

  /**
   * Return a plain Task object stripped of UI-only fields.
   * @param {{id:string, description:string, completed:boolean, _editing?:boolean}} task
   * @returns {{id:string, description:string, completed:boolean}}
   */
  sanitiseTask({ id, description, completed }) {
    return { id, description, completed };
  },

  /** Load tasks from localStorage; fall back to empty array. */
  load() {
    const stored = storageGet(this.STORAGE_KEY);
    this.tasks   = Array.isArray(stored) ? stored : [];

    const savedSort  = storageGet(this.SORT_STORAGE_KEY);
    this.sortOrder   = ['none', 'az', 'za', 'pending-first'].includes(savedSort)
      ? savedSort
      : 'none';
  },

  /** Persist the current task array (UI flags stripped). */
  save() {
    storageSet(this.STORAGE_KEY, this.tasks.map(t => this.sanitiseTask(t)));
  },

  /**
   * Challenge 5: Return tasks sorted according to this.sortOrder.
   * Does not mutate this.tasks — returns a new array.
   * @returns {Array}
   */
  getSortedTasks() {
    const copy = [...this.tasks];
    if (this.sortOrder === 'az') {
      copy.sort((a, b) => a.description.localeCompare(b.description));
    } else if (this.sortOrder === 'za') {
      copy.sort((a, b) => b.description.localeCompare(a.description));
    } else if (this.sortOrder === 'pending-first') {
      copy.sort((a, b) => Number(a.completed) - Number(b.completed));
    }
    return copy;
  },

  /**
   * Cycle to the next sort order and re-render.
   * Order: none → az → za → pending-first → none
   */
  cycleSort() {
    const orders = ['none', 'az', 'za', 'pending-first'];
    const idx    = orders.indexOf(this.sortOrder);
    this.sortOrder = orders[(idx + 1) % orders.length];
    storageSet(this.SORT_STORAGE_KEY, this.sortOrder);
    this.updateSortButton();
    this.render();
  },

  /** Update the sort button icon to reflect the current order. */
  updateSortButton() {
    const btn = document.getElementById('task-sort-btn');
    if (!btn) return;

    const labels = {
      'none':          { icon: '↕',  title: 'Sort: Default' },
      'az':            { icon: 'A↓', title: 'Sort: A → Z' },
      'za':            { icon: 'Z↓', title: 'Sort: Z → A' },
      'pending-first': { icon: '⬆',  title: 'Sort: Pending first' },
    };
    const { icon, title } = labels[this.sortOrder];
    btn.textContent = icon;
    btn.title       = title;
  },

  /** Update the done/total counter. Turns green when all tasks complete. */
  updateCounter() {
    const counterEl = document.getElementById('task-counter');
    if (!counterEl) return;

    const done  = this.tasks.filter(t => t.completed).length;
    const total = this.tasks.length;
    counterEl.textContent     = `${done} / ${total}`;
    counterEl.dataset.allDone = String(total > 0 && done === total);
  },

  /**
   * Add a new task.
   * Challenge 4: Rejects duplicates with an inline error.
   * @param {string} description
   */
  addTask(description) {
    if (!this.validateDescription(description)) {
      this.errorEl.textContent = 'Task description cannot be empty.';
      return;
    }

    if (this.isDuplicate(description)) {
      this.errorEl.textContent = `"${description.trim()}" already exists.`;
      return;
    }

    this.errorEl.textContent = '';
    this.tasks.push({
      id:          this.generateId(),
      description: description.trim(),
      completed:   false,
    });
    this.save();
    this.render();
  },

  /** @param {string} id */
  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
    this.render();
  },

  /** @param {string} id */
  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    this.save();
    this.render();
  },

  /**
   * @param {string} id
   * @param {string} newDescription
   * @returns {boolean}
   */
  editTask(id, newDescription) {
    if (!this.validateDescription(newDescription)) return false;

    const task = this.tasks.find(t => t.id === id);
    if (!task) return false;

    task.description = newDescription.trim();
    this.save();
    this.render();
    return true;
  },

  // ── DOM builders ──────────────────────────────────────────────────────

  /** @returns {DocumentFragment} */
  buildEditRow(task) {
    const frag = document.createDocumentFragment();

    const editInput     = document.createElement('input');
    editInput.type      = 'text';
    editInput.className = 'task-edit-input';
    editInput.value     = task.description;

    const inlineErr     = document.createElement('span');
    inlineErr.className = 'inline-error';

    const saveBtn       = document.createElement('button');
    saveBtn.className   = 'btn btn--save';
    saveBtn.textContent = 'Save';

    const cancelBtn       = document.createElement('button');
    cancelBtn.className   = 'btn btn--cancel';
    cancelBtn.textContent = 'Cancel';

    saveBtn.addEventListener('click', () => {
      if (!this.validateDescription(editInput.value)) {
        inlineErr.textContent = 'Cannot be empty.';
        return;
      }
      task._editing = false;
      this.editTask(task.id, editInput.value);
    });

    cancelBtn.addEventListener('click', () => {
      task._editing = false;
      this.render();
    });

    editInput.addEventListener('keydown', e => {
      if (e.key === 'Enter')  saveBtn.click();
      if (e.key === 'Escape') cancelBtn.click();
    });

    frag.append(editInput, inlineErr, saveBtn, cancelBtn);
    requestAnimationFrame(() => editInput.focus());
    return frag;
  },

  /** @returns {DocumentFragment} */
  buildViewRow(task) {
    const frag = document.createDocumentFragment();

    const span       = document.createElement('span');
    span.className   = task.completed
      ? 'task-description task-description--done'
      : 'task-description';
    span.textContent = task.description;

    const editBtn       = document.createElement('button');
    editBtn.className   = 'btn btn--edit';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      task._editing = true;
      this.render();
    });

    const delBtn       = document.createElement('button');
    delBtn.className   = 'btn btn--delete';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => this.deleteTask(task.id));

    frag.append(span, editBtn, delBtn);
    return frag;
  },

  /** @returns {HTMLLIElement} */
  buildTaskItem(task) {
    const li = document.createElement('li');

    const checkbox      = document.createElement('input');
    checkbox.type       = 'checkbox';
    checkbox.checked    = task.completed;
    // Find the original task in this.tasks (not the sorted copy) for toggle
    checkbox.addEventListener('change', () => this.toggleTask(task.id));
    li.appendChild(checkbox);

    li.appendChild(task._editing
      ? this.buildEditRow(task)
      : this.buildViewRow(task));

    return li;
  },

  /** Re-render the full task list from this.tasks (sorted). */
  render() {
    const list     = document.getElementById('todo-list');
    list.innerHTML = '';

    this.getSortedTasks().forEach(task => list.appendChild(this.buildTaskItem(task)));
    this.updateCounter();
    this.updateSortButton();
  },

  init() {
    this.errorEl = document.getElementById('todo-error');
    const input  = document.getElementById('todo-input');
    const addBtn = document.getElementById('todo-add-btn');
    const sortBtn = document.getElementById('task-sort-btn');

    this.load();
    this.render();

    const submit = () => {
      this.addTask(input.value);
      input.value = '';
    };

    addBtn.addEventListener('click', submit);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') submit();
    });

    // Challenge 5: sort button
    if (sortBtn) sortBtn.addEventListener('click', () => this.cycleSort());
  },
};

/* ─────────────────────────────────────────
   QuickLinksModule
───────────────────────────────────────── */
const QuickLinksModule = {
  STORAGE_KEY: 'todo-life-dashboard:links',

  /** @type {Array<{id:string, label:string, url:string}>} */
  links: [],

  /** @type {HTMLElement} */ labelErrorEl: null,
  /** @type {HTMLElement} */ urlErrorEl:   null,

  /**
   * Pure function — exported for tests.
   * @param {string} text
   * @returns {boolean}
   */
  validateLabel(text) {
    return text.trim() !== '';
  },

  /**
   * Pure function — exported for tests.
   * @param {string} url
   * @returns {boolean}
   */
  validateUrl(url) {
    return url.trim() !== '' && /^https?:\/\//i.test(url.trim());
  },

  /** @returns {string} */
  generateId() {
    return `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  },

  load() {
    const stored = storageGet(this.STORAGE_KEY);
    this.links   = Array.isArray(stored) ? stored : [];
  },

  save() {
    storageSet(this.STORAGE_KEY, this.links);
  },

  /**
   * @param {string} label
   * @param {string} url
   */
  addLink(label, url) {
    const labelValid = this.validateLabel(label);
    const urlValid   = this.validateUrl(url);

    this.labelErrorEl.textContent = labelValid ? '' : 'Name cannot be empty.';
    this.urlErrorEl.textContent   = urlValid   ? '' : 'URL must start with http:// or https://';

    if (!labelValid || !urlValid) return;

    this.links.push({ id: this.generateId(), label: label.trim(), url: url.trim() });
    this.save();
    this.render();
  },

  /** @param {string} id */
  deleteLink(id) {
    this.links = this.links.filter(l => l.id !== id);
    this.save();
    this.render();
  },

  /** @returns {HTMLAnchorElement} */
  buildLinkCard(link) {
    const a     = document.createElement('a');
    a.href      = link.url;
    a.target    = '_blank';
    a.rel       = 'noopener noreferrer';
    a.className = 'link-card';

    const labelSpan       = document.createElement('span');
    labelSpan.textContent = link.label;

    const delBtn     = document.createElement('button');
    delBtn.className = 'link-delete-btn';
    delBtn.title     = 'Remove';
    delBtn.innerHTML = '&times;';
    delBtn.addEventListener('click', e => {
      e.preventDefault();
      this.deleteLink(link.id);
    });

    a.append(labelSpan, delBtn);
    return a;
  },

  render() {
    const container     = document.getElementById('links-container');
    container.innerHTML = '';
    this.links.forEach(link => container.appendChild(this.buildLinkCard(link)));
  },

  init() {
    this.labelErrorEl = document.getElementById('link-label-error');
    this.urlErrorEl   = document.getElementById('link-url-error');
    const labelInput  = document.getElementById('link-label-input');
    const urlInput    = document.getElementById('link-url-input');
    const addBtn      = document.getElementById('link-add-btn');

    this.load();
    this.render();

    const submit = () => {
      this.addLink(labelInput.value, urlInput.value);
      if (!this.labelErrorEl.textContent && !this.urlErrorEl.textContent) {
        labelInput.value = '';
        urlInput.value   = '';
      }
    };

    addBtn.addEventListener('click', submit);
    urlInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') submit();
    });
  },
};

/* ─────────────────────────────────────────
   App initialisation
───────────────────────────────────────── */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    ThemeModule.init();
    SettingsModule.init();
    GreetingModule.init();
    TimerModule.init();
    TodoListModule.init();
    QuickLinksModule.init();
  });
}

/* ─────────────────────────────────────────
   Test exports (Node.js guard)
───────────────────────────────────────── */
if (typeof module !== 'undefined') {
  module.exports = {
    getGreeting:         hour => GreetingModule.getGreeting(hour),
    formatTime:          secs => TimerModule.formatTime(secs),
    validateDescription: text => TodoListModule.validateDescription(text),
    validateLabel:       text => QuickLinksModule.validateLabel(text),
    validateUrl:         url  => QuickLinksModule.validateUrl(url),
  };
}
