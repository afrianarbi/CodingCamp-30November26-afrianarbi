// js/app.js — Life Dashboard

'use strict';

/* ─────────────────────────────────────────
   Storage helpers
   Requirement 5.3 / 5.4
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

/**
 * Reveal the non-blocking storage-error banner.
 * Does not throw or interrupt other modules.
 */
function showStorageError() {
  const banner = document.getElementById('storage-error-banner');
  if (banner) {
    banner.style.display = 'block';
  }
}

/* ─────────────────────────────────────────
   GreetingModule
   Requirements 1.1 – 1.7
───────────────────────────────────────── */
const GreetingModule = {
  /** @type {HTMLElement} */ timeEl:     null,
  /** @type {HTMLElement} */ dateEl:     null,
  /** @type {HTMLElement} */ greetingEl: null,
  /** @type {HTMLElement} */ badgeEl:    null,

  /**
   * Map an integer hour (0–23) to a greeting string.
   * Pure function — no side effects, exported for tests.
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
   * Map an integer hour (0–23) to a time-of-day emoji.
   * @param {number} hour
   * @returns {string}
   */
  getBadge(hour) {
    if (hour >= 5  && hour <= 11) return '🌤️';
    if (hour >= 12 && hour <= 17) return '☀️';
    if (hour >= 18 && hour <= 20) return '🌆';
    return '🌙';
  },

  /**
   * Update all greeting DOM elements from the current time.
   */
  render() {
    const now     = new Date();
    const hour    = now.getHours();
    const hh      = String(hour).padStart(2, '0');
    const mm      = String(now.getMinutes()).padStart(2, '0');

    this.timeEl.textContent     = `${hh}:${mm}`;
    this.dateEl.textContent     = now.toLocaleDateString('en-US', {
      weekday: 'long',
      year:    'numeric',
      month:   'long',
      day:     'numeric',
    });
    this.greetingEl.textContent = this.getGreeting(hour);

    if (this.badgeEl) {
      this.badgeEl.textContent = this.getBadge(hour);
    }
  },

  /**
   * Cache DOM refs, render immediately, then refresh every minute.
   */
  init() {
    this.timeEl     = document.getElementById('time');
    this.dateEl     = document.getElementById('date');
    this.greetingEl = document.getElementById('greeting-text');
    this.badgeEl    = document.getElementById('greeting-badge');

    this.render();
    setInterval(() => this.render(), 60_000);
  },
};

