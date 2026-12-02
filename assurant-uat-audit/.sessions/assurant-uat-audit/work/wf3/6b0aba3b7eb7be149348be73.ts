import { automation, callable, op, TRIGGER, USER, and, each, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Get Catalogue",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first, then reads every Assurant RBAC | Field Catalogue record page by page and returns {fields: [{fieldKey, label, order, values (each with its active flag), aliases}]} sorted by order. Fails with RBAC_NOT_ADMIN, RBAC_CONFIG_MISSING or RBAC_CONFIG_INVALID.",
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
          fields: {
            type: "array",
            title: "Fields",
            items: {
              type: "object",
              properties: {
                fieldKey: {
                  type: "string",
                },
                label: {
                  type: "string",
                },
                order: {
                  type: "number",
                },
                values: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                aliases: {
                  type: "object",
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
    let assertAdminFirstWith;
    let fetchOnePageOf;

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
    // Paging state for the Field Catalogue read
    const pagingStateForThe = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      cursor: "",
      hasMore: true,
    }, { disableLogging: false });
    // Every Field Catalogue record, across pages
    const everyFieldCatalogueRecord = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "catalogue",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // While the Field Catalogue has more pages
    while (each(and(
      eq(pagingStateForThe.hasMore, true),
    ), {
      captureIterations: true,
    })) {
      try {
        // Fetch one page of Field Catalogue records
        fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          shouldSearchInAnalyticsStore: false,
          object_type: "OBJ_rbac_field_catalogue",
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
            "properties.fieldKey",
            "properties.label",
            "properties.order",
            "properties.values",
            "properties.aliases",
          ],
        }, { disableLogging: false });
        // Append the page's records
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: fetchOnePageOf.objects.map((v) => ({
            fieldKey: v.properties.fieldKey,
            label: v.properties.label,
            order: v.properties.order,
            values: v.properties.values,
            aliases: v.properties.aliases,
          })),
          listName: everyFieldCatalogueRecord.items[0],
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
            fallbackCode: "RBAC_CONFIG_INVALID",
            detail: "the Field Catalogue could not be read",
          },
        }, { disableLogging: false });
      }
    }
    // Shape the fields, sorted by order; an empty catalogue fails RBAC_CONFIG_MISSING
    const shapeTheFieldsSorted = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          fields: {
            type: "array",
          },
          count: {
            type: "integer",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          records: {
            type: "array",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef rows = asList(pick('records'))\nif (rows == null) fail('RBAC_CONFIG_INVALID', 'the Field Catalogue records could not be read')\nif (rows.isEmpty()) fail('RBAC_CONFIG_MISSING', 'the Field Catalogue has no records')\ndef seen = [] as Set\ndef fields = []\nrows.each { r ->\n  if (!(r instanceof Map)) fail('RBAC_CONFIG_INVALID', 'a Field Catalogue record could not be read')\n  def key = str(r.fieldKey)\n  if (!key) fail('RBAC_CONFIG_INVALID', 'a Field Catalogue record has no fieldKey')\n  if (!seen.add(key)) return\n  def vals = []\n  def rv = asList(r.values) ?: []\n  rv.each { v ->\n    if (!(v instanceof Map)) return\n    def val = str(v.value)\n    if (!val) return\n    def lab = str(v.label) ?: val\n    def act = v.active instanceof Boolean ? v.active : (v.active == null || str(v.active).toLowerCase() != 'false')\n    vals << [value: val, label: lab, active: act]\n  }\n  def al = asMap(r.aliases) ?: [:]\n  def ord = null\n  if (r.order instanceof Number) ord = r.order\n  else if (str(r.order).isNumber()) ord = str(r.order).toBigDecimal()\n  fields << [fieldKey: key, label: str(r.label) ?: key, order: ord, values: vals, aliases: al]\n}\nfields.sort { a, b ->\n  ((a.order == null ? 1 : 0) <=> (b.order == null ? 1 : 0)) ?:\n  ((a.order == null || b.order == null) ? 0 : ((a.order as BigDecimal) <=> (b.order as BigDecimal))) ?:\n  (a.fieldKey <=> b.fieldKey)\n}\nresult = [fields: fields, count: fields.size()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        records: everyFieldCatalogueRecord.items.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the catalogue
    return {
      fields: shapeTheFieldsSorted.result.fields.map((v) => ({
        fieldKey: v.fieldKey,
        label: v.label,
        order: v.order,
        values: {
          "ua:type": "mappedArray",
          source: v.values,
          items: v.values[0],
        },
        aliases: v.aliases,
      })),
    };
  },
);
