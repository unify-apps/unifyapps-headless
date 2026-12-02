import { automation, callable, op, RUN, TRIGGER, USER, and, eq, ne, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Save Intake Question",
    description: "Admin or PEC expert only (a PEC expert is a member of the PEC Experts team in the session, as Assurant Astra | Get My Role decides; anyone else must pass Assurant RBAC | Assert Admin), called by the Intake questions screen's drawer save and Mandatory switch. Calls Assurant RBAC | Assert Admin with the signed-in user's email, checks the inputs, creates a draft question (order = highest ACTIVE order in its category + 1, not live) or updates an ACTIVE one, and returns the question with its state. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_INTAKE_READ_FAILED or RBAC_INTAKE_WRITE_FAILED.",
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
          question: {
            type: "object",
            title: "Question",
            properties: {
              id: {
                type: "string",
              },
              categoryKey: {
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
      setup: {
        type: "object",
        properties: {
          id: {
            type: "string",
            title: "Id",
          },
          categoryKey: {
            type: "string",
            title: "Category Key",
          },
          text: {
            type: "string",
            title: "Text",
          },
          answerType: {
            type: "string",
            title: "Answer Type",
          },
          choices: {
            type: "array",
            title: "Choices",
            items: {
              type: "string",
            },
          },
          country: {
            type: "string",
            title: "Country",
          },
          mandatory: {
            type: "boolean",
            title: "Mandatory",
          },
        },
        required: [
          "categoryKey",
          "text",
          "answerType",
          "country",
          "mandatory",
        ],
      },
    }),
  },
  (t) => {
    let readTheCategoryOnly;
    let readTheCategoryS;
    let readTheFieldCatalogue;
    let createTheDraftQuestion;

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
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) throw new IllegalStateException((code + ': ' + msg).toString())\nresult = [code: code]\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_NOT_ADMIN",
            detail: "this user is not an admin",
          },
        }, { disableLogging: false });
      }
    }
    // Check the inputs: trim the text, check the answer type and choices, clear choices unless CHOICE
    const checkTheInputsTrim = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          lookupId: {
            type: "string",
          },
          categoryKey: {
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
        },
      },
      input: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          categoryKey: {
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
          },
          country: {
            type: "string",
          },
          mandatory: {
            type: "boolean",
          },
        },
      },
      code: "// Prints nothing: no question text or email reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef num = { v -> try { v == null || str(v) == '' ? BigDecimal.ZERO : new BigDecimal(str(v)) } catch (Exception e) { BigDecimal.ZERO } }\ndef numOut = { v -> def b = num(v); b.stripTrailingZeros().scale() <= 0 ? b.longValue() : b.doubleValue() }\ndef props = { r -> (r instanceof Map && r.properties instanceof Map) ? r.properties : [:] }\ndef isActive = { r -> str(props(r).status) == 'ACTIVE' }\ndef differs = { p ->\n  def live = asMap(p.live) ?: [:]\n  str(p.text) != str(live.text) || str(p.answerType) != str(live.answerType) || strList(p.choices) != strList(live.choices) || str(p.country) != str(live.country) || bool(p.mandatory) != bool(live.mandatory)\n}\ndef stateOf = { p -> !bool(p.isLive) ? 'new' : ((bool(p.pendingDelete) || differs(p)) ? 'changed' : 'unchanged') }\ndef setF = { String f, v -> [fieldName: 'properties.' + f, actionType: 'SET', setValue: v] }\ndef nowMs = { def n = num(pick('now')).longValue(); n > 0 ? n : System.currentTimeMillis() }\ndef who = { def e = str(pick('email')).toLowerCase(); if (!e) fail('RBAC_NOT_ADMIN', 'this user is not an admin'); e }\ndef guardMore = { String n -> if (bool(pick(n))) throw new IllegalStateException('RBAC_INTAKE_READ_FAILED: there are more intake rows than one read returns'.toString()) }\n\ndef text = str(pick('text'))\nif (!text) fail('RBAC_INVALID_INPUT', 'write the question first')\nif (text.length() > 500) fail('RBAC_INVALID_INPUT', 'the question is longer than 500 characters')\ndef answerType = str(pick('answerType')).toUpperCase()\nif (!['CHOICE', 'TEXT', 'DATE', 'AMOUNT', 'YES_NO'].contains(answerType)) fail('RBAC_INVALID_INPUT', 'answerType must be CHOICE, TEXT, DATE, AMOUNT or YES_NO')\ndef raw = asList(pick('choices'))\nif (raw == null) fail('RBAC_INVALID_INPUT', 'choices must be a list of text')\ndef choices = strList(raw)\nif (choices.any { x -> x.length() > 200 }) fail('RBAC_INVALID_INPUT', 'a choice is longer than 200 characters')\nif (answerType == 'CHOICE' && choices.size() < 2) fail('RBAC_INVALID_INPUT', 'add at least two choices')\nif (answerType != 'CHOICE') choices = []\ndef key = str(pick('categoryKey')).toLowerCase()\nif (!key) fail('RBAC_INVALID_INPUT', 'categoryKey is required')\ndef country = str(pick('country'))\nif (!country) fail('RBAC_INVALID_INPUT', 'country is required')\ndef m = pick('mandatory')\ndef mandatory\nif (m instanceof Boolean) mandatory = m\nelse if (str(m).toLowerCase() == 'true') mandatory = true\nelse if (str(m).toLowerCase() == 'false') mandatory = false\nelse fail('RBAC_INVALID_INPUT', 'mandatory must be true or false')\ndef id = str(pick('id'))\nresult = [id: id, lookupId: id ?: '__none__', categoryKey: key, text: text, answerType: answerType, choices: choices, country: country, mandatory: mandatory]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: t.id,
        categoryKey: t.categoryKey,
        text: t.text,
        answerType: t.answerType,
        choices: t.choices.map((v) => v),
        country: t.country,
        mandatory: t.mandatory,
      },
    }, { disableLogging: false });
    try {
      // Read the category, only when it is ACTIVE
      readTheCategoryOnly = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("id", checkTheInputsTrim.result.categoryKey),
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
          limit: 1,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        fields: [
          "properties.categoryKey",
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) throw new IllegalStateException((code + ': ' + msg).toString())\nresult = [code: code]\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_INTAKE_READ_FAILED",
          detail: "the intake categories could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the category's ACTIVE questions and the question being edited
      readTheCategoryS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
          or(
            eq("properties_categoryKey", checkTheInputsTrim.result.categoryKey),
            eq("id", checkTheInputsTrim.result.lookupId),
          ),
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) throw new IllegalStateException((code + ': ' + msg).toString())\nresult = [code: code]\n",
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) throw new IllegalStateException((code + ': ' + msg).toString())\nresult = [code: code]\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_INTAKE_READ_FAILED",
          detail: "the Field Catalogue could not be read",
        },
      }, { disableLogging: false });
    }
    // Refuse an inactive category, an unknown country or an unknown id; work out the order and the state
    const refuseAnInactiveCategory = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          mode: {
            type: "string",
          },
          id: {
            type: "string",
          },
          categoryKey: {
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
          email: {
            type: "string",
          },
          now: {
            type: "number",
          },
          updateFields: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          categoryKey: {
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
          },
          country: {
            type: "string",
          },
          mandatory: {
            type: "boolean",
          },
          categories: {
            type: "array",
          },
          questions: {
            type: "array",
          },
          questionsMore: {
            type: "boolean",
          },
          catalogue: {
            type: "array",
          },
          email: {
            type: "string",
          },
          now: {
            type: "number",
          },
        },
      },
      code: "// Prints nothing: no question text or email reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef num = { v -> try { v == null || str(v) == '' ? BigDecimal.ZERO : new BigDecimal(str(v)) } catch (Exception e) { BigDecimal.ZERO } }\ndef numOut = { v -> def b = num(v); b.stripTrailingZeros().scale() <= 0 ? b.longValue() : b.doubleValue() }\ndef props = { r -> (r instanceof Map && r.properties instanceof Map) ? r.properties : [:] }\ndef isActive = { r -> str(props(r).status) == 'ACTIVE' }\ndef differs = { p ->\n  def live = asMap(p.live) ?: [:]\n  str(p.text) != str(live.text) || str(p.answerType) != str(live.answerType) || strList(p.choices) != strList(live.choices) || str(p.country) != str(live.country) || bool(p.mandatory) != bool(live.mandatory)\n}\ndef stateOf = { p -> !bool(p.isLive) ? 'new' : ((bool(p.pendingDelete) || differs(p)) ? 'changed' : 'unchanged') }\ndef setF = { String f, v -> [fieldName: 'properties.' + f, actionType: 'SET', setValue: v] }\ndef nowMs = { def n = num(pick('now')).longValue(); n > 0 ? n : System.currentTimeMillis() }\ndef who = { def e = str(pick('email')).toLowerCase(); if (!e) fail('RBAC_NOT_ADMIN', 'this user is not an admin'); e }\ndef guardMore = { String n -> if (bool(pick(n))) throw new IllegalStateException('RBAC_INTAKE_READ_FAILED: there are more intake rows than one read returns'.toString()) }\n\nguardMore(\"questionsMore\")\ndef email = who()\ndef now = nowMs()\ndef key = str(pick('categoryKey'))\ndef id = str(pick('id'))\ndef text = str(pick('text'))\ndef answerType = str(pick('answerType'))\ndef choices = strList(pick('choices'))\ndef mandatory = bool(pick('mandatory'))\ndef cat = (asList(pick('categories')) ?: []).find { r -> r instanceof Map && isActive(r) && (str(r.id) == key || str(props(r).categoryKey) == key) }\nif (cat == null) fail('RBAC_INVALID_INPUT', 'that category is not an active intake category')\ndef wanted = str(pick('country'))\ndef country = null\nif (wanted.equalsIgnoreCase('ALL')) country = 'ALL'\nelse {\n  def crow = (asList(pick('catalogue')) ?: []).find { r -> r instanceof Map && str(props(r).label).equalsIgnoreCase('Country') }\n  def vals = crow == null ? [] : (asList(props(crow).values) ?: [])\n  def hit = vals.find { v -> v instanceof Map && str(v.value).equalsIgnoreCase(wanted) && !(v.active != null && str(v.active).toLowerCase() == 'false') }\n  if (hit != null) country = str(hit.value)\n}\nif (country == null) fail('RBAC_INVALID_INPUT', 'country must be ALL or an active Field Catalogue country')\ndef rows = (asList(pick('questions')) ?: []).findAll { r -> r instanceof Map && isActive(r) }\ndef existing = null\nif (id) {\n  existing = rows.find { r -> str(r.id) == id }\n  if (existing == null) fail('RBAC_INVALID_INPUT', 'that question does not exist')\n}\ndef maxOrder = BigDecimal.ZERO\nrows.each { r ->\n  if (str(props(r).categoryKey) == key && str(r.id) != id) {\n    def o = num(props(r).order)\n    if (o > maxOrder) maxOrder = o\n  }\n}\ndef ep = existing == null ? [:] : props(existing)\ndef order = (existing != null && str(ep.categoryKey) == key) ? numOut(ep.order) : numOut(maxOrder + 1)\ndef state = 'new'\nif (existing != null) {\n  def after = new LinkedHashMap(ep)\n  after.putAll([text: text, answerType: answerType, choices: choices, country: country, mandatory: mandatory])\n  state = stateOf(after)\n}\ndef fields = [setF('categoryKey', key), setF('text', text), setF('answerType', answerType), setF('choices', choices), setF('country', country), setF('mandatory', mandatory), setF('order', order), setF('updatedBy', email), setF('updatedAt', now)]\nresult = [mode: existing == null ? 'create' : 'update', id: id, categoryKey: key, text: text, answerType: answerType, choices: choices, country: country, mandatory: mandatory, order: order, state: state, email: email, now: now, updateFields: fields]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: checkTheInputsTrim.result.id,
        categoryKey: checkTheInputsTrim.result.categoryKey,
        text: checkTheInputsTrim.result.text,
        answerType: checkTheInputsTrim.result.answerType,
        choices: checkTheInputsTrim.result.choices.map((v) => v),
        country: checkTheInputsTrim.result.country,
        mandatory: checkTheInputsTrim.result.mandatory,
        categories: readTheCategoryOnly.objects.map((v) => v),
        questions: readTheCategoryS.objects.map((v) => v),
        questionsMore: readTheCategoryS.hasMore,
        catalogue: readTheFieldCatalogue.objects.map((v) => v),
        email: isTheCallerA.result.email,
        now: RUN.currentTime,
      },
    }, { disableLogging: false });
    // The saved question's id, whichever path wrote it
    const theSavedQuestionS = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      questionId: "",
    }, { disableLogging: false });
    // New question or an edit?
    if (and(
      eq(refuseAnInactiveCategory.result.mode, "create"),
    )) {
      try {
        // Create the draft question, not live yet
        createTheDraftQuestion = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
          useRawPayload: false,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_intake_question",
          skipIfBlank: false,
          inlineRefresh: false,
          record: {
            categoryKey: refuseAnInactiveCategory.result.categoryKey,
            text: refuseAnInactiveCategory.result.text,
            answerType: refuseAnInactiveCategory.result.answerType,
            country: refuseAnInactiveCategory.result.country,
            mandatory: refuseAnInactiveCategory.result.mandatory,
            order: refuseAnInactiveCategory.result.order,
            isLive: false,
            pendingDelete: false,
            status: "ACTIVE",
            createdBy: refuseAnInactiveCategory.result.email,
            updatedBy: refuseAnInactiveCategory.result.email,
            createdAt: refuseAnInactiveCategory.result.now,
            updatedAt: refuseAnInactiveCategory.result.now,
            choices: refuseAnInactiveCategory.result.choices.map((v) => v),
          },
          skipSchemaValidation: false,
          useUuid: false,
          batching: false,
        }, { disableLogging: false });
      } catch {
        // The write failed: end the run with RBAC_INTAKE_WRITE_FAILED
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
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) throw new IllegalStateException((code + ': ' + msg).toString())\nresult = [code: code]\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_INTAKE_WRITE_FAILED",
            detail: "the intake question could not be saved",
          },
        }, { disableLogging: false });
      }
      // Keep the new id
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theSavedQuestionS.questionId,
            value: createTheDraftQuestion.id,
          },
        ],
      }, { disableLogging: false });
    } else {
      try {
        // Update the draft fields of the question
        op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: refuseAnInactiveCategory.result.id,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_intake_question",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: refuseAnInactiveCategory.result.updateFields.map((v) => ({
            fieldName: v.fieldName,
            actionType: v.actionType,
            setValue: v.setValue,
          })),
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: false });
      } catch {
        // The write failed: end the run with RBAC_INTAKE_WRITE_FAILED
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
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) throw new IllegalStateException((code + ': ' + msg).toString())\nresult = [code: code]\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_INTAKE_WRITE_FAILED",
            detail: "the intake question could not be saved",
          },
        }, { disableLogging: false });
      }
      // Keep the edited id
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theSavedQuestionS.questionId,
            value: refuseAnInactiveCategory.result.id,
          },
        ],
      }, { disableLogging: false });
    }
    // Return the saved question
    return {
      question: {
        id: theSavedQuestionS.questionId,
        categoryKey: refuseAnInactiveCategory.result.categoryKey,
        text: refuseAnInactiveCategory.result.text,
        answerType: refuseAnInactiveCategory.result.answerType,
        choices: refuseAnInactiveCategory.result.choices.map((v) => v),
        country: refuseAnInactiveCategory.result.country,
        mandatory: refuseAnInactiveCategory.result.mandatory,
        order: refuseAnInactiveCategory.result.order,
        state: refuseAnInactiveCategory.result.state,
      },
    };
  },
);
