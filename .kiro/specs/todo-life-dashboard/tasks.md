# Implementation Plan: Todo List Life Dashboard

## Overview

Build a single-page, client-side productivity dashboard in pure HTML, CSS, and Vanilla JavaScript. The page opens directly from the filesystem (`file://`) with no build step or server. Four independent modules — Greeting, Timer, Todo List, and Quick Links — are wired together in `js/app.js` on `DOMContentLoaded`. All task and link data is persisted to `localStorage`; the timer is in-memory only.

## Tasks

- [x] 1. Scaffold project file structure
  - Create `index.html` at the workspace root
  - Create `css/style.css` inside a new `css/` directory
  - Create `js/app.js` inside a new `js/` directory
  - Create `tests/app.test.js` inside a new `tests/` directory (empty placeholder for test exports)
  - _Requirements: 6.4, 6.5_

- [x] 2. Build HTML skeleton in `index.html`
  - [x] 2.1 Write the base HTML document structure
    - `<!DOCTYPE html>`, `<html lang="en">`, `<head>` with charset, viewport meta, `<title>`, link to `css/style.css`, and `<body>`
    - _Requirements: 6.4_
  - [x] 2.2 Add Greeting module section
    - `<section id="greeting">` containing elements for time (`#time`), date (`#date`), and greeting text (`#greeting-text`)
    - _Requirements: 1.1, 1.2, 1.3_
  - [x] 2.3 Add Timer module section
    - `<section id="timer">` containing a display element (`#timer-display`), and three `<button>` elements with ids `#btn-start`, `#btn-stop`, `#btn-reset`
    - _Requirements: 2.1, 2.2, 2.4, 2.5_
  - [x] 2.4 Add Todo List module section
    - `<section id="todo">` containing an `<input id="todo-input">`, an `<button id="todo-add-btn">` button, an inline error `<span id="todo-error">`, and a `<ul id="todo-list">`
    - _Requirements: 3.1, 3.2_
  - [x] 2.5 Add Quick Links module section
    - `<section id="quick-links">` containing `<input id="link-label-input">`, `<input id="link-url-input">`, `<button id="link-add-btn">`, inline error spans `#link-label-error` and `#link-url-error`, and `<div id="links-container">`
    - _Requirements: 4.1, 4.2, 4.3_
  - [x] 2.6 Wire JavaScript file at end of `<body>`
    - Add `<script src="js/app.js"></script>` as last child of `<body>`
    - _Requirements: 6.4_

- [x] 3. Implement CSS layout and visual design in `css/style.css`
  - [x] 3.1 Set global resets and typography
    - CSS reset (`box-sizing`, margin/padding zero), set a clean sans-serif font stack, define CSS custom properties for the colour palette
    - _Requirements: 6.1, 6.2_
  - [x] 3.2 Style the page layout and grid
    - Centre the page, limit max-width to ~900 px, arrange the four module sections in a readable grid (e.g. two-column) using CSS Grid or Flexbox
    - _Requirements: 6.1_
  - [x] 3.3 Style the Greeting section
    - Large clock font, secondary date font, greeting heading; ensure good contrast and hierarchy
    - _Requirements: 1.1, 1.2_
  - [x] 3.4 Style the Timer section
    - Monospace countdown display, three clearly distinguishable control buttons, disabled-state visual cue (reduced opacity, `cursor: not-allowed`)
    - _Requirements: 2.3, 2.7, 2.8_
  - [x] 3.5 Style the Todo List section
    - Input + add button inline, task items with checkbox/toggle affordance, strikethrough for completed tasks, edit/delete icon buttons, inline error message style
    - _Requirements: 3.2, 3.5_
  - [x] 3.6 Style the Quick Links section
    - Label + URL inputs stacked or inline, link cards/buttons with hover effect, delete button on each card, inline error message style
    - _Requirements: 4.1, 4.4_
  - [x] 3.7 Style the storage error banner
    - Fixed or sticky top banner `#storage-error-banner`, hidden by default (`display: none`), shown with a warning colour when `showStorageError()` is called
    - _Requirements: 5.4_

