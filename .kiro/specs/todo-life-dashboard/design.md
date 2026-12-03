# Design Document

## Overview

The Todo List Life Dashboard is a single-page, client-side web application composed of four independent modules rendered on one HTML page. It is authored in pure HTML, CSS, and Vanilla JavaScript with no build step, no frameworks, and no backend. All state is kept in memory during the session and persisted to `localStorage` when it changes. The page opens directly from the filesystem (`file://`) and works in Chrome, Firefox, and Edge without plugins.

The four modules are:

| Module | Responsibility |
|---|---|
| Greeting | Shows current time, date, and a time-of-day greeting |
| Timer | Pomodoro-style 25-minute countdown with Start / Stop / Reset |
| Todo List | CRUD operations on tasks with persistence |
| Quick Links | CRUD operations on URL shortcuts with persistence |

Each module owns its own DOM section, its own state object in memory, and its own `localStorage` key. Modules communicate only through direct function calls within `js/app.js`; there is no event bus or shared mutable global state beyond the module objects themselves.

---

## Architecture

### File Structure

```
/
├── index.html          # Single HTML file — markup skeleton only
├── css/
│   └── style.css       # All styling
└── js/
    └── app.js          # All behaviour
```

This satisfies Requirement 6.4 exactly: one HTML file, one CSS file in `css/`, one JS file in `js/`.

### Module Boundaries

```mermaid
graph TD
    HTML[index.html] --> CSS[css/style.css]
    HTML --> JS[js/app.js]

    JS --> GM[GreetingModule]
    JS --> TM[TimerModule]
    JS --> TL[TodoListModule]
    JS --> QL[QuickLinksModule]

    TL --> LS[(localStorage\ntodo-life-dashboard:tasks)]
    QL --> LS2[(localStorage\ntodo-life-dashboard:links)]
```

### Initialisation Sequence

```mermaid
sequenceDiagram
    participant Browser
    participant app.js
    participant GreetingModule
    participant TimerModule
    participant TodoListModule
    participant QuickLinksModule
    participant localStorage

    Browser->>app.js: DOMContentLoaded
    app.js->>GreetingModule: init()
    GreetingModule->>GreetingModule: render() + setInterval(60s)
    app.js->>TimerModule: init()
    TimerModule->>TimerModule: reset to 25:00, bind controls
    app.js->>TodoListModule: init()
    TodoListModule->>localStorage: getItem("todo-life-dashboard:tasks")
    localStorage-->>TodoListModule: JSON string | null
    TodoListModule->>TodoListModule: deserialise + render()
    app.js->>QuickLinksModule: init()
    QuickLinksModule->>localStorage: getItem("todo-life-dashboard:links")
    localStorage-->>QuickLinksModule: JSON string | null
    QuickLinksModule->>QuickLinksModule: deserialise + render()
```

### Rendering Strategy

All DOM mutations happen through a **full re-render** of the module's list container. When any task or link changes, the module:

1. Updates its in-memory state array.
2. Serialises the array and writes it to `localStorage`.
3. Clears the list container's `innerHTML`.
4. Iterates over the state array and appends fresh DOM nodes.

This keeps the rendering logic simple and correct at the cost of rebuilding the list on each change, which is acceptable given the small dataset sizes expected.

---

## Components and Interfaces

### GreetingModule

**Responsibilities:** display time (HH:MM), date (human-readable), and greeting text.

```javascript
const GreetingModule = {
  // DOM refs
  timeEl: HTMLElement,
  dateEl: HTMLElement,
  greetingEl: HTMLElement,

  init(): void,          // cache DOM refs, call render(), start setInterval
  render(): void,        // read Date(), update three elements
  getGreeting(hour: number): string  // pure — maps hour → greeting string
};
```

`getGreeting` is a pure function: it takes an integer hour (0–23) and returns one of the four greeting strings. This makes it straightforwardly testable.

**Time ranges:**

| Hours | Greeting |
|---|---|
| 5 – 11 | Good Morning |
| 12 – 17 | Good Afternoon |
| 18 – 20 | Good Evening |
| 21 – 23, 0 – 4 | Good Night |

The interval is set to 60 000 ms. The display updates every minute; the greeting may lag up to 59 seconds at a boundary crossing, which is acceptable.

---

### TimerModule

**Responsibilities:** maintain countdown state, drive the `setInterval` tick, update the display, enforce control-disable rules.

```javascript
const TimerModule = {
  TOTAL_SECONDS: 25 * 60,  // 1500
  remaining: number,       // seconds left
  intervalId: number|null, // setInterval handle

  init(): void,
  start(): void,   // starts interval, disables Start, enables Stop
  stop(): void,    // clears interval, enables Start, disables Stop
  reset(): void,   // clears interval, restores remaining, re-renders, fixes controls
  tick(): void,    // called each second; decrements, re-renders, checks 00:00
  render(): void,  // formats remaining → MM:SS, writes to DOM
  notify(): void,  // fires when countdown reaches 0
  formatTime(seconds: number): string  // pure — number → "MM:SS"
};
```

