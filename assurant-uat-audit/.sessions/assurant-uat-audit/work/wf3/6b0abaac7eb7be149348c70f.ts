import { automation, callable, op, TRIGGER, USER, and, each, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | List User Groups",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first, then reads every ACTIVE Assurant RBAC | User Group page by page and returns {groups: [{id, name, description, conditions, accessGroupIds, isEveryone}]}: the system group Everyone (e_6b0fd6acf778261c39010f96, isEveryone true, conditions [{__allEmployees__: true}]) first, then the rest sorted by name with isEveryone false. No groups yet answers {groups: []}. Fails with RBAC_NOT_ADMIN or RBAC_GROUP_READ_FAILED.",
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
          groups: {
            type: "array",
            title: "Groups",
            items: {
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
                  items: {
                    type: "object",
                  },
                },
                accessGroupIds: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },
                isEveryone: {
                  type: "boolean",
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
    // Paging state for the User Group read
    const pagingStateForThe = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      cursor: "",
      hasMore: true,
    }, { disableLogging: false });
    // Every ACTIVE User Group, across pages
    const everyActiveUserGroup = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "groups",
      "ua:list_type": "OBJECT",
    }, { disableLogging: true });
    // While there are more ACTIVE User Groups
    while (each(and(
      eq(pagingStateForThe.hasMore, true),
    ), {
      captureIterations: true,
    })) {
      try {
        // Fetch one page of ACTIVE User Groups
        fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            eq("properties_status", "ACTIVE"),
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
            cursor: pagingStateForThe.cursor,
          },
          numberOfRecordsToFetch: "MULTIPLE",
          readThroughSessionVariables: false,
          fields: [
            "id",
            "properties.name",
            "properties.description",
            "properties.conditions",
            "properties.accessGroupIds",
          ],
          includeTotalCount: false,
        }, { disableLogging: true });
        // Append the page's groups
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: fetchOnePageOf.objects.map((v) => ({
            id: v.id,
            name: v.properties.name,
            description: v.properties.description,
            conditions: v.properties.conditions,
            accessGroupIds: v.properties.accessGroupIds,
          })),
          listName: everyActiveUserGroup.items[0],
        }, { disableLogging: true });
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
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_GROUP_READ_FAILED",
            detail: "the User Groups could not be read",
          },
        }, { disableLogging: false });
      }
    }
    // Shape the groups, sorted by name
    const shapeTheGroupsSorted = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          groups: {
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
          rows: {
            type: "array",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef rows = asList(pick('rows'))\nif (rows == null) fail('RBAC_GROUP_READ_FAILED', 'the User Groups could not be read')\ndef seen = [] as Set\ndef groups = []\nrows.each { r ->\n  if (!(r instanceof Map)) return\n  def id = str(r.id)\n  if (!id || !seen.add(id)) return\n  def conds = (asList(r.conditions) ?: []).findAll { c -> c instanceof Map }\n  groups << [id: id, name: str(r.name), description: str(r.description), conditions: conds, accessGroupIds: strList(r.accessGroupIds), isEveryone: id == 'e_6b0fd6acf778261c39010f96']\n}\ngroups.sort { a, b -> (b.isEveryone <=> a.isEveryone) ?: (a.name.toLowerCase() <=> b.name.toLowerCase()) ?: (a.id <=> b.id) }\nresult = [groups: groups, count: groups.size()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: everyActiveUserGroup.items.map((v) => v),
      },
    }, { disableLogging: true });
    // Return the ACTIVE User Groups
    return {
      groups: shapeTheGroupsSorted.result.groups.map((v) => ({
        id: v.id,
        name: v.name,
        description: v.description,
        conditions: {
          "ua:type": "mappedArray",
          source: v.conditions,
          items: v.conditions[0],
        },
        accessGroupIds: {
          "ua:type": "mappedArray",
          source: v.accessGroupIds,
          items: v.accessGroupIds[0],
        },
        isEveryone: v.isEveryone,
      })),
    };
  },
);