- [x] 4. Implement StorageService helpers in `js/app.js`
  - [x] 4.1 Write `storageGet(key)` and `storageSet(key, value)` helpers
    - `storageGet`: wraps `localStorage.getItem` + `JSON.parse` in a try/catch; returns `null` on any error
    - `storageSet`: wraps `JSON.stringify` + `localStorage.setItem` in a try/catch; calls `showStorageError()` and returns `false` on failure
    - _Requirements: 5.3, 5.4_
  - [x] 4.2 Write `showStorageError()` helper
    - Makes `#storage-error-banner` visible with a non-blocking message; does not throw or block other module execution
    - _Requirements: 5.4_

- [x] 5. Implement GreetingModule in `js/app.js`
  - [x] 5.1 Implement `GreetingModule.getGreeting(hour)` pure function
    - Map integer hour 0–23 to one of the four greeting strings per the time-range table in the design
    - Export the function for testability: `if (typeof module !== 'undefined') module.exports = { getGreeting, ... }`
    - _Requirements: 1.3, 1.4, 1.5, 1.6_
  - [x] 5.3 Implement `GreetingModule.render()` and `GreetingModule.init()`
    - `render()`: reads `new Date()`, formats HH:MM for `#time`, human-readable date for `#date`, calls `getGreeting` for `#greeting-text`
    - `init()`: caches DOM refs, calls `render()`, starts `setInterval(render, 60000)`
    - _Requirements: 1.1, 1.2, 1.7_

- [x] 6. Implement TimerModule in `js/app.js`
  - [x] 6.1 Implement `TimerModule.formatTime(seconds)` pure function
    - Converts integer seconds (0–1500) to `"MM:SS"` string; zero-pad both components
    - Export for testability alongside `getGreeting`
    - _Requirements: 2.3_
  - [x] 6.3 Implement `TimerModule.start()`, `stop()`, `reset()`, `tick()`, and `notify()`
    - `tick()`: decrements `remaining`; calls `render()`; when `remaining === 0` clears interval and calls `notify()`
    - `notify()`: shows an in-page visual indicator or `alert` that the session has ended
    - Enforce control-disable matrix from the design: Start disabled while running; Stop disabled while paused/reset
    - _Requirements: 2.2, 2.4, 2.5, 2.6, 2.7, 2.8_
  - [x] 6.4 Implement `TimerModule.render()` and `TimerModule.init()`
    - `render()`: writes `formatTime(remaining)` to `#timer-display`
    - `init()`: sets `remaining = TOTAL_SECONDS`, calls `render()`, binds click handlers on `#btn-start`, `#btn-stop`, `#btn-reset`
    - _Requirements: 2.1_

- [x] 7. Checkpoint — Greeting and Timer
  - All tests pass. ✅

- [x] 8. Implement TodoListModule in `js/app.js`
  - [x] 8.1 Implement `validateDescription(text)` pure function
    - Returns `false` if `text.trim() === ""`; returns `true` otherwise
    - Export for testability
    - _Requirements: 3.2, 3.4_
  - [x] 8.3 Implement `TodoListModule.load()`, `save()`, and `generateId()`
    - `load()`: calls `storageGet(STORAGE_KEY)`; initialises `this.tasks` to the returned array or `[]` on null
    - `save()`: calls `storageSet(STORAGE_KEY, this.tasks)` (strips transient `_editing` flag before serialising)
    - `generateId()`: returns `"task_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)`
    - _Requirements: 3.8, 3.9, 3.10, 5.1, 5.3_
  - [x] 8.4 Implement `TodoListModule.addTask(description)` and `deleteTask(id)`
    - `addTask`: validates description; on failure shows `#todo-error`; on success creates Task object (`id`, `description.trim()`, `completed: false`), pushes to array, calls `save()` then `render()`
    - `deleteTask`: filters task out of array, calls `save()` then `render()`
    - _Requirements: 3.1, 3.2, 3.7, 3.8_
  - [x] 8.6 Implement `TodoListModule.toggleTask(id)` and `editTask(id, newDescription)`
    - `toggleTask`: flips `completed` on matching task, calls `save()` then `render()`
    - `editTask`: validates `newDescription`; on failure shows inline error on the edit input; on success updates description, calls `save()` then `render()`
    - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.8_
  - [x] 8.8 Implement `TodoListModule.render()` and `TodoListModule.init()`
    - `render()`: clears `#todo-list` innerHTML, iterates `this.tasks`, appends `<li>` nodes with toggle checkbox, description text, Edit button, and Delete button; apply `completed` class (strikethrough) when `task.completed === true`; wire edit flow (replace text with `<input>`, swap Edit for Save/Cancel)
    - `init()`: caches DOM refs, calls `load()` then `render()`, binds submit handler on `#todo-add-btn` (and Enter key on `#todo-input`)
    - _Requirements: 3.5, 3.9, 3.10_

