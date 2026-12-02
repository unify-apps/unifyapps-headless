---
nebula: 3
mode: "sonic"
format: "spec"
title: "Team Task Management"
touches: [{"kind":"object","name":"Team Employees"},{"kind":"object","name":"Team Tasks"},{"kind":"automation","name":"TTM Task Creation AI"},{"kind":"automation","name":"TTM Overdue Task Checker"},{"kind":"automation","name":"TTM Task Completion"},{"kind":"app","name":"Team Task Manager"},{"kind":"page","name":"Dashboard"},{"kind":"page","name":"Task List"},{"kind":"page","name":"Create Task"},{"kind":"page","name":"Task Details"},{"kind":"page","name":"Employees"}]
askBeforeDeploy: true
releaseYes: [{"action":"deploy","kind":"automation","name":"TTM Task Creation AI"},{"action":"deploy","kind":"automation","name":"TTM Overdue Task Checker"},{"action":"deploy","kind":"automation","name":"TTM Task Completion"},{"action":"publish","kind":"app","name":"Team Task Manager"}]
acceptedAt: "2026-12-02T14:47:07.414Z"
acceptedBy: {"clientId":"8782c70a-9713-4129-82a7-543a27e3f8f3"}
planIds: ["e_6b102f6b466277122da1af06"]
latestPlanId: "e_6b102f6b466277122da1af06"
planId: "e_6b102f6b466277122da1af06"
---
# Team Task Management

## Requested outcome

A small team gets one place to run its work: five employees, ten real tasks, and screens that
show what is open, what is in progress, what is done and what is late. The dashboard counts come
from the task records themselves, and three automations keep the records honest — an AI pass that
summarises a new task and suggests a priority, a daily pass that flags late work and notifies the
person who owns it, and a completion pass that stamps the finish date so the dashboard follows.

## Scope

Excluded: e-mail or chat delivery of any kind, sign-in pages of our own, and any module the
request does not name. Included: two solutions objects with sample rows, three automations and
their deploys, and one private no-code app of five pages.

## Touches

- object · Team Employees · new
- object · Team Tasks · new
- automation · TTM Task Creation AI · new
- automation · TTM Overdue Task Checker · new
- automation · TTM Task Completion · new
- app · Team Task Manager · new
- page · Dashboard · new
- page · Task List · new
- page · Create Task · new
- page · Task Details · new
- page · Employees · new

## Current state (READ)

| entity | id | read | fact the plan depends on | READ / INFERRED |
|---|---|---|---|---|
| App Team Task Manager | `ttm-task-manager` | get_app_overview on that id | not found, so the id is free | READ |
| Object Team Employees | `OBJ_ttm_employee` | get_objects on that id | missing, and no object of that name | READ |
| Object Team Tasks | `OBJ_ttm_task` | get_objects on that id | missing, and no object of that name | READ |
| Automation TTM Task Creation AI | new | search_workflows by that name | no workflow of that name | READ |
| Automation TTM Overdue Task Checker | new | search_workflows by that name | no workflow of that name | READ |
| Automation TTM Task Completion | new | search_workflows by that name | no workflow of that name | READ |
| LLM call for summaries | `66dfd76eb70dad256986b784` | find_workflow_examples | the platform's own "Simple Call LLM" automation, for the summary and the priority suggestion | READ |

## Contract

- app look · Team Task Manager: a dispatch board of paper dockets, index-card headers and carbon-copy ledger rows · light because the team works at desks in daylight · use daily because the team opens it every working day · primary #2C4A63 / #3E6485 / #1E3448 · page #F5F6F7 · surface #FFFFFF / #EFF1F3 · text #1B2228 / #5C6770 · borders #D7DBDF / #E8EBED · status #2F6B4F / #8A5A12 / #9C342E · font Figtree (calm, exact, warm) · type 12 / 14 / 18 / 24 / 36 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between · groups open sections on the page colour, ruled by hairline borders · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the overdue band across the top of the dashboard · motion one row flash when a task is saved · brand none named · not white cards with a blue button on each because that fits any admin app · leads task status and overdue work; steps back employee records and admin
- state · Team Task Manager: the chosen task id in page input · written by Task List · read by Task Details

