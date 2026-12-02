import { automation, callable, op, TRIGGER, eq, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | List My Cases",
    description: "Lists the cases where the signed-in employee is the employee or the raiser, newest first (at most 100), each with its My cases group (waiting_on_you, open, raised_for_others, raised_for_you, resolved), and the count of cases not resolved. Each case also carries relation (SELF, FOR_REPORTEE, FOR_ME), employeeEmail, raisedByEmail and resolvedAt (epoch ms, null when not resolved). Caller must be EMPLOYEE (Assurant Astra | Get My Role). Fails with ERIN_NOT_ALLOWED.",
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
                raisedByName: {
                  type: "string",
                },
                ownerName: {
                  type: "string",
                },
                updatedAt: {
                  type: "number",
                },
                group: {
                  type: "string",
                },
                relation: {
                  type: "string",
                },
                employeeEmail: {
                  type: "string",
                },
                raisedByEmail: {
                  type: "string",
                },
                resolvedAt: {
                  type: "number",
                },
              },
            },
          },
          openCount: {
            type: "number",
            title: "Open Count",
          },
        },
      },
      setup: {
        type: "object",
        properties: {},
      },
    }),
  },
  () => {
    // Check the caller's Astra role
    const checkTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0d7d267020df4e2fabbd6e",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Allow employees only
    const allowEmployeesOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
        },
        required: [
          "email",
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
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (role != 'EMPLOYEE' || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\nresult = [email: email]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
      },
    }, { disableLogging: false });
    // Read the caller's cases, newest first
    const readTheCallerS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: or(
        eq("properties_employeeEmail", allowEmployeesOnly.result.email),
        eq("properties_raisedByEmail", allowEmployeesOnly.result.email),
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
        limit: 100,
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
        "properties.employeeEmail",
        "properties.employeeName",
        "properties.raisedByEmail",
        "properties.raisedByName",
        "properties.ownerName",
        "properties.updatedAt",
        "properties.resolvedAt",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Group the cases for My cases
    const groupTheCasesFor = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          cases: {
            type: "array",
            items: {
              type: "object",
            },
          },
          openCount: {
            type: "number",
          },
        },
        required: [
          "cases",
          "openCount",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef me = s(v('email')).toLowerCase()\ndef cases = []\nint open = 0\n(v('rows') instanceof List ? v('rows') : []).each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  def p = r.properties\n  def emp = s(p.employeeEmail).toLowerCase()\n  def raiser = s(p.raisedByEmail).toLowerCase()\n  if (emp != me && raiser != me) return\n  def status = s(p.status)\n  def group\n  if (status == 'RESOLVED') group = 'resolved'\n  else if (status == 'ACTION_NEEDED' && emp == me) group = 'waiting_on_you'\n  else if (raiser == me && emp != me) group = 'raised_for_others'\n  else if (emp == me && raiser != me) group = 'raised_for_you'\n  else group = 'open'\n  if (status != 'RESOLVED') open++\n  def relation\n  if (emp == me && (raiser == me || raiser == '')) relation = 'SELF'\n  else if (raiser == me && emp != me) relation = 'FOR_REPORTEE'\n  else relation = 'FOR_ME'\n  cases << [id: s(r.id), caseNumber: s(p.caseNumber), title: s(p.title), categoryKey: s(p.categoryKey), status: status, queue: s(p.queue),\n    employeeName: s(p.employeeName), raisedByName: s(p.raisedByName), ownerName: s(p.ownerName),\n    updatedAt: (p.updatedAt instanceof Number ? p.updatedAt : 0), group: group,\n    relation: relation, employeeEmail: s(p.employeeEmail), raisedByEmail: s(p.raisedByEmail), resolvedAt: (p.resolvedAt instanceof Number ? p.resolvedAt : null)]\n}\nresult = [cases: cases, openCount: open]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: allowEmployeesOnly.result.email,
        rows: readTheCallerS.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the caller's cases
    return {
      cases: groupTheCasesFor.result.cases.map((v) => ({
        id: v.id,
        caseNumber: v.caseNumber,
        title: v.title,
        categoryKey: v.categoryKey,
        status: v.status,
        queue: v.queue,
        employeeName: v.employeeName,
        raisedByName: v.raisedByName,
        ownerName: v.ownerName,
        updatedAt: v.updatedAt,
        group: v.group,
        relation: v.relation,
        employeeEmail: v.employeeEmail,
        raisedByEmail: v.raisedByEmail,
        resolvedAt: v.resolvedAt,
      })),
      openCount: groupTheCasesFor.result.openCount,
    };
  },
);
