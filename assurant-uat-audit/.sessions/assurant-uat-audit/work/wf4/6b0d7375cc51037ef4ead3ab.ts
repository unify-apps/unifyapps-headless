import { automation, callable, op, RUN, TRIGGER, USER, and, eq, ne } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | List Intake Questions",
    description: "Admin or PEC expert only (a PEC expert is a member of the PEC Experts team in the session, as Assurant Astra | Get My Role decides; anyone else must pass Assurant RBAC | Assert Admin), called by the Intake questions screen on open and after every change. Calls Assurant RBAC | Assert Admin with the signed-in user's email, reads the ACTIVE intake categories by order, the ACTIVE intake questions and the Field Catalogue Country row, and returns categories with their questions (state new, changed or unchanged), countries (ALL first) and totals. Fails with RBAC_NOT_ADMIN or RBAC_INTAKE_READ_FAILED.",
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
          categories: {
            type: "array",
            title: "Categories",
            items: {
              type: "object",
              properties: {
                categoryKey: {
                  type: "string",
                },
                label: {
                  type: "string",
                },
                order: {
                  type: "number",
                },
                questions: {
                  type: "array",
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
                      country: {
                        type: "string",
                      },
                      mandatory: {
                        type: "boolean",
                      },
                      order: {
                        type: "number",
                      },
                      state: {
                        type: "string",
                      },
                    },
                  },
                },
              },
            },
          },
          countries: {
            type: "array",
            title: "Countries",
            items: {
              type: "object",
              properties: {
                value: {
                  type: "string",
                },
                label: {
                  type: "string",
                },
              },
            },
          },
          totals: {
            type: "object",
            title: "Totals",
            properties: {
              categories: {
                type: "number",
              },
              mandatory: {
                type: "number",
              },
              optional: {
                type: "number",
              },
              changes: {
                type: "number",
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
    let readTheActiveCategories;
    let readTheActiveQuestions;
    let readTheFieldCatalogue;

    // Is the caller a PEC expert? Read from the session's own team list
    const isTheCallerA = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          isPec: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
        },
        required: [
          "isPec",
          "email",
        ],
      },
      input: {
        type: "object",
        properties: {
          userGroups: {
            type: "array",
          },
          email: {
            type: "string",
          },
          isAnonymous: {
            type: "boolean",
          },
          userId: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing. A PEC expert is a signed-in caller whose session team list holds the PEC Experts team, the same rule Assurant Astra | Get My Role uses. Fails closed: any doubt answers isPec false.\ndef v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\n// PEC Experts team id on assurant-uat, as in Get My Role. Exact id only\ndef PEC = '6b0d9ccdd9cc1076e6f8fd11'\ndef isPec = false\ndef email = ''\ntry {\n  email = (v('email') ?: '').toString().trim().toLowerCase()\n  def anon = v('isAnonymous')\n  def isAnon = anon instanceof Boolean ? anon : (anon != null && anon.toString().trim().toLowerCase() == 'true')\n  def uid = (v('userId') ?: '').toString().trim()\n  def raw = v('userGroups')\n  def groups = (raw instanceof List ? raw : (raw == null || raw.toString().trim() == '' ? [] : [raw]))\n  def ids = groups.collect { g -> g instanceof Map ? (g.id ?: g._id ?: g.groupId ?: '').toString().trim() : (g == null ? '' : g.toString().trim()) }\n  isPec = (!isAnon && uid != '' && email != '' && ids.contains(PEC)) ? true : false\n} catch (Exception e) {\n  isPec = false\n}\nresult = [isPec: isPec, email: email]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        userGroups: USER.userGroups.map((v) => v),
        email: USER.contactDetails.email,
        isAnonymous: RUN.isAnonymousUser,
        userId: RUN.userId,
      },
    }, { disableLogging: true });
    // Not a PEC expert: the caller must pass Assert Admin
    if (and(
      ne(isTheCallerA.result.isPec, true),
    )) {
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
        // Not an admin: end the run with RBAC_NOT_ADMIN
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
              failure: {
                type: "object",
              },
            },
          },
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nresult = [code: code]\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_NOT_ADMIN",
            detail: "this user is not an admin",
          },
        }, { disableLogging: false });
      }
    }
    try {
      // Read the ACTIVE categories by order
      readTheActiveCategories = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_intake_category",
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
          limit: 100,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        fields: [
          "properties.categoryKey",
          "properties.label",
          "properties.order",
          "properties.status",
        ],
        includeTotalCount: false,
        readThroughSessionVariables: false,
      }, { disableLogging: false });
    } catch {
      // The read failed: end the run with RBAC_INTAKE_READ_FAILED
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
            failure: {
              type: "object",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nresult = [code: code]\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_INTAKE_READ_FAILED",
          detail: "the intake categories could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the ACTIVE questions by category and order
      readTheActiveQuestions = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_intake_question",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "properties_categoryKey",
            order: "ASC",
          },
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
        fields: [
          "properties.categoryKey",
          "properties.text",
          "properties.answerType",
          "properties.choices",
          "properties.country",
          "properties.mandatory",
          "properties.order",
          "properties.live",
          "properties.isLive",
          "properties.pendingDelete",
          "properties.status",
        ],
        includeTotalCount: false,
        readThroughSessionVariables: false,
      }, { disableLogging: false });
    } catch {
      // The read failed: end the run with RBAC_INTAKE_READ_FAILED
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
            failure: {
              type: "object",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nresult = [code: code]\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_INTAKE_READ_FAILED",
          detail: "the intake questions could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the Field Catalogue Country row
      readTheFieldCatalogue = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_label", "Country"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_field_catalogue",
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
          limit: 1,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        fields: [
          "properties.label",
          "properties.values",
        ],
        includeTotalCount: false,
        readThroughSessionVariables: false,
      }, { disableLogging: false });
    } catch {
      // The read failed: end the run with RBAC_INTAKE_READ_FAILED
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
            failure: {
              type: "object",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nresult = [code: code]\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_INTAKE_READ_FAILED",
          detail: "the Field Catalogue could not be read",
        },
      }, { disableLogging: false });
    }
    // Group questions under their category, work out each state, the countries and the totals
    const groupQuestionsUnderTheir = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          categories: {
            type: "array",
          },
          countries: {
            type: "array",
          },
          totals: {
            type: "object",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          categories: {
            type: "array",
          },
          questions: {
            type: "array",
          },
          catalogue: {
            type: "array",
          },
          categoriesMore: {
            type: "boolean",
          },
          questionsMore: {
            type: "boolean",
          },
        },
      },
      code: "// Prints nothing: no question text or email reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef num = { v -> try { v == null || str(v) == '' ? BigDecimal.ZERO : new BigDecimal(str(v)) } catch (Exception e) { BigDecimal.ZERO } }\ndef numOut = { v -> def b = num(v); b.stripTrailingZeros().scale() <= 0 ? b.longValue() : b.doubleValue() }\ndef props = { r -> (r instanceof Map && r.properties instanceof Map) ? r.properties : [:] }\ndef isActive = { r -> str(props(r).status) == 'ACTIVE' }\ndef differs = { p ->\n  def live = asMap(p.live) ?: [:]\n  str(p.text) != str(live.text) || str(p.answerType) != str(live.answerType) || strList(p.choices) != strList(live.choices) || str(p.country) != str(live.country) || bool(p.mandatory) != bool(live.mandatory)\n}\ndef stateOf = { p -> !bool(p.isLive) ? 'new' : ((bool(p.pendingDelete) || differs(p)) ? 'changed' : 'unchanged') }\ndef setF = { String f, v -> [fieldName: 'properties.' + f, actionType: 'SET', setValue: v] }\ndef nowMs = { def n = num(pick('now')).longValue(); n > 0 ? n : System.currentTimeMillis() }\ndef who = { def e = str(pick('email')).toLowerCase(); if (!e) fail('RBAC_NOT_ADMIN', 'this user is not an admin'); e }\ndef guardMore = { String n -> if (bool(pick(n))) throw new IllegalStateException('RBAC_INTAKE_READ_FAILED: there are more intake rows than one read returns'.toString()) }\n\nguardMore(\"categoriesMore\")\nguardMore(\"questionsMore\")\ndef cats = (asList(pick('categories')) ?: []).findAll { r -> r instanceof Map && isActive(r) }\ndef qs = (asList(pick('questions')) ?: []).findAll { r -> r instanceof Map && isActive(r) }\ndef catalogue = (asList(pick('catalogue')) ?: []).findAll { r -> r instanceof Map }\ndef byCat = [:]\nqs.each { r ->\n  def k = str(props(r).categoryKey)\n  if (!byCat.containsKey(k)) byCat[k] = []\n  byCat[k] << r\n}\ncats.sort { a, b -> (num(props(a).order) <=> num(props(b).order)) ?: (str(a.id) <=> str(b.id)) }\ndef outCats = []\ndef mandatory = 0\ndef optional = 0\ndef changes = 0\ncats.each { c ->\n  def cp = props(c)\n  def key = str(cp.categoryKey) ?: str(c.id)\n  def rows = byCat[key] ?: []\n  rows.sort { a, b -> (num(props(a).order) <=> num(props(b).order)) ?: (str(a.id) <=> str(b.id)) }\n  def moved = false\n  def qOut = []\n  rows.each { r ->\n    def p = props(r)\n    def st = stateOf(p)\n    if (st != 'unchanged') changes++\n    if (!bool(p.pendingDelete)) {\n      if (bool(p.mandatory)) mandatory++\n      else optional++\n    }\n    if (bool(p.isLive) && !bool(p.pendingDelete)) {\n      def live = asMap(p.live) ?: [:]\n      if (num(p.order) != num(live.order)) moved = true\n    }\n    qOut << [id: str(r.id), text: str(p.text), answerType: str(p.answerType), choices: strList(p.choices), country: str(p.country), mandatory: bool(p.mandatory), order: numOut(p.order), state: st]\n  }\n  if (moved) changes++\n  outCats << [categoryKey: key, label: str(cp.label), order: numOut(cp.order), questions: qOut]\n}\ndef countries = [[value: 'ALL', label: 'All countries']]\ndef crow = catalogue.find { r -> str(props(r).label).equalsIgnoreCase('Country') }\ndef vals = crow == null ? [] : (asList(props(crow).values) ?: [])\nvals.each { v ->\n  if (!(v instanceof Map) || !str(v.value)) return\n  if (v.active != null && str(v.active).toLowerCase() == 'false') return\n  countries << [value: str(v.value), label: str(v.label) ?: str(v.value)]\n}\nresult = [categories: outCats, countries: countries, totals: [categories: outCats.size(), mandatory: mandatory, optional: optional, changes: changes]]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        categories: readTheActiveCategories.objects.map((v) => v),
        questions: readTheActiveQuestions.objects.map((v) => v),
        catalogue: readTheFieldCatalogue.objects.map((v) => v),
        categoriesMore: readTheActiveCategories.hasMore,
        questionsMore: readTheActiveQuestions.hasMore,
      },
    }, { disableLogging: false });
    // Return the categories, countries and totals
    return {
      categories: groupQuestionsUnderTheir.result.categories.map((v) => ({
        categoryKey: v.categoryKey,
        label: v.label,
        order: v.order,
        questions: {
          "ua:type": "mappedArray",
          source: v.questions,
          items: {
            id: v.questions[0].id,
            text: v.questions[0].text,
            answerType: v.questions[0].answerType,
            choices: {
              "ua:type": "mappedArray",
              source: v.questions[0].choices,
              items: v.questions[0].choices[0],
            },
            country: v.questions[0].country,
            mandatory: v.questions[0].mandatory,
            order: v.questions[0].order,
            state: v.questions[0].state,
          },
        },
      })),
      countries: groupQuestionsUnderTheir.result.countries.map((v) => ({
        value: v.value,
        label: v.label,
      })),
      totals: {
        categories: groupQuestionsUnderTheir.result.totals.categories,
        mandatory: groupQuestionsUnderTheir.result.totals.mandatory,
        optional: groupQuestionsUnderTheir.result.totals.optional,
        changes: groupQuestionsUnderTheir.result.totals.changes,
      },
    };
  },
);