### object · Team Employees

The five people the work is assigned to.

- Holds: Employee Name, Email, Department, Designation, Status.
- Employee Name: string, required. Email: string, required. Department: string, required. Designation: string, required.
- Status codes: `active` "Active", `inactive` "Inactive". First value active.
- Unique: Email, checked before save.
- Seed: 5 rows, listed in the record task.

### object · Team Tasks

One row per piece of work, with the AI note and the overdue flag on it.

- Holds: Task Title, Description, Assigned Employee, Priority, Status, Due Date, AI Summary, AI Suggested Priority, Overdue, Overdue Notice, Created Date, Completion Date.
- Task Title: string, required. Description: string, optional.
- Assigned Employee: reference to one Team Employees record, optional.
- Priority codes: `high` "High", `medium` "Medium", `low` "Low". First value medium.
- Status codes: `pending` "Pending", `in_progress` "In Progress", `completed` "Completed". First value pending.
- Due Date: date. Created Date: date-time. Completion Date: date-time.
- AI Summary: string, optional. AI Suggested Priority codes: `high` "High", `medium` "Medium", `low` "Low", optional.
- Overdue: boolean, default false. Overdue Notice: string, optional.
- Seed: 10 rows, listed in the record task.

### automation · TTM Task Creation AI

Runs when a Team Tasks record is created: reads the title and the description, asks the platform
LLM for a short summary and a suggested priority, and writes both back on that record. It never
writes Priority: the priority a person chose stands.

- Runs when: a record of Team Tasks is created.
- Steps: read title and description, call the LLM once, update the record with the summary and the suggested priority.
- Returns: the record id and whether the update landed.

### automation · TTM Overdue Task Checker

Runs on a daily schedule over Team Tasks: a task is overdue when its Due Date is in the past and
its Status is not Completed. It sets Overdue and writes the Overdue Notice naming the assignee,
clears both again for a task that is no longer overdue, and sends nothing outside the tenant.

- Runs when: once a day on a schedule.
- Steps: read the open tasks, decide overdue for each, write Overdue and Overdue Notice, clear both where the task is completed or not yet due.

### automation · TTM Task Completion

Runs when a Team Tasks record changes: when the status becomes Completed it stamps Completion
Date and clears Overdue and Overdue Notice, so a completed task is never counted as overdue.

- Runs when: a record of Team Tasks is created or updated.
- Steps: compare status before and after, stamp Completion Date, clear the overdue flag and notice.

### app · Team Task Manager

The app the team works in: a dashboard, the task table, the create form, the task detail page and
the employee list, all reading the two objects.

- Menu after: Dashboard, Task List, Create Task, Employees.
- Access: PRIVATE, as the request asks.

- job · Dashboard: for the team lead at their desk each morning · answers how much work is open, where it is stuck, and what is late · main action open the overdue tasks · states loading, could not load, no tasks yet · signals the overdue count: anything above zero is urgent
- design · Dashboard:
  - lead · Counts strip: Total, Pending, In Progress, Completed and Overdue as five numbers with their labels, Overdue carrying the app's warning tone · serves answers 1, main action
  - support · Task status chart: one bar or segment per status, counted from the task records · serves answers 1
  - support · Priority breakdown: how many open tasks sit at High, Medium and Low · serves answers 1
  - later · Overdue tasks: the late tasks with their assignee and due date, waiting behind the Overdue number · serves main action

- job · Task List: for the team lead and the members, at their desk during the day · answers which tasks need me and which are overdue · main action create a task · states loading, nothing found, could not load · signals the due date: a past due date on a task that is not Completed reads as overdue
- design · Task List:
  - lead · Task table: one row per task with title, assignee, priority, status and due date, overdue rows carrying the warning tone, search by title above it and priority and status filters beside it · serves answers 1
  - support · Row actions: Edit and Delete on the row, Delete asking before it removes · serves main action
  - quiet · Nothing found: the filters found no task, with a way back to all tasks · serves states

