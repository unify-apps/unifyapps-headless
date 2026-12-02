import { automation, callable, op, RUN, TRIGGER, and, each, eq, gt, gte, lt, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Compute User Access",
    description: "Called at login. Gets the user's attributes (from the input, or from the deployed Assurant RBAC | Get User Attributes), normalises them through Assurant RBAC | Normalize Attributes, matches them against every Assurant RBAC | Access Group through Assurant RBAC | Match Rules, and upserts the Assurant RBAC | User Access row by email (groupIds replaced). It then re-reads groups created since the run started and adds their matches (add-to-set) to close the race with New Group Backfill. Returns {email, status, groupIds, count}. Fails with RBAC_INVALID_INPUT, a sub-automation code, RBAC_MATCH_FAILED or RBAC_USER_WRITE_FAILED.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: false,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: callable({
      result: {
        type: "object",
        properties: {
          email: {
            type: "string",
            title: "Email",
          },
          status: {
            type: "string",
            title: "Status",
          },
          groupIds: {
            type: "array",
            title: "Group IDs",
            items: {
              type: "string",
            },
          },
          count: {
            type: "number",
            title: "Count",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          email: {
            type: "string",
            title: "Email",
          },
          attributes: {
            type: "object",
            title: "Attributes",
          },
          source: {
            type: "string",
            title: "Source",
            enum: [
              "LOGIN",
              "EVENT",
            ],
          },
        },
        required: [
          "email",
        ],
      },
    }),
  },
  (t) => {
    let lookTheUserUp;
    let findTheUserAccess;
    let callable;
    let fetchOnePageOf;
    let matchThisUserAgainst;
    let findTheUserAccess2;
    let fetchOnePageOf2;
    let matchThisUserAgainst2;

    // (1) Record the start time, lowercase and trim the email, check the source
    const n1RecordTheStart = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          source: {
            type: "string",
          },
          startTime: {
            type: "number",
          },
          hasAttributes: {
            type: "boolean",
          },
        },
        required: [
          "email",
          "source",
          "startTime",
          "hasAttributes",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          attributes: {
            type: "object",
          },
          source: {
            type: "string",
          },
        },
      },
      code: "import java.time.Instant\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef startTime = Instant.now().toEpochMilli()\ndef raw = pick('email')\ndef email = raw == null ? '' : raw.toString().trim().toLowerCase()\nif (!email) throw new IllegalArgumentException('RBAC_INVALID_INPUT: email is required')\ndef s = pick('source')\ndef source = s == null ? '' : s.toString().trim().toUpperCase()\nif (!source) source = 'LOGIN'\nif (!(source in ['LOGIN', 'EVENT'])) throw new IllegalArgumentException('RBAC_INVALID_INPUT: source must be LOGIN or EVENT')\ndef a = pick('attributes')\ndef has = (a instanceof Map && !a.isEmpty()) || (a instanceof String && a.trim().startsWith('{') && a.trim().length() > 2)\nresult = [email: email, source: source, startTime: startTime, hasAttributes: has]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: t.email,
        attributes: t.attributes,
        source: t.source,
      },
    }, { disableLogging: true });
    // Hold the raw attributes to normalise, and the paging state
    const holdTheRawAttributes = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      gHasMore: true,
      lOffset: 0,
      gOffset: 0,
      rawAttrs: {},
      lHasMore: true,
    }, { disableLogging: false });
    // (2) Did the caller send attributes?
    if (and(
      eq(n1RecordTheStart.result.hasAttributes, true),
    )) {
      // Use the attributes the caller sent
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: holdTheRawAttributes.rawAttrs,
            value: t.attributes,
          },
        ],
      }, { disableLogging: true });
    } else {
      try {
        // Look the user up through the deployed Assurant RBAC | Get User Attributes
        lookTheUserUp = op("callables", "callables_call_automation", {
          automationId: "6b09e72a7eb7be14932f30ad",
          inheritParentRuntimeConnections: false,
          synchronous: true,
          version: "-1",
          parameters: {
            email: n1RecordTheStart.result.email,
          },
          executeOnSameVM: false,
        }, { disableLogging: true });
      } catch {
        // Fail with the code Get User Attributes failed with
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
            failure: lookTheUserUp,
            fallbackCode: "RBAC_USER_LOOKUP_FAILED",
            detail: "Assurant RBAC | Get User Attributes failed",
          },
        }, { disableLogging: false });
      }
      // Not found or terminated?
      if (or(
        eq(lookTheUserUp.found, false),
        eq(lookTheUserUp.terminated, true),
      )) {
        try {
          // Find the User Access row for this email
          findTheUserAccess = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              eq("properties_email", n1RecordTheStart.result.email),
            ),
            shouldSearchInAnalyticsStore: false,
            object_type: "OBJ_rbac_user_access",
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
              "properties.email",
            ],
          }, { disableLogging: false });
        } catch {
          // Fail: the User Access row could not be read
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
              fallbackCode: "RBAC_USER_WRITE_FAILED",
              detail: "could not read the User Access row",
            },
          }, { disableLogging: false });
        }
        // Mark the user DELETED: row already there?
        if (and(
          gt(`=LEN(${findTheUserAccess.objects})`, 0),
        )) {
          try {
            // Mark the user DELETED on the existing row
            op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
              recordId: findTheUserAccess.objects[0].id,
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
                  setValue: n1RecordTheStart.result.source,
                },
              ],
              skipSchemaValidation: true,
              unsetIfNull: false,
            }, { disableLogging: true });
          } catch {
            // Fail: the User Access row could not be updated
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
                fallbackCode: "RBAC_USER_WRITE_FAILED",
                detail: "could not update the User Access row",
              },
            }, { disableLogging: false });
          }
        } else {
          try {
            // Create the User Access row
            op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
              useRawPayload: false,
              writeThroughSessionVariables: false,
              object_type: "OBJ_rbac_user_access",
              skipIfBlank: false,
              inlineRefresh: false,
              record: {
                email: n1RecordTheStart.result.email,
                groupIds: [],
                status: "DELETED",
                computedAt: RUN.currentTime,
                lastSource: n1RecordTheStart.result.source,
              },
              skipSchemaValidation: false,
              useUuid: false,
              batching: false,
            }, { disableLogging: true });
          } catch {
            // Another run may have created the row: read it again
            const anotherRunMayHave = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
              triggerInputCondition: and(
                eq("properties_email", n1RecordTheStart.result.email),
              ),
              shouldSearchInAnalyticsStore: false,
              object_type: "OBJ_rbac_user_access",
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
                "properties.email",
              ],
            }, { disableLogging: false });
            // Found on the re-read?
            if (and(
              gt(`=LEN(${anotherRunMayHave.objects})`, 0),
            )) {
              try {
                // Mark the user DELETED on the row the other run created
                op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
                  recordId: anotherRunMayHave.objects[0].id,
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
                      setValue: n1RecordTheStart.result.source,
                    },
                  ],
                  skipSchemaValidation: true,
                  unsetIfNull: false,
                }, { disableLogging: true });
              } catch {
                // Fail: the User Access row could not be written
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
                    fallbackCode: "RBAC_USER_WRITE_FAILED",
                    detail: "could not update the User Access row after a concurrent create",
                  },
                }, { disableLogging: false });
              }
            } else {
              // Fail: no User Access row could be written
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
                  fallbackCode: "RBAC_USER_WRITE_FAILED",
                  detail: "could not create the User Access row",
                },
              }, { disableLogging: false });
            }
          }
        }
        // Return the user as DELETED
        return {
          email: n1RecordTheStart.result.email,
          status: "DELETED",
          groupIds: [],
          count: 0,
        };
      }
      // Use the directory's attributes
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: holdTheRawAttributes.rawAttrs,
            value: lookTheUserUp.attributes,
          },
        ],
      }, { disableLogging: true });
    }
    try {
      // Callable
      callable = op("callables", "callables_call_automation", {
        automationId: "6b09e7e4529db658ae9b7064",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          mode: "USER",
          data: holdTheRawAttributes.rawAttrs,
        },
        executeOnSameVM: false,
      }, { disableLogging: true });
    } catch {
      // Fail with the code Normalize Attributes failed with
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
          failure: callable,
          fallbackCode: "RBAC_INVALID_INPUT",
          detail: "Assurant RBAC | Normalize Attributes failed",
        },
      }, { disableLogging: false });
    }
    // (4) Collect every Access Group, 200 per page
    const n4CollectEveryAccess = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "groups",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // While there are more group pages
    while (each(and(
      eq(holdTheRawAttributes.gHasMore, true),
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
            offset: holdTheRawAttributes.gOffset,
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
        // Fail: the Access Groups could not be read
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
            fallbackCode: "RBAC_MATCH_FAILED",
            detail: "could not read the Access Groups",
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
          listName: n4CollectEveryAccess.items[0],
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
              source: holdTheRawAttributes.gHasMore,
              value: false,
            },
          ],
        }, { disableLogging: false });
      } else {
        // Advance to the next group page
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: holdTheRawAttributes.gOffset,
              value: `=SUM(${holdTheRawAttributes.gOffset},200)`,
            },
          ],
        }, { disableLogging: false });
      }
    }
    try {
      // Match this user against every group through the deployed Assurant RBAC | Match Rules
      matchThisUserAgainst = op("callables", "callables_call_automation", {
        automationId: "6b09e72a71721a18bf03101b",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          users: [
            {
              email: n1RecordTheStart.result.email,
              attributes: callable.attributes,
            },
          ],
          groups: n4CollectEveryAccess.items.map((v) => ({
            groupId: v.groupId,
            rule: v.rule,
            isPublic: v.isPublic,
          })),
        },
        executeOnSameVM: false,
      }, { disableLogging: true });
    } catch {
      // Fail with the code Match Rules failed with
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
          failure: matchThisUserAgainst,
          fallbackCode: "RBAC_MATCH_FAILED",
          detail: "Assurant RBAC | Match Rules failed",
        },
      }, { disableLogging: false });
    }
    // Take this user's match list (empty when nothing matched)
    const takeThisUserS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          groupIds: {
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
          "groupIds",
          "count",
        ],
      },
      input: {
        type: "object",
        properties: {
          matches: {
            type: "object",
          },
          email: {
            type: "string",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef matches = pick('matches')\ndef email = (pick('email') ?: '').toString()\ndef hit = (matches instanceof Map) ? matches.get(email) : null\ndef ids = new LinkedHashSet()\nif (hit instanceof Collection) hit.each { x -> if (x != null) ids.add(x.toString()) }\nresult = [groupIds: new ArrayList(ids), count: ids.size()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        matches: matchThisUserAgainst.matches,
        email: n1RecordTheStart.result.email,
      },
    }, { disableLogging: false });
    try {
      // Find the User Access row for this email
      findTheUserAccess2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_email", n1RecordTheStart.result.email),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_user_access",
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
          "properties.email",
        ],
      }, { disableLogging: false });
    } catch {
      // Fail: the User Access row could not be read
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
          fallbackCode: "RBAC_USER_WRITE_FAILED",
          detail: "could not read the User Access row",
        },
      }, { disableLogging: false });
    }
    // Write the ACTIVE access: row already there?
    if (and(
      gt(`=LEN(${findTheUserAccess2.objects})`, 0),
    )) {
      try {
        // Write the ACTIVE access on the existing row
        op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: findTheUserAccess2.objects[0].id,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_user_access",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: [
            {
              fieldName: "properties.attributes",
              actionType: "SET",
              setValue: callable.attributes,
            },
            {
              fieldName: "properties.groupIds",
              actionType: "SET",
              setValue: takeThisUserS.result.groupIds,
            },
            {
              fieldName: "properties.status",
              actionType: "SET",
              setValue: "ACTIVE",
            },
            {
              fieldName: "properties.computedAt",
              actionType: "SET",
              setValue: RUN.currentTime,
            },
            {
              fieldName: "properties.lastSource",
              actionType: "SET",
              setValue: n1RecordTheStart.result.source,
            },
          ],
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: true });
      } catch {
        // Fail: the User Access row could not be updated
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
            fallbackCode: "RBAC_USER_WRITE_FAILED",
            detail: "could not update the User Access row",
          },
        }, { disableLogging: false });
      }
    } else {
      try {
        // Create the User Access row
        op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
          useRawPayload: false,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_user_access",
          skipIfBlank: false,
          inlineRefresh: false,
          record: {
            email: n1RecordTheStart.result.email,
            attributes: callable.attributes,
            status: "ACTIVE",
            computedAt: RUN.currentTime,
            lastSource: n1RecordTheStart.result.source,
            groupIds: takeThisUserS.result.groupIds.map((v) => v),
          },
          skipSchemaValidation: false,
          useUuid: false,
          batching: false,
        }, { disableLogging: true });
      } catch {
        // Another run may have created the row: read it again
        const anotherRunMayHave2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            eq("properties_email", n1RecordTheStart.result.email),
          ),
          shouldSearchInAnalyticsStore: false,
          object_type: "OBJ_rbac_user_access",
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
            "properties.email",
          ],
        }, { disableLogging: false });
        // Found on the re-read?
        if (and(
          gt(`=LEN(${anotherRunMayHave2.objects})`, 0),
        )) {
          try {
            // Write the ACTIVE access on the row the other run created
            op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
              recordId: anotherRunMayHave2.objects[0].id,
              writeThroughSessionVariables: false,
              object_type: "OBJ_rbac_user_access",
              skipIfBlank: false,
              skipPermissionCheck: false,
              updateFields: [
                {
                  fieldName: "properties.attributes",
                  actionType: "SET",
                  setValue: callable.attributes,
                },
                {
                  fieldName: "properties.groupIds",
                  actionType: "SET",
                  setValue: takeThisUserS.result.groupIds,
                },
                {
                  fieldName: "properties.status",
                  actionType: "SET",
                  setValue: "ACTIVE",
                },
                {
                  fieldName: "properties.computedAt",
                  actionType: "SET",
                  setValue: RUN.currentTime,
                },
                {
                  fieldName: "properties.lastSource",
                  actionType: "SET",
                  setValue: n1RecordTheStart.result.source,
                },
              ],
              skipSchemaValidation: true,
              unsetIfNull: false,
            }, { disableLogging: true });
          } catch {
            // Fail: the User Access row could not be written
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
                fallbackCode: "RBAC_USER_WRITE_FAILED",
                detail: "could not update the User Access row after a concurrent create",
              },
            }, { disableLogging: false });
          }
        } else {
          // Fail: no User Access row could be written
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
              fallbackCode: "RBAC_USER_WRITE_FAILED",
              detail: "could not create the User Access row",
            },
          }, { disableLogging: false });
        }
      }
    }
    // (6) Collect the Access Groups created since this run started, 200 per page
    const n6CollectTheAccess = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "lateGroups",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // While there are more late-group pages
    while (each(and(
      eq(holdTheRawAttributes.lHasMore, true),
    ), {
      captureIterations: true,
    })) {
      try {
        // Fetch one page of groups created at or after the start time
        fetchOnePageOf2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            gte("cTm", n1RecordTheStart.result.startTime),
          ),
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
            offset: holdTheRawAttributes.lOffset,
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
        // Fail: the late Access Groups could not be read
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
            fallbackCode: "RBAC_MATCH_FAILED",
            detail: "could not read the Access Groups created during the run",
          },
        }, { disableLogging: false });
      }
      // Any late groups on this page?
      if (and(
        gt(`=LEN(${fetchOnePageOf2.objects})`, 0),
      )) {
        // Add the page's late groups to the list
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: fetchOnePageOf2.objects.map((v) => ({
            groupId: v.properties.groupId,
            rule: v.properties.rule,
            isPublic: v.properties.isPublic,
          })),
          listName: n6CollectTheAccess.items[0],
        }, { disableLogging: false });
      }
      // Short late page?
      if (and(
        lt(`=LEN(${fetchOnePageOf2.objects})`, 200),
      )) {
        // Stop paging the late groups
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: holdTheRawAttributes.lHasMore,
              value: false,
            },
          ],
        }, { disableLogging: false });
      } else {
        // Advance to the next late-group page
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: holdTheRawAttributes.lOffset,
              value: `=SUM(${holdTheRawAttributes.lOffset},200)`,
            },
          ],
        }, { disableLogging: false });
      }
    }
    // Any groups created during the run?
    if (and(
      gt(`=LEN(${n6CollectTheAccess.items})`, 0),
    )) {
      try {
        // Match this user against the late groups through Assurant RBAC | Match Rules
        matchThisUserAgainst2 = op("callables", "callables_call_automation", {
          automationId: "6b09e72a71721a18bf03101b",
          inheritParentRuntimeConnections: false,
          synchronous: true,
          version: "-1",
          parameters: {
            users: [
              {
                email: n1RecordTheStart.result.email,
                attributes: callable.attributes,
              },
            ],
            groups: n6CollectTheAccess.items.map((v) => ({
              groupId: v.groupId,
              rule: v.rule,
              isPublic: v.isPublic,
            })),
          },
          executeOnSameVM: false,
        }, { disableLogging: true });
      } catch {
        // Fail with the code Match Rules failed with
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
            failure: matchThisUserAgainst2,
            fallbackCode: "RBAC_MATCH_FAILED",
            detail: "Assurant RBAC | Match Rules failed on the late groups",
          },
        }, { disableLogging: false });
      }
    }
    // Merge any late matches into the answer without duplicates (no late groups: the answer is the match list)
    const mergeAnyLateMatches = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          groupIds: {
            type: "array",
            items: {
              type: "string",
            },
          },
          count: {
            type: "number",
          },
          addedCount: {
            type: "number",
          },
          updateFields: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "groupIds",
          "count",
          "addedCount",
          "updateFields",
        ],
      },
      input: {
        type: "object",
        properties: {
          matches: {
            type: "object",
          },
          email: {
            type: "string",
          },
          current: {
            type: "array",
            items: {
              type: "string",
            },
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef matches = pick('matches')\ndef email = (pick('email') ?: '').toString()\ndef current = pick('current')\ndef all = new LinkedHashSet()\nif (current instanceof Collection) current.each { x -> if (x != null) all.add(x.toString()) }\ndef hit = (matches instanceof Map) ? matches.get(email) : null\ndef added = []\nif (hit instanceof Collection) hit.each { x ->\n  if (x != null && all.add(x.toString())) added << x.toString()\n}\ndef updateFields = added.collect { gid -> [fieldName: 'properties.groupIds', actionType: 'ADD_TO_SET', setValue: gid] }\nresult = [groupIds: new ArrayList(all), count: all.size(), addedCount: added.size(), updateFields: updateFields]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        matches: matchThisUserAgainst2.matches,
        email: n1RecordTheStart.result.email,
        current: takeThisUserS.result.groupIds.map((v) => v),
      },
    }, { disableLogging: false });
    // Did the late groups add any match?
    if (and(
      gt(mergeAnyLateMatches.result.addedCount, 0),
    )) {
      try {
        // Add the late matches to groupIds (add to set)
        op("storage_by_unifyapps", "storage_by_unifyapps_update_records", {
          numberOfRecordsToUpdate: "SINGLE",
          triggerInputCondition: and(
            eq("properties_email", n1RecordTheStart.result.email),
          ),
          object_type: "OBJ_rbac_user_access",
          skipIfBlank: false,
          skipVersionCapture: false,
          updateFields: mergeAnyLateMatches.result.updateFields.map((v) => ({
            fieldName: v.fieldName,
            actionType: v.actionType,
            setValue: v.setValue,
          })),
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: false });
      } catch {
        // Fail: the late matches could not be added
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
            fallbackCode: "RBAC_USER_WRITE_FAILED",
            detail: "could not add the late group matches",
          },
        }, { disableLogging: false });
      }
    }
    // Return the user's access
    return {
      email: n1RecordTheStart.result.email,
      status: "ACTIVE",
      groupIds: mergeAnyLateMatches.result.groupIds.map((v) => v),
      count: mergeAnyLateMatches.result.count,
    };
  },
);
