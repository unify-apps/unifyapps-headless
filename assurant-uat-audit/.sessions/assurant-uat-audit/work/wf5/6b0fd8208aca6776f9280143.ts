import { automation, callable, op, TRIGGER, and, eq, isIn, ne, notIn } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | List Employee Earlier Cases",
    description: "For the PEC expert's case view: lists the employee's other cases (this case left out), newest update first, at most 10, and only those whose categoryKey is in the caller's case teams (Assurant Astra | Get My Case Teams); hiddenCount says how many of the employee's other cases belong to other teams, with no details. Only a PEC_EXPERT whose case teams include this case's category may call it. Writes nothing. Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
                updatedAt: {
                  type: "number",
                },
                resolvedAt: {
                  type: "number",
                },
              },
            },
          },
          hiddenCount: {
            type: "number",
            title: "Hidden count",
            description: "How many of the employee's other cases belong to other teams",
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
    // Allow PEC experts only, and check the case id
    const allowPecExpertsOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
          },
        },
        required: [
          "caseId",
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
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim()\nif (role != 'PEC_EXPERT' || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef caseId = (v('caseId') ?: '').toString().trim()\nif (!caseId) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a case first.')\nif (!(caseId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case id is not valid.')\nresult = [caseId: caseId]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        caseId: t.caseId,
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
        "properties.categoryKey",
        "properties.employeeEmail",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Check the case's category is one of the caller's case teams
    const checkTheCaseS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          employeeEmail: {
            type: "string",
          },
          teams: {
            type: "array",
            items: {
              type: "string",
            },
          },
        },
        required: [
          "employeeEmail",
          "teams",
        ],
      },
      input: {
        type: "object",
        properties: {
          caseId: {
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef caseId = s(v('caseId'))\ndef row = (v('rows') instanceof List ? v('rows') : []).find { it instanceof Map && it.properties instanceof Map && s(it.id) == caseId }\nif (row == null) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case does not exist.')\ndef p = row.properties\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it }.unique()\nif (!(s(p.categoryKey) in teams)) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef emp = s(p.employeeEmail)\nresult = [employeeEmail: (emp ?: '__no_employee__'), teams: teams]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        caseId: allowPecExpertsOnly.result.caseId,
        teams: readTheCallerS.categoryKeys.map((v) => v),
        rows: readTheCase.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the employee's other cases in the caller's teams, newest first
    const readTheEmployeeS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_employeeEmail", checkTheCaseS.result.employeeEmail),
        ne("id", allowPecExpertsOnly.result.caseId),
        isIn("properties_categoryKey", checkTheCaseS.result.teams),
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
        limit: 10,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "properties.caseNumber",
        "properties.title",
        "properties.categoryKey",
        "properties.status",
        "properties.updatedAt",
        "properties.resolvedAt",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Count the employee's other cases that belong to other teams
    const countTheEmployeeS = op("storage_by_unifyapps", "storage_by_unifyapps_count_records", {
      triggerInputCondition: and(
        eq("properties_employeeEmail", checkTheCaseS.result.employeeEmail),
        ne("id", allowPecExpertsOnly.result.caseId),
        notIn("properties_categoryKey", checkTheCaseS.result.teams),
      ),
      object_type: "OBJ_erin_case",
    }, { disableLogging: false });
    // Return the earlier cases and how many were hidden
    return {
      cases: readTheEmployeeS.objects.map((v) => ({
        id: v.id,
        caseNumber: v.properties.caseNumber,
        title: v.properties.title,
        categoryKey: v.properties.categoryKey,
        status: v.properties.status,
        updatedAt: v.properties.updatedAt,
        resolvedAt: v.properties.resolvedAt,
      })),
      hiddenCount: countTheEmployeeS.count,
    };
  },
);
