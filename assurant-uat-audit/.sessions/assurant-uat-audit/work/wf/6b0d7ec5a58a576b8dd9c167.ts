import { automation, appEvent, op, RUN, TRIGGER, USER, and, eq, gt, isIn } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Knowledge Chunk Filter",
    description: "Chunk post-retrieval filter for the agent-chat design (interface 69b010bf). Keeps a chunk only when its knowledge belongs to an ACTIVE Assurant RBAC Document whose accessGroupIds overlap the asker's User Access groupIds. The asker is the signed-in user's email (server side, lowercased); the session variable viewAsEmail is honoured only after Assert Admin passes for the real user, otherwise the batch is denied. An admin without viewAsEmail keeps every chunk of an ACTIVE Document. No email, no ACTIVE User Access row (Compute User Access runs once when there is no row), no groupIds, an unknown knowledge or any error returns empty lists (fail closed, empty never means everyone). Returns the same {score, document} list as filterdRelevantContent and filteredContent.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: true,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: appEvent("callables", "callables_from_interface", {
      callableInterfaceId: "69b010bfbfbae7087f011979",
    }),
  },
  (t) => {
    let assertAdminFailsThe;
    let readTheTargetS;
    let oneReadActiveDocuments;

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
    // Whether the real signed-in user is an admin
    const whetherTheRealSigned = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      groupIds: [],
      realAdmin: false,
      groupsFound: false,
    }, { disableLogging: false });
    // Documents of the chunks' knowledge, kept for the decision
    const documentsOfTheChunks = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "docs",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // Ask Assert Admin about the REAL user, only when the asker is valid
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
              source: whetherTheRealSigned.realAdmin,
              value: assertAdminFailsThe.isAdmin,
            },
          ],
        }, { disableLogging: false });
      } catch {
        // Not an admin (or the check failed): stays false
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: whetherTheRealSigned.realAdmin,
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
        realAdmin: whetherTheRealSigned.realAdmin,
        hasViewAs: theAskerSEmail.result.hasViewAs,
        email: theAskerSEmail.result.email,
        viewAs: theAskerSEmail.result.viewAs,
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // The distinct knowledge ids of the chunks
    const theDistinctKnowledgeIds = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          ids: {
            type: "array",
            items: {
              type: "string",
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
          refs: {
            type: "array",
            items: {
              type: "object",
              properties: {
                knowledgeId: {
                  type: "string",
                },
                propertiesKnowledgeId: {
                  type: "string",
                },
              },
            },
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ntry {\n  def refs = pick('refs') instanceof List ? pick('refs') : []\n  def ids = new LinkedHashSet()\n  refs.each { r ->\n    if (r instanceof Map) {\n      def k = str(r.knowledgeId)\n      if (!k) { k = str(r.propertiesKnowledgeId) }\n      if (k && ids.size() < 200) { ids.add(k) }\n    }\n  }\n  result = [ids: ids as List, count: ids.size()]\n} catch (Throwable e) {\n  result = [ids: [], count: 0]\n}",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        refs: t.relevantContent.map((v) => ({
          knowledgeId: v.document.knowledgeId,
          propertiesKnowledgeId: v.document.properties.knowledgeId,
        })),
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Only a valid asker whose view is allowed reads anything
    if (and(
      eq(decideWhoseViewApplies.result.allowed, true),
    )) {
      // A non-admin view needs its groups
      if (and(
        eq(decideWhoseViewApplies.result.adminAll, false),
      )) {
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
                  source: whetherTheRealSigned.groupIds,
                  value: failClosedNoRow.result.groupIds,
                },
                {
                  source: whetherTheRealSigned.groupsFound,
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
                    source: whetherTheRealSigned.groupIds,
                    value: failClosedAgainStill.result.groupIds,
                  },
                  {
                    source: whetherTheRealSigned.groupsFound,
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
                source: whetherTheRealSigned.groupsFound,
                value: false,
              },
            ],
          }, { disableLogging: false });
        }
      }
      // Documents are read only when the chunks carry knowledge ids
      if (and(
        gt(theDistinctKnowledgeIds.result.count, 0),
      )) {
        try {
          // One read: ACTIVE Documents of every knowledge id in the batch
          oneReadActiveDocuments = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              isIn("properties_knowledgeId", theDistinctKnowledgeIds.result.ids),
              eq("properties_status", "ACTIVE"),
            ),
            shouldSearchInAnalyticsStore: false,
            object_type: "OBJ_rbac_document",
            includeRoleMappings: false,
            includeCurrentUserPermissions: false,
            translationsOption: "DEFAULT",
            page: {
              paginateBy: "OFFSET",
              limit: 500,
              offset: 0,
            },
            numberOfRecordsToFetch: "MULTIPLE",
            readThroughSessionVariables: false,
            fields: [
              "id",
              "properties.knowledgeId",
              "properties.accessGroupIds",
              "properties.status",
            ],
            includeTotalCount: false,
          }, { disableLogging: false });
          // Keep the Documents, without the file
          op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
            captureAddedItems: false,
            insertLocation: "END",
            itemsToAdd: oneReadActiveDocuments.objects.map((v) => ({
              id: v.id,
              knowledgeId: v.properties.knowledgeId,
              accessGroupIds: v.properties.accessGroupIds,
              status: v.properties.status,
            })),
            listName: documentsOfTheChunks.items[0],
          }, { disableLogging: false });
        } catch {
          // The Documents could not be read: none are kept, so nothing passes
          op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
            variables: [
              {
                source: whetherTheRealSigned.groupsFound,
                value: false,
              },
            ],
          }, { disableLogging: false });
        }
      }
    }
    // Decide every chunk in one pass; any error keeps nothing
    const decideEveryChunkIn = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                score: {
                  type: "number",
                },
                document: {
                  type: "object",
                },
              },
            },
          },
          kept: {
            type: "integer",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          allowed: {
            type: "boolean",
          },
          adminAll: {
            type: "boolean",
          },
          groupsFound: {
            type: "boolean",
          },
          groupIds: {
            type: "array",
          },
          docs: {
            type: "array",
          },
          chunks: {
            type: "array",
          },
        },
      },
      code: "// Fail closed: any problem keeps nothing. Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> (v instanceof Collection) ? (v as List).collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } : [] }\ntry {\n  def kept = []\n  def allowed = bool(pick('allowed'))\n  def adminAll = bool(pick('adminAll'))\n  def groups = strList(pick('groupIds')) as Set\n  def chunks = pick('chunks') instanceof List ? pick('chunks') : []\n  def docs = pick('docs') instanceof List ? pick('docs') : []\n  def byKnowledge = [:]\n  docs.each { d ->\n    if (d instanceof Map) {\n      def k = str(d.knowledgeId)\n      if (k && str(d.status) == 'ACTIVE') { byKnowledge[k] = d }\n    }\n  }\n  if (allowed && (adminAll || (bool(pick('groupsFound')) && !groups.isEmpty()))) {\n    chunks.each { c ->\n      def doc = (c instanceof Map) ? c.document : null\n      def k = ''\n      if (doc instanceof Map) {\n        k = str(doc.knowledgeId)\n        if (!k && doc.properties instanceof Map) { k = str(doc.properties.knowledgeId) }\n      }\n      def d = k ? byKnowledge[k] : null\n      if (d == null) { return }\n      if (adminAll) {\n        kept << [score: c.score, document: c.document]\n        return\n      }\n      def ag = strList(d.accessGroupIds)\n      if (ag.any { g -> groups.contains(g) }) {\n        kept << [score: c.score, document: c.document]\n      }\n    }\n  }\n  result = [items: kept, kept: kept.size()]\n} catch (Throwable e) {\n  result = [items: [], kept: 0]\n}",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        allowed: decideWhoseViewApplies.result.allowed,
        adminAll: decideWhoseViewApplies.result.adminAll,
        groupsFound: whetherTheRealSigned.groupsFound,
        groupIds: whetherTheRealSigned.groupIds.map((v) => v),
        docs: documentsOfTheChunks.items.map((v) => v),
        chunks: t.relevantContent.map((v) => ({
          score: v.score,
          document: v.document,
        })),
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Return the same kept list under both output spellings
    return {
      filteredContent: decideEveryChunkIn.result.items.map((v) => ({
        document: v.document,
        score: v.score,
      })),
      filterdRelevantContent: decideEveryChunkIn.result.items.map((v) => ({
        document: v.document,
        score: v.score,
      })),
    };
  },
);
