import { automation, callable, op, TRIGGER, USER, and, eq, range } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Save Catalogue Value",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first. Adds a value to one Assurant RBAC | Field Catalogue attribute when its normalised form (trimmed, lowercased) is new, or sets the active flag of the existing value; never removes a value. The write is guarded by the record's version and retried up to 3 times, so two admins saving at once lose nothing. Returns {fieldKey, value, active, created}. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_UNKNOWN_ATTRIBUTE, RBAC_CATALOGUE_READ_FAILED, RBAC_CATALOGUE_WRITE_FAILED or RBAC_SAVE_CONFLICT.",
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
          fieldKey: {
            type: "string",
            title: "Field Key",
          },
          value: {
            type: "string",
            title: "Value",
          },
          active: {
            type: "boolean",
            title: "Active",
          },
          created: {
            type: "boolean",
            title: "Created",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          fieldKey: {
            type: "string",
            title: "Field Key",
          },
          value: {
            type: "string",
            title: "Value",
          },
          label: {
            type: "string",
            title: "Label",
          },
          active: {
            type: "boolean",
            title: "Active",
            default: true,
          },
        },
        required: [
          "fieldKey",
          "value",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let readTheAttributeS;
    let writeTheMergedValues;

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
    // Check the inputs: fieldKey and value required, value normalised, label defaults to the value as typed
    const checkTheInputsFieldkey = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          fieldKey: {
            type: "string",
          },
          value: {
            type: "string",
          },
          label: {
            type: "string",
          },
          active: {
            type: "boolean",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          fieldKey: {
            type: "string",
          },
          value: {
            type: "string",
          },
          label: {
            type: "string",
          },
          active: {
            type: "boolean",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef fieldKey = str(pick('fieldKey'))\nif (!fieldKey) fail('RBAC_INVALID_INPUT', 'fieldKey is required')\ndef typed = str(pick('value'))\nif (!typed) fail('RBAC_INVALID_INPUT', 'value is required')\nif (typed.length() > 200) fail('RBAC_INVALID_INPUT', 'value is longer than 200 characters')\ndef label = str(pick('label'))\nif (!label) label = typed\nif (label.length() > 200) fail('RBAC_INVALID_INPUT', 'label is longer than 200 characters')\ndef a = pick('active')\ndef active = true\nif (a instanceof Boolean) {\n  active = a\n} else if (str(a)) {\n  def s = str(a).toLowerCase()\n  if (s == 'true') active = true\n  else if (s == 'false') active = false\n  else fail('RBAC_INVALID_INPUT', 'active must be true or false')\n}\nresult = [fieldKey: fieldKey, value: typed.toLowerCase(), label: label, active: active]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        fieldKey: t.fieldKey,
        value: t.value,
        label: t.label,
        active: t.active,
      },
    }, { disableLogging: false });
    // Save state across attempts
    const saveStateAcrossAttempts = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      saved: false,
      created: false,
    }, { disableLogging: false });
    // Up to 3 attempts: read, merge, write only if the record has not changed since the read
    for (const upTo3Attempt of range({
      start: 0,
      limit: 3,
      step: 1,
      captureIterations: true,
    })) {
      try {
        // Read the attribute's Field Catalogue record with its version
        readTheAttributeS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            eq("id", checkTheInputsFieldkey.result.fieldKey),
          ),
          shouldSearchInAnalyticsStore: false,
          object_type: "OBJ_rbac_field_catalogue",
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
        }, { disableLogging: true });
      } catch {
        // The Field Catalogue could not be read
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
            fallbackCode: "RBAC_CATALOGUE_READ_FAILED",
            detail: "the Field Catalogue could not be read",
          },
        }, { disableLogging: false });
      }
      // Merge the value: add it if its normalised form is new, else set only its active flag; unknown attribute fails RBAC_UNKNOWN_ATTRIBUTE
      const mergeTheValueAdd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            fieldKey: {
              type: "string",
            },
            recordId: {
              type: "string",
            },
            version: {
              type: "integer",
            },
            changed: {
              type: "boolean",
            },
            created: {
              type: "boolean",
            },
            updateFields: {
              type: "array",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            rows: {
              type: "array",
            },
            value: {
              type: "string",
            },
            label: {
              type: "string",
            },
            active: {
              type: "boolean",
            },
          },
        },
        code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef rows = asList(pick('rows')) ?: []\ndef rec = rows.isEmpty() ? null : rows[0]\nif (!(rec instanceof Map) || !str(rec.id)) fail('RBAC_UNKNOWN_ATTRIBUTE', 'that attribute is not in the Field Catalogue')\ndef props = rec.properties instanceof Map ? rec.properties : [:]\ndef ver = rec.v != null ? rec.v : rec.version\nif (!str(ver).isNumber()) fail('RBAC_CATALOGUE_WRITE_FAILED', 'the Field Catalogue record has no version')\ndef value = str(pick('value'))\ndef label = str(pick('label')) ?: value\ndef active = bool(pick('active'))\ndef current = asList(props.values) ?: []\ndef out = []\ndef found = false\ndef changed = false\ncurrent.each { item ->\n  if (!(item instanceof Map)) { out << item; return }\n  def copy = new LinkedHashMap(item)\n  if (str(item.value).toLowerCase() == value) {\n    found = true\n    def was = item.active instanceof Boolean ? item.active : (item.active == null || str(item.active).toLowerCase() != 'false')\n    if (was != active) {\n      copy.active = active\n      changed = true\n    }\n  }\n  out << copy\n}\nif (!found) {\n  out << [value: value, label: label, active: active]\n  changed = true\n}\nresult = [\n  fieldKey: str(props.fieldKey) ?: str(rec.id),\n  recordId: str(rec.id),\n  version: str(ver).toBigDecimal().longValue(),\n  changed: changed,\n  created: !found,\n  updateFields: [[fieldName: 'properties.values', actionType: 'SET', setValue: out]]\n]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          rows: readTheAttributeS.objects.map((v) => v),
          value: checkTheInputsFieldkey.result.value,
          label: checkTheInputsFieldkey.result.label,
          active: checkTheInputsFieldkey.result.active,
        },
      }, { disableLogging: false });
      // Nothing to change?
      if (and(
        eq(mergeTheValueAdd.result.changed, false),
      )) {
        // Already saved as asked
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: saveStateAcrossAttempts.saved,
              value: true,
            },
            {
              source: saveStateAcrossAttempts.created,
              value: false,
            },
          ],
        }, { disableLogging: false });
        // Break
        break;
      }
      try {
        // Write the merged values only if the record is still at the version read
        writeTheMergedValues = op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
          numberOfRecordsToUpdate: "SINGLE",
          triggerInputCondition: and(
            eq("id", mergeTheValueAdd.result.recordId),
            eq("v", mergeTheValueAdd.result.version),
          ),
          object_type: "OBJ_rbac_field_catalogue",
          skipIfBlank: false,
          skipVersionCapture: false,
          updateFields: mergeTheValueAdd.result.updateFields.map((v) => ({
            fieldName: v.fieldName,
            actionType: v.actionType,
            setValue: v.setValue,
          })),
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: true });
      } catch {
        // The Field Catalogue could not be written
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
            fallbackCode: "RBAC_CATALOGUE_WRITE_FAILED",
            detail: "the Field Catalogue could not be written",
            failure: writeTheMergedValues,
          },
        }, { disableLogging: false });
      }
      // Written?
      if (and(
        eq(writeTheMergedValues.result, true),
      )) {
        // Saved
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: saveStateAcrossAttempts.saved,
              value: true,
            },
            {
              source: saveStateAcrossAttempts.created,
              value: mergeTheValueAdd.result.created,
            },
          ],
        }, { disableLogging: false });
        // Break
        break;
      }
    }
    // Fail RBAC_SAVE_CONFLICT unless an attempt saved
    const failRbacSaveConflict = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          created: {
            type: "boolean",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          saved: {
            type: "boolean",
          },
          created: {
            type: "boolean",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\nif (!bool(pick('saved'))) throw new IllegalStateException('RBAC_SAVE_CONFLICT: the Field Catalogue record kept changing while saving; nothing was saved, try again')\nresult = [created: bool(pick('created'))]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        saved: saveStateAcrossAttempts.saved,
        created: saveStateAcrossAttempts.created,
      },
    }, { disableLogging: false });
    // Return the saved value
    return {
      fieldKey: checkTheInputsFieldkey.result.fieldKey,
      value: checkTheInputsFieldkey.result.value,
      active: checkTheInputsFieldkey.result.active,
      created: failRbacSaveConflict.result.created,
    };
  },
);
