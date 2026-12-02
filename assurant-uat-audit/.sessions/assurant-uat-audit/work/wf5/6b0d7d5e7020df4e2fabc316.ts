import { automation, callable, op, RUN, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Update Case",
    description: "Applies a PEC expert action to a case: pick_up (owner = the signed-in expert, SYSTEM '<name> joined'), set_status (IN_PROGRESS, ACTION_NEEDED or IN_REVIEW), resolve (RESOLVED, resolvedAt, SYSTEM 'Resolved by <name>'), reopen (IN_PROGRESS, clears resolvedAt, SYSTEM 'Reopened') or relabel (needs a reason; INTERNAL_NOTE 'Relabelled: <old> → <new>. Reason: <reason>'). Caller must be PEC_EXPERT (Assurant Astra | Get My Role) with the case's categoryKey in their case teams (Assurant Astra | Get My Case Teams). A relabel to a new categoryKey sets queue and team to that category's ACTIVE Case Team teamName ('Unassigned' when none), says so in the internal note, clears the owner, sets status RECEIVED (unless RESOLVED), sets routingWhy 'Moved to the <team> for <category label>' and adds a SYSTEM message the employee sees. Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
              status: {
                type: "string",
              },
              ownerName: {
                type: "string",
              },
              categoryKey: {
                type: "string",
              },
              queue: {
                type: "string",
              },
              labels: {
                type: "array",
                items: {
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
          caseId: {
            type: "string",
            title: "Case Id",
          },
          action: {
            type: "string",
            title: "Action",
            enum: [
              "pick_up",
              "set_status",
              "resolve",
              "reopen",
              "relabel",
            ],
          },
          status: {
            type: "string",
            title: "Status",
          },
          categoryKey: {
            type: "string",
            title: "Category Key",
          },
          queue: {
            type: "string",
            title: "Queue",
          },
          labels: {
            type: "array",
            title: "Labels",
            items: {
              type: "string",
            },
          },
          reason: {
            type: "string",
            title: "Reason",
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
    // Allow PEC experts only, and check the case id and action
    const allowPecExpertsOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          caseId: {
            type: "string",
          },
          action: {
            type: "string",
          },
        },
        required: [
          "email",
          "caseId",
          "action",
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
          action: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (role != 'PEC_EXPERT' || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef caseId = (v('caseId') ?: '').toString().trim()\nif (!caseId) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a case first.')\nif (!(caseId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case id is not valid.')\ndef action = (v('action') ?: '').toString().trim().toLowerCase()\nif (!(action in ['pick_up', 'set_status', 'resolve', 'reopen', 'relabel'])) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose pick_up, set_status, resolve, reopen or relabel.')\nresult = [email: email, caseId: caseId, action: action]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        caseId: t.caseId,
        action: t.action,
      },
    }, { disableLogging: false });
    // Read the caller's case teams
    const readTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0e6b16d635070c83a2c774",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Read the ACTIVE case teams for relabel routing
    const readTheActiveCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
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
        "properties.categoryKey",
        "properties.teamName",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the intake category labels for the relabel routing reason
    const readTheIntakeCategory = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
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
    // Read the case
    const readTheCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("id", allowPecExpertsOnly.result.caseId),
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
        "properties.status",
        "properties.ownerEmail",
        "properties.ownerName",
        "properties.categoryKey",
        "properties.queue",
        "properties.labels",
        "properties.resolvedAt",
        "properties.lastMessageBy",
        "properties.team",
        "properties.routingWhy",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Work out the new case state and the thread message
    const workOutTheNew = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
          },
          status: {
            type: "string",
          },
          ownerEmail: {
            type: "string",
          },
          ownerName: {
            type: "string",
          },
          categoryKey: {
            type: "string",
          },
          queue: {
            type: "string",
          },
          labels: {
            type: "array",
            items: {
              type: "string",
            },
          },
          resolvedAt: {
            type: "integer",
          },
          team: {
            type: "string",
          },
          lastMessageBy: {
            type: "string",
          },
          updatedAt: {
            type: "integer",
          },
          hasMessage: {
            type: "boolean",
          },
          msgType: {
            type: "string",
          },
          msgText: {
            type: "string",
          },
          authorName: {
            type: "string",
          },
          routingWhy: {
            type: "string",
          },
          hasMove: {
            type: "boolean",
          },
          moveText: {
            type: "string",
          },
          moveAt: {
            type: "integer",
          },
        },
        required: [
          "caseId",
          "status",
          "ownerEmail",
          "ownerName",
          "categoryKey",
          "queue",
          "labels",
          "team",
          "lastMessageBy",
          "updatedAt",
          "hasMessage",
          "msgType",
          "msgText",
          "authorName",
          "hasMove",
          "moveText",
          "moveAt",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          action: {
            type: "string",
          },
          now: {
            type: "number",
          },
          status: {
            type: "string",
          },
          categoryKey: {
            type: "string",
          },
          queue: {
            type: "string",
          },
          labels: {
            type: "array",
            items: {
              type: "string",
            },
          },
          reason: {
            type: "string",
          },
          teams: {
            type: "array",
            items: {
              type: "string",
            },
          },
          caseTeams: {
            type: "array",
            items: {
              type: "object",
            },
          },
          categories: {
            type: "array",
            items: {
              type: "object",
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef me = s(v('email')).toLowerCase()\ndef myName = s(v('name')) ?: me\ndef action = s(v('action'))\nlong now = (v('now') as Number).longValue()\ndef row = (v('rows') instanceof List ? v('rows') : []).find { it instanceof Map && it.properties instanceof Map }\nif (row == null) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case does not exist.')\ndef p = row.properties\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it } as Set\nif (!(s(p.categoryKey) in teams)) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef teamNames = [:]\n(v('caseTeams') instanceof List ? v('caseTeams') : []).each { r -> if (r instanceof Map && r.properties instanceof Map) { def k = s(r.properties.categoryKey); if (k && !teamNames.containsKey(k)) teamNames[k] = s(r.properties.teamName) } }\ndef categoryLabels = [:]\n(v('categories') instanceof List ? v('categories') : []).each { r -> if (r instanceof Map && r.properties instanceof Map) { def k = s(r.properties.categoryKey); if (k && !categoryLabels.containsKey(k)) categoryLabels[k] = s(r.properties.label) } }\ndef team = s(p.team)\ndef status = s(p.status)\ndef ownerEmail = s(p.ownerEmail)\ndef ownerName = s(p.ownerName)\ndef categoryKey = s(p.categoryKey)\ndef queue = s(p.queue)\ndef labels = p.labels instanceof List ? p.labels.collect { s(it) } : []\ndef resolvedAt = p.resolvedAt instanceof Number ? (p.resolvedAt as Number).longValue() : null\ndef lastBy = s(p.lastMessageBy) ?: 'SYSTEM'\ndef routingWhy = p.routingWhy == null ? null : p.routingWhy.toString()\ndef moveText = ''\ndef msgType = ''\ndef msgText = ''\nif (action == 'pick_up') {\n  if (status == 'RESOLVED') throw new IllegalArgumentException('ERIN_INVALID_INPUT: Reopen the case before picking it up.')\n  ownerEmail = me; ownerName = myName\n  msgType = 'SYSTEM'; msgText = myName + ' joined'\n} else if (action == 'set_status') {\n  def target = s(v('status')).toUpperCase()\n  if (!(target in ['IN_PROGRESS', 'ACTION_NEEDED', 'IN_REVIEW'])) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Status must be IN_PROGRESS, ACTION_NEEDED or IN_REVIEW.')\n  if (status == 'RESOLVED') throw new IllegalArgumentException('ERIN_INVALID_INPUT: Reopen the case before changing its status.')\n  status = target\n} else if (action == 'resolve') {\n  if (status == 'RESOLVED') throw new IllegalArgumentException('ERIN_INVALID_INPUT: The case is already resolved.')\n  status = 'RESOLVED'; resolvedAt = now\n  msgType = 'SYSTEM'; msgText = 'Resolved by ' + myName\n} else if (action == 'reopen') {\n  if (status != 'RESOLVED') throw new IllegalArgumentException('ERIN_INVALID_INPUT: Only a resolved case can be reopened.')\n  status = 'IN_PROGRESS'; resolvedAt = null\n  msgType = 'SYSTEM'; msgText = 'Reopened'\n} else if (action == 'relabel') {\n  def reason = s(v('reason'))\n  if (!reason) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Give a reason for the relabel.')\n  if (reason.length() > 1000) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the reason under 1000 characters.')\n  def newKey = s(v('categoryKey')).toLowerCase() ?: categoryKey\n  if (!(newKey ==~ /[a-z0-9_]{1,40}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That category is not valid.')\n  def newQueue = s(v('queue')) ?: queue\n  def routed = ''\n  if (newKey != categoryKey) { routed = teamNames[newKey] ?: 'Unassigned'; newQueue = routed }\n  if (newQueue.length() > 100) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That queue is not valid.')\n  def allowed = ['Hardship', 'Sensitive', 'Urgent', 'Site calendar']\n  def newLabels = v('labels') instanceof List ? v('labels').collect { s(it) }.findAll { it }.unique() : labels\n  def bad = newLabels.find { !(it in allowed) }\n  if (bad != null) throw new IllegalArgumentException(('ERIN_INVALID_INPUT: Unknown label ' + bad + '.').toString())\n  def describe = { String k, String q, List l -> k + ' · ' + q + (l ? ' · ' + l.join(', ') : '') }\n  msgType = 'INTERNAL_NOTE'\n  msgText = 'Relabelled: ' + describe(categoryKey, queue, labels) + ' → ' + describe(newKey, newQueue, newLabels) + '. Reason: ' + reason\n  if (routed) {\n    msgText = msgText + '. Queue and team set to ' + routed + (routed == 'Unassigned' ? ' (no case team for ' + newKey + ')' : '') + '.'; team = routed\n    def catLabel = categoryLabels[newKey] ?: newKey\n    ownerEmail = ''; ownerName = ''\n    if (status != 'RESOLVED') status = 'RECEIVED'\n    routingWhy = 'Moved to the ' + routed + ' for ' + catLabel\n    moveText = 'Moved to the ' + routed + '. A PEC expert from that team will join this chat.'\n    lastBy = 'SYSTEM'\n  }\n  categoryKey = newKey; queue = newQueue; labels = newLabels\n}\nif (msgType == 'SYSTEM') lastBy = 'SYSTEM'\nresult = [caseId: s(row.id), status: status, ownerEmail: ownerEmail, ownerName: ownerName, categoryKey: categoryKey, queue: queue, labels: labels,\n  resolvedAt: resolvedAt, team: team, lastMessageBy: lastBy, updatedAt: now, hasMessage: msgType != '', msgType: msgType, msgText: msgText.toString(), authorName: myName,\n  routingWhy: routingWhy == null ? null : routingWhy.toString(), hasMove: moveText != '', moveText: moveText.toString(), moveAt: now + 1]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: allowPecExpertsOnly.result.email,
        name: checkTheCallerS.name,
        action: allowPecExpertsOnly.result.action,
        now: RUN.currentTime,
        status: t.status,
        categoryKey: t.categoryKey,
        queue: t.queue,
        labels: t.labels.map((v) => v),
        reason: t.reason,
        teams: readTheCallerS.categoryKeys.map((v) => v),
        caseTeams: readTheActiveCase.objects.map((v) => v),
        categories: readTheIntakeCategory.objects.map((v) => v),
        rows: readTheCase.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Update the case
    op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
      recordId: workOutTheNew.result.caseId,
      writeThroughSessionVariables: false,
      object_type: "OBJ_erin_case",
      skipIfBlank: false,
      skipPermissionCheck: false,
      updateFields: [
        {
          fieldName: "properties.status",
          actionType: "SET",
          setValue: workOutTheNew.result.status,
        },
        {
          fieldName: "properties.ownerEmail",
          actionType: "SET",
          setValue: workOutTheNew.result.ownerEmail,
        },
        {
          fieldName: "properties.ownerName",
          actionType: "SET",
          setValue: workOutTheNew.result.ownerName,
        },
        {
          fieldName: "properties.categoryKey",
          actionType: "SET",
          setValue: workOutTheNew.result.categoryKey,
        },
        {
          fieldName: "properties.queue",
          actionType: "SET",
          setValue: workOutTheNew.result.queue,
        },
        {
          fieldName: "properties.labels",
          actionType: "SET",
          setValue: workOutTheNew.result.labels,
        },
        {
          fieldName: "properties.resolvedAt",
          actionType: "SET",
          setValue: workOutTheNew.result.resolvedAt,
        },
        {
          fieldName: "properties.team",
          actionType: "SET",
          setValue: workOutTheNew.result.team,
        },
        {
          fieldName: "properties.lastMessageBy",
          actionType: "SET",
          setValue: workOutTheNew.result.lastMessageBy,
        },
        {
          fieldName: "properties.updatedAt",
          actionType: "SET",
          setValue: workOutTheNew.result.updatedAt,
        },
        {
          fieldName: "properties.routingWhy",
          actionType: "SET",
          setValue: workOutTheNew.result.routingWhy,
        },
      ],
      skipSchemaValidation: true,
      unsetIfNull: true,
    }, { disableLogging: false });
    // Does the action add a thread message?
    if (and(
      eq(workOutTheNew.result.hasMessage, true),
    )) {
      // Write the system or internal message
      op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
        useRawPayload: false,
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case_message",
        skipIfBlank: false,
        inlineRefresh: false,
        record: {
          caseId: workOutTheNew.result.caseId,
          authorType: workOutTheNew.result.msgType,
          authorEmail: allowPecExpertsOnly.result.email,
          authorName: workOutTheNew.result.authorName,
          text: workOutTheNew.result.msgText,
          createdAt: workOutTheNew.result.updatedAt,
        },
        skipSchemaValidation: false,
        useUuid: false,
        batching: false,
      }, { disableLogging: false });
    }
    // Did the relabel move the case to another category's team?
    if (and(
      eq(workOutTheNew.result.hasMove, true),
    )) {
      // Tell the employee the case moved team
      op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
        useRawPayload: false,
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case_message",
        skipIfBlank: false,
        inlineRefresh: false,
        record: {
          caseId: workOutTheNew.result.caseId,
          authorType: "SYSTEM",
          authorEmail: "",
          authorName: "Astra",
          text: workOutTheNew.result.moveText,
          createdAt: workOutTheNew.result.moveAt,
        },
        skipSchemaValidation: false,
        useUuid: false,
        batching: false,
      }, { disableLogging: false });
    }
    // Return the updated case
    return {
      case: {
        id: workOutTheNew.result.caseId,
        status: workOutTheNew.result.status,
        ownerName: workOutTheNew.result.ownerName,
        categoryKey: workOutTheNew.result.categoryKey,
        queue: workOutTheNew.result.queue,
        labels: workOutTheNew.result.labels.map((v) => v),
      },
    };
  },
);
