import { automation, callable, op, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Get Live Intake Questions",
    description: "Returns the live intake questions of one category (ACTIVE, isLive, from the published `live` copy) for country ALL or the employee's country, sorted by live order. Caller must be EMPLOYEE or PEC_EXPERT (Assurant Astra | Get My Role). The employee is the signed-in user, or, when forEmail is given, one of their ACTIVE direct reports (Reporting Line); the country comes from Assurant RBAC | Get User Attributes of that employee. Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
          questions: {
            type: "array",
            title: "Questions",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                text: {
                  type: "string",
                },
                answerType: {
                  type: "string",
                },
                choices: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },
                mandatory: {
                  type: "boolean",
                },
                order: {
                  type: "number",
                },
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          categoryKey: {
            type: "string",
            title: "Category Key",
          },
          forEmail: {
            type: "string",
            title: "For Email",
            description: "Empty for self. A direct report's email, to read the questions for that person's country.",
          },
        },
        required: [
          "categoryKey",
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
    // Allow employees and PEC experts, and check the category key
    const allowEmployeesAndPec = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          categoryKey: {
            type: "string",
          },
          isSelf: {
            type: "boolean",
          },
          reportKey: {
            type: "string",
          },
        },
        required: [
          "email",
          "categoryKey",
          "isSelf",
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
          categoryKey: {
            type: "string",
          },
          forEmail: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (!(role in ['EMPLOYEE', 'PEC_EXPERT']) || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef key = (v('categoryKey') ?: '').toString().trim().toLowerCase()\nif (!key) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a category first.')\nif (!(key ==~ /[a-z0-9_]{1,40}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That category is not valid.')\ndef forEmail = (v('forEmail') ?: '').toString().trim().toLowerCase()\nif (forEmail && !(forEmail ==~ /[^@\\s]+@[^@\\s]+\\.[^@\\s]+/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That email address is not valid.')\ndef isSelf = !forEmail || forEmail == email\nresult = [email: email, categoryKey: key, isSelf: isSelf, reportKey: isSelf ? '__self__' : forEmail]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        categoryKey: t.categoryKey,
        forEmail: t.forEmail,
      },
    }, { disableLogging: false });
    // Read the caller's ACTIVE reporting line to the employee (none when asking for self)
    const readTheCallerS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_managerEmail", allowEmployeesAndPec.result.email),
        eq("properties_reportEmail", allowEmployeesAndPec.result.reportKey),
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
        "properties.status",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Work out whose country applies: the caller, or their direct report
    const workOutWhoseCountry = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          employeeEmail: {
            type: "string",
          },
        },
        required: [
          "employeeEmail",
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
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef isSelf = v('isSelf') == true\ndef rows = v('rows') instanceof List ? v('rows') : []\ndef email = (v('email') ?: '').toString()\ndef employeeEmail = email\nif (!isSelf) {\n  def row = rows.find { it instanceof Map && it.properties instanceof Map && (it.properties.status ?: '') == 'ACTIVE' && (it.properties.managerEmail ?: '').toString().toLowerCase() == email }\n  if (row == null) throw new IllegalStateException('ERIN_NOT_ALLOWED: You can only raise a case for your own direct reports.')\n  employeeEmail = (row.properties.reportEmail ?: '').toString().trim().toLowerCase()\n}\nresult = [employeeEmail: employeeEmail]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        isSelf: allowEmployeesAndPec.result.isSelf,
        email: allowEmployeesAndPec.result.email,
        rows: readTheCallerS.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the employee's country (the caller's, or their direct report's)
    const readTheEmployeeS = op("callables", "callables_call_automation", {
      automationId: "6b09e72a7eb7be14932f30ad",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {
        email: workOutWhoseCountry.result.employeeEmail,
      },
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Read the live questions of the category
    const readTheLiveQuestions = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_status", "ACTIVE"),
        eq("properties_categoryKey", allowEmployeesAndPec.result.categoryKey),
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
    // Keep the questions for ALL or the caller's country, in live order
    const keepTheQuestionsFor = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          questions: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "questions",
        ],
      },
      input: {
        type: "object",
        properties: {
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
          attributes: {
            type: "object",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef attrs = v('attributes') instanceof Map ? v('attributes') : [:]\ndef country = (attrs.Country ?: '').toString().trim().toLowerCase()\ndef list = v('rows') instanceof List ? v('rows') : []\ndef out = []\nlist.each { r ->\n  def live = (r instanceof Map && r.properties instanceof Map && r.properties.live instanceof Map) ? r.properties.live : null\n  if (live == null) return\n  def c = (live.country ?: '').toString().trim().toLowerCase()\n  if (!(c == 'all' || (country && c == country))) return\n  def ch = live.choices instanceof List ? live.choices.collect { it == null ? '' : it.toString() } : []\n  def ord = live.order instanceof Number ? live.order : 0\n  out << [id: r.id.toString(), text: (live.text ?: '').toString(), answerType: (live.answerType ?: 'TEXT').toString(), choices: ch, mandatory: live.mandatory == true, order: ord]\n}\nout.sort { a, b -> (a.order as double) <=> (b.order as double) }\nresult = [questions: out]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: readTheLiveQuestions.objects.map((v) => v),
        attributes: readTheEmployeeS.attributes,
      },
    }, { disableLogging: false });
    // Return the live questions
    return {
      questions: keepTheQuestionsFor.result.questions.map((v) => ({
        id: v.id,
        text: v.text,
        answerType: v.answerType,
        choices: {
          "ua:type": "mappedArray",
          source: v.choices,
          items: v.choices[0],
        },
        mandatory: v.mandatory,
        order: v.order,
      })),
    };
  },
);
