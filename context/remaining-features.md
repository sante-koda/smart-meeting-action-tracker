# SMAT Remaining Feature Roadmap

read `context/AGENTS.md` before starting

This document lists the remaining features that should be implemented to complete the Smart Meeting Action Tracker (SMAT). The features are organized by priority, beginning with functionality that directly impacts usability and enterprise readiness, followed by enhancements that improve user experience, administration, and long-term maintainability.

---

# Priority 1 — Critical Features

These features should be implemented immediately after the core authentication, deployment, and validation units. They complete the collaboration workflow and significantly improve the day-to-day usability of the platform.

---

## Unit 34 — Notifications & Activity Center

### Purpose

Provide real-time awareness of important events occurring throughout the workspace.

### Features

### In-App Notifications

- Notification center
- Unread notification counter
- Mark notification as read
- Mark all as read
- Delete notifications
- Notification grouping

### Email Notifications

- Workspace invitations
- Meeting processing completed
- Meeting processing failed
- Task assigned
- Task reassigned
- Task approved
- Task rejected
- Verification requested
- Duplicate task detected
- Project role changed
- New member joined
- Member removed

### Notification Preferences

Allow each user to configure:

- Email notifications
- In-app notifications
- Browser notifications
- Notification frequency
- Daily digest emails
- Weekly summary emails

### Activity Feed

Workspace timeline showing:

- User logins
- Member invitations
- Meeting uploads
- AI processing
- Task creation
- Task updates
- Task verification
- File uploads
- Role changes
- Project modifications

### Mentions

Support

- @username
- @ProjectLeader

Mentioned users receive immediate notifications.

---

## Unit 35 — Global Search & Discovery

### Purpose

Allow users to quickly locate information across the entire workspace.

### Global Search

Search across:

- Projects
- Meetings
- Transcript segments
- Tasks
- Members
- Audit logs

### Filters

- Project
- Meeting
- Status
- Date range
- Assigned member
- Creator
- Speaker
- Tags

### Transcript Search

Support

- Speaker filtering
- Timestamp filtering
- Keyword highlighting
- Jump to timeline

### Task Search

Filter by

- Status
- Priority
- Due date
- Assignee
- Duplicate status
- Verification status

### Technical Features

- PostgreSQL Full Text Search
- Indexed search
- Fuzzy matching
- Search suggestions
- Recent searches

---

## Unit 36 — Analytics & Reporting

### Purpose

Provide leaders with actionable insights into project health and AI performance.

### Dashboard Metrics

- Total meetings
- Total tasks
- Completed tasks
- Pending tasks
- Overdue tasks
- Average meeting duration
- AI processing time
- Duplicate detection rate
- Verification turnaround time
- Member productivity
- Storage usage

### Charts

- Tasks completed over time
- Meeting frequency
- Processing latency
- Upload volume
- AI extraction trends
- Duplicate trends
- Task completion trends

### Reports

Generate reports for:

- Project progress
- Team productivity
- Meeting summaries
- AI performance
- Audit activity

### Export Formats

- CSV
- Excel
- JSON
- PDF

---

# Priority 2 — Important Enhancements

These features improve flexibility, user experience, and project administration.

---

## User Profile & Preferences

### User Profile

- Avatar
- Display name
- Bio
- Time zone
- Preferred language

### Preferences

- Theme (Light/Dark/System)
- Default project
- Default dashboard
- Notification preferences
- Accessibility preferences

---

## Project Settings

Project leaders can configure:

### General

- Project name
- Description
- Logo
- Visibility

### AI

- Default AI model
- Duplicate similarity threshold
- Processing timeout
- Context waiting period

### Tasks

- Default assignee
- Default due dates
- Default priority

### Meeting Settings

- Recording quality
- File upload limits
- Retention policy

---

## Soft Delete & Archive

Support

### Archive

- Projects
- Meetings
- Tasks
- Files

### Restore

Restore archived records.

### Permanent Delete

Only after administrator confirmation.

---

## Data Export

Allow exporting

### Tasks

- CSV
- Excel
- JSON

### Meetings

- Transcript
- Summary
- Timeline

### Reports

- PDF
- CSV

### Audit Logs

- JSON
- CSV

---

# Priority 3 — Nice-to-Have Features

These features are valuable but can be implemented after the platform reaches production readiness.

---

## Dashboard Customization

Users can

- Move widgets
- Hide widgets
- Resize widgets
- Save layouts
- Reset dashboard

---

## AI Feedback & Continuous Learning

Capture corrections made by project leaders.

Store

- Original AI output
- Edited task
- Final approved task
- Rejection reason

Purpose

Build a dataset for future model fine-tuning and prompt improvement.

---

## System Administration Dashboard

Administrative features for platform management.

### Monitoring

- Active users
- Active projects
- Worker health
- Queue status
- Storage usage
- Processing statistics

### Management

- Users
- Projects
- Roles
- Feature flags
- Maintenance mode

### Logs

- Authentication logs
- API logs
- Worker logs
- Error logs
- Audit logs

---

# Future Enterprise Features (Optional)

These are potential future enhancements for a commercial version of SMAT.

## Collaboration

- Real-time collaborative editing
- Live transcript streaming
- Presence indicators
- Comments on tasks
- Task discussions

## Integrations

- Google Calendar
- Microsoft Outlook
- Slack
- Microsoft Teams
- Discord
- GitHub
- GitLab
- Jira
- Trello

## AI Enhancements

- Automatic meeting summaries
- Action item prioritization
- Risk prediction
- Deadline prediction
- AI-generated follow-up emails
- AI meeting agenda generation

## Mobile Experience

- Progressive Web App (PWA)
- Offline support
- Push notifications
- Mobile recording improvements

---

# Recommended Implementation Order

| Priority | Feature | Recommended Unit |
|----------|---------|------------------|
| ⭐⭐⭐⭐⭐ | Notifications & Activity Center | Unit 34 |
| ⭐⭐⭐⭐⭐ | Global Search & Discovery | Unit 35 |
| ⭐⭐⭐⭐⭐ | Analytics & Reporting | Unit 36 |
| ⭐⭐⭐⭐ | User Profile & Preferences | Future |
| ⭐⭐⭐⭐ | Project Settings | Future |
| ⭐⭐⭐⭐ | Soft Delete & Archive | Future |
| ⭐⭐⭐⭐ | Data Export | Future |
| ⭐⭐⭐ | Dashboard Customization | Future |
| ⭐⭐⭐ | AI Feedback & Continuous Learning | Future |
| ⭐⭐⭐ | System Administration Dashboard | Future |
| ⭐⭐ | Third-Party Integrations | Optional |
| ⭐⭐ | Advanced AI Features | Optional |
| ⭐⭐ | Mobile Enhancements | Optional |

---

# Current Project Status

After completing Units **1–36**, the Smart Meeting Action Tracker will include:

- ✅ Enterprise Authentication (Clerk)
- ✅ Multi-Tenant Workspace Management
- ✅ Invitation System
- ✅ AI Meeting Processing Pipeline
- ✅ Task Extraction
- ✅ Transcript Lineage
- ✅ Semantic Duplicate Detection
- ✅ Verification Workflow
- ✅ Audit Logging
- ✅ Observability & Monitoring
- ✅ Production Deployment
- ✅ Disaster Recovery
- ✅ Production Validation
- ✅ Notifications
- ✅ Search
- ✅ Analytics

At this stage, SMAT will be considered **feature-complete** for its intended scope as an enterprise-grade AI-powered meeting and project management platform. Any remaining features become enhancements rather than core requirements.