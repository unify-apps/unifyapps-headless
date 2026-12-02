import { automation, schedule, op, RUN, TRIGGER, and, each, eq, gt, lt, or, stop } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Nightly Reconcile",
    description: "Daily at 02:00 UTC. Loads every Assurant RBAC | Access Group once, then pages ACTIVE Assurant RBAC | User Access rows 200 at a time (keyset on id). For each user it gets fresh attributes from the deployed Assurant RBAC | Get User Attributes (not found or terminated: DELETED, groupIds []) and normalises them through Assurant RBAC | Normalize Attributes; then it calls Assurant RBAC | Match Rules once per page and replaces each user's groupIds and attributes (lastSource RECONCILE). A failing user is recorded with its error code and the run goes on. Logs totals only {usersProcessed, usersChanged, usersDeleted, usersFailed, failures}; fails with RBAC_RECONCILE_PARTIAL when any user failed.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: false,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: schedule({
      cron: "EXPRESSION",
      expression: "0 2 * * *",
      sequential: false,
      timezone: "UTC",
    }),
  },
  () => {
    let fetchOnePageOf;
    let fetchTheNext200;
    let getFreshAttributesThrough;
    let normaliseTheAttributesThrough;
    let matchThePageS;
    let writeThePageS;

    // Paging state and totals for the groups and users
    const pagingStateAndTotals = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      processed: 0,
      uHasMore: true,
      deleted: 0,
      offset: 0,
      hasMore: true,
      lastId: "",
      failed: 0,
      changed: 0,
    }, { disableLogging: false });
    // Collect every Access Group once, 200 per page
    const collectEveryAccessGroup = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "groups",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // While there are more group pages
    while (each(and(
      eq(pagingStateAndTotals.hasMore, true),
    ), {
      captureIterations: true,
    })) {
      try {
        // Fetch one page of Access Groups
        fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          shouldSearchInAnalyticsStore: false,
          object_type: "OBJ_rbac_access_group",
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
            paginateBy: "OFFSET",
            limit: 200,
            offset: pagingStateAndTotals.offset,
          },
          numberOfRecordsToFetch: "MULTIPLE",
          readThroughSessionVariables: false,
          fields: [
            "id",
            "properties.groupId",
            "properties.rule",
            "properties.isPublic",
          ],
        }, { disableLogging: false });
      } catch {
        // Fail: the Access Groups could not be read, so no user was processed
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
              failure: {
                type: "object",
              },
              fallbackCode: {
                type: "string",
              },
              detail: {
                type: "string",
              },
            },
          },
          code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INVALID_INPUT').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_RECONCILE_PARTIAL",
            detail: "could not read the Access Groups; no user was processed",
          },
        }, { disableLogging: false });
      }
      // Any groups on this page?
      if (and(
        gt(`=LEN(${fetchOnePageOf.objects})`, 0),
      )) {
        // Add the page's groups to the list
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: fetchOnePageOf.objects.map((v) => ({
            groupId: v.properties.groupId,
            rule: v.properties.rule,
            isPublic: v.properties.isPublic,
          })),
          listName: collectEveryAccessGroup.items[0],
        }, { disableLogging: false });
      }
      // Short page?
      if (and(
        lt(`=LEN(${fetchOnePageOf.objects})`, 200),
      )) {
        // Stop paging the groups
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: pagingStateAndTotals.hasMore,
              value: false,
            },
          ],
        }, { disableLogging: false });
      } else {
        // Advance to the next group page
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: pagingStateAndTotals.offset,
              value: `=SUM(${pagingStateAndTotals.offset},200)`,
            },
          ],
        }, { disableLogging: false });
      }
    }
    // Users that failed, with their error code
    const usersThatFailedWith = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "failures",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // The current page's active users, ready to match
    const theCurrentPageS = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "pageUsers",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // While there are more user pages
    while (each(and(
      eq(pagingStateAndTotals.uHasMore, true),
    ), {
      captureIterations: true,
    })) {
      try {
        // Fetch the next 200 ACTIVE users after the last id
        fetchTheNext200 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            eq("properties_status", "ACTIVE"),
            gt("id", pagingStateAndTotals.lastId),
          ),
          shouldSearchInAnalyticsStore: false,
          object_type: "OBJ_rbac_user_access",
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
            paginateBy: "OFFSET",
            limit: 200,
            offset: 0,
          },
          numberOfRecordsToFetch: "MULTIPLE",
          readThroughSessionVariables: false,
          fields: [
            "id",
            "properties.email",
            "properties.groupIds",
          ],
        }, { disableLogging: true });
      } catch {
        // Fail: a User Access page could not be read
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
              failure: {
                type: "object",
              },
              fallbackCode: {
                type: "string",
              },
              detail: {
                type: "string",
              },
            },
          },
          code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INVALID_INPUT').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_RECONCILE_PARTIAL",
            detail: "could not read a User Access page; earlier pages were processed",
          },
        }, { disableLogging: false });
      }
      // Read the page size and where the next page starts
      const readThePageSize = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            lastId: {
              type: "string",
            },
            size: {
              type: "number",
            },
            hasMore: {
              type: "boolean",
            },
          },
          required: [
            "lastId",
            "size",
            "hasMore",
          ],
        },
        input: {
          type: "object",
          properties: {
            ids: {
              type: "array",
              items: {
                type: "string",
              },
            },
            prevId: {
              type: "string",
            },
          },
        },
        code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef raw = pick('ids')\ndef list = (raw instanceof List) ? raw : []\ndef size = list.size()\ndef prev = pick('prevId')\ndef lastId = size > 0 ? list[size - 1].toString() : (prev == null ? '' : prev.toString())\nresult = [lastId: lastId, size: size, hasMore: (size >= 200)]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          ids: fetchTheNext200.objects.map((v) => v.id),
          prevId: pagingStateAndTotals.lastId,
        },
      }, { disableLogging: false });
      // Start the page's list empty
      op("variable_by_unifyapps", "variable_by_unifyapps_clear_list", {
        listName: theCurrentPageS.items[0],
      }, { disableLogging: false });
      // For each user on the page
      for (const forEachUserOn of each(fetchTheNext200.objects, {
        captureIterations: true,
      })) {
        try {
          // Get fresh attributes through the deployed Assurant RBAC | Get User Attributes
          getFreshAttributesThrough = op("callables", "callables_call_automation", {
            automationId: "6b09e72a7eb7be14932f30ad",
            inheritParentRuntimeConnections: false,
            synchronous: true,
            version: "-1",
            parameters: {
              email: forEachUserOn.properties.email,
            },
            executeOnSameVM: false,
          }, { disableLogging: true });
        } catch {
          // Read the lookup's error code
          const readTheLookupS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                errorCode: {
                  type: "string",
                },
              },
              required: [
                "errorCode",
              ],
            },
            input: {
              type: "object",
              properties: {
                failure: {
                  type: "object",
                },
                fallbackCode: {
                  type: "string",
                },
              },
            },
            code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_RECONCILE_PARTIAL').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef m = (text =~ /(RBAC_[A-Z_]+)/)\ndef code = m.find() ? m.group(1) : fallback\nresult = [errorCode: code.toString()]",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              failure: getFreshAttributesThrough,
              fallbackCode: "RBAC_USER_LOOKUP_FAILED",
            },
          }, { disableLogging: false });
          // Record the lookup failure
          op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
            itemToAdd: {
              email: forEachUserOn.properties.email,
              errorCode: readTheLookupS.result.errorCode,
            },
            insertLocation: "END",
            captureAddedItem: false,
            listName: usersThatFailedWith.items[0],
          }, { disableLogging: false });
          // Count the failed user
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: pagingStateAndTotals.failed,
                value: `=SUM(${pagingStateAndTotals.failed},1)`,
              },
            ],
          }, { disableLogging: false });
          // Continue
          continue;
        }
        // Not found or terminated?
        if (or(
          eq(getFreshAttributesThrough.found, false),
          eq(getFreshAttributesThrough.terminated, true),
        )) {
          try {
            // Mark the user DELETED
            op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
              recordId: forEachUserOn.id,
              writeThroughSessionVariables: false,
              object_type: "OBJ_rbac_user_access",
              skipIfBlank: false,
              skipPermissionCheck: false,
              updateFields: [
                {
                  fieldName: "properties.status",
                  actionType: "SET",
                  setValue: "DELETED",
                },
                {
                  fieldName: "properties.groupIds",
                  actionType: "SET",
                  setValue: [],
                },
                {
                  fieldName: "properties.computedAt",
                  actionType: "SET",
                  setValue: RUN.currentTime,
                },
                {
                  fieldName: "properties.lastSource",
                  actionType: "SET",
                  setValue: "RECONCILE",
                },
              ],
              skipSchemaValidation: true,
              unsetIfNull: false,
            }, { disableLogging: false });
          } catch {
            // Record the write failure
            op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
              itemToAdd: {
                email: forEachUserOn.properties.email,
                errorCode: "RBAC_USER_WRITE_FAILED",
              },
              insertLocation: "END",
              captureAddedItem: false,
              listName: usersThatFailedWith.items[0],
            }, { disableLogging: false });
            // Count the failed user
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: pagingStateAndTotals.failed,
                  value: `=SUM(${pagingStateAndTotals.failed},1)`,
                },
              ],
            }, { disableLogging: false });
            // Continue
            continue;
          }
          // Count the deleted user as changed
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: pagingStateAndTotals.deleted,
                value: `=SUM(${pagingStateAndTotals.deleted},1)`,
              },
              {
                source: pagingStateAndTotals.changed,
                value: `=SUM(${pagingStateAndTotals.changed},1)`,
              },
            ],
          }, { disableLogging: false });
          // Continue
          continue;
        }
        try {
          // Normalise the attributes through the deployed Assurant RBAC | Normalize Attributes
          normaliseTheAttributesThrough = op("callables", "callables_call_automation", {
            automationId: "6b09e7e4529db658ae9b7064",
            inheritParentRuntimeConnections: false,
            synchronous: true,
            version: "-1",
            parameters: {
              mode: "USER",
              data: getFreshAttributesThrough.attributes,
            },
            executeOnSameVM: false,
          }, { disableLogging: true });
        } catch {
          // Read the normaliser's error code
          const readTheNormaliserS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                errorCode: {
                  type: "string",
                },
              },
              required: [
                "errorCode",
              ],
            },
            input: {
              type: "object",
              properties: {
                failure: {
                  type: "object",
                },
                fallbackCode: {
                  type: "string",
                },
              },
            },
            code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_RECONCILE_PARTIAL').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef m = (text =~ /(RBAC_[A-Z_]+)/)\ndef code = m.find() ? m.group(1) : fallback\nresult = [errorCode: code.toString()]",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              failure: normaliseTheAttributesThrough,
              fallbackCode: "RBAC_INVALID_INPUT",
            },
          }, { disableLogging: false });
          // Record the normalise failure
          op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
            itemToAdd: {
              email: forEachUserOn.properties.email,
              errorCode: readTheNormaliserS.result.errorCode,
            },
            insertLocation: "END",
            captureAddedItem: false,
            listName: usersThatFailedWith.items[0],
          }, { disableLogging: false });
          // Count the failed user
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: pagingStateAndTotals.failed,
                value: `=SUM(${pagingStateAndTotals.failed},1)`,
              },
            ],
          }, { disableLogging: false });
          // Continue
          continue;
        }
        // Queue the user for this page's match
        op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
          itemToAdd: {
            id: forEachUserOn.id,
            email: forEachUserOn.properties.email,
            attributes: normaliseTheAttributesThrough.attributes,
            oldGroupIds: forEachUserOn.properties.groupIds,
          },
          insertLocation: "END",
          captureAddedItem: false,
          listName: theCurrentPageS.items[0],
        }, { disableLogging: true });
      }
      // Any active users to match on this page?
      if (and(
        gt(`=LEN(${theCurrentPageS.items})`, 0),
      )) {
        try {
          // Match the page's active users against every group through the deployed Assurant RBAC | Match Rules
          matchThePageS = op("callables", "callables_call_automation", {
            automationId: "6b09e72a71721a18bf03101b",
            inheritParentRuntimeConnections: false,
            synchronous: true,
            version: "-1",
            parameters: {
              users: theCurrentPageS.items.map((v) => ({
                email: v.email,
                attributes: v.attributes,
              })),
              groups: collectEveryAccessGroup.items.map((v) => ({
                groupId: v.groupId,
                rule: v.rule,
                isPublic: v.isPublic,
              })),
            },
            executeOnSameVM: false,
          }, { disableLogging: true });
          // Build each user's replacement: groupIds, attributes, computedAt, lastSource
          const buildEachUserS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                updates: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                emailById: {
                  type: "object",
                },
                changedIds: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },
                count: {
                  type: "number",
                },
              },
              required: [
                "updates",
                "emailById",
                "changedIds",
                "count",
              ],
            },
            input: {
              type: "object",
              properties: {
                users: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                matches: {
                  type: "object",
                },
                now: {
                  type: "number",
                },
              },
            },
            code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef raw = pick('users')\ndef users = (raw instanceof List) ? raw : []\ndef matches = pick('matches')\nif (!(matches instanceof Map)) matches = [:]\ndef now = pick('now')\ndef updates = []\ndef emailById = [:]\ndef changedIds = []\nusers.each { u ->\n  if (!(u instanceof Map) || u.id == null) return\n  def id = u.id.toString()\n  def email = u.email == null ? '' : u.email.toString()\n  def hit = matches.get(email)\n  def newIds = new LinkedHashSet()\n  if (hit instanceof Collection) hit.each { x -> if (x != null) newIds.add(x.toString()) }\n  def old = new HashSet()\n  if (u.oldGroupIds instanceof Collection) u.oldGroupIds.each { x -> if (x != null) old.add(x.toString()) }\n  if (old != new HashSet(newIds)) changedIds << id\n  emailById[id] = email\n  updates << [id: id, updateFields: [\n    [fieldName: 'properties.groupIds', actionType: 'SET', setValue: new ArrayList(newIds)],\n    [fieldName: 'properties.attributes', actionType: 'SET', setValue: ((u.attributes instanceof Map) ? u.attributes : [:])],\n    [fieldName: 'properties.computedAt', actionType: 'SET', setValue: now],\n    [fieldName: 'properties.lastSource', actionType: 'SET', setValue: 'RECONCILE']\n  ]]\n}\nresult = [updates: updates, emailById: emailById, changedIds: changedIds, count: updates.size()]",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              users: theCurrentPageS.items.map((v) => v),
              matches: matchThePageS.matches,
              now: RUN.currentTime,
            },
          }, { disableLogging: true });
          try {
            // Write the page's users in one bulk update
            writeThePageS = op("storage_by_unifyapps", "storage_by_unifyapps_bulk_update_record_by_id", {
              object_type: "OBJ_rbac_user_access",
              skipIfBlank: false,
              skipSchemaValidation: true,
              updates: buildEachUserS.result.updates.map((v) => ({
                id: v.id,
                updateFields: {
                  "ua:type": "mappedArray",
                  source: v.updateFields,
                  items: {
                    fieldName: v.updateFields[0].fieldName,
                    actionType: v.updateFields[0].actionType,
                    setValue: v.updateFields[0].setValue,
                  },
                },
              })),
              unsetIfNull: false,
            }, { disableLogging: true });
            // Count the changes and the rows that failed to write
            const countTheChangesAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
              output: {
                type: "object",
                properties: {
                  failures: {
                    type: "array",
                    items: {
                      type: "object",
                    },
                  },
                  failedCount: {
                    type: "number",
                  },
                  changedOk: {
                    type: "number",
                  },
                },
                required: [
                  "failures",
                  "failedCount",
                  "changedOk",
                ],
              },
              input: {
                type: "object",
                properties: {
                  errors: {
                    type: "object",
                  },
                  emailById: {
                    type: "object",
                  },
                  changedIds: {
                    type: "array",
                    items: {
                      type: "string",
                    },
                  },
                },
              },
              code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef errors = pick('errors')\nif (!(errors instanceof Map)) errors = [:]\ndef emailById = pick('emailById')\nif (!(emailById instanceof Map)) emailById = [:]\ndef changedRaw = pick('changedIds')\ndef changedIds = (changedRaw instanceof List) ? changedRaw : []\ndef failures = []\nerrors.each { id, msg -> failures << [email: (emailById.get(id.toString()) ?: id).toString(), errorCode: 'RBAC_USER_WRITE_FAILED'] }\ndef changedOk = changedIds.findAll { !errors.containsKey(it.toString()) }.size()\nresult = [failures: failures, failedCount: failures.size(), changedOk: changedOk]",
              compile_static: false,
              captureStdOutput: false,
              parameters: {
                errors: writeThePageS.errors,
                emailById: buildEachUserS.result.emailById,
                changedIds: buildEachUserS.result.changedIds.map((v) => v),
              },
            }, { disableLogging: false });
            // Add the page's changed and failed counts
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: pagingStateAndTotals.changed,
                  value: `=SUM(${pagingStateAndTotals.changed},${countTheChangesAnd.result.changedOk})`,
                },
                {
                  source: pagingStateAndTotals.failed,
                  value: `=SUM(${pagingStateAndTotals.failed},${countTheChangesAnd.result.failedCount})`,
                },
              ],
            }, { disableLogging: false });
            // Any rows that failed to write?
            if (and(
              gt(countTheChangesAnd.result.failedCount, 0),
            )) {
              // Record the rows that failed to write
              op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
                captureAddedItems: false,
                insertLocation: "END",
                itemsToAdd: countTheChangesAnd.result.failures.map((v) => ({
                  email: v.email,
                  errorCode: v.errorCode,
                })),
                listName: usersThatFailedWith.items[0],
              }, { disableLogging: false });
            }
          } catch {
            // Every user on the page failed to write
            const everyUserOnThe = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
              output: {
                type: "object",
                properties: {
                  failures: {
                    type: "array",
                    items: {
                      type: "object",
                    },
                  },
                  failedCount: {
                    type: "number",
                  },
                },
                required: [
                  "failures",
                  "failedCount",
                ],
              },
              input: {
                type: "object",
                properties: {
                  users: {
                    type: "array",
                    items: {
                      type: "object",
                    },
                  },
                  failure: {
                    type: "object",
                  },
                  fallbackCode: {
                    type: "string",
                  },
                },
              },
              code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef raw = pick('users')\ndef users = (raw instanceof List) ? raw : []\ndef fallback = (pick('fallbackCode') ?: 'RBAC_MATCH_FAILED').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef m = (text =~ /(RBAC_[A-Z_]+)/)\ndef code = m.find() ? m.group(1) : fallback\ndef failures = users.findAll { it instanceof Map }.collect { u -> [email: (u.email == null ? '' : u.email.toString()), errorCode: code.toString()] }\nresult = [failures: failures, failedCount: failures.size()]",
              compile_static: false,
              captureStdOutput: false,
              parameters: {
                users: theCurrentPageS.items.map((v) => ({
                  email: v.email,
                })),
                fallbackCode: "RBAC_USER_WRITE_FAILED",
              },
            }, { disableLogging: false });
            // Record the page's write failures
            op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
              captureAddedItems: false,
              insertLocation: "END",
              itemsToAdd: everyUserOnThe.result.failures.map((v) => ({
                email: v.email,
                errorCode: v.errorCode,
              })),
              listName: usersThatFailedWith.items[0],
            }, { disableLogging: false });
            // Count the page's failed users
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: pagingStateAndTotals.failed,
                  value: `=SUM(${pagingStateAndTotals.failed},${everyUserOnThe.result.failedCount})`,
                },
              ],
            }, { disableLogging: false });
          }
        } catch {
          // Every active user on the page failed to match
          const everyActiveUserOn = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                failures: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                failedCount: {
                  type: "number",
                },
              },
              required: [
                "failures",
                "failedCount",
              ],
            },
            input: {
              type: "object",
              properties: {
                users: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                failure: {
                  type: "object",
                },
                fallbackCode: {
                  type: "string",
                },
              },
            },
            code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef raw = pick('users')\ndef users = (raw instanceof List) ? raw : []\ndef fallback = (pick('fallbackCode') ?: 'RBAC_MATCH_FAILED').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef m = (text =~ /(RBAC_[A-Z_]+)/)\ndef code = m.find() ? m.group(1) : fallback\ndef failures = users.findAll { it instanceof Map }.collect { u -> [email: (u.email == null ? '' : u.email.toString()), errorCode: code.toString()] }\nresult = [failures: failures, failedCount: failures.size()]",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              users: theCurrentPageS.items.map((v) => ({
                email: v.email,
              })),
              failure: matchThePageS,
              fallbackCode: "RBAC_MATCH_FAILED",
            },
          }, { disableLogging: false });
          // Record the page's match failures
          op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
            captureAddedItems: false,
            insertLocation: "END",
            itemsToAdd: everyActiveUserOn.result.failures.map((v) => ({
              email: v.email,
              errorCode: v.errorCode,
            })),
            listName: usersThatFailedWith.items[0],
          }, { disableLogging: false });
          // Count the page's failed users
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: pagingStateAndTotals.failed,
                value: `=SUM(${pagingStateAndTotals.failed},${everyActiveUserOn.result.failedCount})`,
              },
            ],
          }, { disableLogging: false });
        }
      }
      // Count the page's users and move to the next page
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: pagingStateAndTotals.processed,
            value: `=SUM(${pagingStateAndTotals.processed},${readThePageSize.result.size})`,
          },
          {
            source: pagingStateAndTotals.lastId,
            value: readThePageSize.result.lastId,
          },
          {
            source: pagingStateAndTotals.uHasMore,
            value: readThePageSize.result.hasMore,
          },
        ],
      }, { disableLogging: false });
    }
    // Report the totals: usersProcessed, usersChanged, usersDeleted, usersFailed, failures
    const reportTheTotalsUsersprocessed = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          usersProcessed: {
            type: "number",
          },
          usersChanged: {
            type: "number",
          },
          usersDeleted: {
            type: "number",
          },
          usersFailed: {
            type: "number",
          },
          failures: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "usersProcessed",
          "usersChanged",
          "usersDeleted",
          "usersFailed",
          "failures",
        ],
      },
      input: {
        type: "object",
        properties: {
          usersProcessed: {
            type: "number",
          },
          usersChanged: {
            type: "number",
          },
          usersDeleted: {
            type: "number",
          },
          usersFailed: {
            type: "number",
          },
          failures: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef num = { String n -> def v = pick(n); v == null || v.toString().trim().isEmpty() ? 0 : (v.toString() as BigDecimal).longValue() }\ndef raw = pick('failures')\ndef failures = (raw instanceof List) ? raw.findAll { it instanceof Map }.collect { [email: (it.email ?: '').toString(), errorCode: (it.errorCode ?: '').toString()] } : []\nresult = [usersProcessed: num('usersProcessed'), usersChanged: num('usersChanged'), usersDeleted: num('usersDeleted'), usersFailed: num('usersFailed'), failures: failures]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        usersProcessed: pagingStateAndTotals.processed,
        usersChanged: pagingStateAndTotals.changed,
        usersDeleted: pagingStateAndTotals.deleted,
        usersFailed: pagingStateAndTotals.failed,
        failures: usersThatFailedWith.items.map((v) => v),
      },
    }, { disableLogging: false });
    // Did any user fail?
    if (and(
      gt(reportTheTotalsUsersprocessed.result.usersFailed, 0),
    )) {
      // Fail after every user was processed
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
            failure: {
              type: "object",
            },
            fallbackCode: {
              type: "string",
            },
            detail: {
              type: "string",
            },
          },
        },
        code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INVALID_INPUT').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_RECONCILE_PARTIAL",
          detail: `${reportTheTotalsUsersprocessed.result.usersFailed} of ${reportTheTotalsUsersprocessed.result.usersProcessed} users failed; ${reportTheTotalsUsersprocessed.result.usersChanged} changed, ${reportTheTotalsUsersprocessed.result.usersDeleted} deleted`,
        },
      }, { disableLogging: false });
    }
    // Done
    stop();
  },
);
