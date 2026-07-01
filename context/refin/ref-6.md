
read `context/AGENTS.md` before starting

Here is a prompt you can give your AI agent. It is written as an implementation specification rather than just a request, so the agent knows exactly what to do and, more importantly, what **not** to do.

---

# Remove All Dummy Data and Convert SMAT to an Empty Production State

## Objective

Remove every piece of hardcoded, mock, placeholder, demo, sample, and fake data from the Smart Meeting Action Tracker (SMAT).

The application should behave like a brand-new SaaS product where a newly registered user enters an empty workspace with no projects, meetings, tasks, notifications, activity history, or analytics.

The UI must remain fully functional, but every screen should obtain its data exclusively from the backend API.

---

# Requirements

## 1. Remove all hardcoded arrays

Search the entire frontend for objects like:

```ts
const meetings = [...]
```

```ts
const tasks = [...]
```

```ts
const projects = [...]
```

```ts
const users = [...]
```

```ts
const notifications = [...]
```

```ts
const analytics = [...]
```

```ts
mockData
dummyData
sampleData
fakeData
fixtures
```

Delete every hardcoded dataset.

No page should import or use mock datasets anymore.

---

## 2. Remove placeholder dashboard statistics

Delete fake statistics such as

```
12 Projects

83 Tasks

95% Completion

48 Team Members

128 Meetings

245 Files
```

Dashboard cards should instead display:

Loading...

or

0

until the backend returns real values.

---

## 3. Remove fake activity feeds

Delete all fake timeline events like

```
John completed Task A

Sarah uploaded a file

Meeting processed

Task approved
```

Replace with

```
No recent activity yet.

Activity will appear here once your team starts working.
```

---

## 4. Remove fake Kanban tasks

Delete every demo task.

When there are no tasks:

Display an Empty State card.

Example:

```
No tasks yet

Tasks generated from meetings will appear here.

[Create Meeting]
```

---

## 5. Remove fake meetings

Delete all example meetings.

When empty:

```
No meetings yet

Record your first meeting to begin.

[New Meeting]
```

---

## 6. Remove fake projects

Delete demo workspaces like

```
Marketing

Research

Mobile App

Capstone

Website Redesign
```

A first-time user should instead see

```
No projects yet.

Create your first workspace.

[Create Workspace]
```

---

## 7. Remove fake notifications

Delete all notification examples.

Instead show

```
You're all caught up.

Notifications will appear here.
```

---

## 8. Remove fake users

Delete every fake member including

```
John Doe

Jane Smith

Admin User

Project Manager
```

Only authenticated Clerk users should appear.

---

## 9. Remove fake charts

Charts should never invent values.

When no data exists:

Display

```
No analytics available yet.
```

instead of rendering fake graphs.

---

## 10. Remove demo files

Delete all example uploads including

```
meeting.mp3

whiteboard.png

requirements.pdf
```

File lists should initially be empty.

---

## 11. Remove fake transcript

Delete every placeholder transcript.

Instead display

```
No transcript available.

Process a meeting first.
```

---

## 12. Remove fake duplicate detection

Duplicate Detection page should initially show

```
No duplicate tasks detected.
```

instead of sample conflicts.

---

## 13. Remove seeded audit logs

Audit history should initially display

```
No audit history yet.
```

---

## 14. Remove seeded verification history

Verification screen should initially display

```
No submissions yet.
```

---

# Replace Every Empty Screen with Proper Empty States

Every feature should have a professionally designed empty state.

Examples include:

* Projects
* Meetings
* Tasks
* Timeline
* Notifications
* Members
* Activity
* Analytics
* Files
* Audit Logs
* Duplicate Detection
* Verification
* Search Results

Each empty state should include:

* icon
* title
* short description
* primary CTA button (where applicable)

---

# Connect UI to Backend

Every page should obtain its data using API calls.

Never import static arrays.

Data flow must become

```
Frontend

↓

Loading State

↓

REST API

↓

Backend

↓

Database

↓

Render UI
```

Never

```
Frontend

↓

dummyData.ts

↓

Render
```

---

# Loading States

Every page must display loading skeletons while waiting for API responses.

No page should instantly display empty content before the request finishes.

---

# Error States

Every API request should support

```
Loading

Success

Empty

Error
```

Error example

```
Something went wrong.

Retry
```

---

# First Login Experience

After a brand-new user signs in through Clerk:

Dashboard should contain

```
Welcome to Smart Meeting Action Tracker

You're starting with a clean workspace.

Create your first project to begin.
```

No fake information should appear anywhere.

---

# Global Search

When there are no searchable resources

```
No results found.
```

instead of returning placeholder content.

---

# Sidebar

If there are zero projects,

sidebar should still render correctly without showing fake project names.

---

# Database Rule

The frontend must never fabricate records.

If the backend returns

```
[]
```

the UI should display an empty state.

If the backend returns

```
null
```

show an appropriate empty state.

If the backend returns

```
404
```

show a resource-not-found page.

---

# Remove Development Helpers

Delete or disable:

* fake API handlers
* mock services
* local JSON files
* demo fixtures
* seeded frontend stores
* sample Redux/Zustand state
* placeholder API responses

unless they are used exclusively for automated testing.

---

# Acceptance Criteria

The implementation is complete only if:

* ✅ No hardcoded application data exists anywhere in the frontend.
* ✅ Every page retrieves its data from the backend API.
* ✅ Every list gracefully handles an empty response.
* ✅ Every screen has a polished empty state.
* ✅ Loading skeletons are shown while fetching data.
* ✅ Error states are implemented for failed API requests.
* ✅ The dashboard starts completely empty for a new Clerk user.
* ✅ No fake users, tasks, meetings, analytics, notifications, or files appear after login.
* ✅ The application feels like a fresh SaaS product ready for a user's first real workspace.

**Important:** Do **not** remove reusable UI components, layouts, styling, or page structure. Only remove dummy/mock data and replace it with proper loading, empty, and error states connected to the real backend API.
