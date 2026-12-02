import { automation, callable, op, ENV, RUN, TRIGGER, USER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Update Knowledge Issue",
    description: "Knowledge Manager only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first (RBAC_NOT_ADMIN otherwise). Changes one Assurant RBAC | Knowledge Issue by id: action 'assign' sets assignedToEmail/assignedToName (the email must be an ACTIVE Case Team member or in RBAC_ADMIN_EMAILS; name defaults to the team's name for it, else the email's local part capitalised; an empty email clears both), 'set_status' sets status OPEN or IN_PROGRESS (and clears resolvedAt/resolvedBy), 'resolve' sets DONE with resolvedAt now and resolvedBy the caller's email, 'reopen' sets OPEN and clears resolvedAt/resolvedBy. The write is version-checked against the row it read. Returns the updated issue. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_INVALID_ACTION, RBAC_INVALID_STATUS, RBAC_INVALID_ASSIGNEE, RBAC_ISSUE_NOT_FOUND, RBAC_ISSUE_CHANGED or RBAC_ISSUE_WRITE_FAILED.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: true,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: callable({
      result: {
        type: "object",
        properties: {
          issue: {
            type: "object",
            properties: {
              id: {
                type: "string",
              },
              title: {
                type: "string",
              },
              issueType: {
                type: "string",
              },
              detail: {
                type: "string",
              },
              articleRefs: {
                type: "string",
              },
              documentId: {
                type: "string",
              },
              category: {
                type: "string",
              },
              country: {
                type: "string",
              },
              ownerTeam: {
                type: "string",
              },
              raisedByType: {
                type: "string",
              },
              raisedByName: {
                type: "string",
              },
              raisedByEmail: {
                type: "string",
              },
              question: {
                type: "string",
              },
              caseId: {
                type: "string",
              },
              assignedToName: {
                type: "string",
              },
              assignedToEmail: {
                type: "string",
              },
              status: {
                type: "string",
              },
              dueAt: {
                type: "number",
              },
              resolvedAt: {
                type: "number",
              },
              resolvedBy: {
                type: "string",
              },
              version: {
                type: "integer",
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          id: {
            type: "string",
            title: "Issue id",
          },
          action: {
            type: "string",
            title: "Action",
            enum: [
              "assign",
              "set_status",
              "resolve",
              "reopen",
            ],
          },
          assignedToEmail: {
            type: "string",
            title: "Assigned to email",
          },
          assignedToName: {
            type: "string",
            title: "Assigned to name",
          },
          status: {
            type: "string",
            title: "Status",
            enum: [
              "OPEN",
              "IN_PROGRESS",
            ],
          },
        },
        required: [
          "id",
          "action",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let readTheIssueBy;
    let readTheMembersOf;
    let setTheAssigneeOn;
    let clearTheAssigneeOn;
    let setOpenOrIn;
    let markDoneNowBy;
    let setOpenAndClear;
    let readTheIssueBack;

    try {
      // Assert Admin first, with the signed-in user's email from the session
      assertAdminFirstWith = op("callables", "callables_call_automation", {
        automationId: "6b0ab64de70017387a98830f",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          email: USER.contactDetails.email,
        },
        executeOnSameVM: false,
      }, { disableLogging: false });
    } catch {
      // Not a Knowledge Manager: end the run with RBAC_NOT_ADMIN
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            code: {
              type: "string",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            fallbackCode: {
              type: "string",
            },
            detail: {
              type: "string",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_NOT_ADMIN",
          detail: "this user is not a Knowledge Manager",
        },
      }, { disableLogging: false });
    }
    // Check the id, the action and its values
    const checkTheIdThe = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          mode: {
            type: "string",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          status: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          action: {
            type: "string",
          },
          assignedToEmail: {
            type: "string",
          },
          assignedToName: {
            type: "string",
          },
          status: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef id = str(pick('id'))\nif (!id) fail('RBAC_INVALID_INPUT', 'id is required')\nif (!(id ==~ /[A-Za-z0-9_\\-]{1,64}/)) fail('RBAC_INVALID_INPUT', 'id is not a valid record id')\ndef action = str(pick('action')).toLowerCase()\nif (!action) fail('RBAC_INVALID_ACTION', 'action is required: assign, set_status, resolve or reopen')\nif (!(action in ['assign', 'set_status', 'resolve', 'reopen'])) fail('RBAC_INVALID_ACTION', 'action must be assign, set_status, resolve or reopen')\ndef mode = action\ndef email = ''\ndef name = ''\ndef status = ''\nif (action == 'assign') {\n  email = str(pick('assignedToEmail')).toLowerCase()\n  name = str(pick('assignedToName'))\n  if (email) {\n    if (email.length() > 254 || !(email ==~ /[^@\\s]+@[^@\\s]+\\.[^@\\s]+/)) fail('RBAC_INVALID_ASSIGNEE', 'assignedToEmail is not a valid email')\n    if (name.length() > 120) fail('RBAC_INVALID_INPUT', 'assignedToName is longer than 120 characters')\n  } else {\n    mode = 'unassign'\n    name = ''\n  }\n} else if (action == 'set_status') {\n  status = str(pick('status')).toUpperCase()\n  if (!(status in ['OPEN', 'IN_PROGRESS'])) fail('RBAC_INVALID_STATUS', 'status must be OPEN or IN_PROGRESS for set_status')\n}\nresult = [id: id, mode: mode, email: email, name: name, status: status]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: t.id,
        action: t.action,
        assignedToEmail: t.assignedToEmail,
        assignedToName: t.assignedToName,
        status: t.status,
      },
    }, { disableLogging: false });
    try {
      // Read the issue by id, with its current version
      readTheIssueBy = op("storage_by_unifyapps", "storage_by_unifyapps_get_record_by_id", {
        object_type: "OBJ_rbac_knowledge_issue",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        id: checkTheIdThe.result.id,
        readThroughSessionVariables: false,
      }, { disableLogging: false });
    } catch {
      // The issue could not be read
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            code: {
              type: "string",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            fallbackCode: {
              type: "string",
            },
            detail: {
              type: "string",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_ISSUE_NOT_FOUND",
          detail: "no knowledge issue has that id",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the members of the ACTIVE case teams, the people an issue can go to
      readTheMembersOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_erin_case_team",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 100,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
        fields: [
          "id",
          "properties.members",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The case teams could not be read
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            code: {
              type: "string",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            fallbackCode: {
              type: "string",
            },
            detail: {
              type: "string",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_ISSUE_WRITE_FAILED",
          detail: "the case teams could not be read",
        },
      }, { disableLogging: false });
    }
    // Check the issue exists and the assignee is a team member or admin; pick the name
    const checkTheIssueExists = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          version: {
            type: "integer",
          },
          name: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          rowId: {
            type: "string",
          },
          rowVersion: {
            type: "number",
          },
          mode: {
            type: "string",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          teamRows: {
            type: "array",
          },
          adminEmails: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalStateException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef id = str(pick('id'))\nif (!id || str(pick('rowId')) != id) fail('RBAC_ISSUE_NOT_FOUND', 'no knowledge issue has that id')\ndef vs = str(pick('rowVersion'))\nif (!vs.isNumber()) fail('RBAC_ISSUE_NOT_FOUND', 'the knowledge issue could not be read')\ndef version = vs.toBigDecimal().intValue()\ndef mode = str(pick('mode'))\ndef email = str(pick('email')).toLowerCase()\ndef name = str(pick('name'))\nif (mode == 'assign') {\n  def names = [:]\n  def allowed = [] as Set\n  def teams = pick('teamRows')\n  (teams instanceof Collection ? teams : []).each { r ->\n    if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n    def ms = r.properties.members\n    (ms instanceof Collection ? ms : []).each { m ->\n      if (!(m instanceof Map)) return\n      def e = str(m.email).toLowerCase()\n      if (!e) return\n      allowed << e\n      if (str(m.name) && !names[e]) names[e] = str(m.name)\n    }\n  }\n  str(pick('adminEmails')).split(',').each { x -> def e = x.trim().toLowerCase(); if (e) allowed << e }\n  if (!allowed.contains(email)) fail('RBAC_INVALID_ASSIGNEE', 'that person is not a Knowledge Manager or a case team member')\n  if (!name) name = names[email] ?: email.substring(0, email.indexOf('@')).split(/[._\\-+]+/).findAll { it }.collect { w -> w.substring(0, 1).toUpperCase() + w.substring(1) }.join(' ')\n}\nresult = [version: version, name: name]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: checkTheIdThe.result.id,
        rowId: readTheIssueBy.id,
        rowVersion: readTheIssueBy.version,
        mode: checkTheIdThe.result.mode,
        email: checkTheIdThe.result.email,
        name: checkTheIdThe.result.name,
        teamRows: readTheMembersOf.objects.map((v) => v),
        adminEmails: ENV.RBAC_ADMIN_EMAILS,
      },
    }, { disableLogging: false });
    // Assign?
    if (and(
      eq(checkTheIdThe.result.mode, "assign"),
    )) {
      // Set the assignee on the version read
      setTheAssigneeOn = op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
        numberOfRecordsToUpdate: "SINGLE",
        triggerInputCondition: and(
          eq("id", checkTheIdThe.result.id),
          eq("v", checkTheIssueExists.result.version),
        ),
        object_type: "OBJ_rbac_knowledge_issue",
        skipIfBlank: false,
        skipVersionCapture: false,
        updateFields: [
          {
            fieldName: "properties.assignedToEmail",
            actionType: "SET",
            setValue: checkTheIdThe.result.email,
          },
          {
            fieldName: "properties.assignedToName",
            actionType: "SET",
            setValue: checkTheIssueExists.result.name,
          },
        ],
        skipSchemaValidation: true,
        unsetIfNull: false,
      }, { disableLogging: false });
    } else {
      // Unassign?
      if (and(
        eq(checkTheIdThe.result.mode, "unassign"),
      )) {
        // Clear the assignee on the version read
        clearTheAssigneeOn = op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
          numberOfRecordsToUpdate: "SINGLE",
          triggerInputCondition: and(
            eq("id", checkTheIdThe.result.id),
            eq("v", checkTheIssueExists.result.version),
          ),
          object_type: "OBJ_rbac_knowledge_issue",
          skipIfBlank: false,
          skipVersionCapture: false,
          updateFields: [
            {
              fieldName: "properties.assignedToEmail",
              actionType: "UNSET",
              setValue: "",
            },
            {
              fieldName: "properties.assignedToName",
              actionType: "UNSET",
              setValue: "",
            },
          ],
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: false });
      } else {
        // Set status?
        if (and(
          eq(checkTheIdThe.result.mode, "set_status"),
        )) {
          // Set OPEN or IN_PROGRESS and clear any resolution
          setOpenOrIn = op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
            numberOfRecordsToUpdate: "SINGLE",
            triggerInputCondition: and(
              eq("id", checkTheIdThe.result.id),
              eq("v", checkTheIssueExists.result.version),
            ),
            object_type: "OBJ_rbac_knowledge_issue",
            skipIfBlank: false,
            skipVersionCapture: false,
            updateFields: [
              {
                fieldName: "properties.status",
                actionType: "SET",
                setValue: checkTheIdThe.result.status,
              },
              {
                fieldName: "properties.resolvedAt",
                actionType: "UNSET",
                setValue: "",
              },
              {
                fieldName: "properties.resolvedBy",
                actionType: "UNSET",
                setValue: "",
              },
            ],
            skipSchemaValidation: true,
            unsetIfNull: false,
          }, { disableLogging: false });
        } else {
          // Resolve? Otherwise reopen
          if (and(
            eq(checkTheIdThe.result.mode, "resolve"),
          )) {
            // Mark DONE, now, by the caller
            markDoneNowBy = op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
              numberOfRecordsToUpdate: "SINGLE",
              triggerInputCondition: and(
                eq("id", checkTheIdThe.result.id),
                eq("v", checkTheIssueExists.result.version),
              ),
              object_type: "OBJ_rbac_knowledge_issue",
              skipIfBlank: false,
              skipVersionCapture: false,
              updateFields: [
                {
                  fieldName: "properties.status",
                  actionType: "SET",
                  setValue: "DONE",
                },
                {
                  fieldName: "properties.resolvedAt",
                  actionType: "SET",
                  setValue: RUN.currentTime,
                },
                {
                  fieldName: "properties.resolvedBy",
                  actionType: "SET",
                  setValue: assertAdminFirstWith.email,
                },
              ],
              skipSchemaValidation: true,
              unsetIfNull: false,
            }, { disableLogging: false });
          } else {
            // Set OPEN and clear the resolution
            setOpenAndClear = op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
              numberOfRecordsToUpdate: "SINGLE",
              triggerInputCondition: and(
                eq("id", checkTheIdThe.result.id),
                eq("v", checkTheIssueExists.result.version),
              ),
              object_type: "OBJ_rbac_knowledge_issue",
              skipIfBlank: false,
              skipVersionCapture: false,
              updateFields: [
                {
                  fieldName: "properties.status",
                  actionType: "SET",
                  setValue: "OPEN",
                },
                {
                  fieldName: "properties.resolvedAt",
                  actionType: "UNSET",
                  setValue: "",
                },
                {
                  fieldName: "properties.resolvedBy",
                  actionType: "UNSET",
                  setValue: "",
                },
              ],
              skipSchemaValidation: true,
              unsetIfNull: false,
            }, { disableLogging: false });
          }
        }
      }
    }
    try {
      // Read the issue back
      readTheIssueBack = op("storage_by_unifyapps", "storage_by_unifyapps_get_record_by_id", {
        object_type: "OBJ_rbac_knowledge_issue",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        id: checkTheIdThe.result.id,
        readThroughSessionVariables: false,
      }, { disableLogging: false });
    } catch {
      // The issue could not be read back
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            code: {
              type: "string",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            fallbackCode: {
              type: "string",
            },
            detail: {
              type: "string",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_ISSUE_WRITE_FAILED",
          detail: "the issue could not be read back",
        },
      }, { disableLogging: false });
    }
    // Check the change landed on the version read, and shape the issue
    const checkTheChangeLanded = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          issue: {
            type: "object",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          rowId: {
            type: "string",
          },
          rowVersion: {
            type: "number",
          },
          props: {
            type: "object",
          },
          counts: {
            type: "string",
          },
          readVersion: {
            type: "number",
          },
          mode: {
            type: "string",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          status: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalStateException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef num = { v -> def s = str(v); s.isNumber() ? s.toBigDecimal().longValue() : null }\ndef rowId = str(pick('rowId'))\nif (!rowId) fail('RBAC_ISSUE_WRITE_FAILED', 'the issue could not be read back')\ndef pp = pick('props')\ndef p = pp instanceof Map ? pp : [:]\ndef v = num(pick('rowVersion'))\ndef written = str(pick('counts')).split(/\\|/).any { c -> c.trim().toLowerCase() == 'true' }\nif (!written) fail('RBAC_ISSUE_CHANGED', 'someone changed this issue at the same time; reload and try again')\ndef rv = num(pick('readVersion'))\ndef mode = str(pick('mode'))\ndef ok\nswitch (mode) {\n  case 'assign': ok = str(p.assignedToEmail).toLowerCase() == str(pick('email')).toLowerCase() && str(p.assignedToName) == str(pick('name')); break\n  case 'unassign': ok = !str(p.assignedToEmail) && !str(p.assignedToName); break\n  case 'set_status': ok = str(p.status) == str(pick('status')) && !str(p.resolvedBy); break\n  case 'resolve': ok = str(p.status) == 'DONE' && num(p.resolvedAt) != null; break\n  case 'reopen': ok = str(p.status) == 'OPEN' && !str(p.resolvedBy) && num(p.resolvedAt) == null; break\n  default: ok = false\n}\nif (!ok || v == null || rv == null || v <= rv) fail('RBAC_ISSUE_CHANGED', 'someone changed this issue at the same time; reload and try again')\nresult = [issue: [id: rowId, title: str(p.title), issueType: str(p.issueType), detail: str(p.detail), articleRefs: str(p.articleRefs),\n  documentId: str(p.documentId), category: str(p.category), country: str(p.country), ownerTeam: str(p.ownerTeam),\n  raisedByType: str(p.raisedByType), raisedByName: str(p.raisedByName), raisedByEmail: str(p.raisedByEmail), question: str(p.question),\n  caseId: str(p.caseId), assignedToName: str(p.assignedToName), assignedToEmail: str(p.assignedToEmail), status: str(p.status),\n  dueAt: num(p.dueAt), resolvedAt: num(p.resolvedAt), resolvedBy: str(p.resolvedBy), version: v]]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rowId: readTheIssueBack.id,
        rowVersion: readTheIssueBack.version,
        props: readTheIssueBack.properties,
        counts: `${setTheAssigneeOn.result}|${clearTheAssigneeOn.result}|${setOpenOrIn.result}|${markDoneNowBy.result}|${setOpenAndClear.result}`,
        readVersion: checkTheIssueExists.result.version,
        mode: checkTheIdThe.result.mode,
        email: checkTheIdThe.result.email,
        name: checkTheIssueExists.result.name,
        status: checkTheIdThe.result.status,
      },
    }, { disableLogging: false });
    // Return the updated issue
    return {
      issue: {
        id: checkTheChangeLanded.result.issue.id,
        title: checkTheChangeLanded.result.issue.title,
        issueType: checkTheChangeLanded.result.issue.issueType,
        detail: checkTheChangeLanded.result.issue.detail,
        articleRefs: checkTheChangeLanded.result.issue.articleRefs,
        documentId: checkTheChangeLanded.result.issue.documentId,
        category: checkTheChangeLanded.result.issue.category,
        country: checkTheChangeLanded.result.issue.country,
        ownerTeam: checkTheChangeLanded.result.issue.ownerTeam,
        raisedByType: checkTheChangeLanded.result.issue.raisedByType,
        raisedByName: checkTheChangeLanded.result.issue.raisedByName,
        raisedByEmail: checkTheChangeLanded.result.issue.raisedByEmail,
        question: checkTheChangeLanded.result.issue.question,
        caseId: checkTheChangeLanded.result.issue.caseId,
        assignedToName: checkTheChangeLanded.result.issue.assignedToName,
        assignedToEmail: checkTheChangeLanded.result.issue.assignedToEmail,
        status: checkTheChangeLanded.result.issue.status,
        dueAt: checkTheChangeLanded.result.issue.dueAt,
        resolvedAt: checkTheChangeLanded.result.issue.resolvedAt,
        resolvedBy: checkTheChangeLanded.result.issue.resolvedBy,
        version: checkTheChangeLanded.result.issue.version,
      },
    };
  },
);
