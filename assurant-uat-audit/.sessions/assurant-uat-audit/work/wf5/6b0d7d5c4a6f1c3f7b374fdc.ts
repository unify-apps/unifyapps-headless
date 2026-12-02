import { automation, callable, op, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Get Case",
    description: "Returns one case and its messages in time order. A PEC_EXPERT may open a case only when its categoryKey is in their case teams (Assurant Astra | Get My Case Teams), else ERIN_NOT_ALLOWED, and also gets INTERNAL_NOTE messages and the employee's demo Workday facts (made-up values picked from the employee's email; only Country is the real value, read from Assurant RBAC | Get User Attributes); an EMPLOYEE may open only a case where they are the employee or the raiser, and never sees internal notes. Each message carries its attachments ({name, url, contentType, size}; [] when none), so an internal note's files reach PEC experts only. Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
              title: {
                type: "string",
              },
              description: {
                type: "string",
              },
              categoryKey: {
                type: "string",
              },
              subcategory: {
                type: "string",
              },
              queue: {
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
              ownerEmail: {
                type: "string",
              },
              ownerName: {
                type: "string",
              },
              notifyEmployee: {
                type: "boolean",
              },
              intakeAnswers: {
                type: "array",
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
              lastMessageBy: {
                type: "string",
              },
              targetAt: {
                type: "number",
              },
              createdAt: {
                type: "number",
              },
              updatedAt: {
                type: "number",
              },
              resolvedAt: {
                type: "number",
              },
            },
          },
          messages: {
            type: "array",
            title: "Messages",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                authorType: {
                  type: "string",
                },
                authorName: {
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
                createdAt: {
                  type: "number",
                },
              },
            },
          },
          workday: {
            type: "object",
            title: "Workday",
            description: "Demo Workday facts of the employee: made-up values picked from their email, with their real Country; empty unless the caller is a PEC expert",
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
    // Allow employees and PEC experts, and check the case id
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
        },
        required: [
          "email",
          "isPec",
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (!(role in ['EMPLOYEE', 'PEC_EXPERT']) || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef caseId = (v('caseId') ?: '').toString().trim()\nif (!caseId) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a case first.')\nif (!(caseId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case id is not valid.')\nresult = [email: email, isPec: role == 'PEC_EXPERT', caseId: caseId]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        caseId: t.caseId,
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
      includeTotalCount: false,
    }, { disableLogging: false });
    // Check the caller may open this case
    const checkTheCallerMay = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          case: {
            type: "object",
          },
          employeeEmail: {
            type: "string",
          },
        },
        required: [
          "case",
          "employeeEmail",
        ],
      },
      input: {
        type: "object",
        properties: {
          isPec: {
            type: "boolean",
          },
          email: {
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef isPec = v('isPec') == true\ndef me = s(v('email')).toLowerCase()\ndef row = (v('rows') instanceof List ? v('rows') : []).find { it instanceof Map && it.properties instanceof Map }\nif (row == null) {\n  if (isPec) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case does not exist.')\n  throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\n}\ndef p = row.properties\ndef emp = s(p.employeeEmail).toLowerCase()\ndef raiser = s(p.raisedByEmail).toLowerCase()\nif (!isPec && emp != me && raiser != me) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it } as Set\nif (isPec && !(s(p.categoryKey) in teams)) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef num = { Object o -> o instanceof Number ? o : null }\ndef c = [id: s(row.id), caseNumber: s(p.caseNumber), title: s(p.title), description: s(p.description), categoryKey: s(p.categoryKey),\n  subcategory: s(p.subcategory), queue: s(p.queue), routingWhy: s(p.routingWhy),\n  labels: (p.labels instanceof List ? p.labels.collect { s(it) } : []), country: s(p.country), status: s(p.status),\n  employeeEmail: emp, employeeName: s(p.employeeName), raisedByEmail: raiser, raisedByName: s(p.raisedByName),\n  ownerEmail: s(p.ownerEmail), ownerName: s(p.ownerName), notifyEmployee: p.notifyEmployee == true,\n  intakeAnswers: (p.intakeAnswers instanceof List ? p.intakeAnswers.findAll { it instanceof Map }.collect { [questionId: s(it.questionId), question: s(it.question), answer: s(it.answer)] } : []),\n  lastMessageBy: s(p.lastMessageBy), targetAt: num(p.targetAt), createdAt: num(p.createdAt), updatedAt: num(p.updatedAt), resolvedAt: num(p.resolvedAt)]\nresult = ['case': c, employeeEmail: emp]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        isPec: allowEmployeesAndPec.result.isPec,
        email: allowEmployeesAndPec.result.email,
        teams: startWithNoCase.categoryKeys.map((v) => v),
        rows: readTheCase.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the case messages in time order
    const readTheCaseMessages = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_caseId", allowEmployeesAndPec.result.caseId),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case_message",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [
        {
          field: "properties_createdAt",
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
      includeTotalCount: false,
    }, { disableLogging: false });
    // Keep internal notes for PEC experts only
    const keepInternalNotesFor = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          messages: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "messages",
        ],
      },
      input: {
        type: "object",
        properties: {
          isPec: {
            type: "boolean",
          },
          caseId: {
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef linkOk = { String u -> def low = u.toLowerCase(); u && (!(low ==~ /[a-z][a-z0-9+.-]*:.*/) || low.startsWith('https://') || low.startsWith('http://')) }\ndef isPec = v('isPec') == true\ndef caseId = s(v('caseId'))\ndef out = []\n(v('rows') instanceof List ? v('rows') : []).each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  def p = r.properties\n  if (s(p.caseId) != caseId) return\n  def type = s(p.authorType)\n  if (type == 'INTERNAL_NOTE' && !isPec) return\n  def files = (p.attachments instanceof List ? p.attachments.findAll { it instanceof Map && linkOk(s(it.get('url'))) }.collect { [name: s(it.get('name')), url: s(it.get('url')), contentType: s(it.get('contentType')), size: (it.get('size') instanceof Number ? it.get('size') : 0)] } : [])\n  out << [id: s(r.id), authorType: type, authorName: s(p.authorName), text: s(p.text),\n    sources: (p.sources instanceof List ? p.sources.findAll { it instanceof Map }.collect { [documentId: s(it.documentId), title: s(it.title)] } : []),\n    attachments: files,\n    createdAt: (p.createdAt instanceof Number ? p.createdAt : 0)]\n}\nout.sort { a, b -> (a.createdAt as double) <=> (b.createdAt as double) }\nresult = [messages: out]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        isPec: allowEmployeesAndPec.result.isPec,
        caseId: allowEmployeesAndPec.result.caseId,
        rows: readTheCaseMessages.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Start with no Workday facts
    const startWithNoWorkday = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      workday: {},
    }, { disableLogging: false });
    // Is the caller a PEC expert?
    if (and(
      eq(allowEmployeesAndPec.result.isPec, true),
    )) {
      // Read the employee's Workday country
      const readTheEmployeeS = op("callables", "callables_call_automation", {
        automationId: "6b09e72a7eb7be14932f30ad",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          email: checkTheCallerMay.result.employeeEmail,
        },
        executeOnSameVM: false,
      }, { disableLogging: false });
      // Make demo Workday facts from the employee's email
      const makeDemoWorkdayFacts = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            workday: {
              type: "object",
            },
          },
          required: [
            "workday",
          ],
        },
        input: {
          type: "object",
          properties: {
            email: {
              type: "string",
            },
            country: {
              type: "string",
            },
          },
        },
        code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef email = s(v('email')).toLowerCase()\ndef country = s(v('country'))\ndef profiles = [\n  [Company: 'Northwind Financial Services', Grade: '9', MCOM_Leader: 'Maria Lopez', PeopleManager: 'No', EmployeeType: 'Full Time', DeptCostCenter: 'OPS-4102 Operations', CF_TF_Union_Worker: 'No'],\n  [Company: 'Contoso Insurance Group', Grade: '11', MCOM_Leader: 'David Chen', PeopleManager: 'Yes', EmployeeType: 'Full Time', DeptCostCenter: 'FIN-2205 Finance', CF_TF_Union_Worker: 'No'],\n  [Company: 'Fabrikam Mutual', Grade: '8', MCOM_Leader: 'Priya Nair', PeopleManager: 'No', EmployeeType: 'Fixed Term', DeptCostCenter: 'CLM-3310 Claims', CF_TF_Union_Worker: 'Yes'],\n  [Company: 'Tailspin Health Partners', Grade: '10', MCOM_Leader: 'James Okafor', PeopleManager: 'Yes', EmployeeType: 'Part Time', DeptCostCenter: 'HR-1207 People Services', CF_TF_Union_Worker: 'No'],\n  [Company: 'Woodgrove Benefits Ltd.', Grade: '12', MCOM_Leader: 'Elena Rossi', PeopleManager: 'Yes', EmployeeType: 'Full Time', DeptCostCenter: 'IT-6604 Technology', CF_TF_Union_Worker: 'Yes']\n]\ndef p = profiles[Math.floorMod(email.hashCode(), profiles.size())]\ndef w = new LinkedHashMap()\nw.Company = p.Company\nif (country) w.Country = country\n['Grade', 'MCOM_Leader', 'PeopleManager', 'EmployeeType', 'DeptCostCenter', 'CF_TF_Union_Worker'].each { k -> w[k] = p[k] }\nresult = [workday: w]\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          email: checkTheCallerMay.result.employeeEmail,
          country: readTheEmployeeS.attributes.Country,
        },
      }, { disableLogging: false });
      // Keep the demo Workday facts
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: startWithNoWorkday.workday,
            value: makeDemoWorkdayFacts.result.workday,
          },
        ],
      }, { disableLogging: false });
    }
    // Return the case and its thread
    return {
      case: checkTheCallerMay.result.case,
      messages: keepInternalNotesFor.result.messages.map((v) => ({
        id: v.id,
        authorType: v.authorType,
        authorName: v.authorName,
        text: v.text,
        sources: {
          "ua:type": "mappedArray",
          source: v.sources,
          items: {
            documentId: v.sources[0].documentId,
            title: v.sources[0].title,
          },
        },
        attachments: {
          "ua:type": "mappedArray",
          source: v.attachments,
          items: {
            name: v.attachments[0].name,
            url: v.attachments[0].url,
            contentType: v.attachments[0].contentType,
            size: v.attachments[0].size,
          },
        },
        createdAt: v.createdAt,
      })),
      workday: startWithNoWorkday.workday,
    };
  },
);