/* ─────────────────────────────────────────
   TimerModule
   Requirements 2.1 – 2.8
───────────────────────────────────────── */
const TimerModule = {
  TOTAL_SECONDS: 25 * 60,              // 1500
  CIRCUMFERENCE: 2 * Math.PI * 52,     // SVG ring r="52" → ≈ 326.73

  /** @type {number} */     remaining:  0,
  /** @type {number|null} */ intervalId: null,

  /** @type {HTMLElement} */ displayEl: null,
  /** @type {HTMLElement} */ statusEl:  null,
  /** @type {SVGCircleElement} */ ringEl: null,
  /** @type {HTMLButtonElement} */ btnStart: null,
  /** @type {HTMLButtonElement} */ btnStop:  null,
  /** @type {HTMLButtonElement} */ btnReset: null,

  /**
   * Convert integer seconds to "MM:SS" string.
   * Pure function — exported for tests.
   * @param {number} seconds  Integer in range 0–1500.
   * @returns {string}        Zero-padded "MM:SS".
   */
  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },

  /**
   * Update the SVG progress ring and its colour class.
   * Colour stages: normal → warning → danger as time drains.
   */
  updateRing() {
    if (!this.ringEl) return;

    const progress = this.remaining / this.TOTAL_SECONDS;
    const offset   = this.CIRCUMFERENCE * (1 - progress);
    this.ringEl.style.strokeDashoffset = offset;

    this.ringEl.classList.remove('ring--warning', 'ring--danger');
    if (progress <= 0.25) {
      this.ringEl.classList.add('ring--danger');
    } else if (progress <= 0.5) {
      this.ringEl.classList.add('ring--warning');
    }
  },

  /**
   * Set the visible status badge text and CSS modifier class.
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

  /** Start the countdown. No-op if already running. */
  start() {
    if (this.intervalId !== null) return;
    this.intervalId        = setInterval(() => this.tick(), 1000);
    this.btnStart.disabled = true;
    this.btnStop.disabled  = false;
    this.setStatus('Running');
  },

  /** Pause the countdown. No-op if already stopped. */
  stop() {
    if (this.intervalId === null) return;
    clearInterval(this.intervalId);
    this.intervalId        = null;
    this.btnStart.disabled = false;
    this.btnStop.disabled  = true;
    this.setStatus('Paused');
  },

  /** Stop and restore to 25:00. */
  reset() {
    this.stop();
    this.remaining         = this.TOTAL_SECONDS;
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

  /**
   * Show a non-blocking in-page toast when the session ends.
   * Removes itself after 5 seconds.
   */
  notify() {
    const toast = document.getElementById('timer-toast');
    if (!toast) return;
    toast.textContent = '⏰ Focus session complete! Time for a break.';
    toast.classList.add('timer-toast--visible');
    setTimeout(() => toast.classList.remove('timer-toast--visible'), 5000);
  },

  /**
   * Inject the SVG gradient definition into the ring SVG element.
   * Must run before the first render so stroke: url(#ring-gradient) resolves.
   */
  injectRingGradient() {
    const svgEl = document.querySelector('.timer-ring');
    if (!svgEl) return;

    const defs  = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const grad  = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    grad.id = 'ring-gradient';
    grad.setAttribute('x1', '0%');
    grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '100%');
    grad.setAttribute('y2', '100%');

    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#7c6fea');

    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '100%');
    stop2.setAttribute('stop-color', '#22d3ee');

    grad.appendChild(stop1);
    grad.appendChild(stop2);
    defs.appendChild(grad);
    svgEl.prepend(defs);
  },

  /**
   * Cache DOM refs, build the SVG gradient, set initial state, bind controls.
   */
  init() {
    this.displayEl = document.getElementById('timer-display');
    this.btnStart  = document.getElementById('btn-start');
    this.btnStop   = document.getElementById('btn-stop');
    this.btnReset  = document.getElementById('btn-reset');
    this.statusEl  = document.getElementById('timer-status');
    this.ringEl    = document.getElementById('ring-fill');

    this.injectRingGradient();

    if (this.ringEl) {
      this.ringEl.style.strokeDasharray  = this.CIRCUMFERENCE;
      this.ringEl.style.strokeDashoffset = 0;
    }

    this.remaining = this.TOTAL_SECONDS;
    this.render();

    this.btnStart.addEventListener('click', () => this.start());
    this.btnStop.addEventListener('click',  () => this.stop());
    this.btnReset.addEventListener('click', () => this.reset());
  },
};

