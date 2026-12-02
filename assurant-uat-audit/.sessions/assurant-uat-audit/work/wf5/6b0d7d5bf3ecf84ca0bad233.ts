import { automation, callable, op, RUN, TRIGGER, and, eq, lt } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Raise Case",
    description: "Raises an Astra case for the signed-in employee or one of their ACTIVE direct reports (Reporting Line), checks every mandatory live intake question for the employee's country is answered, routes it to the ACTIVE Case Team of its category (queue and team set to the team name, Unassigned when none), numbers it CS-<5 digits> from 20500, then writes the chat transcript and a SYSTEM handover message. If the messages cannot be written the case and its messages are removed, so nothing is saved. Caller must be EMPLOYEE (Assurant Astra | Get My Role). Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
          case: {
            type: "object",
            title: "Case",
            properties: {
              id: {
                type: "string",
              },
              caseNumber: {
                type: "string",
              },
              status: {
                type: "string",
              },
              queue: {
                type: "string",
              },
              employeeName: {
                type: "string",
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          title: {
            type: "string",
            title: "Title",
          },
          description: {
            type: "string",
            title: "Description",
          },
          categoryKey: {
            type: "string",
            title: "Category Key",
          },
          forEmail: {
            type: "string",
            title: "For Email",
            description: "Empty for self",
          },
          intakeAnswers: {
            type: "array",
            title: "Intake Answers",
            items: {
              type: "object",
              properties: {
                questionId: {
                  type: "string",
                },
                question: {
                  type: "string",
                },
                answer: {
                  type: "string",
                },
              },
            },
          },
          notifyEmployee: {
            type: "boolean",
            title: "Notify Employee",
          },
          transcript: {
            type: "array",
            title: "Transcript",
            items: {
              type: "object",
              properties: {
                authorType: {
                  type: "string",
                },
                text: {
                  type: "string",
                },
                sources: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      documentId: {
                        type: "string",
                      },
                      title: {
                        type: "string",
                      },
                    },
                  },
                },
              },
            },
          },
        },
        required: [
          "title",
          "categoryKey",
        ],
      },
    }),
  },
  (t) => {
    let writeTheTranscriptAnd;

    // Check the caller's Astra role
    const checkTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0d7d267020df4e2fabbd6e",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Allow employees only, and check the inputs
    const allowEmployeesOnlyAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          categoryKey: {
            type: "string",
          },
          isSelf: {
            type: "boolean",
          },
          forEmail: {
            type: "string",
          },
          reportKey: {
            type: "string",
          },
        },
        required: [
          "email",
          "title",
          "description",
          "categoryKey",
          "isSelf",
          "forEmail",
          "reportKey",
        ],
      },
      input: {
        type: "object",
        properties: {
          role: {
            type: "string",
          },
          email: {
            type: "string",
          },
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          categoryKey: {
            type: "string",
          },
          forEmail: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { String k -> (v(k) == null ? '' : v(k).toString()).trim() }\nif (s('role') != 'EMPLOYEE' || !s('email')) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef email = s('email').toLowerCase()\ndef title = s('title').replaceAll('\\\\s+', ' ')\nif (!title) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Give the case a title.')\nif (title.length() > 200) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the title under 200 characters.')\ndef description = s('description')\nif (description.length() > 4000) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the description under 4000 characters.')\ndef key = s('categoryKey').toLowerCase()\nif (!key) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a category.')\nif (!(key ==~ /[a-z0-9_]{1,40}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That category is not valid.')\ndef forEmail = s('forEmail').toLowerCase()\nif (forEmail && !(forEmail ==~ /[^@\\s]+@[^@\\s]+\\.[^@\\s]+/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That email address is not valid.')\ndef isSelf = !forEmail || forEmail == email\nresult = [email: email, title: title, description: description, categoryKey: key, isSelf: isSelf, forEmail: isSelf ? '' : forEmail, reportKey: isSelf ? '__self__' : forEmail]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        title: t.title,
        description: t.description,
        categoryKey: t.categoryKey,
        forEmail: t.forEmail,
      },
    }, { disableLogging: false });
    // Read the caller's reporting line to the employee (none when raising for self)
    const readTheCallerS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_managerEmail", allowEmployeesOnlyAnd.result.email),
        eq("properties_reportEmail", allowEmployeesOnlyAnd.result.reportKey),
        eq("properties_status", "ACTIVE"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_reporting_line",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 1,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.managerEmail",
        "properties.reportEmail",
        "properties.reportName",
        "properties.status",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Work out who the case is for
    const workOutWhoThe = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          employeeEmail: {
            type: "string",
          },
          employeeName: {
            type: "string",
          },
        },
        required: [
          "employeeEmail",
          "employeeName",
        ],
      },
      input: {
        type: "object",
        properties: {
          isSelf: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef isSelf = v('isSelf') == true\ndef rows = v('rows') instanceof List ? v('rows') : []\ndef email = (v('email') ?: '').toString()\ndef employeeEmail = email\ndef employeeName = (v('name') ?: '').toString()\nif (!isSelf) {\n  def row = rows.find { it instanceof Map && it.properties instanceof Map && (it.properties.status ?: '') == 'ACTIVE' && (it.properties.managerEmail ?: '').toString().toLowerCase() == email }\n  if (row == null) throw new IllegalStateException('ERIN_NOT_ALLOWED: You can only raise a case for your own direct reports.')\n  employeeEmail = (row.properties.reportEmail ?: '').toString().trim().toLowerCase()\n  employeeName = (row.properties.reportName ?: '').toString()\n}\nresult = [employeeEmail: employeeEmail, employeeName: employeeName]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        isSelf: allowEmployeesOnlyAnd.result.isSelf,
        email: allowEmployeesOnlyAnd.result.email,
        name: checkTheCallerS.name,
        rows: readTheCallerS.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the employee's country
    const readTheEmployeeS = op("callables", "callables_call_automation", {
      automationId: "6b09e72a7eb7be14932f30ad",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {
        email: workOutWhoThe.result.employeeEmail,
      },
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Read the category
    const readTheCategory = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_categoryKey", allowEmployeesOnlyAnd.result.categoryKey),
        eq("properties_status", "ACTIVE"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_intake_category",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 1,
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
    // Read the ACTIVE case team of the category
    const readTheActiveCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_categoryKey", allowEmployeesOnlyAnd.result.categoryKey),
        eq("properties_status", "ACTIVE"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case_team",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 1,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.categoryKey",
        "properties.teamName",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the live intake questions of the category
    const readTheLiveIntake = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_status", "ACTIVE"),
        eq("properties_categoryKey", allowEmployeesOnlyAnd.result.categoryKey),
        eq("properties_isLive", true),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_intake_question",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [
        {
          field: "properties_order",
          order: "ASC",
        },
      ],
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 200,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.live",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the latest case number
    const readTheLatestCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [
        {
          field: "properties_caseNumber",
          order: "DESC",
        },
      ],
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 1,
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
    // Check the answers, route the case and build its messages
    const checkTheAnswersRoute = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          caseNumber: {
            type: "string",
          },
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          categoryKey: {
            type: "string",
          },
          queue: {
            type: "string",
          },
          team: {
            type: "string",
          },
          routingWhy: {
            type: "string",
          },
          labels: {
            type: "array",
            items: {
              type: "string",
            },
          },
          country: {
            type: "string",
          },
          status: {
            type: "string",
          },
          employeeEmail: {
            type: "string",
          },
          employeeName: {
            type: "string",
          },
          raisedByEmail: {
            type: "string",
          },
          raisedByName: {
            type: "string",
          },
          notifyEmployee: {
            type: "boolean",
          },
          intakeAnswers: {
            type: "array",
            items: {
              type: "object",
            },
          },
          lastMessageBy: {
            type: "string",
          },
          targetAt: {
            type: "integer",
          },
          createdAt: {
            type: "integer",
          },
          updatedAt: {
            type: "integer",
          },
          messages: {
            type: "array",
            items: {
              type: "object",
            },
          },
          messageCount: {
            type: "number",
          },
        },
        required: [
          "caseNumber",
          "queue",
          "status",
          "messages",
          "messageCount",
        ],
      },
      input: {
        type: "object",
        properties: {
          now: {
            type: "number",
          },
          categoryKey: {
            type: "string",
          },
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          isSelf: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          employeeEmail: {
            type: "string",
          },
          employeeName: {
            type: "string",
          },
          notifyEmployee: {
            type: "boolean",
          },
          attributes: {
            type: "object",
          },
          cats: {
            type: "array",
            items: {
              type: "object",
            },
          },
          teams: {
            type: "array",
            items: {
              type: "object",
            },
          },
          questions: {
            type: "array",
            items: {
              type: "object",
            },
          },
          last: {
            type: "array",
            items: {
              type: "object",
            },
          },
          intakeAnswers: {
            type: "array",
            items: {
              type: "object",
            },
          },
          transcript: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\nlong now = (v('now') as Number).longValue()\ndef key = s(v('categoryKey'))\ndef catRow = (v('cats') instanceof List ? v('cats') : []).find { it instanceof Map && it.properties instanceof Map && s(it.properties.categoryKey) == key }\nif (catRow == null) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That category is not available.')\ndef label = s(catRow.properties.label)\ndef attrs = v('attributes') instanceof Map ? v('attributes') : [:]\ndef country = s(attrs.Country).toLowerCase()\n// Live questions that apply to the employee's country\ndef questions = []\n(v('questions') instanceof List ? v('questions') : []).each { r ->\n  def live = (r instanceof Map && r.properties instanceof Map && r.properties.live instanceof Map) ? r.properties.live : null\n  if (live == null) return\n  def c = s(live.country).toLowerCase()\n  if (c == 'all' || (country && c == country)) questions << [id: s(r.id), text: s(live.text), mandatory: live.mandatory == true, order: (live.order instanceof Number ? live.order : 0)]\n}\nquestions.sort { a, b -> (a.order as double) <=> (b.order as double) }\ndef given = [:]\n(v('intakeAnswers') instanceof List ? v('intakeAnswers') : []).each { a ->\n  if (a instanceof Map && s(a.questionId)) given[s(a.questionId)] = s(a.answer)\n}\ndef missingQ = questions.find { it.mandatory && !given[it.id] }\nif (missingQ != null) throw new IllegalArgumentException(('ERIN_INVALID_INPUT: Answer the question \"' + missingQ.text + '\".').toString())\ndef answers = questions.findAll { given[it.id] }.collect { [questionId: it.id, question: it.text, answer: given[it.id].take(1000)] }\n// Routing: the ACTIVE case team of the category, else Unassigned\ndef labels = []\ndef teamRow = (v('teams') instanceof List ? v('teams') : []).find { it instanceof Map && it.properties instanceof Map && s(it.properties.categoryKey) == key }\ndef teamName = teamRow != null ? s(teamRow.properties.teamName) : ''\nif (!teamName) teamName = 'Unassigned'\ndef queue = teamName.toString()\ndef why = ('Sent to the ' + teamName + ' for ' + label).toString()\n// Next case number\ndef lastNo = 0\ndef lastRow = (v('last') instanceof List ? v('last') : []).find { it instanceof Map && it.properties instanceof Map }\nif (lastRow != null) {\n  def m = (s(lastRow.properties.caseNumber) =~ /^CS-(\\d+)$/)\n  if (m.matches()) lastNo = m.group(1) as Integer\n}\ndef next = Math.max(20500, lastNo + 1)\ndef caseNumber = ('CS-' + String.format('%05d', next)).toString()\n// Transcript, then the SYSTEM handover message\ndef isSelf = v('isSelf') == true\ndef raiserEmail = s(v('email'))\ndef raiserName = s(v('name'))\ndef messages = []\nlong t = now\n(v('transcript') instanceof List ? v('transcript') : []).take(50).each { e ->\n  if (!(e instanceof Map)) return\n  def type = s(e.authorType).toUpperCase()\n  if (!(type in ['EMPLOYEE', 'ERIN'])) return\n  def text = s(e.text).take(4000)\n  if (!text) return\n  def src = (e.sources instanceof List ? e.sources : []).findAll { it instanceof Map }.take(3).collect { [documentId: s(it.documentId), title: s(it.title)] }\n  t = t + 1\n  messages << [authorType: type, authorEmail: type == 'EMPLOYEE' ? raiserEmail : '', authorName: type == 'EMPLOYEE' ? raiserName : 'Astra', text: text, sources: src, createdAt: t]\n}\nt = t + 1\nmessages << [authorType: 'SYSTEM', authorEmail: '', authorName: 'Astra', text: ('Sent to ' + queue + '. A PEC expert will join this chat.').toString(), sources: [], createdAt: t]\nresult = [\n  caseNumber: caseNumber, title: s(v('title')), description: s(v('description')), categoryKey: key, queue: queue, team: queue, routingWhy: why.toString(),\n  labels: labels, country: country, status: 'RECEIVED', employeeEmail: s(v('employeeEmail')), employeeName: s(v('employeeName')),\n  raisedByEmail: raiserEmail, raisedByName: raiserName, notifyEmployee: isSelf ? false : (v('notifyEmployee') == true),\n  intakeAnswers: answers, lastMessageBy: 'SYSTEM', targetAt: now + 172800000L, createdAt: now, updatedAt: t,\n  messages: messages, messageCount: messages.size()\n]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        now: RUN.currentTime,
        categoryKey: allowEmployeesOnlyAnd.result.categoryKey,
        title: allowEmployeesOnlyAnd.result.title,
        description: allowEmployeesOnlyAnd.result.description,
        isSelf: allowEmployeesOnlyAnd.result.isSelf,
        email: allowEmployeesOnlyAnd.result.email,
        name: checkTheCallerS.name,
        employeeEmail: workOutWhoThe.result.employeeEmail,
        employeeName: workOutWhoThe.result.employeeName,
        notifyEmployee: t.notifyEmployee,
        attributes: readTheEmployeeS.attributes,
        cats: readTheCategory.objects.map((v) => v),
        teams: readTheActiveCase.objects.map((v) => v),
        questions: readTheLiveIntake.objects.map((v) => v),
        last: readTheLatestCase.objects.map((v) => v),
        intakeAnswers: t.intakeAnswers.map((v) => v),
        transcript: t.transcript.map((v) => v),
      },
    }, { disableLogging: false });
    // Save the case
    const saveTheCase = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
      useRawPayload: false,
      writeThroughSessionVariables: false,
      object_type: "OBJ_erin_case",
      skipIfBlank: false,
      inlineRefresh: false,
      record: {
        caseNumber: checkTheAnswersRoute.result.caseNumber,
        title: checkTheAnswersRoute.result.title,
        description: checkTheAnswersRoute.result.description,
        categoryKey: checkTheAnswersRoute.result.categoryKey,
        queue: checkTheAnswersRoute.result.queue,
        team: checkTheAnswersRoute.result.team,
        routingWhy: checkTheAnswersRoute.result.routingWhy,
        country: checkTheAnswersRoute.result.country,
        status: checkTheAnswersRoute.result.status,
        employeeEmail: checkTheAnswersRoute.result.employeeEmail,
        employeeName: checkTheAnswersRoute.result.employeeName,
        raisedByEmail: checkTheAnswersRoute.result.raisedByEmail,
        raisedByName: checkTheAnswersRoute.result.raisedByName,
        notifyEmployee: checkTheAnswersRoute.result.notifyEmployee,
        lastMessageBy: checkTheAnswersRoute.result.lastMessageBy,
        targetAt: checkTheAnswersRoute.result.targetAt,
        createdAt: checkTheAnswersRoute.result.createdAt,
        updatedAt: checkTheAnswersRoute.result.updatedAt,
        labels: checkTheAnswersRoute.result.labels.map((v) => v),
        intakeAnswers: checkTheAnswersRoute.result.intakeAnswers.map((v) => ({
          questionId: v.questionId,
          question: v.question,
          answer: v.answer,
        })),
      },
      skipSchemaValidation: false,
      useUuid: false,
      batching: false,
    }, { disableLogging: false });
    // Attach the case id to each message
    const attachTheCaseId = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "rows",
        ],
      },
      input: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
          },
          messages: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef caseId = (v('caseId') ?: '').toString()\nif (!caseId) throw new IllegalStateException('The case could not be saved.')\ndef rows = (v('messages') instanceof List ? v('messages') : []).collect { m -> [caseId: caseId, authorType: m.authorType, authorEmail: m.authorEmail, authorName: m.authorName, text: m.text, sources: m.sources, createdAt: m.createdAt] }\nresult = [rows: rows]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        caseId: saveTheCase.id,
        messages: checkTheAnswersRoute.result.messages.map((v) => v),
      },
    }, { disableLogging: false });
    try {
      // Write the transcript and the handover message
      writeTheTranscriptAnd = op("storage_by_unifyapps", "storage_by_unifyapps_bulk_create_records", {
        useRawPayload: true,
        rawPayload: attachTheCaseId.result.rows,
        object_type: "OBJ_erin_case_message",
        skipIfBlank: false,
        skipUpdate: true,
        skipSchemaValidation: false,
      }, { disableLogging: false });
    } catch {
      // Remove any messages of the unsaved case
      op("storage_by_unifyapps", "storage_by_unifyapps_delete_records", {
        triggerInputCondition: and(
          eq("properties_caseId", saveTheCase.id),
        ),
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case_message",
        numberOfRecordsToDelete: "MULTIPLE",
        page: {
          limit: 100,
          offset: 0,
        },
      }, { disableLogging: false });
      // Remove the unsaved case
      op("storage_by_unifyapps", "storage_by_unifyapps_delete_record_by_id", {
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case",
        entityId: saveTheCase.id,
      }, { disableLogging: false });
      // Report that nothing was saved
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            saved: {
              type: "boolean",
            },
          },
        },
        input: {
          type: "object",
          properties: {},
        },
        code: "def message = 'The case could not be saved, so nothing was saved. Try again.'\nif (message) throw new IllegalStateException(message)\nresult = [saved: false]\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {},
      }, { disableLogging: false });
      // Callable
      return {
        case: {
          id: "",
          caseNumber: "",
          status: "",
          queue: "",
          employeeName: "",
        },
      };
    }
    // Were some messages not written?
    if (and(
      lt(writeTheTranscriptAnd.inserted, checkTheAnswersRoute.result.messageCount),
    )) {
      // Remove the messages that were written
      op("storage_by_unifyapps", "storage_by_unifyapps_delete_records", {
        triggerInputCondition: and(
          eq("properties_caseId", saveTheCase.id),
        ),
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case_message",
        numberOfRecordsToDelete: "MULTIPLE",
        page: {
          limit: 100,
          offset: 0,
        },
      }, { disableLogging: false });
      // Remove the case
      op("storage_by_unifyapps", "storage_by_unifyapps_delete_record_by_id", {
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case",
        entityId: saveTheCase.id,
      }, { disableLogging: false });
      // Report that nothing was saved
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            saved: {
              type: "boolean",
            },
          },
        },
        input: {
          type: "object",
          properties: {},
        },
        code: "def message = 'The case could not be saved, so nothing was saved. Try again.'\nif (message) throw new IllegalStateException(message)\nresult = [saved: false]\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {},
      }, { disableLogging: false });
      // Callable
      return {
        case: {
          id: "",
          caseNumber: "",
          status: "",
          queue: "",
          employeeName: "",
        },
      };
    }
    // Return the new case
    return {
      case: {
        id: saveTheCase.id,
        caseNumber: checkTheAnswersRoute.result.caseNumber,
        status: checkTheAnswersRoute.result.status,
        queue: checkTheAnswersRoute.result.queue,
        employeeName: checkTheAnswersRoute.result.employeeName,
      },
    };
  },
);