- [x] 9. Implement QuickLinksModule in `js/app.js`
  - [x] 9.1 Implement `validateLabel(text)` and `validateUrl(url)` pure functions
    - `validateLabel`: returns `false` if `text.trim() === ""`
    - `validateUrl`: returns `false` if `url.trim()` is empty or does not match `/^https?:\/\//i`
    - Export both for testability
    - _Requirements: 4.2, 4.3_
  - [x] 9.3 Implement `QuickLinksModule.load()`, `save()`, `generateId()`, `addLink(label, url)`, and `deleteLink(id)`
    - `load()`/`save()`: mirror TodoListModule pattern using `todo-life-dashboard:links` key
    - `addLink`: validates both fields; shows `#link-label-error` or `#link-url-error` on failure; on success creates Link object, pushes to array, calls `save()` then `render()`
    - `deleteLink`: filters link out, calls `save()` then `render()`
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 4.8, 5.2, 5.3_
  - [x] 9.5 Implement `QuickLinksModule.render()` and `QuickLinksModule.init()`
    - `render()`: clears `#links-container` innerHTML, iterates `this.links`, appends `<a>` elements with `target="_blank" rel="noopener noreferrer"`, label text, and a Delete button
    - `init()`: caches DOM refs, calls `load()` then `render()`, binds click handler on `#link-add-btn`
    - _Requirements: 4.4, 4.7, 4.8_

- [x] 10. Write data persistence round-trip and storage isolation tests in `tests/app.test.js`
  - Property 9: JSON round-trip preserves Task/Link arrays (100 iterations each)
  - Property 10: Storage key isolation (100 iterations)
  - All 69 assertions pass ✅

- [x] 11. Wire app initialisation in `js/app.js`
  - `document.addEventListener('DOMContentLoaded', ...)` wrapped in `typeof document !== 'undefined'` guard
  - `module.exports` guard present for Node.js test compatibility
  - _Requirements: 6.3, 6.5_

- [x] 12. Final checkpoint — integration and file:// compatibility
  - All 69 tests pass ✅
  - `index.html` opens directly from filesystem (`file://`) with no server required
  - All four modules render and function: Greeting, Timer, TodoList, QuickLinks

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests use a built-in randomised test runner (100 iterations per property); fast-check can be dropped in as a replacement
- Unit tests validate specific examples and edge cases
- Pure functions (`getGreeting`, `formatTime`, `validateDescription`, `validateLabel`, `validateUrl`) are exported with a `if (typeof module !== 'undefined') module.exports = { ... }` guard to remain browser-compatible while still importable by the test file

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "2.5"] },
    { "id": 3, "tasks": ["2.6"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2"] },
    { "id": 6, "tasks": ["3.3", "3.4", "3.5", "3.6", "3.7"] },
    { "id": 7, "tasks": ["4.1", "4.2"] },
    { "id": 8, "tasks": ["4.3"] },
    { "id": 9, "tasks": ["5.1"] },
    { "id": 10, "tasks": ["5.2", "5.3"] },
    { "id": 11, "tasks": ["6.1"] },
    { "id": 12, "tasks": ["6.2", "6.3"] },
    { "id": 13, "tasks": ["6.4"] },
    { "id": 14, "tasks": ["7"] },
    { "id": 15, "tasks": ["8.1"] },
    { "id": 16, "tasks": ["8.2", "8.3"] },
    { "id": 17, "tasks": ["8.4"] },
    { "id": 18, "tasks": ["8.5", "8.6"] },
    { "id": 19, "tasks": ["8.7", "8.8"] },
    { "id": 20, "tasks": ["9.1"] },
    { "id": 21, "tasks": ["9.2", "9.3"] },
    { "id": 22, "tasks": ["9.4", "9.5"] },
    { "id": 23, "tasks": ["10.1", "10.2"] },
    { "id": 24, "tasks": ["11"] },
    { "id": 25, "tasks": ["12"] }
  ]
}
```
