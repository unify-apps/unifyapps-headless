import { automation, callable, op, RUN, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | List PEC Cases",
    description: "Lists cases for the PEC board, newest first (at most 200): all cases, or only those the signed-in expert owns (scope mine), filtered by a search on case number, title or employee name. Each case gets its board column (resolved_today, past_target, waiting_on_employee, needs_reply, new_from_erin, in_progress; older resolved cases are resolved), plus open, past target, raised and resolved in the last 7 days. Caller must be PEC_EXPERT (Assurant Astra | Get My Role); only cases whose categoryKey is in the caller's case teams (Assurant Astra | Get My Case Teams) are listed and counted, so no teams means no cases. Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
          cases: {
            type: "array",
            title: "Cases",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                caseNumber: {
                  type: "string",
                },
                title: {
                  type: "string",
                },
                categoryKey: {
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
                ownerName: {
                  type: "string",
                },
                labels: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },
                targetAt: {
                  type: "number",
                },
                updatedAt: {
                  type: "number",
                },
                column: {
                  type: "string",
                },
                createdAt: {
                  type: "number",
                },
                resolvedAt: {
                  type: "number",
                },
              },
            },
          },
          kpis: {
            type: "object",
            title: "KPIs",
            properties: {
              open: {
                type: "number",
              },
              pastTarget: {
                type: "number",
              },
              raisedLast7Days: {
                type: "number",
              },
              resolvedLast7Days: {
                type: "number",
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          scope: {
            type: "string",
            title: "Scope",
            enum: [
              "all",
              "mine",
            ],
          },
          search: {
            type: "string",
            title: "Search",
          },
        },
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
    // Allow PEC experts only, and check scope and search
    const allowPecExpertsOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          scope: {
            type: "string",
          },
          search: {
            type: "string",
          },
        },
        required: [
          "email",
          "scope",
          "search",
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
          scope: {
            type: "string",
          },
          search: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (role != 'PEC_EXPERT' || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef scope = (v('scope') ?: '').toString().trim().toLowerCase()\nif (!scope) scope = 'all'\nif (!(scope in ['all', 'mine'])) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Scope must be all or mine.')\ndef search = (v('search') ?: '').toString().trim()\nif (search.length() > 100) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the search under 100 characters.')\nresult = [email: email, scope: scope, search: search]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        scope: t.scope,
        search: t.search,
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
    // Hold the cases read for the board
    const holdTheCasesRead = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      rows: [],
    }, { disableLogging: false });
    // Only the caller's own cases?
    if (and(
      eq(allowPecExpertsOnly.result.scope, "mine"),
    )) {
      // Read the cases the caller owns, newest first
      const readTheCasesThe = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_ownerEmail", allowPecExpertsOnly.result.email),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_erin_case",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "properties_updatedAt",
            order: "DESC",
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
          "properties.caseNumber",
          "properties.title",
          "properties.categoryKey",
          "properties.status",
          "properties.queue",
          "properties.employeeName",
          "properties.ownerEmail",
          "properties.ownerName",
          "properties.labels",
          "properties.lastMessageBy",
          "properties.targetAt",
          "properties.createdAt",
          "properties.updatedAt",
          "properties.resolvedAt",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
      // Keep the caller's cases
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: holdTheCasesRead.rows,
            value: readTheCasesThe.objects,
          },
        ],
      }, { disableLogging: false });
    } else {
      // Read all cases, newest first
      const readAllCasesNewest = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_erin_case",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "properties_updatedAt",
            order: "DESC",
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
          "properties.caseNumber",
          "properties.title",
          "properties.categoryKey",
          "properties.status",
          "properties.queue",
          "properties.employeeName",
          "properties.ownerEmail",
          "properties.ownerName",
          "properties.labels",
          "properties.lastMessageBy",
          "properties.targetAt",
          "properties.createdAt",
          "properties.updatedAt",
          "properties.resolvedAt",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
      // Keep all cases
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: holdTheCasesRead.rows,
            value: readAllCasesNewest.objects,
          },
        ],
      }, { disableLogging: false });
    }
    // Search, place each case in its column and count the KPIs
    const searchPlaceEachCase = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          cases: {
            type: "array",
            items: {
              type: "object",
            },
          },
          kpis: {
            type: "object",
          },
        },
        required: [
          "cases",
          "kpis",
        ],
      },
      input: {
        type: "object",
        properties: {
          now: {
            type: "number",
          },
          timezone: {
            type: "string",
          },
          search: {
            type: "string",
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef n = { Object o -> o instanceof Number ? (o as Number).longValue() : null }\nlong now = (v('now') as Number).longValue()\ndef zone\ntry { zone = java.time.ZoneId.of(s(v('timezone')) ?: 'UTC') } catch (Exception e) { zone = java.time.ZoneId.of('UTC') }\ndef today = java.time.Instant.ofEpochMilli(now).atZone(zone).toLocalDate()\nlong weekAgo = now - 7L * 24 * 60 * 60 * 1000\ndef q = s(v('search')).toLowerCase()\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it } as Set\ndef cases = []\nint open = 0, pastTarget = 0, raised7 = 0, resolved7 = 0\n(v('rows') instanceof List ? v('rows') : []).each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  def p = r.properties\n  if (!(s(p.categoryKey) in teams)) return\n  if (q && !(s(p.caseNumber).toLowerCase().contains(q) || s(p.title).toLowerCase().contains(q) || s(p.employeeName).toLowerCase().contains(q))) return\n  def status = s(p.status)\n  def targetAt = n(p.targetAt)\n  def resolvedAt = n(p.resolvedAt)\n  def createdAt = n(p.createdAt)\n  boolean resolved = status == 'RESOLVED'\n  boolean late = !resolved && targetAt != null && targetAt < now\n  def column\n  if (resolved) column = (resolvedAt != null && java.time.Instant.ofEpochMilli(resolvedAt).atZone(zone).toLocalDate() == today) ? 'resolved_today' : 'resolved'\n  else if (status == 'ACTION_NEEDED') column = 'waiting_on_employee'\n  else if (late) column = 'past_target'\n  else if (s(p.lastMessageBy) == 'EMPLOYEE') column = 'needs_reply'\n  else if (status == 'RECEIVED' && !s(p.ownerEmail)) column = 'new_from_erin'\n  else column = 'in_progress'\n  if (!resolved) open++\n  if (late) pastTarget++\n  if (createdAt != null && createdAt >= weekAgo) raised7++\n  if (resolved && resolvedAt != null && resolvedAt >= weekAgo) resolved7++\n  cases << [id: s(r.id), caseNumber: s(p.caseNumber), title: s(p.title), categoryKey: s(p.categoryKey), status: status, queue: s(p.queue),\n    employeeName: s(p.employeeName), ownerName: s(p.ownerName), labels: (p.labels instanceof List ? p.labels.collect { s(it) } : []),\n    targetAt: targetAt, updatedAt: n(p.updatedAt), column: column, createdAt: createdAt, resolvedAt: resolvedAt]\n}\nresult = [cases: cases, kpis: [open: open, pastTarget: pastTarget, raisedLast7Days: raised7, resolvedLast7Days: resolved7]]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        now: RUN.currentTime,
        timezone: RUN.timezone,
        search: allowPecExpertsOnly.result.search,
        teams: readTheCallerS.categoryKeys.map((v) => v),
        rows: holdTheCasesRead.rows.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the board
    return {
      cases: searchPlaceEachCase.result.cases.map((v) => ({
        id: v.id,
        caseNumber: v.caseNumber,
        title: v.title,
        categoryKey: v.categoryKey,
        status: v.status,
        queue: v.queue,
        employeeName: v.employeeName,
        ownerName: v.ownerName,
        labels: {
          "ua:type": "mappedArray",
          source: v.labels,
          items: v.labels[0],
        },
        targetAt: v.targetAt,
        updatedAt: v.updatedAt,
        column: v.column,
        createdAt: v.createdAt,
        resolvedAt: v.resolvedAt,
      })),
      kpis: {
        open: searchPlaceEachCase.result.kpis.open,
        pastTarget: searchPlaceEachCase.result.kpis.pastTarget,
        raisedLast7Days: searchPlaceEachCase.result.kpis.raisedLast7Days,
        resolvedLast7Days: searchPlaceEachCase.result.kpis.resolvedLast7Days,
      },
    };
  },
);