`formatTime` is a pure function: `formatTime(1500)` → `"25:00"`, `formatTime(0)` → `"00:00"`. It is easy to test across all valid inputs.

**Control state matrix:**

| Timer state | Start enabled | Stop enabled |
|---|---|---|
| Idle / reset | ✓ | ✗ |
| Running | ✗ | ✓ |
| Paused | ✓ | ✗ |

---

### TodoListModule

**Responsibilities:** manage an in-memory array of Task objects, handle add/edit/toggle/delete, persist to `localStorage`, render the list.

```javascript
const TodoListModule = {
  STORAGE_KEY: "todo-life-dashboard:tasks",
  tasks: Task[],

  init(): void,
  load(): void,            // read + deserialise from localStorage
  save(): void,            // serialise + write to localStorage
  render(): void,          // rebuild list DOM from this.tasks
  addTask(description: string): void,
  editTask(id: string, newDescription: string): void,
  toggleTask(id: string): void,
  deleteTask(id: string): void,
  validateDescription(text: string): boolean,  // pure
  generateId(): string     // returns a unique string (timestamp + random)
};
```

**Validation rule:** a description is invalid if `text.trim() === ""`.

**Edit flow:** clicking Edit on a task replaces the task's display text with an `<input>` pre-filled with the current description, and swaps the Edit button for Save and Cancel buttons. Save calls `editTask`; Cancel re-renders without changes.

---

### QuickLinksModule

**Responsibilities:** manage an in-memory array of Link objects, handle add/delete, persist to `localStorage`, render link cards.

```javascript
const QuickLinksModule = {
  STORAGE_KEY: "todo-life-dashboard:links",
  links: Link[],

  init(): void,
  load(): void,
  save(): void,
  render(): void,
  addLink(label: string, url: string): void,
  deleteLink(id: string): void,
  validateLabel(text: string): boolean,   // pure
  validateUrl(url: string): boolean,      // pure — checks non-empty + http(s)
  generateId(): string
};
```

**URL validation rule:** `url.trim()` must be non-empty and match `/^https?:\/\//i`.

**Link rendering:** each link is a `<a>` element with `target="_blank" rel="noopener noreferrer"` for security.

---

### StorageService (inline helpers)

Rather than a separate module, two small inline helpers in `app.js` wrap `localStorage` access:

```javascript
function storageGet(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;  // parse failure treated as missing
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    showStorageError();
    return false;
  }
}
```

`showStorageError` renders a non-blocking banner at the top of the page (Requirement 5.4).

---

## Data Models

### Task

```javascript
{
  id: string,            // e.g. "task_1717612345678_4j2k"
  description: string,  // non-empty, trimmed
  completed: boolean     // false on creation
}
```

**localStorage representation** (key: `todo-life-dashboard:tasks`):

```json
[
  { "id": "task_1717612345678_4j2k", "description": "Buy groceries", "completed": false },
  { "id": "task_1717612399999_7x9m", "description": "Read chapter 3", "completed": true }
]
```

### Link

```javascript
{
  id: string,     // e.g. "link_1717612345678_8p1q"
  label: string,  // non-empty display name
  url: string     // must start with http:// or https://
}
```

**localStorage representation** (key: `todo-life-dashboard:links`):

```json
[
  { "id": "link_1717612345678_8p1q", "label": "GitHub", "url": "https://github.com" }
]
```

### Timer State (in-memory only)

The timer does not persist to `localStorage`. On reload, it always resets to 25:00.

```javascript
{
  remaining: number,    // 0–1500 seconds
  intervalId: number | null
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting correctness

*For any* integer hour in the range 0–23, `getGreeting(hour)` SHALL return exactly one of the four greeting strings, and the returned string SHALL match the time range that contains that hour.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Timer format round-trip

*For any* integer number of seconds in the range 0–1500, `formatTime(seconds)` SHALL return a string in `MM:SS` format such that parsing the minutes and seconds components back to total seconds yields the original value.

**Validates: Requirements 2.3**

---

### Property 3: Task description validation rejects whitespace

*For any* string composed entirely of whitespace characters (spaces, tabs, newlines), `validateDescription(text)` SHALL return false.

**Validates: Requirements 3.2, 3.4**

---

### Property 4: Valid task description accepted

*For any* string that contains at least one non-whitespace character, `validateDescription(text)` SHALL return true.

**Validates: Requirements 3.1, 3.3**

---

### Property 5: Task addition grows the list

*For any* task list and valid description, calling `addTask(description)` SHALL result in the task list length increasing by exactly one, and the new task SHALL have a `completed` state of false.

**Validates: Requirements 3.1**

---

### Property 6: Task toggle round-trip

*For any* task, toggling its completion state twice (mark then unmark) SHALL return the task to its original `completed` value.

**Validates: Requirements 3.5, 3.6**

---

### Property 7: URL validation accepts only http(s)

*For any* URL string, `validateUrl(url)` SHALL return true if and only if the trimmed string is non-empty and begins with `http://` or `https://` (case-insensitive).

