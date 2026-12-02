import { automation, callable, op, TRIGGER, USER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Set Document Category",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first (RBAC_NOT_ADMIN otherwise). Sets the case category of one Assurant RBAC | Document: id must be an existing document that is not DELETED (RBAC_UNKNOWN_DOCUMENT), category must be '' or the categoryKey of an ACTIVE intake category (RBAC_UNKNOWN_CATEGORY). Writes only the document's category field ('' clears it). Returns {id, category}. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_UNKNOWN_DOCUMENT, RBAC_UNKNOWN_CATEGORY, RBAC_DOCUMENT_READ_FAILED, RBAC_CATEGORY_READ_FAILED or RBAC_DOCUMENT_WRITE_FAILED.",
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
          id: {
            type: "string",
            title: "Id",
          },
          category: {
            type: "string",
            title: "Category",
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
          category: {
            type: "string",
            title: "Category",
          },
        },
        required: [
          "id",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let readTheDocumentBy;
    let readTheChosenCategory;
    let writeOnlyTheDocument;

    try {
      // Assert Admin first, with the signed-in user's email from the session
      assertAdminFirstWith = op("callables", "callables_call_automation", {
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_NOT_ADMIN",
          detail: "this user is not an admin",
          failure: assertAdminFirstWith,
        },
      }, { disableLogging: false });
    }
    // Check the inputs: id is required, category is text of at most 64 characters
    const checkTheInputsId = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          category: {
            type: "string",
          },
          categoryLookup: {
            type: "string",
          },
          actionType: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          category: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef id = str(pick('id'))\nif (!id) fail('RBAC_INVALID_INPUT', 'id is required')\nif (id.length() > 64) fail('RBAC_INVALID_INPUT', 'id is longer than 64 characters')\ndef raw = pick('category')\nif (raw instanceof Map || raw instanceof Collection) fail('RBAC_INVALID_INPUT', 'category must be text')\ndef category = str(raw)\nif (category.length() > 64) fail('RBAC_INVALID_INPUT', 'category is longer than 64 characters')\nresult = [id: id, category: category, categoryLookup: category ?: '__none__', actionType: category ? 'SET' : 'UNSET']",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: t.id,
        category: t.category,
      },
    }, { disableLogging: false });
    try {
      // Read the document by id
      readTheDocumentBy = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("id", checkTheInputsId.result.id),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_document",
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
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The document could not be read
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
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_DOCUMENT_READ_FAILED",
          detail: "the document could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the chosen category by its key, ACTIVE only
      readTheChosenCategory = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_categoryKey", checkTheInputsId.result.categoryLookup),
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_intake_category",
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
          "properties.categoryKey",
          "properties.status",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The category could not be read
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
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_CATEGORY_READ_FAILED",
          detail: "the category could not be read",
        },
      }, { disableLogging: false });
    }
    // A missing or DELETED document fails RBAC_UNKNOWN_DOCUMENT; a category that is not ACTIVE fails RBAC_UNKNOWN_CATEGORY
    op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          ok: {
            type: "boolean",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          docRows: {
            type: "array",
          },
          catRows: {
            type: "array",
          },
          id: {
            type: "string",
          },
          category: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef docRows = asList(pick('docRows')) ?: []\ndef catRows = asList(pick('catRows')) ?: []\ndef id = str(pick('id'))\ndef category = str(pick('category'))\ndef d = docRows.find { r -> r instanceof Map && str(r.id) == id }\ndef st = (d != null && d.properties instanceof Map) ? str(d.properties.status) : ''\nif (d == null || st == 'DELETED') fail('RBAC_UNKNOWN_DOCUMENT', 'that document does not exist')\nif (category) {\n  def c = catRows.find { r -> r instanceof Map && r.properties instanceof Map && str(r.properties.categoryKey) == category && str(r.properties.status) == 'ACTIVE' }\n  if (c == null) fail('RBAC_UNKNOWN_CATEGORY', 'that category does not exist or is not ACTIVE')\n}\nresult = [ok: true]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        docRows: readTheDocumentBy.objects.map((v) => v),
        catRows: readTheChosenCategory.objects.map((v) => v),
        id: checkTheInputsId.result.id,
        category: checkTheInputsId.result.category,
      },
    }, { disableLogging: false });
    try {
      // Write only the document's category ('' clears it)
      writeOnlyTheDocument = op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
        recordId: checkTheInputsId.result.id,
        writeThroughSessionVariables: false,
        object_type: "OBJ_rbac_document",
        skipIfBlank: false,
        skipPermissionCheck: false,
        updateFields: [
          {
            fieldName: "properties.category",
            actionType: checkTheInputsId.result.actionType,
            setValue: checkTheInputsId.result.category,
          },
        ],
        skipSchemaValidation: true,
        unsetIfNull: false,
      }, { disableLogging: false });
    } catch {
      // The document could not be updated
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_DOCUMENT_WRITE_FAILED",
          detail: "the document could not be saved",
          failure: writeOnlyTheDocument,
        },
      }, { disableLogging: false });
    }
    // Return the document id and its category
    return {
      id: checkTheInputsId.result.id,
      category: checkTheInputsId.result.category,
    };
  },
);