- job · Create Task: for the team lead and the members, a few times a week · answers how do I get this work onto the board · main action save the task · states saving, saved, could not save · signals nothing until it is saved
- design · Create Task:
  - lead · Task form: Task Title, Description, Assigned Employee, Due Date and Priority, with Save · serves main action
  - support · After save: a short confirmation naming the saved task, then the Task List · serves states

- job · Task Details: for the team lead and the members, opened from a row · answers what exactly is this task, who owns it, and what does the AI make of it · main action change status, priority or assignee · states loading, not found, could not load · signals the overdue flag and the completion date
- design · Task Details:
  - lead · Task summary: the title, the description, the assignee, the priority, the status, the due date and the completion date · serves answers 1, main action
  - support · Change controls: Status, Priority and Assignee as editable controls saving to the task · serves main action
  - support · AI panel: the AI Summary in full, with the AI Suggested Priority shown beside the chosen Priority and never applied over it · serves answers 1
  - quiet · Not found: no task with that id, with a way back to the list · serves states

- job · Employees: for the team lead, now and then · answers who is on the team and what is on their plate · main action open that person's tasks · states loading, could not load, no employees yet · signals the status of the employee
- design · Employees:
  - lead · Employee list: one row per employee with name, department, designation, e-mail and status · serves answers 1
  - support · Assigned tasks: the tasks of the selected employee with priority, status and due date, waiting in a panel from the row · serves answers 1

- Reads: object Team Employees, object Team Tasks.
- Writes: object Team Tasks.

## Business rules

- Overdue: a task whose Due Date is in the past and whose Status is not Completed. A Completed task is never overdue.
- The dashboard counts every number live from the Team Tasks records; no number is typed into a page.
- The AI priority is a suggestion on the record. It never overwrites the Priority a person chose.
- The task form writes the record and the creation automation runs on that record event; the status and priority controls write the record and the completion automation runs on that event.
- Deleting a task removes that Team Tasks record and its dashboard count with it.
- Nobody outside the tenant is messaged: the overdue notice is a field on the task and the app shows it.

## Proof

| entity | read-back | expected line |
|---|---|---|
| object Team Employees | object get `OBJ_ttm_employee` | every field the Contract lists, both schema copies mirrored |
| object Team Tasks | object get `OBJ_ttm_task` | every field the Contract lists, including the reference to Team Employees |
| records | get_records on both objects | 5 employees and 10 tasks |
| automation | search_workflows by name | deployment DEPLOYED for each of the three |
| page | get_page_outlines and get_blocks | the regions by name, the bindings to the two objects |
| app | publish read-back | a published version of Team Task Manager |

## Ready when

- The Team Task Management app opens on the Dashboard and its five numbers match the task records.
- The Task List searches, filters, edits and deletes against the Team Tasks records.
- A task created in the form appears in the list, and the AI summary and suggested priority land on the record while the chosen priority stays.
- A completed task is never counted overdue, and a late open task is flagged with its notice.
- deploy TTM Task Creation AI
- deploy TTM Overdue Task Checker
- deploy TTM Task Completion
- publish Team Task Manager

## Not proven when done

The daily schedule of the overdue checker is proven by a run the automation builder triggers, not
by the calendar; a full day's schedule is unverified here.

## Assumptions

- Check this: the app id is `ttm-task-manager` and the app is PRIVATE, with Dashboard at `/home` as the default page.
- Check this: the objects are named Team Employees and Team Tasks, so they do not collide with the tenant's existing Employees and Tasks objects.
- The overdue checker runs once a day at 07:00 tenant time.
- Notification is in-app only, as agreed: a field on the task, shown on the row and the detail page.
- The AI summary uses the tenant's default model through the platform's Simple Call LLM automation.