**Validates: Requirements 4.3**

---

### Property 8: Link addition grows the panel

*For any* link list, valid label, and valid URL, calling `addLink(label, url)` SHALL result in the link list length increasing by exactly one.

**Validates: Requirements 4.1**

---

### Property 9: Data persistence round-trip

*For any* valid array of Task objects or Link objects, serialising the array to JSON and deserialising it SHALL produce an array that is structurally equal to the original — same length, same field values on every element.

**Validates: Requirements 5.3, 5.5**

---

### Property 10: Storage key isolation

*For any* state where both tasks and links are persisted, the value stored under `todo-life-dashboard:tasks` SHALL contain only Task objects and the value stored under `todo-life-dashboard:links` SHALL contain only Link objects; neither key SHALL affect the other.

**Validates: Requirements 5.1, 5.2**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage.getItem` throws | Caught in `storageGet`; returns `null`; module renders an empty list |
| `localStorage.setItem` throws (e.g. storage full) | Caught in `storageSet`; calls `showStorageError()` to show non-blocking banner |
| `JSON.parse` fails on stored data | Caught in `storageGet`; returns `null`; module starts with empty state |
| Timer reaches 00:00 | `tick()` clears the interval and calls `notify()` (browser `alert` or in-page banner) |
| Empty task submission | `validateDescription` returns false; inline `<span class="error">` shown below input |
| Empty/invalid link submission | `validateLabel`/`validateUrl` return false; inline error shown below the relevant field |
| Edit saved with empty description | Same inline validation as add |
| Non-http(s) URL submitted | `validateUrl` returns false; specific inline message stating required format |

All errors are displayed inline or as a non-blocking banner. No interactions silently fail.

---

## Testing Strategy

### Unit Tests (example-based)

The following pure functions are the primary unit-test targets because they have no side effects and no DOM dependency:

| Function | What to test |
|---|---|
| `getGreeting(hour)` | All 24 integer hours; boundary values (5, 12, 18, 21, 0, 4) |
| `formatTime(seconds)` | 0, 1, 59, 60, 1499, 1500; MM:SS format shape |
| `validateDescription(text)` | Empty string, whitespace-only variants, single char, multi-word |
| `validateUrl(url)` | Valid http/https URLs, missing protocol, ftp://, empty string, whitespace |

### Property-Based Tests

Property-based testing is applicable here because the core logic functions (`getGreeting`, `formatTime`, `validateDescription`, `validateUrl`, serialisation) are pure functions with well-defined input spaces, and many edge cases are only discovered through randomised input generation.

**Library:** [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, runs in Node.js with any test runner).

**Configuration:** minimum 100 iterations per property test.

**Tag format:** `// Feature: todo-life-dashboard, Property N: <property_text>`

| Property | Test description | Generator |
|---|---|---|
| Property 1 | `getGreeting` returns correct string for all hours | `fc.integer({ min: 0, max: 23 })` |
| Property 2 | `formatTime` round-trips seconds ↔ MM:SS | `fc.integer({ min: 0, max: 1500 })` |
| Property 3 | `validateDescription` rejects all-whitespace strings | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` |
| Property 4 | `validateDescription` accepts strings with ≥1 non-whitespace char | `fc.string().filter(s => s.trim().length > 0)` |
| Property 5 | `addTask` grows list by one with completed=false | `fc.string().filter(s => s.trim().length > 0)` |
| Property 6 | Double-toggle restores original state | `fc.boolean()` for initial completed state |
| Property 7 | `validateUrl` accepts http/https, rejects others | `fc.webUrl()` and `fc.string()` |
| Property 8 | `addLink` grows list by one | valid label + URL generators |
| Property 9 | JSON round-trip preserves Task/Link arrays | `fc.array(fc.record({ id: fc.string(), description: fc.string().filter(s=>s.trim().length>0), completed: fc.boolean() }))` |
| Property 10 | Storage keys are independent | simulate two separate `storageSet` calls |

### Integration / Smoke Tests

Manual or automated browser tests (using a tool like Playwright) to verify:

- Page loads and all four modules render on `file://` URL in Chrome, Firefox, Edge.
- Tasks added before refresh are present after refresh.
- Links added before refresh are present after refresh.
- Timer starts, stops, and resets correctly with the visual display.
- `localStorage` unavailability (mocked) surfaces the non-blocking error banner.

### Test File Location

```
/
└── tests/
    └── app.test.js   # unit + property tests (Node.js, fast-check, your test runner of choice)
```

The pure functions (`getGreeting`, `formatTime`, `validateDescription`, `validateUrl`, serialisation helpers) must be exported from `js/app.js` (or extracted to a small module) to be importable by the test file. If the file runs directly in the browser without a module system, a minimal `if (typeof module !== 'undefined') module.exports = { ... }` guard keeps it `file://` compatible.
