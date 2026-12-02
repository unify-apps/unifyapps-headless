import { automation, callable, op, ENV, RUN, TRIGGER, USER, and, each, eq, exists, gt, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Search Documents",
    description: "Searches the Assurant documents this user is allowed to see and returns the most relevant passages with document titles. Use it for questions about Assurant policies and documents.",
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
          chunks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: {
                  type: "string",
                },
                score: {
                  type: "number",
                },
                knowledgeId: {
                  type: "string",
                },
                documentTitle: {
                  type: "string",
                },
                documentId: {
                  type: "string",
                },
                chunkId: {
                  type: "string",
                },
              },
            },
          },
          message: {
            type: "string",
          },
          error: {
            type: "string",
          },
          errorList: {
            type: "array",
            items: {
              type: "string",
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          query: {
            type: "string",
            title: "Query",
          },
          limit: {
            type: "integer",
            title: "Limit",
          },
        },
        required: [
          "query",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFailsThe;
    let readTheTargetS;
    let searchOnlyInsideThe;

    // Check the query and clamp the limit (default 8, max 20)
    const checkTheQueryAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          valid: {
            type: "boolean",
          },
          query: {
            type: "string",
          },
          limit: {
            type: "integer",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          query: {
            type: "string",
          },
          limit: {
            type: "integer",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ntry {\n  def q = str(pick('query'))\n  def raw = str(pick('limit'))\n  def lim = 8\n  if (raw) {\n    try { lim = new BigDecimal(raw).intValue() } catch (Throwable e2) { lim = 8 }\n  }\n  if (lim < 1) { lim = 8 }\n  if (lim > 20) { lim = 20 }\n  result = [valid: q ? true : false, query: q, limit: lim]\n} catch (Throwable e) {\n  result = [valid: false, query: '', limit: 8]\n}",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        query: t.query,
        limit: t.limit,
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Read any View-as value the session exposes
    const readAnyViewAs = op("variable_by_unifyapps", "variable_by_unifyapps_get_session_variables", {
      variableSchema: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          viewAsEmail: {
            title: "View As Email",
            type: "string",
          },
        },
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // The asker's email from the server session, lowercased; check viewAsEmail
    const theAskerSEmail = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          valid: {
            type: "boolean",
          },
          hasViewAs: {
            type: "boolean",
          },
          viewAs: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          sessionEmail: {
            type: "string",
          },
          anonymous: {
            type: "boolean",
          },
          viewAsEmail: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef isEmail = { String e -> e ==~ /[^@ ]+@[^@ ]+/ }\ntry {\n  def email = str(pick('sessionEmail')).toLowerCase()\n  def va = str(pick('viewAsEmail')).toLowerCase()\n  def valid = email && !bool(pick('anonymous')) && isEmail(email) && (!va || isEmail(va))\n  result = [email: email, valid: valid ? true : false, hasViewAs: va ? true : false, viewAs: va]\n} catch (Throwable e) {\n  result = [email: '', valid: false, hasViewAs: false, viewAs: '']\n}",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        sessionEmail: USER.contactDetails.email,
        anonymous: RUN.isAnonymousUser,
        viewAsEmail: readAnyViewAs.viewAsEmail,
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // State of the run: admin flag, groups, paging and the allowed count
    const stateOfTheRun = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      cursor: "",
      groupIds: [],
      hasMore: true,
      realAdmin: false,
      allowedCount: 0,
      failed: false,
      groupsFound: false,
    }, { disableLogging: false });
    // The allowed Documents (id, title, knowledgeId)
    const theAllowedDocumentsId = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "docs",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // Ask Assert Admin about the asker, only when the asker is valid
    if (and(
      eq(theAskerSEmail.result.valid, true),
    )) {
      try {
        // Assert Admin fails the run unless the real user is an admin
        assertAdminFailsThe = op("callables", "callables_call_automation", {
          automationId: "6b0ab64de70017387a98830f",
          inheritParentRuntimeConnections: false,
          synchronous: true,
          version: "-1",
          parameters: {
            email: theAskerSEmail.result.email,
          },
          executeOnSameVM: false,
        }, { disableLogging: false });
        // The real user is an admin
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: stateOfTheRun.realAdmin,
              value: assertAdminFailsThe.isAdmin,
            },
          ],
        }, { disableLogging: false });
      } catch {
        // Not an admin (or the check failed): stays false
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: stateOfTheRun.realAdmin,
              value: false,
            },
          ],
        }, { disableLogging: false });
      }
    }
    // Decide whose view applies; deny a View-as from a non-admin
    const decideWhoseViewApplies = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          allowed: {
            type: "boolean",
          },
          adminAll: {
            type: "boolean",
          },
          target: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          valid: {
            type: "boolean",
          },
          realAdmin: {
            type: "boolean",
          },
          hasViewAs: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
          viewAs: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ntry {\n  def allowed = false\n  def adminAll = false\n  def target = ''\n  if (bool(pick('valid'))) {\n    if (bool(pick('hasViewAs'))) {\n      if (bool(pick('realAdmin'))) {\n        allowed = true\n        target = str(pick('viewAs')).toLowerCase()\n      }\n    } else {\n      allowed = true\n      target = str(pick('email')).toLowerCase()\n      adminAll = bool(pick('realAdmin'))\n    }\n  }\n  result = [allowed: allowed, adminAll: adminAll, target: target]\n} catch (Throwable e) {\n  result = [allowed: false, adminAll: false, target: '']\n}",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        valid: theAskerSEmail.result.valid,
        realAdmin: stateOfTheRun.realAdmin,
        hasViewAs: theAskerSEmail.result.hasViewAs,
        email: theAskerSEmail.result.email,
        viewAs: theAskerSEmail.result.viewAs,
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Only a valid query and asker whose view is allowed reads anything
    if (and(
      eq(checkTheQueryAnd.result.valid, true),
      eq(decideWhoseViewApplies.result.allowed, true),
    )) {
      // A non-admin view needs its groups
      if (and(
        eq(decideWhoseViewApplies.result.adminAll, false),
      )) {
        const fetchMySharingRow = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            eq("id", USER.id),
          ),
          shouldSearchInAnalyticsStore: false,
          object_type: "knowledge_sharing_detail",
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
          ],
          includeTotalCount: false,
        }, { onError: "CONTINUE", disableLogging: false });
        const useMySharingRow = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
          output: {
            type: "object",
            properties: {
              useRow: {
                type: "string",
              },
              userId: {
                type: "string",
              },
            },
          },
          input: {
            type: "object",
            properties: {
              rows: {
                type: "array",
                items: {
                  type: "object",
                },
              },
              userId: {
                type: "string",
              },
              hasViewAs: {
                type: "boolean",
              },
            },
          },
          code: "// Prints nothing. Uses the precomputed row only for the asker's own search, never for view-as.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ntry {\n  def rows = pick('rows') instanceof List ? pick('rows') : []\n  def uid = str(pick('userId'))\n  def found = rows.any { r -> r instanceof Map && str(r.id) == uid }\n  def use = found && (uid ==~ /\\d+/) && !bool(pick('hasViewAs'))\n  result = [useRow: use ? 'yes' : 'no', userId: use ? uid : '']\n} catch (Throwable t) {\n  result = [useRow: 'no', userId: '']\n}\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            rows: fetchMySharingRow.objects.map((v) => ({
              id: v.id,
            })),
            userId: USER.id,
            hasViewAs: theAskerSEmail.result.hasViewAs,
          },
        }, { disableLogging: false });
        if (and(
          eq(useMySharingRow.result.useRow, "yes"),
        )) {
          const searchMySharedDocuments = op("callables", "callables_call_automation", {
            automationId: "6784e8da2bf24b00b3975b17",
            inheritParentRuntimeConnections: false,
            synchronous: true,
            version: "-1",
            parameters: {
              aiAgentId: ENV.RBAC_RETRIEVER_AGENT_ID,
              userQuery: checkTheQueryAnd.result.query,
              limit: checkTheQueryAnd.result.limit,
              isSemanticSearchQuery: true,
              userEmail: decideWhoseViewApplies.result.target,
              filter: {
                op: "AND",
                values: [
                  {
                    field: "properties.knowledgeId",
                    op: "IN",
                    options: {
                      lookup: true,
                      index: "knowledge_sharing_detail_11000",
                      path: "properties.sharedKnowledgeIds",
                      id: useMySharingRow.result.userId,
                    },
                  },
                ],
              },
            },
            executeOnSameVM: false,
          }, { onError: "CONTINUE", disableLogging: false });
          const activeIndexedDocuments = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              eq("properties_status", "ACTIVE"),
              eq("properties_knowledgeSyncStatus", "SUBMITTED"),
              exists("properties_knowledgeId"),
            ),
            shouldSearchInAnalyticsStore: false,
            object_type: "OBJ_rbac_document",
            includeRoleMappings: false,
            includeCurrentUserPermissions: false,
            translationsOption: "DEFAULT",
            sortBy: [
              {
                field: "id",
                order: "ASC",
              },
            ],
            page: {
              paginateBy: "OFFSET",
              limit: 1000,
              offset: 0,
            },
            numberOfRecordsToFetch: "MULTIPLE",
            readThroughSessionVariables: false,
            fields: [
              "id",
              "properties.title",
              "properties.knowledgeId",
              "properties.accessGroupIds",
            ],
            includeTotalCount: false,
          }, { onError: "CONTINUE", disableLogging: false });
          const keepChunksOfActive = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                chunks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      text: {
                        type: "string",
                      },
                      score: {
                        type: "number",
                      },
                      knowledgeId: {
                        type: "string",
                      },
                      documentTitle: {
                        type: "string",
                      },
                      documentId: {
                        type: "string",
                      },
                      chunkId: {
                        type: "string",
                      },
                    },
                  },
                },
                errorList: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },
                error: {
                  type: "string",
                },
              },
            },
            input: {
              type: "object",
              properties: {
                docs: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                chunks: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
                errors: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                },
              },
            },
            code: "// Fail closed: keeps only chunks of active, indexed Documents. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ntry {\n  def errs = (pick('errors') instanceof Collection) ? (pick('errors') as List).collect { e -> str(e) }.findAll { e -> e } : []\n  def byK = [:]\n  (pick('docs') instanceof List ? pick('docs') : []).each { d ->\n    if (d instanceof Map) { def kid = str(d.knowledgeId); if (kid) { byK[kid] = d } }\n  }\n  def out = []\n  (pick('chunks') instanceof List ? pick('chunks') : []).each { c ->\n    if (c instanceof Map) {\n      def ck = str(c.knowledgeId)\n      def doc = ck ? byK[ck] : null\n      if (doc != null) {\n        out << [text: str(c.content), score: (c.score instanceof Number ? c.score : 0), knowledgeId: ck,\n                documentTitle: str(doc.title), documentId: str(doc.id), chunkId: str(c.chunkId)]\n      }\n    }\n  }\n  result = [chunks: out, errorList: errs, error: '']\n} catch (Throwable t) {\n  result = [chunks: [], errorList: [], error: 'The document search failed.']\n}\n",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              docs: activeIndexedDocuments.objects.map((v) => ({
                id: v.id,
                title: v.properties.title,
                knowledgeId: v.properties.knowledgeId,
              })),
              chunks: searchMySharedDocuments.relevantContent.map((v) => v),
              errors: searchMySharedDocuments.errorList.map((v) => v),
            },
          }, { disableLogging: false });
          return {
            chunks: keepChunksOfActive.result.chunks.map((v) => ({
              text: v.text,
              score: v.score,
              knowledgeId: v.knowledgeId,
              documentTitle: v.documentTitle,
              documentId: v.documentId,
              chunkId: v.chunkId,
            })),
            message: "",
            error: keepChunksOfActive.result.error,
            errorList: keepChunksOfActive.result.errorList.map((v) => v),
          };
        }
        try {
          // Read the target's User Access row by email
          readTheTargetS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              eq("properties_email", decideWhoseViewApplies.result.target),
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
              "properties.status",
              "properties.groupIds",
            ],
            includeTotalCount: false,
          }, { disableLogging: false });
          // Fail closed: no row, not ACTIVE or no groupIds gives no groups
          const failClosedNoRow = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                allowed: {
                  type: "boolean",
                },
                missing: {
                  type: "boolean",
                },
                groupIds: {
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
              },
            },
            code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef strList = { v -> (v instanceof Collection) ? (v as List).collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } : [] }\ntry {\n  def rows = pick('rows') instanceof List ? pick('rows') : []\n  def r = rows.isEmpty() ? null : rows[0]\n  def p = (r instanceof Map && r.properties instanceof Map) ? r.properties : [:]\n  def ids = strList(p.groupIds)\n  def allowed = (r instanceof Map) && str(p.status) == 'ACTIVE' && !ids.isEmpty()\n  result = [allowed: allowed, missing: rows.isEmpty(), groupIds: allowed ? ids : []]\n} catch (Throwable e) {\n  result = [allowed: false, missing: false, groupIds: []]\n}",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              rows: readTheTargetS.objects.map((v) => v),
            },
          }, { onError: "CONTINUE", disableLogging: false });
          // The row gave usable groups
          if (and(
            eq(failClosedNoRow.result.allowed, true),
          )) {
            // Keep the groups
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: stateOfTheRun.groupIds,
                  value: failClosedNoRow.result.groupIds,
                },
                {
                  source: stateOfTheRun.groupsFound,
                  value: true,
                },
              ],
            }, { disableLogging: false });
          }
          // No row at all: compute it once, then read it again
          if (and(
            eq(failClosedNoRow.result.missing, true),
          )) {
            // Compute the target's User Access once
            op("callables", "callables_call_automation", {
              automationId: "6b09eacd529db658ae9bbccb",
              inheritParentRuntimeConnections: false,
              synchronous: true,
              version: "-1",
              parameters: {
                email: decideWhoseViewApplies.result.target,
                source: "LOGIN",
              },
              executeOnSameVM: false,
            }, { onError: "CONTINUE", disableLogging: false });
            // Read the target's User Access row again
            const readTheTargetS2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
              triggerInputCondition: and(
                eq("properties_email", decideWhoseViewApplies.result.target),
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
                "properties.status",
                "properties.groupIds",
              ],
              includeTotalCount: false,
            }, { onError: "CONTINUE", disableLogging: false });
            // Fail closed again: still no row, not ACTIVE or no groupIds gives no groups
            const failClosedAgainStill = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
              output: {
                type: "object",
                properties: {
                  allowed: {
                    type: "boolean",
                  },
                  groupIds: {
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
                },
              },
              code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef strList = { v -> (v instanceof Collection) ? (v as List).collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } : [] }\ntry {\n  def rows = pick('rows') instanceof List ? pick('rows') : []\n  def r = rows.isEmpty() ? null : rows[0]\n  def p = (r instanceof Map && r.properties instanceof Map) ? r.properties : [:]\n  def ids = strList(p.groupIds)\n  def allowed = (r instanceof Map) && str(p.status) == 'ACTIVE' && !ids.isEmpty()\n  result = [allowed: allowed, groupIds: allowed ? ids : []]\n} catch (Throwable e) {\n  result = [allowed: false, groupIds: []]\n}",
              compile_static: false,
              captureStdOutput: false,
              parameters: {
                rows: readTheTargetS2.objects.map((v) => v),
              },
            }, { onError: "CONTINUE", disableLogging: false });
            // The recomputed row gave usable groups
            if (and(
              eq(failClosedAgainStill.result.allowed, true),
            )) {
              // Keep the groups
              op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
                variables: [
                  {
                    source: stateOfTheRun.groupIds,
                    value: failClosedAgainStill.result.groupIds,
                  },
                  {
                    source: stateOfTheRun.groupsFound,
                    value: true,
                  },
                ],
              }, { disableLogging: false });
            }
          }
        } catch {
          // The groups could not be read: no groups, so nothing is kept
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: stateOfTheRun.groupsFound,
                value: false,
              },
            ],
          }, { disableLogging: false });
        }
      }
      // An admin keeps every row; anyone else needs groups
      if (or(
        eq(decideWhoseViewApplies.result.adminAll, true),
        eq(stateOfTheRun.groupsFound, true),
      )) {
        // Page through every searchable Document, 500 at a time
        while (each(and(
          eq(stateOfTheRun.hasMore, true),
        ), {
          captureIterations: true,
        })) {
          // Fetch one page of ACTIVE, submitted Documents that have a knowledge id
          const fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              eq("properties_status", "ACTIVE"),
              eq("properties_knowledgeSyncStatus", "SUBMITTED"),
              exists("properties_knowledgeId"),
            ),
            shouldSearchInAnalyticsStore: false,
            object_type: "OBJ_rbac_document",
            includeRoleMappings: false,
            includeCurrentUserPermissions: false,
            translationsOption: "DEFAULT",
            sortBy: [
              {
                field: "id",
                order: "ASC",
              },
            ],
            page: {
              paginateBy: "CURSOR",
              limit: 500,
              cursor: stateOfTheRun.cursor,
            },
            numberOfRecordsToFetch: "MULTIPLE",
            readThroughSessionVariables: false,
            fields: [
              "id",
              "properties.title",
              "properties.knowledgeId",
              "properties.accessGroupIds",
            ],
            includeTotalCount: false,
          }, { disableLogging: false });
          // Keep the rows the asker may see; drop test knowledge ids by prefix
          const keepTheRowsThe = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              type: "object",
              properties: {
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      id: {
                        type: "string",
                      },
                      title: {
                        type: "string",
                      },
                      knowledgeId: {
                        type: "string",
                      },
                    },
                  },
                },
                count: {
                  type: "integer",
                },
              },
            },
            input: {
              type: "object",
              properties: {
                adminAll: {
                  type: "boolean",
                },
                groupIds: {
                  type: "array",
                },
                rows: {
                  type: "array",
                },
              },
            },
            code: "// Fail closed: any problem keeps nothing. Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> (v instanceof Collection) ? (v as List).collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } : [] }\ntry {\n  def adminAll = bool(pick('adminAll'))\n  def groups = strList(pick('groupIds')) as Set\n  def rows = pick('rows') instanceof List ? pick('rows') : []\n  def kept = []\n  if (adminAll || !groups.isEmpty()) {\n    rows.each { r ->\n      if (r instanceof Map) {\n        def k = str(r.knowledgeId)\n        if (k && !k.startsWith('ZZ_TEST_KNOW_')) {\n          def ok = adminAll || strList(r.accessGroupIds).any { g -> groups.contains(g) }\n          if (ok) { kept << [id: str(r.id), title: str(r.title), knowledgeId: k] }\n        }\n      }\n    }\n  }\n  result = [items: kept, count: kept.size()]\n} catch (Throwable e) {\n  result = [items: [], count: 0]\n}",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              adminAll: decideWhoseViewApplies.result.adminAll,
              groupIds: stateOfTheRun.groupIds.map((v) => v),
              rows: fetchOnePageOf.objects.map((v) => ({
                id: v.id,
                title: v.properties.title,
                knowledgeId: v.properties.knowledgeId,
                accessGroupIds: v.properties.accessGroupIds,
              })),
            },
          }, { onError: "CONTINUE", disableLogging: false });
          // Keep the page's allowed Documents
          op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
            captureAddedItems: false,
            insertLocation: "END",
            itemsToAdd: keepTheRowsThe.result.items.map((v) => ({
              id: v.id,
              title: v.title,
              knowledgeId: v.knowledgeId,
            })),
            listName: theAllowedDocumentsId.items[0],
          }, { disableLogging: false });
          // Count them and move the cursor
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: stateOfTheRun.allowedCount,
                value: `=SUM(${stateOfTheRun.allowedCount},${keepTheRowsThe.result.count})`,
              },
              {
                source: stateOfTheRun.cursor,
                value: fetchOnePageOf.cursor.next,
              },
              {
                source: stateOfTheRun.hasMore,
                value: fetchOnePageOf.hasMore,
              },
            ],
          }, { disableLogging: false });
          // More than 10,000 allowed rows: stop paging, the run answers with an error
          if (and(
            gt(stateOfTheRun.allowedCount, 10000),
          )) {
            // Stop paging
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: stateOfTheRun.hasMore,
                  value: false,
                },
              ],
            }, { disableLogging: false });
          }
        }
      }
    }
    // Bad query or no asker: nothing to search
    if (or(
      eq(checkTheQueryAnd.result.valid, false),
      eq(decideWhoseViewApplies.result.allowed, false),
    )) {
      // Fail closed with an empty answer
      return {
        chunks: [],
        message: "No documents you have access to match.",
      };
    }
    // Too many allowed Documents to search safely
    if (and(
      gt(stateOfTheRun.allowedCount, 10000),
    )) {
      // Never truncate: stop with a clear error
      return {
        chunks: [],
        message: "",
        error: "More than 10,000 documents are accessible to this user, so the search was stopped instead of truncating the allowed list.",
      };
    }
    // No allowed Document: do not call Knowledge Retrieval
    if (and(
      eq(stateOfTheRun.allowedCount, 0),
    )) {
      // Nothing is allowed
      return {
        chunks: [],
        message: "No documents you have access to match.",
      };
    }
    try {
      // Search only inside the allowed knowledge ids
      searchOnlyInsideThe = op("callables", "callables_call_automation", {
        automationId: "6784e8da2bf24b00b3975b17",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          aiAgentId: ENV.RBAC_RETRIEVER_AGENT_ID,
          userQuery: checkTheQueryAnd.result.query,
          limit: checkTheQueryAnd.result.limit,
          knowledgeIds: theAllowedDocumentsId.items.map((v) => ({
            id: v.knowledgeId,
          })),
          isSemanticSearchQuery: true,
          userEmail: decideWhoseViewApplies.result.target,
        },
        executeOnSameVM: false,
      }, { disableLogging: false });
    } catch {
      // The search failed: answer empty with the error flag
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: stateOfTheRun.failed,
            value: true,
          },
        ],
      }, { disableLogging: false });
    }
    // Keep only chunks of allowed knowledge ids and attach titles; any problem keeps nothing
    const keepOnlyChunksOf = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          chunks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                text: {
                  type: "string",
                },
                score: {
                  type: "number",
                },
                knowledgeId: {
                  type: "string",
                },
                documentTitle: {
                  type: "string",
                },
                documentId: {
                  type: "string",
                },
                chunkId: {
                  type: "string",
                },
              },
            },
          },
          errorList: {
            type: "array",
            items: {
              type: "string",
            },
          },
          error: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          failed: {
            type: "boolean",
          },
          docs: {
            type: "array",
          },
          chunks: {
            type: "array",
          },
          errors: {
            type: "array",
          },
        },
      },
      code: "// Fail closed: any problem keeps nothing. Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ntry {\n  def errs = (pick('errors') instanceof Collection) ? (pick('errors') as List).collect { x -> str(x) }.findAll { x -> x } : []\n  if (bool(pick('failed'))) {\n    result = [chunks: [], errorList: errs, error: 'The document search failed.']\n  } else {\n    def byK = [:]\n    (pick('docs') instanceof List ? pick('docs') : []).each { d ->\n      if (d instanceof Map) { def k = str(d.knowledgeId); if (k) { byK[k] = d } }\n    }\n    def out = []\n    (pick('chunks') instanceof List ? pick('chunks') : []).each { c ->\n      if (c instanceof Map) {\n        def k = str(c.knowledgeId)\n        def d = k ? byK[k] : null\n        if (d != null) {\n          out << [text: str(c.content), score: (c.score instanceof Number ? c.score : 0), knowledgeId: k, documentTitle: str(d.title), documentId: str(d.id), chunkId: str(c.chunkId)]\n        }\n      }\n    }\n    result = [chunks: out, errorList: errs, error: '']\n  }\n} catch (Throwable e) {\n  result = [chunks: [], errorList: [], error: 'The document search failed.']\n}",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        failed: stateOfTheRun.failed,
        docs: theAllowedDocumentsId.items.map((v) => v),
        chunks: searchOnlyInsideThe.relevantContent.map((v) => v),
        errors: searchOnlyInsideThe.errorList.map((v) => v),
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Return the allowed chunks with their document titles
    return {
      chunks: keepOnlyChunksOf.result.chunks.map((v) => ({
        text: v.text,
        score: v.score,
        knowledgeId: v.knowledgeId,
        documentTitle: v.documentTitle,
        documentId: v.documentId,
        chunkId: v.chunkId,
      })),
      message: "",
      error: keepOnlyChunksOf.result.error,
      errorList: keepOnlyChunksOf.result.errorList.map((v) => v),
    };
  },
);
