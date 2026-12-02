import { automation, callable, op, ENV, RUN, TRIGGER, USER, and, eq, isIn } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | List Knowledge Issues",
    description: "Knowledge Manager only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first (RBAC_NOT_ADMIN otherwise). Lists Assurant RBAC | Knowledge Issue rows raised by PEC experts only (raisedByType PEC_EXPERT; rows raised by Astra are never listed) for the Needs attention tab: OPEN and IN_PROGRESS, plus DONE when includeDone is true; at most 500, sorted OPEN, IN_PROGRESS, DONE, then dueAt ascending with no dueAt last. Each issue has every field plus id, categoryLabel (Intake Category), documentTitle (Document, when documentId is set) and caseNumber (Astra Case, when caseId is set); missing values are '' or null. counts are over open rows (OPEN+IN_PROGRESS): open, conflicts, missingCoverage; reviewDue is always 0 (kept only so older callers do not break). assignees [{name, email}]: ACTIVE Case Team members plus RBAC_ADMIN_EMAILS, deduped by email, by name. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT or RBAC_ISSUE_READ_FAILED.",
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
          issues: {
            type: "array",
            title: "Issues",
            items: {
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
                documentTitle: {
                  type: "string",
                },
                category: {
                  type: "string",
                },
                categoryLabel: {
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
                caseNumber: {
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
              },
            },
          },
          counts: {
            type: "object",
            title: "Counts",
            properties: {
              open: {
                type: "integer",
              },
              conflicts: {
                type: "integer",
              },
              reviewDue: {
                type: "integer",
              },
              missingCoverage: {
                type: "integer",
              },
            },
          },
          assignees: {
            type: "array",
            title: "Assignees",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                },
                email: {
                  type: "string",
                },
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          includeDone: {
            type: "boolean",
            title: "Include done",
          },
        },
      },
    }),
  },
  (t) => {
    let readUpTo500;
    let readTheTitlesOf;
    let readTheCaseNumbers;
    let readTheCaseCategory;
    let readTheMembersOf;

    try {
      // Assert Admin first, with the signed-in user's email from the session
      op("callables", "callables_call_automation", {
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
    // Check includeDone and pick the statuses to list
    const checkIncludedoneAndPick = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          statuses: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          includeDone: {
            type: "boolean",
          },
        },
      },
      code: "// Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef v = pick('includeDone')\ndef s = (v == null || v instanceof Map || v instanceof Collection) ? (v == null ? '' : 'x') : v.toString().trim().toLowerCase()\ndef inc\nif (s == '' || s == 'false') inc = false\nelse if (s == 'true') inc = true\nelse throw new IllegalArgumentException('RBAC_INVALID_INPUT: includeDone must be true or false')\nresult = [statuses: inc ? ['OPEN', 'IN_PROGRESS', 'DONE'] : ['OPEN', 'IN_PROGRESS']]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        includeDone: t.includeDone,
      },
    }, { disableLogging: false });
    try {
      // Read up to 500 issues in the chosen statuses, OPEN first, then by due date
      readUpTo500 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          isIn("properties_status", checkIncludedoneAndPick.result.statuses),
          eq("properties_raisedByType", "PEC_EXPERT"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_knowledge_issue",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "properties_status",
            order: "DESC",
          },
          {
            field: "properties_dueAt",
            order: "ASC",
          },
        ],
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 500,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
        fields: [
          "id",
          "properties.title",
          "properties.issueType",
          "properties.detail",
          "properties.articleRefs",
          "properties.documentId",
          "properties.category",
          "properties.country",
          "properties.ownerTeam",
          "properties.raisedByType",
          "properties.raisedByName",
          "properties.raisedByEmail",
          "properties.question",
          "properties.caseId",
          "properties.assignedToName",
          "properties.assignedToEmail",
          "properties.status",
          "properties.dueAt",
          "properties.resolvedAt",
          "properties.resolvedBy",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The issues could not be read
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
          fallbackCode: "RBAC_ISSUE_READ_FAILED",
          detail: "the knowledge issues could not be read",
        },
      }, { disableLogging: false });
    }
    // Collect the document and case ids the issues point at
    const collectTheDocumentAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          documentIds: {
            type: "array",
          },
          caseIds: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          rows: {
            type: "array",
          },
        },
      },
      code: "// Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef rows = pick('rows')\nrows = rows instanceof Collection ? (rows as List) : []\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef docs = new LinkedHashSet()\ndef cases = new LinkedHashSet()\nrows.each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  def d = str(r.properties.documentId)\n  def c = str(r.properties.caseId)\n  if (d) docs << d\n  if (c) cases << c\n}\nresult = [documentIds: docs ? new ArrayList(docs) : ['__none__'], caseIds: cases ? new ArrayList(cases) : ['__none__']]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: readUpTo500.objects.map((v) => v),
      },
    }, { disableLogging: false });
    try {
      // Read the titles of the linked documents
      readTheTitlesOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          isIn("id", collectTheDocumentAnd.result.documentIds),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_document",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 500,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
        fields: [
          "id",
          "properties.title",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The documents could not be read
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
          fallbackCode: "RBAC_ISSUE_READ_FAILED",
          detail: "the linked documents could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the case numbers of the linked Astra cases
      readTheCaseNumbers = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          isIn("id", collectTheDocumentAnd.result.caseIds),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_erin_case",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 500,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
        fields: [
          "id",
          "properties.caseNumber",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The cases could not be read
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
          fallbackCode: "RBAC_ISSUE_READ_FAILED",
          detail: "the linked cases could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the case category labels
      readTheCaseCategory = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_intake_category",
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
          "properties.categoryKey",
          "properties.label",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The categories could not be read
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
          fallbackCode: "RBAC_ISSUE_READ_FAILED",
          detail: "the case categories could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the members of the ACTIVE case teams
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
          fallbackCode: "RBAC_ISSUE_READ_FAILED",
          detail: "the case teams could not be read",
        },
      }, { disableLogging: false });
    }
    // Shape the issues with their labels, count the open ones and build the assignee list
    const shapeTheIssuesWith = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          issues: {
            type: "array",
          },
          counts: {
            type: "object",
          },
          assignees: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          rows: {
            type: "array",
          },
          docRows: {
            type: "array",
          },
          caseRows: {
            type: "array",
          },
          catRows: {
            type: "array",
          },
          teamRows: {
            type: "array",
          },
          adminEmails: {
            type: "string",
          },
          now: {
            type: "number",
          },
        },
      },
      code: "// Prints nothing: no record value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef list = { v -> v instanceof Collection ? (v as List) : [] }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef num = { v -> def s = str(v); s.isNumber() ? (s.toBigDecimal().longValue()) : null }\ndef rows = pick('rows')\nif (!(rows instanceof Collection)) throw new IllegalStateException('RBAC_ISSUE_READ_FAILED: the knowledge issues could not be read')\nrows = rows as List\nlong now = num(pick('now')) ?: System.currentTimeMillis()\nlong soon = now + 90L * 24L * 3600L * 1000L\ndef docTitle = [:]\nlist(pick('docRows')).each { r -> if (r instanceof Map && str(r.id)) docTitle[str(r.id)] = str(r.properties instanceof Map ? r.properties.title : '') }\ndef caseNo = [:]\nlist(pick('caseRows')).each { r -> if (r instanceof Map && str(r.id)) caseNo[str(r.id)] = str(r.properties instanceof Map ? r.properties.caseNumber : '') }\ndef catLabel = [:]\nlist(pick('catRows')).each { r -> if (r instanceof Map && r.properties instanceof Map) { def k = str(r.properties.categoryKey); if (k) catLabel[k] = str(r.properties.label) } }\ndef rank = [OPEN: 1, IN_PROGRESS: 2, DONE: 3]\ndef seen = [] as Set\ndef issues = []\nrows.each { r ->\n  if (!(r instanceof Map)) return\n  def id = str(r.id)\n  if (!id || !seen.add(id)) return\n  def p = r.properties instanceof Map ? r.properties : [:]\n  if (str(p.raisedByType) != 'PEC_EXPERT') return\n  def docId = str(p.documentId)\n  def caseId = str(p.caseId)\n  def cat = str(p.category)\n  issues << [id: id, title: str(p.title), issueType: str(p.issueType), detail: str(p.detail), articleRefs: str(p.articleRefs),\n    documentId: docId, documentTitle: docId ? (docTitle[docId] ?: '') : '', category: cat, categoryLabel: cat ? (catLabel[cat] ?: '') : '',\n    country: str(p.country), ownerTeam: str(p.ownerTeam), raisedByType: str(p.raisedByType), raisedByName: str(p.raisedByName),\n    raisedByEmail: str(p.raisedByEmail), question: str(p.question), caseId: caseId, caseNumber: caseId ? (caseNo[caseId] ?: '') : '',\n    assignedToName: str(p.assignedToName), assignedToEmail: str(p.assignedToEmail), status: str(p.status),\n    dueAt: num(p.dueAt), resolvedAt: num(p.resolvedAt), resolvedBy: str(p.resolvedBy)]\n}\nissues.sort { a, b ->\n  ((rank[a.status] ?: 4) <=> (rank[b.status] ?: 4)) ?:\n  ((a.dueAt == null ? 1 : 0) <=> (b.dueAt == null ? 1 : 0)) ?:\n  ((a.dueAt ?: 0L) <=> (b.dueAt ?: 0L)) ?:\n  (a.title.toLowerCase() <=> b.title.toLowerCase()) ?: (a.id <=> b.id)\n}\nif (issues.size() > 500) issues = new ArrayList(issues.subList(0, 500))\ndef open = issues.findAll { it.status == 'OPEN' || it.status == 'IN_PROGRESS' }\ndef counts = [open: open.size(),\n  conflicts: open.count { it.issueType == 'CONFLICT' },\n  reviewDue: 0,\n  missingCoverage: open.count { it.issueType == 'MISSING_COVERAGE' }]\ndef names = [:]\ndef order = new LinkedHashSet()\nlist(pick('teamRows')).each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  list(r.properties.members).each { m ->\n    if (!(m instanceof Map)) return\n    def e = str(m.email).toLowerCase()\n    if (!e || !e.contains('@')) return\n    order << e\n    def n = str(m.name)\n    if (n && !names[e]) names[e] = n\n  }\n}\nstr(pick('adminEmails')).split(',').each { x -> def e = x.trim().toLowerCase(); if (e && e.contains('@')) order << e }\ndef nice = { String e -> e.substring(0, e.indexOf('@')).split(/[._\\-+]+/).findAll { it }.collect { w -> w.substring(0, 1).toUpperCase() + w.substring(1) }.join(' ') }\ndef assignees = order.collect { e -> [name: names[e] ?: nice(e) ?: e, email: e] }\nassignees.sort { a, b -> (a.name.toLowerCase() <=> b.name.toLowerCase()) ?: (a.email <=> b.email) }\nresult = [issues: issues, counts: counts, assignees: assignees]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: readUpTo500.objects.map((v) => v),
        docRows: readTheTitlesOf.objects.map((v) => v),
        caseRows: readTheCaseNumbers.objects.map((v) => v),
        catRows: readTheCaseCategory.objects.map((v) => v),
        teamRows: readTheMembersOf.objects.map((v) => v),
        adminEmails: ENV.RBAC_ADMIN_EMAILS,
        now: RUN.currentTime,
      },
    }, { disableLogging: false });
    // Return the issues, the counts and the assignees
    return {
      issues: shapeTheIssuesWith.result.issues.map((v) => ({
        id: v.id,
        title: v.title,
        issueType: v.issueType,
        detail: v.detail,
        articleRefs: v.articleRefs,
        documentId: v.documentId,
        documentTitle: v.documentTitle,
        category: v.category,
        categoryLabel: v.categoryLabel,
        country: v.country,
        ownerTeam: v.ownerTeam,
        raisedByType: v.raisedByType,
        raisedByName: v.raisedByName,
        raisedByEmail: v.raisedByEmail,
        question: v.question,
        caseId: v.caseId,
        caseNumber: v.caseNumber,
        assignedToName: v.assignedToName,
        assignedToEmail: v.assignedToEmail,
        status: v.status,
        dueAt: v.dueAt,
        resolvedAt: v.resolvedAt,
        resolvedBy: v.resolvedBy,
      })),
      counts: {
        open: shapeTheIssuesWith.result.counts.open,
        conflicts: shapeTheIssuesWith.result.counts.conflicts,
        reviewDue: shapeTheIssuesWith.result.counts.reviewDue,
        missingCoverage: shapeTheIssuesWith.result.counts.missingCoverage,
      },
      assignees: shapeTheIssuesWith.result.assignees.map((v) => ({
        name: v.name,
        email: v.email,
      })),
    };
  },
);
