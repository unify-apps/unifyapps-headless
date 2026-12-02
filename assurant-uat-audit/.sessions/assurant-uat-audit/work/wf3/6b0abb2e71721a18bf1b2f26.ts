import { automation, callable, op, TRIGGER, USER, and, eq, isIn } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Delete User Group",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first. Soft-deletes an Assurant RBAC | User Group (status DELETED, updatedBy the session email) and returns {id, status: DELETED}. If any ACTIVE Assurant RBAC | Document has the id in userGroupIds it fails RBAC_GROUP_IN_USE and changes nothing. The system group Everyone (e_6b0fd6acf778261c39010f96) is never deleted: RBAC_SYSTEM_GROUP. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_SYSTEM_GROUP, RBAC_UNKNOWN_GROUP, RBAC_GROUP_IN_USE, RBAC_GROUP_READ_FAILED, RBAC_DOCUMENT_READ_FAILED or RBAC_GROUP_WRITE_FAILED.",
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
          status: {
            type: "string",
            title: "Status",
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
        },
        required: [
          "id",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let readTheGroupBy;
    let countTheActiveDocuments;
    let softDeleteStatusDeleted;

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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_NOT_ADMIN",
          detail: "this user is not an admin",
          failure: assertAdminFirstWith,
        },
      }, { disableLogging: false });
    }
    // Check the input: id required
    const checkTheInputId = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          idList: {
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
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef id = str(pick('id'))\nif (!id) fail('RBAC_INVALID_INPUT', 'id is required')\nif (id == 'e_6b0fd6acf778261c39010f96') fail('RBAC_SYSTEM_GROUP', 'Everyone is a system group and cannot be deleted')\nresult = [id: id, idList: [id]]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: t.id,
      },
    }, { disableLogging: false });
    try {
      // Read the group by id
      readTheGroupBy = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("id", checkTheInputId.result.id),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_user_group",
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
      // The group could not be read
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_GROUP_READ_FAILED",
          detail: "the User Group could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Count the ACTIVE documents that use this group
      countTheActiveDocuments = op("storage_by_unifyapps", "storage_by_unifyapps_count_records", {
        triggerInputCondition: and(
          isIn("properties_userGroupIds", checkTheInputId.result.idList),
          eq("properties_status", "ACTIVE"),
        ),
        object_type: "OBJ_rbac_document",
      }, { disableLogging: false });
    } catch {
      // The documents could not be counted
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_DOCUMENT_READ_FAILED",
          detail: "the documents using this group could not be counted",
        },
      }, { disableLogging: false });
    }
    // A missing or DELETED group fails RBAC_UNKNOWN_GROUP; a group an ACTIVE document uses fails RBAC_GROUP_IN_USE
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
          rows: {
            type: "array",
          },
          inUse: {
            type: "integer",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef rows = asList(pick('rows')) ?: []\ndef r = rows.isEmpty() ? null : rows[0]\ndef st = (r instanceof Map && r.properties instanceof Map) ? str(r.properties.status) : ''\nif (!(r instanceof Map) || !str(r.id) || st == 'DELETED') fail('RBAC_UNKNOWN_GROUP', 'that User Group does not exist')\ndef n = pick('inUse')\ndef count = str(n).isNumber() ? str(n).toBigDecimal().intValue() : -1\nif (count < 0) fail('RBAC_DOCUMENT_READ_FAILED', 'the documents using this group could not be counted')\nif (count > 0) fail('RBAC_GROUP_IN_USE', 'an ACTIVE document uses this group')\nresult = [ok: true]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: readTheGroupBy.objects.map((v) => v),
        inUse: countTheActiveDocuments.count,
      },
    }, { disableLogging: false });
    try {
      // Soft delete: status DELETED, updatedBy the session email
      softDeleteStatusDeleted = op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
        recordId: checkTheInputId.result.id,
        writeThroughSessionVariables: false,
        object_type: "OBJ_rbac_user_group",
        skipIfBlank: false,
        skipPermissionCheck: false,
        updateFields: [
          {
            fieldName: "properties.status",
            actionType: "SET",
            setValue: "DELETED",
          },
          {
            fieldName: "properties.updatedBy",
            actionType: "SET",
            setValue: assertAdminFirstWith.email,
          },
        ],
        skipSchemaValidation: true,
        unsetIfNull: false,
      }, { disableLogging: false });
    } catch {
      // The group could not be deleted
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_GROUP_WRITE_FAILED",
          detail: "the User Group could not be deleted",
          failure: softDeleteStatusDeleted,
        },
      }, { disableLogging: false });
    }
    // Return the deleted group
    return {
      id: checkTheInputId.result.id,
      status: "DELETED",
    };
  },
);
