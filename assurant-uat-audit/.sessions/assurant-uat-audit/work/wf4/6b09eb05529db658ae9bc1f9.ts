import { automation, appEvent, op, TRIGGER, and, each, eq, gt, stop } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | New Group Backfill",
    description: "Runs when an Assurant RBAC | Access Group record is created. Pages ACTIVE Assurant RBAC | User Access rows 200 at a time (keyset on id), calls the deployed Assurant RBAC | Match Rules once per page with that page's users and the new group only, and adds the groupId (add to set) to every matching user that does not have it yet, setting lastSource BACKFILL on those users only. Idempotent. Logs totals {pages, usersScanned, usersAdded}; fails with RBAC_BACKFILL_FAILED after all pages when any page failed.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: false,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: appEvent("storage_by_unifyapps", "storage_by_unifyapps_on_create_record", {
      object_type: "OBJ_rbac_access_group",
    }),
  },
  (t) => {
    let fetchTheNext200;
    let matchThePageS;
    let addTheGroupidTo;

    // Paging state and totals
    const pagingStateAndTotals = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      pages: 0,
      usersAdded: 0,
      failedPages: 0,
      hasMore: true,
      lastId: "",
      usersScanned: 0,
    }, { disableLogging: false });
    // While there are more user pages
    while (each(and(
      eq(pagingStateAndTotals.hasMore, true),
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
          code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INVALID_INPUT').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_BACKFILL_FAILED",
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
      // Any users on this page?
      if (and(
        gt(readThePageSize.result.size, 0),
      )) {
        try {
          // Match the page's users against the new group only, through the deployed Assurant RBAC | Match Rules
          matchThePageS = op("callables", "callables_call_automation", {
            automationId: "6b09e72a71721a18bf03101b",
            inheritParentRuntimeConnections: false,
            synchronous: true,
            version: "-1",
            parameters: {
              groups: [
                {
                  groupId: t.properties.groupId,
                  rule: t.properties.rule,
                  isPublic: t.properties.isPublic,
                },
              ],
              users: fetchTheNext200.objects.map((v) => ({
                email: v.properties.email,
                attributes: v.properties.attributes,
              })),
            },
            executeOnSameVM: false,
          }, { disableLogging: true });
          // Pick the matching users that do not hold the group yet
          const pickTheMatchingUsers = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                updates: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                count: {
                  type: "number",
                },
              },
              required: [
                "updates",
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
                groupId: {
                  type: "string",
                },
              },
            },
            code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef raw = pick('users')\ndef users = (raw instanceof List) ? raw : []\ndef matches = pick('matches')\nif (!(matches instanceof Map)) matches = [:]\ndef g = pick('groupId')\ndef gid = g == null ? '' : g.toString()\nif (!gid) throw new IllegalArgumentException('RBAC_BACKFILL_FAILED: the new Access Group has no groupId')\ndef updates = []\nusers.each { u ->\n  if (!(u instanceof Map) || u.id == null) return\n  def email = u.email == null ? '' : u.email.toString()\n  def hit = matches.get(email)\n  if (!(hit instanceof Collection) || !hit.collect { it?.toString() }.contains(gid)) return\n  def current = (u.groupIds instanceof Collection) ? u.groupIds.collect { it?.toString() } : []\n  if (current.contains(gid)) return\n  updates << [id: u.id.toString(), updateFields: [\n    [fieldName: 'properties.groupIds', actionType: 'ADD_TO_SET', setValue: gid],\n    [fieldName: 'properties.lastSource', actionType: 'SET', setValue: 'BACKFILL']\n  ]]\n}\nresult = [updates: updates, count: updates.size()]",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              users: fetchTheNext200.objects.map((v) => ({
                id: v.id,
                email: v.properties.email,
                groupIds: v.properties.groupIds,
              })),
              matches: matchThePageS.matches,
              groupId: t.properties.groupId,
            },
          }, { disableLogging: true });
          // Anyone to add the group to?
          if (and(
            gt(pickTheMatchingUsers.result.count, 0),
          )) {
            try {
              // Add the groupId to each matching user (add to set) and set lastSource BACKFILL
              addTheGroupidTo = op("storage_by_unifyapps", "storage_by_unifyapps_bulk_update_record_by_id", {
                object_type: "OBJ_rbac_user_access",
                skipIfBlank: false,
                skipSchemaValidation: true,
                updates: pickTheMatchingUsers.result.updates.map((v) => ({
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
              }, { disableLogging: false });
              // Did any row fail to update?
              if (and(
                gt(addTheGroupidTo.failedCount, 0),
              )) {
                // Count the page as failed
                op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
                  variables: [
                    {
                      source: pagingStateAndTotals.failedPages,
                      value: `=SUM(${pagingStateAndTotals.failedPages},1)`,
                    },
                  ],
                }, { disableLogging: false });
              } else {
                // Count the users the group was added to
                op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
                  variables: [
                    {
                      source: pagingStateAndTotals.usersAdded,
                      value: `=SUM(${pagingStateAndTotals.usersAdded},${pickTheMatchingUsers.result.count})`,
                    },
                  ],
                }, { disableLogging: false });
              }
            } catch {
              // Count the page as failed: the bulk update failed
              op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
                variables: [
                  {
                    source: pagingStateAndTotals.failedPages,
                    value: `=SUM(${pagingStateAndTotals.failedPages},1)`,
                  },
                ],
              }, { disableLogging: false });
            }
          }
        } catch {
          // Count the page as failed: Match Rules failed
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: pagingStateAndTotals.failedPages,
                value: `=SUM(${pagingStateAndTotals.failedPages},1)`,
              },
            ],
          }, { disableLogging: false });
        }
      }
      // Count the page and move to the next one
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: pagingStateAndTotals.pages,
            value: `=SUM(${pagingStateAndTotals.pages},1)`,
          },
          {
            source: pagingStateAndTotals.usersScanned,
            value: `=SUM(${pagingStateAndTotals.usersScanned},${readThePageSize.result.size})`,
          },
          {
            source: pagingStateAndTotals.lastId,
            value: readThePageSize.result.lastId,
          },
          {
            source: pagingStateAndTotals.hasMore,
            value: readThePageSize.result.hasMore,
          },
        ],
      }, { disableLogging: false });
    }
    // Report the totals
    const reportTheTotals = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          pages: {
            type: "number",
          },
          usersScanned: {
            type: "number",
          },
          usersAdded: {
            type: "number",
          },
          failedPages: {
            type: "number",
          },
        },
        required: [
          "pages",
          "usersScanned",
          "usersAdded",
          "failedPages",
        ],
      },
      input: {
        type: "object",
        properties: {
          pages: {
            type: "number",
          },
          usersScanned: {
            type: "number",
          },
          usersAdded: {
            type: "number",
          },
          failedPages: {
            type: "number",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef num = { String n -> def v = pick(n); v == null || v.toString().trim().isEmpty() ? 0 : (v.toString() as BigDecimal).longValue() }\nresult = [pages: num('pages'), usersScanned: num('usersScanned'), usersAdded: num('usersAdded'), failedPages: num('failedPages')]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        pages: pagingStateAndTotals.pages,
        usersScanned: pagingStateAndTotals.usersScanned,
        usersAdded: pagingStateAndTotals.usersAdded,
        failedPages: pagingStateAndTotals.failedPages,
      },
    }, { disableLogging: false });
    // Did any page fail?
    if (and(
      gt(reportTheTotals.result.failedPages, 0),
    )) {
      // Fail: name how many pages failed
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
        code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INVALID_INPUT').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_BACKFILL_FAILED",
          detail: `${reportTheTotals.result.failedPages} of ${reportTheTotals.result.pages} pages failed; ${reportTheTotals.result.usersAdded} users added`,
        },
      }, { disableLogging: false });
    }
    // Done
    stop();
  },
);
