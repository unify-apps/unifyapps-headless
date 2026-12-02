---
nebula: 3
specId: "e_6b102f6b466277122da1af01"
mode: "sonic"
title: "Team Task Management"
owner: {"clientId":"8782c70a-9713-4129-82a7-543a27e3f8f3","userId":119000}
askBeforeDeploy: true
releaseYes: [{"action":"deploy","kind":"automation","name":"TTM Task Creation AI"},{"action":"deploy","kind":"automation","name":"TTM Overdue Task Checker"},{"action":"deploy","kind":"automation","name":"TTM Task Completion"},{"action":"publish","kind":"app","name":"Team Task Manager"}]
touches: [{"kind":"object","name":"Team Employees"},{"kind":"object","name":"Team Tasks"},{"kind":"automation","name":"TTM Task Creation AI"},{"kind":"automation","name":"TTM Overdue Task Checker"},{"kind":"automation","name":"TTM Task Completion"},{"kind":"app","name":"Team Task Manager","id":"ttm-task-manager"},{"kind":"page","name":"Dashboard","app":"Team Task Manager","appId":"ttm-task-manager"},{"kind":"page","name":"Task List","app":"Team Task Manager","appId":"ttm-task-manager"},{"kind":"page","name":"Create Task","app":"Team Task Manager","appId":"ttm-task-manager"},{"kind":"page","name":"Task Details","app":"Team Task Manager","appId":"ttm-task-manager"},{"kind":"page","name":"Employees","app":"Team Task Manager","appId":"ttm-task-manager"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "6783f5b2-65bc-4ce6-a088-4d7b7a8406de"
pageDesign: 2
createdAt: "2026-12-02T14:47:07.727Z"
runningAt: "2026-12-02T14:47:12.392Z"
runner: {"clientId":"8782c70a-9713-4129-82a7-543a27e3f8f3","claudeSessionId":"zz-lead-1"}
---
## Plan

Goal: Team Task Management

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | Team Employees |  | done | 1 |
| t2 | object | Team Tasks |  | done | 1 |
| t3 | record | Team Employees | t1 | pending | 0 |
| t4 | record | Team Tasks | t2, t3 | pending | 0 |
| t5 | automation | TTM Task Creation AI | t1, t2 | pending | 0 |
| t6 | automation | TTM Overdue Task Checker | t1, t2 | pending | 0 |
| t7 | automation | TTM Task Completion | t1, t2 | pending | 0 |
| t8 | deploy | TTM Task Creation AI | t5 | pending | 0 |
| t9 | deploy | TTM Overdue Task Checker | t6 | pending | 0 |
| t10 | deploy | TTM Task Completion | t7 | pending | 0 |
| t11 | app | Team Task Manager |  | running | 1 |
| t12 | page-layout | Dashboard | t11 | pending | 0 |
| t13 | page-layout | Task List | t11 | pending | 0 |
| t14 | page-layout | Create Task | t11 | pending | 0 |
| t15 | page-layout | Task Details | t11 | pending | 0 |
| t16 | page-layout | Employees | t11 | pending | 0 |
| t17 | page-bind | Dashboard | t12, t2 | pending | 0 |
| t18 | page-review | Dashboard | t17 | pending | 0 |
| t19 | page-bind | Task List | t13, t2, t1 | pending | 0 |
| t20 | page-review | Task List | t19 | pending | 0 |
| t21 | page-bind | Create Task | t14, t2, t1 | pending | 0 |
| t22 | page-review | Create Task | t21 | pending | 0 |
| t23 | page-bind | Task Details | t15, t2, t1 | pending | 0 |
| t24 | page-review | Task Details | t23 | pending | 0 |
| t25 | page-bind | Employees | t16, t1, t2 | pending | 0 |
| t26 | page-review | Employees | t25 | pending | 0 |
| t27 | publish | Team Task Manager | t18, t20, t22, t24, t26, t8, t9, t10 | pending | 0 |

### t1 · Create the Team Employees object

Body:
Read first: search objects for the exact name Team Employees and read OBJ_ttm_employee. If an object of that name or id already exists, stop and report it instead of creating a second one. The name is Team Employees on purpose: the tenant already holds unrelated objects called Employees, employees and Employee, which this build must not touch.
Done when: one object with id OBJ_ttm_employee named Team Employees exists, store MONGO, and its schema holds every field the list below names, in both schema copies the platform keeps (the apiName and the display name on each field): employee_name "Employee Name" string required; email "Email" string required; department "Department" string required; designation "Designation" string required; status "Status" string required with a single-select picklist whose options are active "Active" and inactive "Inactive", active first and the field default.
Also set: email is the unique key, checked before save; no other field is unique; no field is secure and no field is hashed, because every field is read, filtered and displayed; no index beyond the unique key on email, since the table holds tens of rows.
Apply the create once through the object batch tool, with the fields in one step and the picklist options in the same call. Do not create a second copy and do not change any other object.
Speed: nothing waits on the save; the object is read on every page load of the Employees page and by the task-assignment lookup, and it holds well under a hundred rows.
Read back and report: get_objects on OBJ_ttm_employee, and quote the field list with each field's type, its required flag and the two status codes. Report ids.entity with the object id, readBack, unverified and notes.

Proof: get_objects on OBJ_ttm_employee returns Team Employees with employee_name, email, department, designation and status, and the reply under ids.entity carries its id.
The status field carries the picklist codes active and inactive with those labels, and email carries the unique key.
Result IDs: {"entity":"OBJ_ttm_employee"}
Read back: Team Employees OBJ_ttm_employee: get_objects returned id OBJ_ttm_employee, name "Team Employees", store MONGO, required [employee_name, email, department, designation, status].
Read back: Team Employees fields: employee_name string title Employee Name required; email string title Email required uniqueKey true; department string title Department required; designation string title Designation required; status string single-select title Status required default active with oneOf [{const active, title Active},{const inactive, title Inactive}], picklists.status [active, inactive].
Read back: Team Employees: unmirroredFields [] (both schema halves carry every field); indexes [] (no custom index; unique key on email only).
Note: speed: Team Employees · 0 records now, tens of rows at most (a page load and a task-assignment lookup) · reads: Employees page load lists every row → none (a full scan of tens of rows) ; task-assignment lookup into one Team Employees record → unique key on email·left without an index: the Employees page list read (no filter field to index; tens of rows at 100× is still trivial).
Note: handover: Team Employees object id is OBJ_ttm_employee (store MONGO); t2's assigned_employee foreignKey targets ENTITY_ID:OBJ_ttm_employee.

### t2 · Create the Team Tasks object

Body:
Read first: search objects for the exact name Team Tasks and read OBJ_ttm_task. If an object of that name or id already exists, stop and report it instead of creating a second one. The name is Team Tasks on purpose: the tenant already holds unrelated objects called Task, Tasks and obj_fmq53, which this build must not touch.
Done when: one object with id OBJ_ttm_task named Team Tasks exists, store MONGO, and its schema holds every field the list below names, in both schema copies the platform keeps: title "Task Title" string required; description "Description" string optional; assigned_employee "Assigned Employee" optional and a reference to one Team Employees record, built as a single-select field whose foreignKey names ENTITY_ID: followed by the Team Employees object id; priority "Priority" string required, single-select, options high "High", medium "Medium" and low "Low", medium first and the field default; status "Status" string required, single-select, options pending "Pending", in_progress "In Progress" and completed "Completed", pending first and the field default; due_date "Due Date" date; ai_summary "AI Summary" string optional; ai_suggested_priority "AI Suggested Priority" string optional, single-select with the same three codes as priority; overdue "Overdue" boolean optional with default false; overdue_notice "Overdue Notice" string optional; created_date "Created Date" date-time; completion_date "Completion Date" date-time optional.
The reference waits on the Team Employees object: take its id from the task that created it, which this task waits on, and never guess it. No field is secure and no field is hashed, because every field is read, filtered and displayed; no index is added beyond what the platform makes, since the table holds tens of rows.
Apply the create once through the object batch tool, add the assigned_employee reference and the picklist options in the same plan of steps, and change no other object.
Speed: nothing waits on the save; the object is read on every page load of the app and by the daily overdue check, which fetches only the open tasks, and it holds tens or hundreds of rows.
Read back and report: get_objects on OBJ_ttm_task, and quote every field with its type, the two picklists with their codes, the assigned_employee reference target and the due_date type. Report ids.entity with the object id, readBack, unverified and notes.

Proof: get_objects on OBJ_ttm_task returns Team Tasks with title, description, assigned_employee, priority, status, due_date, ai_summary, ai_suggested_priority, overdue, overdue_notice, created_date and completion_date.
assigned_employee points at the Team Employees object id created by the task it waits on, and both picklists carry their codes with those labels.
Result IDs: {"entity":"OBJ_ttm_task"}
Read back: Team Tasks OBJ_ttm_task: get_objects returned id OBJ_ttm_task, name "Team Tasks", store MONGO, required [title, priority, status].
Read back: Team Tasks fields: title string title Task Title required nameField; description string title Description; assigned_employee string single-select title Assigned Employee foreignKey reference ENTITY_ID:OBJ_ttm_employee; priority string single-select title Priority required default medium with oneOf [high High, medium Medium, low Low]; status string single-select title Status required default pending with oneOf [pending Pending, in_progress In Progress, completed Completed]; due_date integer format date dateFormat epoch title Due Date; ai_summary string title AI Summary; ai_suggested_priority string single-select title AI Suggested Priority with oneOf [high, medium, low]; overdue boolean title Overdue default false; overdue_notice string title Overdue Notice; created_date integer format date-time dateFormat epoch title Created Date; completion_date integer format date-time dateFormat epoch title Completion Date.
Read back: Team Tasks: picklists priority [high, medium, low], status [pending, in_progress, completed], ai_suggested_priority [high, medium, low]; unmirroredFields [] (both schema halves carry every field); indexes [].
Note: speed: Team Tasks · 0 records now, tens or hundreds of rows · reads: app page load lists every row → none (full scan of a small table) ; daily overdue check fetches only open tasks by status + due_date range → none (a status or due_date index was not requested); the table stays small (tens to hundreds of rows), so no custom index was added, as the task states. · left without an index: the daily overdue check's status IN (pending, in_progress) + due_date LT today read, and the app list read — both small at this size and neither index was named by the task.

### t3 · Seed the five employees

Body:
Read first: get_records on the Team Employees object with limit 25. Write a row only for each name below that is not already there; never write a duplicate of a row that exists.
Done when: five rows exist on Team Employees, one per row below, with these exact values and status active on every one: employee_name "John Smith", email john.smith@example.com, department "Engineering", designation "Developer"; employee_name "Sarah Wilson", email sarah.wilson@example.com, department "Design", designation "UI Designer"; employee_name "David Brown", email david.brown@example.com, department "Marketing", designation "Marketing Executive"; employee_name "Emily Davis", email emily.davis@example.com, department "HR", designation "HR Manager"; employee_name "Michael Johnson", email michael.johnson@example.com, department "Engineering", designation "Team Lead".
Apply the five creates in as few calls as the tool allows, creating only those rows and never editing or deleting another row of this object.
Speed: nothing waits on the write; the rows are read on every Employees page load and by the task-assignment lookup. Five rows.
Read back and report: get_records on Team Employees, and quote the total and the five names with their departments and designations. Report ids.entity with the object id, readBack, unverified and notes.

Proof: get_records on Team Employees answers total 5 and lists John Smith, Sarah Wilson, David Brown, Emily Davis and Michael Johnson with their departments and designations.

### t4 · Seed the ten tasks

Body:
Read first: get_records on Team Employees for the five people and get_records on Team Tasks with limit 25. Take each assigned_employee value from the real employee record id you read; never invent an id, and write a row only for each title below that is not already there.
Done when: ten rows exist on Team Tasks with the status and priority codes named here, every row carrying its assigned employee by record id, a due_date as epoch milliseconds, and created_date set: "Fix login page layout bug", John Smith, priority high, status completed, due_date 1795132800000, completion_date 1795046400000; "Prepare Q4 campaign brief", Sarah Wilson, priority high, status in_progress, due_date 1795824000000; "Write November newsletter", David Brown, priority medium, status pending, due_date 1796428800000; "Update employee handbook", Emily Davis, priority medium, status in_progress, due_date 1795910400000; "Review API integration plan", Michael Johnson, priority high, status pending, due_date 1796688000000; "Design onboarding screens", Sarah Wilson, priority medium, status pending, due_date 1796860800000; "Migrate legacy reports", John Smith, priority low, status pending, due_date 1797292800000; "Set up social media calendar", David Brown, priority low, status completed, due_date 1795564800000, completion_date 1795478400000; "Run December hiring interviews", Emily Davis, priority high, status in_progress, due_date 1795996800000; "Document release process", Michael Johnson, priority low, status pending, due_date 1797724800000.
Give every row a one-sentence description of its own, and leave ai_summary, ai_suggested_priority, overdue, overdue_notice and, except for the two completed rows, completion_date empty: the creation automation writes the first two, and the overdue check writes the flag and the notice.
Three of these rows are deliberately late against 2 December 2026: due_date 1795824000000, 1795910400000 and 1795996800000, each with a status other than completed. Do not mark them overdue yourself and do not change their status.
Apply the ten creates in as few calls as the tool allows, creating only these rows and never editing or deleting another row of this object.
Speed: nothing waits on the write; the rows are read by the app pages and by the daily overdue check. Ten rows.
Read back and report: get_records on Team Tasks, and quote the total and each title with its employee name, priority code and status code. Report ids.entity with the object id, readBack, unverified and notes.

Proof: get_records on Team Tasks answers total 10 and lists the ten titles with their assigned employee, their priority code and their status code.
Exactly three rows are late against 2 December 2026 and none of them carries the status completed; the two completed rows carry a completion_date.

### t5 · Build the task creation AI automation

Body:
Read first: search workflows for the exact name TTM Task Creation AI. If a workflow of that name already exists, open it and change that one instead of making a second. Read the Team Tasks object so every field name you write is real.
Done when: one automation named TTM Task Creation AI exists, triggered by the creation of a Team Tasks record, and it does this in order: read title and description from the created record; call the platform's own Simple Call LLM automation, whose id is 66dfd76eb70dad256986b784, once, synchronously, with a system prompt that asks for a short two-sentence summary of the task in plain text and nothing else, and with the task title and description as the user content, response_format text and temperature 0.3; then update that same Team Tasks record, setting ai_summary to the returned llmResponse and ai_suggested_priority to high, medium or low, mapped from a second LLM answer, or from the same answer's own priority word, taking only a value the picklist allows.
The automation never writes the priority field. The priority a person chose stays as it is; the suggestion lives in ai_suggested_priority alone. If the LLM call fails, the automation updates nothing, leaves ai_summary empty and still ends without an error, so a failed summary never blocks the task record.
Name every step and every field by the exact field names the Team Tasks object carries. Keep the run small: one LLM call, one record update, no loop over other records.
Compile and save the automation so it holds no findings. Do not deploy it in this task: its deploy is a task of its own.
Report ids.entity with the workflow id, readBack, unverified and notes, including the exact inputs of the Simple Call LLM call you made.

Proof: search_workflows for TTM Task Creation AI finds it, and describe_callable_workflow or its saved definition shows the creation trigger on Team Tasks and the single update of ai_summary and ai_suggested_priority.
Its saved definition never writes the priority field.

### t6 · Build the overdue task checker automation

Body:
Read first: search workflows for the exact name TTM Overdue Task Checker. If a workflow of that name already exists, open it and change that one instead of making a second. Read the Team Tasks object so every field name you write is real.
Done when: one automation named TTM Overdue Task Checker exists with a daily schedule trigger that runs once a day at 07:00 in the tenant's time, and each run: fetches the Team Tasks records whose status is not completed; for each, compares due_date with the time of the run; for a record whose due_date is in the past, sets overdue true and sets overdue_notice to a sentence naming the task title, the assigned employee and the due date, saying the task is overdue; for a record whose due_date is today or later, clears overdue to false and empties overdue_notice; and it never sends mail, chat or any external message, and never touches a record whose status is completed.
State the rule it enforces in words inside the automation: a task is overdue only when its due date is in the past and its status is not completed, so a completed task is never flagged. It writes only the two fields overdue and overdue_notice on Team Tasks and no other object.
Keep the run small: it fetches the open tasks only, and it processes them one row at a time without fetching the whole table again per row.
Compile and save the automation so it holds no findings. Do not deploy it in this task: its deploy is a task of its own.
Report ids.entity with the workflow id, readBack, unverified and notes, including the exact schedule you set.

Proof: search_workflows for TTM Overdue Task Checker finds it, and its saved definition shows the daily schedule, the fetch of the not-completed Team Tasks records, and the writes of overdue and overdue_notice only.
Its saved definition names no external messaging operation, and the business rule that a completed task is never overdue appears in its own words or its own condition.

### t7 · Build the task completion automation

Body:
Read first: search workflows for the exact name TTM Task Completion. If a workflow of that name already exists, open it and change that one instead of making a second. Read the Team Tasks object so every field name you write is real.
Done when: one automation named TTM Task Completion exists, triggered when a Team Tasks record is created or updated, and each run: compares the status the record had before the change with the status after it; when the status has just become completed, sets completion_date to the time of the run and clears overdue to false and overdue_notice to empty; when the status has left completed, empties completion_date; and when the status did not change and is not completed, writes nothing at all, so the automation does not loop on its own update.
Because the dashboard counts are read live from these records, this automation is what makes the Completed number and the Overdue number agree with the business rule. It writes only completion_date, overdue and overdue_notice on Team Tasks and no other object.
Guarantee the loop cannot happen: the update the automation makes must not itself satisfy the trigger condition it needs, and the record it updates is the same record that fired it, matched by its record id.
Compile and save the automation so it holds no findings. Do not deploy it in this task: its deploy is a task of its own.
Report ids.entity with the workflow id, readBack, unverified and notes, including the condition you used to detect that the status became completed.

Proof: search_workflows for TTM Task Completion finds it, and its saved definition shows the record trigger on Team Tasks, the before-and-after status comparison, and the writes of completion_date, overdue and overdue_notice only.

### t8 · Deploy the task creation AI automation

Body:
Read first: search workflows for TTM Task Creation AI and read its current version and deployment state. It must exist and hold no compile findings before this task runs.
Done when: the automation TTM Task Creation AI is deployed, its deployment status reads DEPLOYED and its deployed version is the saved version compiled by its own task, so a record created on Team Tasks reaches the deployed copy and not a draft.
Deploy only this automation. Change no logic in it, and do not touch the other two automations.
Speed: the deployed copy runs once per new Team Tasks record, with one LLM call each time, so a burst of creates means a burst of model calls; that is the request's own design.
Read back and report: search_workflows for its name, quoting the deployment status and the deployed version. Report ids.entity with the workflow id, readBack, unverified and notes.

Proof: search_workflows for TTM Task Creation AI answers deployment DEPLOYED, with the deployed version equal to the version its automation task saved.

### t9 · Deploy the overdue task checker automation

Body:
Read first: search workflows for TTM Overdue Task Checker and read its current version and deployment state. It must exist and hold no compile findings before this task runs.
Done when: the automation TTM Overdue Task Checker is deployed, its deployment status reads DEPLOYED and its deployed version is the version its own task saved, so the daily schedule runs the copy that holds the overdue rule.
Deploy only this automation, change no logic, and take care that the deploy does not enable a second copy of the schedule.
Speed: the deployed copy runs once a day and fetches only the not-completed tasks, so its data stays small.
Read back and report: search_workflows for its name, quoting the deployment status and the deployed version. Report ids.entity with the workflow id, readBack, unverified and notes.

Proof: search_workflows for TTM Overdue Task Checker answers deployment DEPLOYED, with the deployed version equal to the version its automation task saved.

### t10 · Deploy the task completion automation

Body:
Read first: search workflows for TTM Task Completion and read its current version and deployment state. It must exist and hold no compile findings before this task runs.
Done when: the automation TTM Task Completion is deployed, its deployment status reads DEPLOYED and its deployed version is the version its own task saved, so a status change made in the app reaches the deployed copy.
Deploy only this automation, change no logic in it, and do not touch the other two automations.
Speed: the deployed copy runs once per created or updated Team Tasks record, with no model call and one record update, so it stays cheap.
Read back and report: search_workflows for its name, quoting the deployment status and the deployed version. Report ids.entity with the workflow id, readBack, unverified and notes.

Proof: search_workflows for TTM Task Completion answers deployment DEPLOYED, with the deployed version equal to the version its automation task saved.

### t11 · Create the Team Task Manager app and store its look

Body:
Read first: get_app_overview for the id ttm-task-manager. It answers not found, which is what makes the id free. If an app with another id already carries this name, stop and report it instead of creating a second.
Done when: one WEB app with the id ttm-task-manager, named Team Task Manager, exists, PRIVATE, with en-US as its only locale, and its default page address is /home, and its look is stored from the App look line this task carries, values and all, on the theme path when the application builder serves the app theme tools and in the app header otherwise.
Store the look exactly as the message's App look line gives it, by writing that line to look.txt in the work folder and building the arguments from that file, never by putting the line on a command line. Read the stored look back: the theme when the theme path was taken, otherwise the header, which must start with the headless look marker.
Do not create a page in this task beyond the default /home address the platform makes, and do not write navigation yet: the pages are made by their own tasks and the menu entry for each goes in that page's layout.
Read back and report: get_app_overview for ttm-task-manager, quoting the id, the name, PRIVATE and the default page, then the stored look read-back. Report ids.entity with the app id, readBack, unverified and notes, and put the App look line and the path you took in notes.

Proof: get_app_overview for ttm-task-manager returns the app Team Task Manager, WEB, PRIVATE, with /home as its default page.
The stored look reads back from the app theme or from the header's headless look block, holding the App look line's colours, font, sizes, weights, radii and gaps.

### t12 · Build the Dashboard page layout

Body:
Read first: entity context page Dashboard for the app ttm-task-manager, and get_page_outlines on the new app. The app has no Dashboard page yet, so this task makes it, at the address /home, as the app's default page.
Done when: a page named Dashboard exists in ttm-task-manager at /home and its layout holds these regions in this order, built from the builder's own blocks: a counts strip carrying five numbers with their labels, Total Tasks, Pending Tasks, In Progress Tasks, Completed Tasks and Overdue Tasks, the Overdue number carrying the app's warning tone and reading as the page's one loud element; a task status chart region showing one segment or bar per status Pending, In Progress and Completed; a priority breakdown region showing how many tasks sit at High, Medium and Low; and an overdue tasks region that waits one click away from the Overdue number and lists the late tasks with their assignee and due date.
The page follows the app look: colours, font, sizes, weights, radii and gaps come from the stored look, and the layout adds no colour of its own. Use the look's body size for table and region text and reserve the largest size for the Overdue number.
Give the page its states: a loading state for the regions, a could-not-load state with a Retry, and a no-tasks-yet state where a region would hold rows. Add one menu entry for Dashboard in this page's own layout.
This task builds the page and its regions only. It binds no data source and writes no action: the Dashboard's data is bound by its own task. Read back the page outline and report the regions by name. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines for ttm-task-manager shows a page named Dashboard at /home with the counts strip, the status chart, the priority breakdown and the overdue tasks regions.
get_blocks on that page shows the five count labels and the Overdue number as its loud element, with the page's colours coming from the stored look.

### t13 · Build the Task List page layout

Body:
Read first: entity context page Task List for the app ttm-task-manager. The app has no Task List page yet, so this task makes it.
Done when: a page named Task List exists in ttm-task-manager at the address /tasks and its layout holds these regions in this order: a search field that reads Task Title; a priority filter and a status filter beside it; a task table whose row shows the Task Title, the assigned employee's name, the Priority, the Status and the Due Date, with the overdue rows carrying the app's warning tone; Edit and Delete actions on each row; and a nothing-found region that appears when the filters match no task, with a way back to every task.
The page follows the app look, takes its colours, font, sizes, weights, radii and gaps from the stored look, and adds no colour of its own. Use the look's compact density for the table, and give the page a loading state and a could-not-load state with a Retry.
Add one menu entry for Task List in this page's own layout. The Delete action must ask before it removes anything, and the page must never delete on a single click.
This task builds the page and its regions only. It binds no data source and writes no action of its own: the table's records, the search, the filters, the edit and the delete are bound by its own task. Read back the page outline and report the regions by name. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines for ttm-task-manager shows a page named Task List at /tasks with the search field, the two filters, the task table and the nothing-found region.
get_blocks on that page shows the table's columns for the Task Title, the assignee, the Priority, the Status and the Due Date, and the Edit and Delete actions on the row.

### t14 · Build the Create Task page layout

Body:
Read first: entity context page Create Task for the app ttm-task-manager. The app has no Create Task page yet, so this task makes it.
Done when: a page named Create Task exists in ttm-task-manager at the address /tasks/new and its layout holds a form region with these fields in this order, each with its label: Task Title, required; Description; Assigned Employee, a choice of the team's people; Due Date, a date picker; Priority, a choice of High, Medium and Low; and a Save action, with a short confirmation region that names the saved task after a save.
The page follows the app look, takes its colours, font, sizes, weights, radii and gaps from the stored look, and adds no colour of its own. Use the look's comfortable density for the form, show an inline error under a field that fails its own rule, and disable Save while the save is running.
Add one menu entry for Create Task in this page's own layout. The form must not pretend to save: this task builds the fields and the regions, and the save itself is bound by the page's own bind task.
Keep this page to the one form and its confirmation. Do not add the task table here and do not add a second form. Read back the page outline and report the regions and the field labels by name. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines for ttm-task-manager shows a page named Create Task at /tasks/new with its form region and its after-save confirmation region.
get_blocks on that page lists the field labels Task Title, Description, Assigned Employee, Due Date and Priority, and the Save action.

### t15 · Build the Task Details page layout

Body:
Read first: entity context page Task Details for the app ttm-task-manager. The app has no Task Details page yet, so this task makes it.
Done when: a page named Task Details exists in ttm-task-manager at the address /tasks/:taskId/detail and its layout holds these regions in this order: a task summary region showing the Task Title, the Description, the assigned employee's name, the Priority, the Status, the Due Date and the Completion Date, with the overdue flag shown when it is set; a change controls region with Status, Priority and Assignee each editable and each saving to the task; an AI panel showing the AI Summary in full with the AI Suggested Priority standing beside the chosen Priority; and a not-found region for an id that matches no task, with a way back to the list.
The AI Suggested Priority is shown only as a suggestion: the panel must make clear that it does not change the Priority, and no control on the page writes the Priority from the suggestion on its own.
The page follows the app look, takes its colours, font, sizes, weights, radii and gaps from the stored look, and adds no colour of its own. Give the page a loading state and a could-not-load state with a Retry.
Add one menu entry for Task Details in this page's own layout. This task builds the page and its regions only: the task it shows, and the saving of Status, Priority and Assignee, are bound by its own bind task. Read back the page outline and report the regions by name. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines for ttm-task-manager shows a page named Task Details at /tasks/:taskId/detail with the summary, change controls, AI panel and not-found regions.
get_blocks on that page shows the Status, Priority and Assignee controls, the AI Summary area and the AI Suggested Priority beside the chosen Priority.

### t16 · Build the Employees page layout

Body:
Read first: entity context page Employees for the app ttm-task-manager. The app has no Employees page yet, so this task makes it.
Done when: a page named Employees exists in ttm-task-manager at the address /employees and its layout holds these regions in this order: an employee list whose row shows the employee's name, department, designation, e-mail and status, and an assigned tasks region that opens from a row and lists that person's tasks with their Priority, Status and Due Date.
The page follows the app look, takes its colours, font, sizes, weights, radii and gaps from the stored look, and adds no colour of its own. Use the look's compact density for the list, and give the page a loading state, a could-not-load state with a Retry, and a no-employees-yet state.
Add one menu entry for Employees in this page's own layout, and add nothing to this page about creating or editing employees: the request asks to display them and their tasks.
This task builds the page and its regions only. It binds no data source of its own: the employee rows and the assigned tasks are bound by its own bind task. Read back the page outline and report the regions by name. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines for ttm-task-manager shows a page named Employees at /employees with the employee list region and the assigned tasks region that opens from a row.
get_blocks on that page shows the row fields for name, department, designation, e-mail and status.

### t17 · Bind the Dashboard to the task records

Body:
Read first: cache page for the app ttm-task-manager and the Dashboard page id, then the page's outline and its blocks. Bind against the page as its layout built it; change no region name and add no region.
Done when: every number and every segment on the Dashboard is computed from the Team Tasks records on the tenant and not typed into the page. Total tasks is the count of all Team Tasks records; Pending, In Progress and Completed are the counts by those three status codes; Overdue is the count of records whose overdue field is true; the status chart holds one segment per status code; the priority breakdown holds one count per priority code; and the overdue tasks region lists the records whose overdue field is true, each row showing the task title, the assigned employee's name and the due date.
The counts are read live when the page loads, so a change made in the app or by an automation shows on the next load. The overdue number must never count a record whose status is completed, which the overdue field already guarantees because the checker clears it: state that in the block's own text if a filter is used.
Keep the page's loading, empty and error states wired: on a failed read the region shows the could-not-load text with its Retry, and a count of zero shows as zero rather than as blank.
Take the field names from the Team Tasks object as read, and the page's colours from the stored app look. Read back the page outline and the bound blocks and report the data source names and the bindings you made. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines and get_blocks on the Dashboard show live bindings to the Team Tasks object for the five counts, the status chart, the priority breakdown and the overdue list, and no literal value where a count belongs.

### t18 · Review the Dashboard page

Body:
Judge the Dashboard as the team lead who opens it each morning, from the two pictures you take of it and the page's own outline. Do not change the page: only report.
Judge it against its job: it answers how much work is open, where it is stuck and what is late. Its first answer must lead, which is the counts strip, and the Overdue number must be the loudest thing on the page.
Check that the five counts read as labelled numbers rather than as a table of rows, that the status chart and the priority breakdown can be told apart at a glance, that the overdue region is reachable from the Overdue number, and that no region is coloured outside the app's stored look.
Check the states: nothing here may show an empty white area while a count loads, and a count of zero must read as zero. Judge the spacing and the text sizes against a compact daily tool, not against a marketing page.
Report the two pictures' paths, one finding line per problem with its region name, and a verdict. Say plainly when a finding cannot be cured by a config change.

Proof: Two page pictures taken and a verdict reported, with one finding line per problem and its region name, and the counts strip confirmed as the leading region.

### t19 · Bind the Task List to the task records

Body:
Read first: cache page for the app ttm-task-manager and the Task List page id, then the page's outline and its blocks. Bind against the page as its layout built it; change no region name and add no region.
Done when: the table is bound to the Team Tasks records, one row per record, showing the task title, the assigned employee's name, the priority, the status and the due date; the search field filters the rows by task title as the person types; the priority filter narrows the rows to one priority code, the status filter to one status code, and the two together narrow to both; each row's Edit opens that record's editor and each row's Delete removes that record after asking.
Deleting must be a real delete of that Team Tasks record and must ask first, never a single-click removal. Editing must write to the same record and leave the other rows untouched. Take every field name from the objects as read, and the page's colours from the stored app look.
Keep the loading, nothing-found and error states wired, so the nothing-found region appears exactly when the filters match no record. The search and the filters run over the records the page reads; keep them to one read of the table per change rather than one read per row.
Read back the page outline and the bound blocks and report the data source names, the filter bindings and the two row actions. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines and get_blocks on the Task List show the table bound to Team Tasks with the title, assignee, priority, status and due date columns, the search bound to the task title, the two filters and the Edit and Delete row actions.

### t20 · Review the Task List page

Body:
Judge the Task List as the team lead working through the day's rows, from the two pictures you take of it and the page's own outline. Do not change the page: only report.
Judge it against its job: it answers which tasks need me and which are overdue. The search must lead the page, the two filters must sit with it, and the table must show the overdue rows distinctly rather than making the person hunt.
Check that the search is findable without scrolling, that the filters read as filters and not as buttons, that the Edit and Delete actions sit on their own row and not in a band away from it, and that no colour comes from outside the app's stored look.
Check the states: the table must show a loading state, and the nothing-found region must read as deliberate rather than as a broken page. Judge the density as a compact operations table, and check that a long title does not push the row's other columns out of sight.
Report the two pictures' paths, one finding line per problem with its region name, and a verdict. Say plainly when a finding cannot be cured by a config change.

Proof: Two page pictures taken and a verdict reported, with one finding line per problem and its region name, and the search confirmed as the leading control.

### t21 · Bind the Create Task form to the task records

Body:
Read first: cache page for the app ttm-task-manager and the Create Task page id, then the page's outline and its blocks. Bind against the page as its layout built it; change no region name and add no field.
Done when: the Assigned Employee choice lists the Team Employees records by their employee name and stores the chosen one on the task's assigned employee reference; Save creates one Team Tasks record holding the entered Task Title and Description, the chosen employee, the chosen Due Date and the chosen Priority; and the task's Status is written as the pending code, so a task made here arrives as Pending.
After a save the confirmation region names the saved task, the entered values are cleared, and the person is offered the way on to the Task List. The save must never write a priority other than the one the person chose, and must never write the AI fields.
Keep the form's states wired: an inline error under a field that fails its rule, Save disabled while the save runs, and on a failed save a banner that keeps the entered values with one Retry. Take every field name and both picklist codes from the objects as read, and the page's colours from the stored app look.
Read back the page outline and the bound blocks and report the data source names, the create action and the field bindings. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines and get_blocks on the Create Task page show the form bound to the Team Tasks object with the title, description, assigned employee, due date and priority fields and the Save action, and the assigned employee choice bound to Team Employees.

### t22 · Review the Create Task page

Body:
Judge the Create Task page as a team member adding a piece of work, from the two pictures you take of it and the page's own outline. Do not change the page: only report.
Judge it against its job: it answers how do I get this work onto the board. The form must lead the page, its fields must read top to bottom in the order the work is described, and the only action on the page must be the save.
Check that each field carries a visible label, that the required field is marked as required, that the assigned employee and priority controls read as choices rather than as free text, that the date field reads as a date, and that no colour comes from outside the app's stored look.
Check the states: an inline error must sit under its own field, Save must read as unavailable while it saves, and a failed save must be visible without losing what was typed. Judge the density as a form a person works through slowly, not as a data table.
Report the two pictures' paths, one finding line per problem with its region name, and a verdict. Say plainly when a finding cannot be cured by a config change.

Proof: Two page pictures taken and a verdict reported, with one finding line per problem and its region name, and the form confirmed as the page's leading region.

### t23 · Bind the Task Details page to its task record

Body:
Read first: cache page for the app ttm-task-manager and the Task Details page id, then the page's outline and its blocks. Bind against the page as its layout built it; change no region name and add no control.
Done when: the page reads the one Team Tasks record named by its task id in the address and shows its task title, description, assigned employee's name, priority, status, due date, completion date and its overdue flag when it is set; the Status, Priority and Assignee controls each write that same record when the person changes them; and the AI panel shows that record's AI Summary in full with its AI Suggested Priority beside the chosen Priority.
The AI Suggested Priority is shown, never applied: no control on this page writes the priority from the suggestion by itself, and the panel's own text must make that clear. A change to the Status writes the status field only, and a change to the Priority writes the priority field only.
Keep the loading, not-found and error states wired, so a task id that matches no record shows the not-found region with its way back to the list. Take every field name and all picklist codes from the objects as read, and the page's colours from the stored app look.
Read back the page outline and the bound blocks and report the data source names, the three change controls and the AI panel bindings. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines and get_blocks on the Task Details page show the record read by the task id in the address, the Status, Priority and Assignee controls each bound to a write on that record, and the AI Summary and AI Suggested Priority read from the same record.

### t24 · Review the Task Details page

Body:
Judge the Task Details page as a team lead working one task, from the two pictures you take of it and the page's own outline. Do not change the page: only report.
Judge it against its job: it answers what exactly is this task, who owns it and what the AI makes of it. The task's own facts must lead, its change controls must sit with them, and the AI panel must read as a note beside the work rather than as another set of controls.
Check that the AI Suggested Priority is visibly a suggestion and cannot be mistaken for the task's real priority, that the status, priority and assignee controls read as editable, that the overdue flag and the completion date appear where a person would look for them, and that no colour comes from outside the app's stored look.
Check the states: while the record loads the page must not show blank fields as if they were empty values, and a task id that matches nothing must show the not-found region. Judge the layout as a page a person stays on, not as a list row.
Report the two pictures' paths, one finding line per problem with its region name, and a verdict. Say plainly when a finding cannot be cured by a config change.

Proof: Two page pictures taken and a verdict reported, with one finding line per problem and its region name, and the AI Suggested Priority confirmed as clearly a suggestion.

### t25 · Bind the Employees page to both objects

Body:
Read first: cache page for the app ttm-task-manager and the Employees page id, then the page's outline and its blocks. Bind against the page as its layout built it; change no region name and add no region.
Done when: the employee list is bound to the Team Employees records, one row per record, showing the employee name, department, designation, e-mail and status; and the assigned tasks region reads the Team Tasks records whose assigned employee is the selected employee and lists each with its priority, status and due date.
The assigned tasks must come from the tasks that actually name that employee, so an employee with no task shows the region empty rather than showing another person's work. The page reads and displays only: it creates and edits nothing on either object.
Keep the loading, could-not-load and no-employees-yet states wired, and keep the assigned tasks region behind its row so it opens one click from the list. Take every field name from both objects as read, and the page's colours from the stored app look.
Read back the page outline and the bound blocks and report the data source names and the bindings between the two objects. Report ids.entity with the page id, readBack, unverified and notes.

Proof: get_page_outlines and get_blocks on the Employees page show the list bound to Team Employees with its five display fields and the assigned tasks region bound to the Team Tasks records filtered by the selected employee.

### t26 · Review the Employees page

Body:
Judge the Employees page as the team lead checking who is on the team and what is on their plate, from the two pictures you take of it and the page's own outline. Do not change the page: only report.
Judge it against its job: it answers who is on the team and what is on their plate. The list must lead, and that person's tasks must be one click from their row rather than crowding the list itself.
Check that each row shows the name, department, designation, e-mail and status, that the status reads as a state rather than as decoration, that the assigned tasks region names the employee it belongs to, and that no colour comes from outside the app's stored look.
Check the states: the list must show a loading state and a no-employees-yet state, and an employee with no task must show an empty region and not another person's rows. Judge the density as a compact list a person scans.
Report the two pictures' paths, one finding line per problem with its region name, and a verdict. Say plainly when a finding cannot be cured by a config change.

Proof: Two page pictures taken and a verdict reported, with one finding line per problem and its region name, and the employee list confirmed as the leading region.

### t27 · Publish the Team Task Manager app

Body:
Read first: get_app_overview for ttm-task-manager, get_page_paths for the app, and read every page's outline. Every page must exist at the address its task gave it, hold its regions, and be bound, before this task runs.
Done when: the app Team Task Manager is published as one new version, and the published app opens on its Dashboard with the menu entries Dashboard, Task List, Create Task and Employees present, the pages reachable at /home, /tasks, /tasks/new, /tasks/:taskId/detail and /employees, and the app still PRIVATE.
Before publishing, confirm that both objects hold the seeded records, that the three automations are deployed, and that each page's data source points at the objects and not at a sample. A page left unbound must not be published as if it worked: stop and report it instead.
Publish only this app, and change no page's content in this task. Publish after the automations are deployed, so a task created from the published app reaches the deployed creation and completion automations.
Read back and report: the publish result and the app's version list, quoting the new published version and the app's pages with their addresses. Report ids.entity with the app id, readBack, unverified and notes.

Proof: The publish read-back and the version list show a new published version of Team Task Manager carrying all five pages at their addresses and the four menu entries, and the app still PRIVATE.

