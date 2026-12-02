import { automation, callable, op, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | List My Direct Reports",
    description: "Lists the signed-in employee's ACTIVE direct reports from Assurant Astra | Reporting Line, sorted by name, for Raise for someone. The manager is always the caller from the server session. Caller must be EMPLOYEE (Assurant Astra | Get My Role). Fails with ERIN_NOT_ALLOWED.",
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
          reports: {
            type: "array",
            title: "Reports",
            items: {
              type: "object",
              properties: {
                email: {
                  type: "string",
                },
                name: {
                  type: "string",
                },
                country: {
                  type: "string",
                },
              },
            },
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
    // Read the caller's active direct reports
    const readTheCallerS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_managerEmail", allowEmployeesOnly.result.email),
        eq("properties_status", "ACTIVE"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_reporting_line",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [
        {
          field: "properties_reportName",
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
        "properties.reportEmail",
        "properties.reportName",
        "properties.reportCountry",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Return the direct reports
    return {
      reports: readTheCallerS.objects.map((v) => ({
        email: v.properties.reportEmail,
        name: v.properties.reportName,
        country: v.properties.reportCountry,
      })),
    };
  },
);
