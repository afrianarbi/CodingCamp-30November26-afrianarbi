# Requirements Document

## Introduction

The Todo List Life Dashboard is a client-side web application built with HTML, CSS, and Vanilla JavaScript. It provides a personal productivity hub that runs entirely in the browser with no backend server. All user data is persisted using the browser's Local Storage API. The dashboard combines four core modules — a time-aware greeting, a Pomodoro focus timer, a to-do list, and a quick links panel — into a single, clean interface that works as a standalone web page or browser extension in modern browsers (Chrome, Firefox, Edge).

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Module**: The UI component that displays the current time, date, and a time-of-day greeting.
- **Timer**: The Pomodoro-style focus timer component with 25-minute countdown capability.
- **Todo_List**: The UI component that manages the user's task entries.
- **Task**: A single to-do item consisting of a text description and a completion state.
- **Quick_Links**: The UI component that stores and displays user-defined website shortcuts.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Local_Storage**: The browser's `localStorage` API used for all client-side data persistence.
- **Modern_Browser**: Chrome, Firefox, or Edge at a currently supported release version.

---

## Requirements

### Requirement 1: Time and Date Greeting

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the dashboard, so that I can quickly orient myself and start my session.

#### Acceptance Criteria

1. THE Greeting_Module SHALL display the current time in HH:MM format, updating every minute.
2. THE Greeting_Module SHALL display the current date in a human-readable format (e.g., Monday, 2 June 2025).
3. WHEN the local time is between 05:00 and 11:59, THE Greeting_Module SHALL display the greeting "Good Morning".
4. WHEN the local time is between 12:00 and 17:59, THE Greeting_Module SHALL display the greeting "Good Afternoon".
5. WHEN the local time is between 18:00 and 20:59, THE Greeting_Module SHALL display the greeting "Good Evening".
6. WHEN the local time is between 21:00 and 04:59, THE Greeting_Module SHALL display the greeting "Good Night".
7. THE Greeting_Module SHALL derive all time and date values from the browser's local clock without any network requests.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute Pomodoro-style countdown timer with Start, Stop, and Reset controls, so that I can structure focused work sessions.

#### Acceptance Criteria

1. THE Timer SHALL initialise with a countdown value of 25 minutes and 00 seconds (25:00) on page load.
2. WHEN the user activates the Start control, THE Timer SHALL begin counting down in one-second intervals.
3. WHILE the Timer is counting down, THE Timer SHALL display the remaining time in MM:SS format.
4. WHEN the user activates the Stop control, THE Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the user activates the Reset control, THE Timer SHALL stop any active countdown and restore the display to 25:00.
6. WHEN the countdown reaches 00:00, THE Timer SHALL stop automatically and notify the user that the session has ended (e.g., via a browser alert or an in-page visual indicator).
7. WHILE the Timer is counting down, THE Timer SHALL disable the Start control to prevent duplicate timers from being started.
8. WHILE the Timer is paused or reset, THE Timer SHALL disable the Stop control.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks that persist across browser sessions, so that I can track my work without losing progress when I close the tab.

#### Acceptance Criteria

1. WHEN the user submits a non-empty task description, THE Todo_List SHALL add a new Task with a unique identifier, the provided description, and a completion state of false.
2. IF the user submits an empty or whitespace-only task description, THEN THE Todo_List SHALL reject the submission and display an inline validation message.
3. WHEN the user activates the edit control for a Task, THE Todo_List SHALL allow the user to modify the task description and save the updated text.
4. IF the user saves an edited Task with an empty or whitespace-only description, THEN THE Todo_List SHALL reject the save and display an inline validation message.
5. WHEN the user marks a Task as done, THE Todo_List SHALL update the Task's completion state to true and apply a visual distinction (e.g., strikethrough) to the task entry.
6. WHEN the user unmarks a completed Task, THE Todo_List SHALL update the Task's completion state to false and remove the visual distinction.
7. WHEN the user activates the delete control for a Task, THE Todo_List SHALL permanently remove that Task from the list.
8. WHEN any Task is added, edited, marked, unmarked, or deleted, THE Todo_List SHALL persist the full updated task collection to Local_Storage immediately.
9. WHEN the Dashboard loads, THE Todo_List SHALL retrieve and render all previously saved tasks from Local_Storage.
10. IF no task data exists in Local_Storage on load, THEN THE Todo_List SHALL render an empty list with no errors.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save favourite website shortcuts that persist across browser sessions, so that I can open frequently visited pages with a single click.

#### Acceptance Criteria

1. WHEN the user submits a valid label and a valid URL, THE Quick_Links SHALL add a new Link entry and render it as a clickable button or card.
2. IF the user submits a Quick Link with an empty label or empty URL, THEN THE Quick_Links SHALL reject the submission and display an inline validation message.
3. IF the user submits a URL that does not begin with "http://" or "https://", THEN THE Quick_Links SHALL reject the submission and display an inline validation message indicating the required format.
4. WHEN the user activates a Link entry, THE Quick_Links SHALL open the associated URL in a new browser tab.
5. WHEN the user activates the delete control for a Link, THE Quick_Links SHALL permanently remove that Link from the panel.
6. WHEN any Link is added or deleted, THE Quick_Links SHALL persist the full updated link collection to Local_Storage immediately.
7. WHEN the Dashboard loads, THE Quick_Links SHALL retrieve and render all previously saved links from Local_Storage.
8. IF no link data exists in Local_Storage on load, THEN THE Quick_Links SHALL render an empty panel with no errors.

---

### Requirement 5: Data Persistence and Storage

**User Story:** As a user, I want all my tasks and links to survive page refreshes and browser restarts, so that I never lose my saved data.

#### Acceptance Criteria

1. THE Dashboard SHALL store Task data under a dedicated Local_Storage key (e.g., `todo-life-dashboard:tasks`) to avoid conflicts with other applications.
2. THE Dashboard SHALL store Link data under a dedicated Local_Storage key (e.g., `todo-life-dashboard:links`) to avoid conflicts with other applications.
3. THE Dashboard SHALL serialise data as JSON when writing to Local_Storage and deserialise JSON when reading from Local_Storage.
4. IF Local_Storage is unavailable or a read/write operation fails, THEN THE Dashboard SHALL display a non-blocking error message informing the user that data cannot be saved.
5. FOR ALL valid Task and Link collections, serialising then deserialising the collection SHALL produce a collection equal to the original (round-trip property).

---

### Requirement 6: Performance and Compatibility

**User Story:** As a user, I want the dashboard to load quickly and respond without lag in any modern browser, so that it does not interrupt my workflow.

#### Acceptance Criteria

1. THE Dashboard SHALL load and render all content within 2 seconds on a modern desktop machine with a cold browser cache.
2. WHEN the user performs any UI interaction (adding a task, clicking a timer control, etc.), THE Dashboard SHALL complete the visual update within 100 milliseconds.
3. THE Dashboard SHALL be fully functional in the current stable release of Chrome, Firefox, and Edge without requiring browser plugins or polyfills beyond the native browser APIs.
4. THE Dashboard SHALL consist of exactly one HTML file, one CSS file located inside a `css/` directory, and one JavaScript file located inside a `js/` directory.
5. THE Dashboard SHALL operate as a standalone web page opened directly from the filesystem (using a `file://` URL) without requiring a local development server.
