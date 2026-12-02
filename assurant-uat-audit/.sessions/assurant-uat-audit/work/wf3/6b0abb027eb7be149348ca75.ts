import { automation, callable, op, TRIGGER, USER, and, each, eq, isIn, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Save User Group",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first. Creates or updates an Assurant RBAC | User Group: the name is unique case-insensitively through nameKey, the conditions are resolved through the deployed Assurant RBAC | Resolve Conditions (contextId usergroup:<nameKey>) before anything is written, and accessGroupIds is replaced. On update it pages through every ACTIVE Assurant RBAC | Document using the group and recomputes its accessGroupIds as the union of its groups' accessGroupIds and its customAccessGroupIds. The system group Everyone (e_6b0fd6acf778261c39010f96) is never edited: RBAC_SYSTEM_GROUP; its name is taken (RBAC_GROUP_NAME_TAKEN). Returns {id, name, accessGroupIds, documentsUpdated}. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_SYSTEM_GROUP, RBAC_EMPTY_AUDIENCE, RBAC_UNKNOWN_GROUP, RBAC_GROUP_NAME_TAKEN, a Resolve Conditions code, RBAC_GROUP_READ_FAILED, RBAC_GROUP_WRITE_FAILED, RBAC_DOCUMENT_READ_FAILED or RBAC_DOCUMENT_WRITE_FAILED.",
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
          name: {
            type: "string",
            title: "Name",
          },
          accessGroupIds: {
            type: "array",
            title: "Access Group Ids",
            items: {
              type: "string",
            },
          },
          documentsUpdated: {
            type: "number",
            title: "Documents Updated",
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
          name: {
            type: "string",
            title: "Name",
          },
          description: {
            type: "string",
            title: "Description",
          },
          conditions: {
            type: "array",
            title: "Conditions",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "name",
          "conditions",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let readTheGroupBeing;
    let resolveTheConditionsThrough;
    let updateTheGroupName;
    let fetchOnePageOf;
    let fetchOnePageOf2;
    let writeTheDocumentS;
    let createTheGroupActive;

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
    // Check the inputs: name required, at least one condition (RBAC_EMPTY_AUDIENCE), each a non-empty object
    const checkTheInputsName = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          hasId: {
            type: "boolean",
          },
          idLookup: {
            type: "string",
          },
          idList: {
            type: "array",
          },
          name: {
            type: "string",
          },
          nameKey: {
            type: "string",
          },
          description: {
            type: "string",
          },
          conditions: {
            type: "array",
          },
          contextId: {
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
          name: {
            type: "string",
          },
          description: {
            type: "string",
          },
          conditions: {
            type: "array",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef name = str(pick('name'))\nif (!name) fail('RBAC_INVALID_INPUT', 'name is required')\nif (name.length() > 120) fail('RBAC_INVALID_INPUT', 'name is longer than 120 characters')\ndef c = asList(pick('conditions'))\nif (c == null) fail('RBAC_INVALID_INPUT', 'conditions must be a list')\nif (c.isEmpty()) fail('RBAC_EMPTY_AUDIENCE', 'at least one condition is required')\nif (c.size() > 50) fail('RBAC_INVALID_INPUT', 'at most 50 conditions are allowed')\ndef i = 0\nfor (x in c) {\n  if (!(x instanceof Map) || x.isEmpty()) fail('RBAC_INVALID_INPUT', 'condition ' + i + ' is not a non-empty object')\n  i++\n}\ndef id = str(pick('id'))\nif (id == 'e_6b0fd6acf778261c39010f96') fail('RBAC_SYSTEM_GROUP', 'Everyone is a system group and cannot be edited')\ndef desc = str(pick('description'))\nif (desc.length() > 2000) fail('RBAC_INVALID_INPUT', 'description is longer than 2000 characters')\ndef nameKey = name.toLowerCase()\nresult = [id: id, hasId: id ? true : false, idLookup: id ?: '__none__', idList: [id ?: '__none__'], name: name, nameKey: nameKey, description: desc, conditions: c, contextId: 'usergroup:' + nameKey]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: t.id,
        name: t.name,
        description: t.description,
        conditions: t.conditions.map((v) => v),
      },
    }, { disableLogging: false });
    try {
      // Read the group being edited and any group already holding this name, in one read
      readTheGroupBeing = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: or(
          eq("id", checkTheInputsName.result.idLookup),
          eq("properties_nameKey", checkTheInputsName.result.nameKey),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_user_group",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 5,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
        fields: [
          "id",
          "properties.nameKey",
          "properties.status",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The User Groups could not be read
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
          fallbackCode: "RBAC_GROUP_READ_FAILED",
          detail: "the User Groups could not be read",
        },
      }, { disableLogging: false });
    }
    // A DELETED or missing id fails RBAC_UNKNOWN_GROUP; a name another group holds fails RBAC_GROUP_NAME_TAKEN
    const aDeletedOrMissing = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          ok: {
            type: "boolean",
          },
          contextId: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          rows: {
            type: "array",
          },
          id: {
            type: "string",
          },
          nameKey: {
            type: "string",
          },
          contextId: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef rows = asList(pick('rows')) ?: []\ndef id = str(pick('id'))\ndef nameKey = str(pick('nameKey'))\nif (id) {\n  def me = rows.find { r -> r instanceof Map && str(r.id) == id }\n  def st = me == null ? '' : str(me.properties instanceof Map ? me.properties.status : null)\n  if (me == null || st == 'DELETED') fail('RBAC_UNKNOWN_GROUP', 'that User Group does not exist')\n}\ndef clash = rows.find { r -> r instanceof Map && str(r.id) != id && r.properties instanceof Map && str(r.properties.nameKey).toLowerCase() == nameKey }\nif (clash != null) fail('RBAC_GROUP_NAME_TAKEN', 'that name is already used by another group')\nresult = [ok: true, contextId: str(pick('contextId'))]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: readTheGroupBeing.objects.map((v) => v),
        id: checkTheInputsName.result.id,
        nameKey: checkTheInputsName.result.nameKey,
        contextId: checkTheInputsName.result.contextId,
      },
    }, { disableLogging: false });
    try {
      // Resolve the conditions through the deployed Resolve Conditions; nothing is saved if this fails
      resolveTheConditionsThrough = op("callables", "callables_call_automation", {
        automationId: "6b0ab64ea37eb04e2687fb8b",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          conditions: checkTheInputsName.result.conditions.map((v) => v),
          contextId: aDeletedOrMissing.result.contextId,
        },
        executeOnSameVM: false,
      }, { disableLogging: true });
    } catch {
      // Fail with the code Resolve Conditions failed with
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
          fallbackCode: "RBAC_GROUP_WRITE_FAILED",
          detail: "the conditions could not be resolved",
          failure: resolveTheConditionsThrough,
        },
      }, { disableLogging: false });
    }
    // Prepare the fields to write; no access group fails RBAC_GROUP_WRITE_FAILED
    const prepareTheFieldsTo = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          accessGroupIds: {
            type: "array",
          },
          updateFields: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          name: {
            type: "string",
          },
          nameKey: {
            type: "string",
          },
          description: {
            type: "string",
          },
          conditions: {
            type: "array",
          },
          accessGroupIds: {
            type: "array",
          },
          email: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef ids = strList(pick('accessGroupIds'))\nif (ids.isEmpty()) fail('RBAC_GROUP_WRITE_FAILED', 'the conditions resolved to no access groups')\ndef conds = asList(pick('conditions')) ?: []\nresult = [accessGroupIds: ids, updateFields: [\n  [fieldName: 'properties.name', actionType: 'SET', setValue: str(pick('name'))],\n  [fieldName: 'properties.nameKey', actionType: 'SET', setValue: str(pick('nameKey'))],\n  [fieldName: 'properties.description', actionType: 'SET', setValue: str(pick('description'))],\n  [fieldName: 'properties.conditions', actionType: 'SET', setValue: conds],\n  [fieldName: 'properties.accessGroupIds', actionType: 'SET', setValue: ids],\n  [fieldName: 'properties.updatedBy', actionType: 'SET', setValue: str(pick('email')).toLowerCase()]\n]]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        name: checkTheInputsName.result.name,
        nameKey: checkTheInputsName.result.nameKey,
        description: checkTheInputsName.result.description,
        conditions: checkTheInputsName.result.conditions.map((v) => v),
        accessGroupIds: resolveTheConditionsThrough.accessGroupIds.map((v) => v),
        email: assertAdminFirstWith.email,
      },
    }, { disableLogging: false });
    // The saved group's id and how many documents were recomputed, from whichever path runs
    const theSavedGroupS = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      groupId: "",
      documentsUpdated: 0,
    }, { disableLogging: false });
    // Editing an existing group?
    if (and(
      eq(checkTheInputsName.result.hasId, true),
    )) {
      try {
        // Update the group: name, nameKey, description, conditions, accessGroupIds (replaced), updatedBy
        updateTheGroupName = op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: checkTheInputsName.result.id,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_user_group",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: prepareTheFieldsTo.result.updateFields.map((v) => ({
            fieldName: v.fieldName,
            actionType: v.actionType,
            setValue: v.setValue,
          })),
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: true });
      } catch {
        // The group could not be updated; a taken name fails RBAC_GROUP_NAME_TAKEN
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
              duplicateCode: {
                type: "string",
              },
            },
          },
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_GROUP_WRITE_FAILED",
            detail: "the User Group could not be saved",
            failure: updateTheGroupName,
            duplicateCode: "RBAC_GROUP_NAME_TAKEN",
          },
        }, { disableLogging: false });
      }
      // Paging state for the documents that use this group
      const pagingStateForThe = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
        cursor: "",
        hasMore: true,
      }, { disableLogging: false });
      // Every ACTIVE document that uses this group
      const everyActiveDocumentThat = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
        createList: {
          "ua:type": "mappedArray",
        },
        "ua:title": "docs",
        "ua:list_type": "OBJECT",
      }, { disableLogging: false });
      // While there are more documents using this group
      while (each(and(
        eq(pagingStateForThe.hasMore, true),
      ), {
        captureIterations: true,
      })) {
        try {
          // Fetch one page of ACTIVE documents whose userGroupIds contains this group
          fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              isIn("properties_userGroupIds", checkTheInputsName.result.idList),
              eq("properties_status", "ACTIVE"),
            ),
            shouldSearchInAnalyticsStore: false,
            object_type: "OBJ_rbac_document",
            includeRoleMappings: false,
            includeCurrentUserPermissions: false,
            sortBy: [
              {
                field: "id",
                order: "ASC",
              },
            ],
            translationsOption: "DEFAULT",
            page: {
              paginateBy: "CURSOR",
              limit: 500,
              cursor: pagingStateForThe.cursor,
            },
            numberOfRecordsToFetch: "MULTIPLE",
            readThroughSessionVariables: false,
            fields: [
              "id",
              "properties.userGroupIds",
              "properties.customAccessGroupIds",
              "properties.accessGroupIds",
            ],
            includeTotalCount: false,
          }, { disableLogging: false });
          // Keep the page's documents
          op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
            captureAddedItems: false,
            insertLocation: "END",
            itemsToAdd: fetchOnePageOf.objects.map((v) => ({
              id: v.id,
              userGroupIds: v.properties.userGroupIds,
              customAccessGroupIds: v.properties.customAccessGroupIds,
              accessGroupIds: v.properties.accessGroupIds,
            })),
            listName: everyActiveDocumentThat.items[0],
          }, { disableLogging: false });
          // Move the cursor forward
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: pagingStateForThe.cursor,
                value: fetchOnePageOf.cursor.next,
              },
              {
                source: pagingStateForThe.hasMore,
                value: fetchOnePageOf.hasMore,
              },
            ],
          }, { disableLogging: false });
        } catch {
          // The documents could not be read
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
              detail: "the documents using this group could not be read",
            },
          }, { disableLogging: false });
        }
      }
      // The other groups those documents use
      const theOtherGroupsThose = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            ids: {
              type: "array",
            },
            hasAny: {
              type: "boolean",
            },
            count: {
              type: "integer",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            docs: {
              type: "array",
            },
            groupId: {
              type: "string",
            },
          },
        },
        code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef docs = asList(pick('docs')) ?: []\ndef gid = str(pick('groupId'))\ndef others = new LinkedHashSet()\ndocs.each { d -> if (d instanceof Map) strList(d.userGroupIds).each { u -> if (u != gid) others << u } }\ndef ids = new ArrayList(others)\nresult = [ids: ids.isEmpty() ? ['__none__'] : ids, hasAny: !ids.isEmpty(), count: ids.size()]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          docs: everyActiveDocumentThat.items.map((v) => v),
          groupId: checkTheInputsName.result.id,
        },
      }, { disableLogging: false });
      // Their access groups, read once
      const theirAccessGroupsRead = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
        createList: {
          "ua:type": "mappedArray",
        },
        "ua:title": "otherGroups",
        "ua:list_type": "OBJECT",
      }, { disableLogging: false });
      // Any other groups to read?
      if (and(
        eq(theOtherGroupsThose.result.hasAny, true),
      )) {
        // Paging state for the other groups
        const pagingStateForThe2 = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
          cursor: "",
          hasMore: true,
        }, { disableLogging: false });
        // While there are more of those groups
        while (each(and(
          eq(pagingStateForThe2.hasMore, true),
        ), {
          captureIterations: true,
        })) {
          try {
            // Fetch one page of those groups by id
            fetchOnePageOf2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
              triggerInputCondition: and(
                isIn("id", theOtherGroupsThose.result.ids),
              ),
              shouldSearchInAnalyticsStore: false,
              object_type: "OBJ_rbac_user_group",
              includeRoleMappings: false,
              includeCurrentUserPermissions: false,
              sortBy: [
                {
                  field: "id",
                  order: "ASC",
                },
              ],
              translationsOption: "DEFAULT",
              page: {
                paginateBy: "CURSOR",
                limit: 500,
                cursor: pagingStateForThe2.cursor,
              },
              numberOfRecordsToFetch: "MULTIPLE",
              readThroughSessionVariables: false,
              fields: [
                "id",
                "properties.status",
                "properties.accessGroupIds",
              ],
              includeTotalCount: false,
            }, { disableLogging: false });
            // Keep the page's groups
            op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
              captureAddedItems: false,
              insertLocation: "END",
              itemsToAdd: fetchOnePageOf2.objects.map((v) => ({
                id: v.id,
                status: v.properties.status,
                accessGroupIds: v.properties.accessGroupIds,
              })),
              listName: theirAccessGroupsRead.items[0],
            }, { disableLogging: false });
            // Move the cursor forward
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: pagingStateForThe2.cursor,
                  value: fetchOnePageOf2.cursor.next,
                },
                {
                  source: pagingStateForThe2.hasMore,
                  value: fetchOnePageOf2.hasMore,
                },
              ],
            }, { disableLogging: false });
          } catch {
            // The other groups could not be read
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
                fallbackCode: "RBAC_GROUP_READ_FAILED",
                detail: "the User Groups of the documents could not be read",
              },
            }, { disableLogging: false });
          }
        }
      }
      // Recompute each document's accessGroupIds: union of its groups' accessGroupIds and its customAccessGroupIds
      const recomputeEachDocumentS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            updates: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: {
                    type: "string",
                  },
                  accessGroupIds: {
                    type: "array",
                    items: {
                      type: "string",
                    },
                  },
                },
              },
            },
            count: {
              type: "integer",
            },
            checked: {
              type: "integer",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            docs: {
              type: "array",
            },
            groups: {
              type: "array",
            },
            groupId: {
              type: "string",
            },
            groupAccess: {
              type: "array",
            },
          },
        },
        code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef docs = asList(pick('docs')) ?: []\ndef groups = asList(pick('groups')) ?: []\ndef gid = str(pick('groupId'))\ndef access = [:]\ngroups.each { g ->\n  if (!(g instanceof Map) || !str(g.id)) return\n  def st = str(g.status)\n  if (st && st != 'ACTIVE') return\n  access[str(g.id)] = strList(g.accessGroupIds)\n}\naccess[gid] = strList(pick('groupAccess'))\ndef updates = []\ndef seen = [] as Set\ndocs.each { d ->\n  if (!(d instanceof Map) || !str(d.id) || !seen.add(str(d.id))) return\n  def want = new LinkedHashSet()\n  strList(d.userGroupIds).each { u -> def l = access[u]; if (l) want.addAll(l) }\n  want.addAll(strList(d.customAccessGroupIds))\n  def have = new LinkedHashSet(strList(d.accessGroupIds))\n  if (have != want) updates << [id: str(d.id), accessGroupIds: new ArrayList(want)]\n}\nresult = [updates: updates, count: updates.size(), checked: seen.size()]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          docs: everyActiveDocumentThat.items.map((v) => v),
          groups: theirAccessGroupsRead.items.map((v) => v),
          groupId: checkTheInputsName.result.id,
          groupAccess: prepareTheFieldsTo.result.accessGroupIds.map((v) => v),
        },
      }, { disableLogging: false });
      // For each document whose access changed
      for (const forEachDocumentWhose of each(recomputeEachDocumentS.result.updates, {
        captureIterations: true,
      })) {
        try {
          // Write the document's recomputed accessGroupIds
          writeTheDocumentS = op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
            recordId: forEachDocumentWhose.id,
            writeThroughSessionVariables: false,
            object_type: "OBJ_rbac_document",
            skipIfBlank: false,
            skipPermissionCheck: false,
            updateFields: [
              {
                fieldName: "properties.accessGroupIds",
                actionType: "SET",
                setValue: forEachDocumentWhose.accessGroupIds,
              },
            ],
            skipSchemaValidation: true,
            unsetIfNull: false,
          }, { disableLogging: false });
        } catch {
          // A document could not be updated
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
              detail: "a document using this group could not be updated",
              failure: writeTheDocumentS,
            },
          }, { disableLogging: false });
        }
      }
      // Keep the id and the count
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theSavedGroupS.groupId,
            value: checkTheInputsName.result.id,
          },
          {
            source: theSavedGroupS.documentsUpdated,
            value: recomputeEachDocumentS.result.count,
          },
        ],
      }, { disableLogging: false });
    } else {
      try {
        // Create the group, ACTIVE, created and updated by the session email
        createTheGroupActive = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
          useRawPayload: false,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_user_group",
          skipIfBlank: false,
          inlineRefresh: false,
          record: {
            name: checkTheInputsName.result.name,
            nameKey: checkTheInputsName.result.nameKey,
            description: checkTheInputsName.result.description,
            conditions: checkTheInputsName.result.conditions.map((v) => v),
            accessGroupIds: prepareTheFieldsTo.result.accessGroupIds.map((v) => v),
            status: "ACTIVE",
            createdBy: assertAdminFirstWith.email,
            updatedBy: assertAdminFirstWith.email,
          },
          skipSchemaValidation: false,
          useUuid: false,
          batching: false,
        }, { disableLogging: true });
      } catch {
        // The group could not be created; a taken name fails RBAC_GROUP_NAME_TAKEN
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
              duplicateCode: {
                type: "string",
              },
            },
          },
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_GROUP_WRITE_FAILED",
            detail: "the User Group could not be saved",
            failure: createTheGroupActive,
            duplicateCode: "RBAC_GROUP_NAME_TAKEN",
          },
        }, { disableLogging: false });
      }
      // Keep the new id
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theSavedGroupS.groupId,
            value: createTheGroupActive.id,
          },
        ],
      }, { disableLogging: false });
    }
    // Return the saved group
    return {
      id: theSavedGroupS.groupId,
      name: checkTheInputsName.result.name,
      accessGroupIds: prepareTheFieldsTo.result.accessGroupIds.map((v) => v),
      documentsUpdated: theSavedGroupS.documentsUpdated,
    };
  },
);
