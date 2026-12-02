import { automation, callable, op, RUN, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Post Case Message",
    description: "Posts a message on a case thread for the signed-in user. An EMPLOYEE must be the case's employee or raiser, cannot write internal notes, and moves ACTION_NEEDED to IN_PROGRESS. A PEC_EXPERT must have the case's categoryKey in their case teams (Assurant Astra | Get My Case Teams), else ERIN_NOT_ALLOWED, and writes EXPERT (or INTERNAL_NOTE when internal); the first expert reply on a case with no owner takes ownership, writes a SYSTEM '<name> joined' first, and moves RECEIVED to IN_PROGRESS. Takes up to 5 attachments ({name, url, contentType, size}; PDF, DOCX, XLSX, PPTX, PNG or JPG, at most 20 MB each) and stores them on the message ([] when none); text may be empty only when at least one file is attached. Refuses a message with neither text nor a file, more than 5 files, and resolved cases. Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
          message: {
            type: "object",
            title: "Message",
            properties: {
              id: {
                type: "string",
              },
              authorType: {
                type: "string",
              },
              createdAt: {
                type: "number",
              },
            },
          },
          status: {
            type: "string",
            title: "Status",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
            title: "Case Id",
          },
          text: {
            type: "string",
            title: "Text",
          },
          internal: {
            type: "boolean",
            title: "Internal",
          },
          attachments: {
            type: "array",
            title: "Attachments",
            description: "Optional. Up to 5 uploaded files: name, url, contentType, size in bytes.",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                },
                url: {
                  type: "string",
                },
                contentType: {
                  type: "string",
                },
                size: {
                  type: "number",
                },
              },
            },
          },
        },
        required: [
          "caseId",
        ],
      },
    }),
  },
  (t) => {
    // Check the caller's Astra role
    const checkTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0d7d267020df4e2fabbd6e",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Allow employees and PEC experts, and check the message
    const allowEmployeesAndPec = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          isPec: {
            type: "boolean",
          },
          caseId: {
            type: "string",
          },
          text: {
            type: "string",
          },
          internal: {
            type: "boolean",
          },
          attachments: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                },
                url: {
                  type: "string",
                },
                contentType: {
                  type: "string",
                },
                size: {
                  type: "number",
                },
              },
            },
          },
        },
        required: [
          "email",
          "isPec",
          "caseId",
          "text",
          "internal",
          "attachments",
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
          caseId: {
            type: "string",
          },
          text: {
            type: "string",
          },
          internal: {
            type: "boolean",
          },
          attachments: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (!(role in ['EMPLOYEE', 'PEC_EXPERT']) || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef caseId = (v('caseId') ?: '').toString().trim()\nif (!caseId) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a case first.')\nif (!(caseId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case id is not valid.')\ndef text = (v('text') ?: '').toString().trim()\ndef given = v('attachments')\ndef atts = []\nif (given instanceof List) atts = given\nelse if (given != null && s(given) != '') throw new IllegalArgumentException('ERIN_INVALID_INPUT: The attached files are not valid.')\nif (atts.size() > 5) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Attach at most 5 files to a message.')\nif (!text && atts.isEmpty()) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Type a message or attach a file first.')\nif (text.length() > 4000) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the message under 4000 characters.')\ndef internal = v('internal') == true\nif (internal && role != 'PEC_EXPERT') throw new IllegalStateException('ERIN_NOT_ALLOWED: Only PEC experts can write internal notes.')\ndef okTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'image/png', 'image/jpeg', 'image/jpg']\ndef okExts = ['pdf', 'docx', 'xlsx', 'pptx', 'png', 'jpg', 'jpeg']\nlong maxSize = 20L * 1024L * 1024L\ndef files = []\natts.each { a ->\n  if (!(a instanceof Map)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: The attached files are not valid.')\n  def name = s(a.get('name'))\n  def url = s(a.get('url'))\n  def ct = s(a.get('contentType')).toLowerCase()\n  if (!name || name.length() > 255) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Each file needs a name under 255 characters.')\n  def low = url.toLowerCase()\n  def hasScheme = low ==~ /[a-z][a-z0-9+.-]*:.*/\n  if (!url || url.length() > 2048 || (hasScheme && !low.startsWith('https://') && !low.startsWith('http://'))) throw new IllegalArgumentException('ERIN_INVALID_INPUT: A file link is not valid.')\n  def ext = name.contains('.') ? name.substring(name.lastIndexOf('.') + 1).toLowerCase() : ''\n  if (!(ct in okTypes) && !(ext in okExts)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Attach PDF, Word, Excel, PowerPoint, PNG or JPG files only.')\n  def rawSize = a.get('size')\n  double size = 0\n  if (rawSize instanceof Number) size = (rawSize as Number).doubleValue()\n  else if (s(rawSize)) { try { size = s(rawSize) as double } catch (Exception ignored) { throw new IllegalArgumentException('ERIN_INVALID_INPUT: The attached files are not valid.') } }\n  if (size < 0) throw new IllegalArgumentException('ERIN_INVALID_INPUT: The attached files are not valid.')\n  if (size > maxSize) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Each file must be 20 MB or smaller.')\n  files << [name: name, url: url, contentType: ct, size: (size == Math.floor(size) ? (long) size : size)]\n}\nresult = [email: email, isPec: role == 'PEC_EXPERT', caseId: caseId, text: text, internal: internal, attachments: files]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        caseId: t.caseId,
        text: t.text,
        internal: t.internal,
        attachments: t.attachments.map((v) => v),
      },
    }, { disableLogging: false });
    // Start with no case teams
    const startWithNoCase = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      categoryKeys: [],
    }, { disableLogging: false });
    // Is the caller a PEC expert? Read their case teams
    if (and(
      eq(allowEmployeesAndPec.result.isPec, true),
    )) {
      // Read the caller's case teams
      const readTheCallerS = op("callables", "callables_call_automation", {
        automationId: "6b0e6b16d635070c83a2c774",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {},
        executeOnSameVM: false,
      }, { disableLogging: false });
      // Keep the caller's case teams
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: startWithNoCase.categoryKeys,
            value: readTheCallerS.categoryKeys,
          },
        ],
      }, { disableLogging: false });
    }
    // Read the case
    const readTheCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("id", allowEmployeesAndPec.result.caseId),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case",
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
        "properties.employeeEmail",
        "properties.raisedByEmail",
        "properties.status",
        "properties.ownerEmail",
        "properties.ownerName",
        "properties.lastMessageBy",
        "properties.categoryKey",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Check access and work out the new case state
    const checkAccessAndWork = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
          },
          authorType: {
            type: "string",
          },
          authorName: {
            type: "string",
          },
          join: {
            type: "boolean",
          },
          joinText: {
            type: "string",
          },
          joinAt: {
            type: "integer",
          },
          msgAt: {
            type: "integer",
          },
          ownerEmail: {
            type: "string",
          },
          ownerName: {
            type: "string",
          },
          status: {
            type: "string",
          },
          lastMessageBy: {
            type: "string",
          },
          updatedAt: {
            type: "integer",
          },
        },
        required: [
          "caseId",
          "authorType",
          "authorName",
          "join",
          "joinText",
          "joinAt",
          "msgAt",
          "ownerEmail",
          "ownerName",
          "status",
          "lastMessageBy",
          "updatedAt",
        ],
      },
      input: {
        type: "object",
        properties: {
          isPec: {
            type: "boolean",
          },
          internal: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          now: {
            type: "number",
          },
          teams: {
            type: "array",
            items: {
              type: "string",
            },
          },
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef isPec = v('isPec') == true\ndef internal = v('internal') == true\ndef me = s(v('email')).toLowerCase()\ndef myName = s(v('name')) ?: me\nlong now = (v('now') as Number).longValue()\ndef row = (v('rows') instanceof List ? v('rows') : []).find { it instanceof Map && it.properties instanceof Map }\nif (row == null) {\n  if (isPec) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case does not exist.')\n  throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\n}\ndef p = row.properties\ndef emp = s(p.employeeEmail).toLowerCase()\ndef raiser = s(p.raisedByEmail).toLowerCase()\nif (!isPec && emp != me && raiser != me) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it } as Set\nif (isPec && !(s(p.categoryKey) in teams)) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef status = s(p.status)\nif (status == 'RESOLVED') throw new IllegalArgumentException('ERIN_INVALID_INPUT: This case is resolved. Reopen it to reply.')\ndef authorType = isPec ? (internal ? 'INTERNAL_NOTE' : 'EXPERT') : 'EMPLOYEE'\ndef ownerEmail = s(p.ownerEmail)\ndef ownerName = s(p.ownerName)\ndef join = authorType == 'EXPERT' && !ownerEmail\nif (join) { ownerEmail = me; ownerName = myName }\ndef newStatus = status\nif (authorType == 'EMPLOYEE' && status == 'ACTION_NEEDED') newStatus = 'IN_PROGRESS'\nif (authorType == 'EXPERT' && status == 'RECEIVED') newStatus = 'IN_PROGRESS'\ndef lastBy = authorType == 'INTERNAL_NOTE' ? (s(p.lastMessageBy) ?: 'SYSTEM') : authorType\nlong joinAt = now\nlong msgAt = join ? now + 1 : now\nresult = [caseId: s(row.id), authorType: authorType, join: join, joinText: (myName + ' joined').toString(), joinAt: joinAt, msgAt: msgAt,\n  ownerEmail: ownerEmail, ownerName: ownerName, status: newStatus, lastMessageBy: lastBy, updatedAt: msgAt, authorName: myName]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        isPec: allowEmployeesAndPec.result.isPec,
        internal: allowEmployeesAndPec.result.internal,
        email: allowEmployeesAndPec.result.email,
        name: checkTheCallerS.name,
        now: RUN.currentTime,
        teams: startWithNoCase.categoryKeys.map((v) => v),
        rows: readTheCase.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // First expert reply on an unowned case?
    if (and(
      eq(checkAccessAndWork.result.join, true),
    )) {
      // Note that the expert joined
      op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
        useRawPayload: false,
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case_message",
        skipIfBlank: false,
        inlineRefresh: false,
        record: {
          caseId: checkAccessAndWork.result.caseId,
          authorType: "SYSTEM",
          authorEmail: "",
          authorName: "Astra",
          text: checkAccessAndWork.result.joinText,
          createdAt: checkAccessAndWork.result.joinAt,
        },
        skipSchemaValidation: false,
        useUuid: false,
        batching: false,
      }, { disableLogging: false });
    }
    // Write the message
    const writeTheMessage = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
      useRawPayload: false,
      writeThroughSessionVariables: false,
      object_type: "OBJ_erin_case_message",
      skipIfBlank: false,
      inlineRefresh: false,
      record: {
        caseId: checkAccessAndWork.result.caseId,
        authorType: checkAccessAndWork.result.authorType,
        authorEmail: allowEmployeesAndPec.result.email,
        authorName: checkAccessAndWork.result.authorName,
        text: allowEmployeesAndPec.result.text,
        createdAt: checkAccessAndWork.result.msgAt,
        attachments: allowEmployeesAndPec.result.attachments.map((v) => ({
          name: v.name,
          url: v.url,
          contentType: v.contentType,
          size: v.size,
        })),
      },
      skipSchemaValidation: false,
      useUuid: false,
      batching: false,
    }, { disableLogging: false });
    // Update the case status, owner and last message
    op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
      recordId: checkAccessAndWork.result.caseId,
      writeThroughSessionVariables: false,
      object_type: "OBJ_erin_case",
      skipIfBlank: false,
      skipPermissionCheck: false,
      updateFields: [
        {
          fieldName: "properties.status",
          actionType: "SET",
          setValue: checkAccessAndWork.result.status,
        },
        {
          fieldName: "properties.ownerEmail",
          actionType: "SET",
          setValue: checkAccessAndWork.result.ownerEmail,
        },
        {
          fieldName: "properties.ownerName",
          actionType: "SET",
          setValue: checkAccessAndWork.result.ownerName,
        },
        {
          fieldName: "properties.lastMessageBy",
          actionType: "SET",
          setValue: checkAccessAndWork.result.lastMessageBy,
        },
        {
          fieldName: "properties.updatedAt",
          actionType: "SET",
          setValue: checkAccessAndWork.result.updatedAt,
        },
      ],
      skipSchemaValidation: true,
      unsetIfNull: false,
    }, { disableLogging: false });
    // Return the message and the case status
    return {
      message: {
        id: writeTheMessage.id,
        authorType: checkAccessAndWork.result.authorType,
        createdAt: checkAccessAndWork.result.msgAt,
      },
      status: checkAccessAndWork.result.status,
    };
  },
);