/* ─────────────────────────────────────────
   TodoListModule
   Requirements 3.1 – 3.10
───────────────────────────────────────── */
const TodoListModule = {
  STORAGE_KEY: 'todo-life-dashboard:tasks',

  /** @type {Array<{id:string, description:string, completed:boolean, _editing?:boolean}>} */
  tasks: [],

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
   * Generate a unique task ID using timestamp and random suffix.
   * @returns {string}
   */
  generateId() {
    return `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  },

  /**
   * Return a plain Task object stripped of UI-only fields (_editing).
   * Used to keep persisted data clean.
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
  },

  /** Persist the current task array (UI flags stripped). */
  save() {
    storageSet(this.STORAGE_KEY, this.tasks.map(t => this.sanitiseTask(t)));
  },

  /**
   * Update the done/total counter element.
   * Turns green when every task is complete.
   */
  updateCounter() {
    const counterEl = document.getElementById('task-counter');
    if (!counterEl) return;

    const done  = this.tasks.filter(t => t.completed).length;
    const total = this.tasks.length;
    counterEl.textContent   = `${done} / ${total}`;
    counterEl.dataset.allDone = String(total > 0 && done === total);
  },

  /**
   * Add a new task. Shows an inline error on empty description.
   * @param {string} description
   */
  addTask(description) {
    if (!this.validateDescription(description)) {
      this.errorEl.textContent = 'Task description cannot be empty.';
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

  /**
   * Permanently remove a task by id.
   * @param {string} id
   */
  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
    this.render();
  },

  /**
   * Toggle the completed state of a task by id.
   * @param {string} id
   */
  toggleTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    this.save();
    this.render();
  },

  /**
   * Update a task's description. Returns false when validation fails.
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

  // ── DOM builders ────────────────────────────────────────────────────────

  /**
   * Build the edit-mode fragment for a task row.
   * @param {{id:string, description:string, _editing:boolean}} task
   * @returns {DocumentFragment}
   */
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

  /**
   * Build the view-mode fragment for a task row.
   * @param {{id:string, description:string, completed:boolean}} task
   * @returns {DocumentFragment}
   */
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

  /**
   * Build a single <li> for the given task.
   * @param {{id:string, description:string, completed:boolean, _editing?:boolean}} task
   * @returns {HTMLLIElement}
   */
  buildTaskItem(task) {
    const li = document.createElement('li');

    const checkbox      = document.createElement('input');
    checkbox.type       = 'checkbox';
    checkbox.checked    = task.completed;
    checkbox.addEventListener('change', () => this.toggleTask(task.id));
    li.appendChild(checkbox);

    li.appendChild(task._editing
      ? this.buildEditRow(task)
      : this.buildViewRow(task));

    return li;
  },

  /**
   * Re-render the full task list from this.tasks.
   */
  render() {
    const list     = document.getElementById('todo-list');
    list.innerHTML = '';

    this.tasks.forEach(task => list.appendChild(this.buildTaskItem(task)));
    this.updateCounter();
  },

  /**
   * Cache DOM refs, load persisted data, render, and bind input handlers.
   */
  init() {
    this.errorEl = document.getElementById('todo-error');
    const input  = document.getElementById('todo-input');
    const addBtn = document.getElementById('todo-add-btn');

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
  },
};

/* ─────────────────────────────────────────
   QuickLinksModule
   Requirements 4.1 – 4.8
───────────────────────────────────────── */
const QuickLinksModule = {
  STORAGE_KEY: 'todo-life-dashboard:links',

  /** @type {Array<{id:string, label:string, url:string}>} */
  links: [],

  /** @type {HTMLElement} */ labelErrorEl: null,
  /** @type {HTMLElement} */ urlErrorEl:   null,

  /**
   * Validate a link label — rejects empty / whitespace-only strings.
   * Pure function — exported for tests.
   * @param {string} text
   * @returns {boolean}
   */
  validateLabel(text) {
    return text.trim() !== '';
  },

  /**
   * Validate a link URL — must be non-empty and start with http(s)://.
   * Pure function — exported for tests.
   * @param {string} url
   * @returns {boolean}
   */
  validateUrl(url) {
    return url.trim() !== '' && /^https?:\/\//i.test(url.trim());
  },

  /**
   * Generate a unique link ID using timestamp and random suffix.
   * @returns {string}
   */
  generateId() {
    return `link_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  },

  /** Load links from localStorage; fall back to empty array. */
  load() {
    const stored = storageGet(this.STORAGE_KEY);
    this.links   = Array.isArray(stored) ? stored : [];
  },

  /** Persist the current links array. */
  save() {
    storageSet(this.STORAGE_KEY, this.links);
  },

  /**
   * Add a new link after validating both fields.
   * Shows per-field inline errors on failure.
   * @param {string} label
   * @param {string} url
   */
  addLink(label, url) {
    const labelValid = this.validateLabel(label);
    const urlValid   = this.validateUrl(url);

    this.labelErrorEl.textContent = labelValid ? '' : 'Name cannot be empty.';
    this.urlErrorEl.textContent   = urlValid   ? '' : 'URL must start with http:// or https://';

    if (!labelValid || !urlValid) return;

    this.links.push({
      id:    this.generateId(),
      label: label.trim(),
      url:   url.trim(),
    });
    this.save();
    this.render();
  },

  /**
   * Permanently remove a link by id.
   * @param {string} id
   */
  deleteLink(id) {
    this.links = this.links.filter(l => l.id !== id);
    this.save();
    this.render();
  },

  /**
   * Build a single link card <a> element.
   * @param {{id:string, label:string, url:string}} link
   * @returns {HTMLAnchorElement}
   */
  buildLinkCard(link) {
    const a       = document.createElement('a');
    a.href        = link.url;
    a.target      = '_blank';
    a.rel         = 'noopener noreferrer';
    a.className   = 'link-card';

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

  /**
   * Re-render the full links container from this.links.
   */
  render() {
    const container     = document.getElementById('links-container');
    container.innerHTML = '';
    this.links.forEach(link => container.appendChild(this.buildLinkCard(link)));
  },

  /**
   * Cache DOM refs, load persisted data, render, and bind input handlers.
   */
  init() {
    this.labelErrorEl    = document.getElementById('link-label-error');
    this.urlErrorEl      = document.getElementById('link-url-error');
    const labelInput     = document.getElementById('link-label-input');
    const urlInput       = document.getElementById('link-url-input');
    const addBtn         = document.getElementById('link-add-btn');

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
   Requirement 6.3
───────────────────────────────────────── */
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    GreetingModule.init();
    TimerModule.init();
    TodoListModule.init();
    QuickLinksModule.init();
  });
}

/* ─────────────────────────────────────────
   Test exports
   Node.js guard keeps this file file:// safe.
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
