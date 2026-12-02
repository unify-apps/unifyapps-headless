import { automation, callable, op, RUN, TRIGGER, USER, and, each, eq, isIn, regex } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | List My Documents",
    description: "Lists the documents the signed-in user may see; never returns a file. The email comes from the signed-in session on the server, lowercased, and admin status from Assurant RBAC | Assert Admin. With viewAsEmail the caller must be an admin (else RBAC_NOT_ADMIN); the target's access is first refreshed through the deployed Assurant RBAC | Compute User Access and their view is listed. An admin without viewAsEmail sees every ACTIVE document. Otherwise the user's Assurant RBAC | User Access row decides: no row, a status other than ACTIVE or no groupIds gives documents [] (never all); else every ACTIVE document whose accessGroupIds overlaps the user's groupIds, paged, optionally narrowed by search on title. Returns {documents: [{id, title, description, mimeType, updatedAt}], viewingAs, isAdmin}. Fails with RBAC_NOT_SIGNED_IN, RBAC_INVALID_INPUT, RBAC_NOT_ADMIN, a Compute User Access code, RBAC_USER_READ_FAILED or RBAC_DOCUMENT_READ_FAILED.",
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
          documents: {
            type: "array",
            title: "Documents",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                title: {
                  type: "string",
                },
                description: {
                  type: "string",
                },
                mimeType: {
                  type: "string",
                },
                updatedAt: {
                  type: "number",
                },
              },
            },
          },
          viewingAs: {
            type: "string",
            title: "Viewing As",
          },
          isAdmin: {
            type: "boolean",
            title: "Is Admin",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          viewAsEmail: {
            type: "string",
            title: "View As Email",
          },
          search: {
            type: "string",
            title: "Search",
          },
        },
      },
    }),
  },
  (t) => {
    let askAssertAdminWhether;
    let fetchOnePageOf;
    let refreshTheTargetUser;
    let readTheViewedUser;
    let fetchOnePageOf2;

    // The signed-in user's email from the session, lowercased; check viewAsEmail and search
    const theSignedInUser = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          hasViewAs: {
            type: "boolean",
          },
          viewAs: {
            type: "string",
          },
          target: {
            type: "string",
          },
          pattern: {
            type: "string",
          },
          documentId: {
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
          search: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef email = str(pick('sessionEmail')).toLowerCase()\ndef anon = pick('anonymous')\nif (!email || bool(anon)) fail('RBAC_NOT_SIGNED_IN', 'there is no signed-in user')\nif (!(email ==~ /[^@\\s]+@[^@\\s]+/)) fail('RBAC_NOT_SIGNED_IN', 'the signed-in user has no email')\ndef va = str(pick('viewAsEmail')).toLowerCase()\nif (va && !(va ==~ /[^@\\s]+@[^@\\s]+/)) fail('RBAC_INVALID_INPUT', 'viewAsEmail is not an email')\ndef search = str(pick('search'))\nif (search.length() > 200) fail('RBAC_INVALID_INPUT', 'search is longer than 200 characters')\ndef esc = search.collect { ch -> (ch ==~ /[A-Za-z0-9]/) ? ch : ('\\\\' + ch) }.join('')\ndef docId = str(pick('documentId'))\nresult = [email: email, hasViewAs: va ? true : false, viewAs: va, target: va ?: email,\n  pattern: search ? ('(?i)' + esc) : '.*', documentId: docId]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        sessionEmail: USER.contactDetails.email,
        anonymous: RUN.isAnonymousUser,
        viewAsEmail: t.viewAsEmail,
        search: t.search,
      },
    }, { disableLogging: false });
    // Whether the caller is an admin
    const whetherTheCallerIs = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      isAdmin: false,
    }, { disableLogging: false });
    try {
      // Ask Assert Admin whether the session email is an admin
      askAssertAdminWhether = op("callables", "callables_call_automation", {
        automationId: "6b0ab64de70017387a98830f",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          email: theSignedInUser.result.email,
        },
        executeOnSameVM: false,
      }, { disableLogging: false });
      // The caller is an admin
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: whetherTheCallerIs.isAdmin,
            value: askAssertAdminWhether.isAdmin,
          },
        ],
      }, { disableLogging: false });
    } catch {
      // Not an admin: an error only when viewAsEmail was sent
      if (and(
        eq(theSignedInUser.result.hasViewAs, true),
      )) {
        // View as needs an admin: end the run with RBAC_NOT_ADMIN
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
            detail: "only an admin can view as another user",
            failure: askAssertAdminWhether,
          },
        }, { disableLogging: false });
      }
    }
    // Every document the view may see, across pages
    const everyDocumentTheView = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "docs",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // An admin with no viewAsEmail sees every ACTIVE document
    if (and(
      eq(whetherTheCallerIs.isAdmin, true),
      eq(theSignedInUser.result.hasViewAs, false),
    )) {
      // Paging state for the read of every ACTIVE document
      const pagingStateForThe = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
        cursor: "",
        hasMore: true,
      }, { disableLogging: false });
      // While there are more ACTIVE documents
      while (each(and(
        eq(pagingStateForThe.hasMore, true),
      ), {
        captureIterations: true,
      })) {
        try {
          // Fetch one page of ACTIVE documents, narrowed by the title search
          fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
            triggerInputCondition: and(
              eq("properties_status", "ACTIVE"),
              regex("properties_title", theSignedInUser.result.pattern),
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
              "mTm",
              "properties.title",
              "properties.description",
              "properties.file",
            ],
            includeTotalCount: false,
          }, { disableLogging: false });
          // Keep the page's documents, without the file
          op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
            captureAddedItems: false,
            insertLocation: "END",
            itemsToAdd: fetchOnePageOf.objects.map((v) => ({
              id: v.id,
              title: v.properties.title,
              description: v.properties.description,
              file: {
                name: v.properties.file.name,
                mimeType: v.properties.file.mimeType,
              },
              modifiedTime: v.modifiedTime,
            })),
            listName: everyDocumentTheView.items[0],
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
              detail: "the documents could not be read",
            },
          }, { disableLogging: false });
        }
      }
    } else {
      // Viewing as another user?
      if (and(
        eq(theSignedInUser.result.hasViewAs, true),
      )) {
        try {
          // Refresh the target user's access through the deployed Compute User Access
          refreshTheTargetUser = op("callables", "callables_call_automation", {
            automationId: "6b09eacd529db658ae9bbccb",
            inheritParentRuntimeConnections: false,
            synchronous: true,
            version: "-1",
            parameters: {
              email: theSignedInUser.result.viewAs,
              source: "LOGIN",
            },
            executeOnSameVM: false,
          }, { disableLogging: false });
        } catch {
          // Fail with the code Compute User Access failed with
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
              fallbackCode: "RBAC_USER_WRITE_FAILED",
              detail: "the user's access could not be computed",
              failure: refreshTheTargetUser,
            },
          }, { disableLogging: false });
        }
      }
      try {
        // Read the viewed user's User Access row by email
        readTheViewedUser = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          triggerInputCondition: and(
            eq("properties_email", theSignedInUser.result.target),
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
      } catch {
        // The User Access row could not be read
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
            fallbackCode: "RBAC_USER_READ_FAILED",
            detail: "the user's access could not be read",
          },
        }, { disableLogging: false });
      }
      // Fail closed: no row, not ACTIVE, or no groupIds gives no documents
      const failClosedNoRow = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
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
        code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\n// Fail closed: no row, a status other than ACTIVE, or no groupIds gives no access.\ndef rows = asList(pick('rows')) ?: []\ndef r = rows.isEmpty() ? null : rows[0]\ndef p = (r instanceof Map && r.properties instanceof Map) ? r.properties : [:]\ndef ids = strList(p.groupIds)\ndef allowed = (r instanceof Map) && str(p.status) == 'ACTIVE' && !ids.isEmpty()\nresult = [allowed: allowed, groupIds: allowed ? ids : ['__none__']]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          rows: readTheViewedUser.objects.map((v) => v),
        },
      }, { disableLogging: false });
      // Any access groups?
      if (and(
        eq(failClosedNoRow.result.allowed, true),
      )) {
        // Paging state for the user's documents
        const pagingStateForThe2 = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
          cursor: "",
          hasMore: true,
        }, { disableLogging: false });
        // While there are more documents the user may see
        while (each(and(
          eq(pagingStateForThe2.hasMore, true),
        ), {
          captureIterations: true,
        })) {
          try {
            // Fetch one page of ACTIVE documents whose accessGroupIds overlaps the user's groupIds, narrowed by the title search
            fetchOnePageOf2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
              triggerInputCondition: and(
                isIn("properties_accessGroupIds", failClosedNoRow.result.groupIds),
                eq("properties_status", "ACTIVE"),
                regex("properties_title", theSignedInUser.result.pattern),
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
                cursor: pagingStateForThe2.cursor,
              },
              numberOfRecordsToFetch: "MULTIPLE",
              readThroughSessionVariables: false,
              fields: [
                "id",
                "mTm",
                "properties.title",
                "properties.description",
                "properties.file",
              ],
              includeTotalCount: false,
            }, { disableLogging: false });
            // Keep the page's documents, without the file
            op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
              captureAddedItems: false,
              insertLocation: "END",
              itemsToAdd: fetchOnePageOf2.objects.map((v) => ({
                id: v.id,
                title: v.properties.title,
                description: v.properties.description,
                file: {
                  name: v.properties.file.name,
                  mimeType: v.properties.file.mimeType,
                },
                modifiedTime: v.modifiedTime,
              })),
              listName: everyDocumentTheView.items[0],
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
                detail: "the documents could not be read",
              },
            }, { disableLogging: false });
          }
        }
      }
    }
    // Shape the list, sorted by title, with only id, title, description, mimeType and updatedAt
    const shapeTheListSorted = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          documents: {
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
                description: {
                  type: "string",
                },
                mimeType: {
                  type: "string",
                },
                updatedAt: {
                  type: "number",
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
          rows: {
            type: "array",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef byExt = [pdf: 'application/pdf',\n  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',\n  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',\n  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',\n  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff']\ndef rows = asList(pick('rows'))\nif (rows == null) fail('RBAC_DOCUMENT_READ_FAILED', 'the documents could not be read')\ndef seen = [] as Set\ndef docs = []\nrows.each { r ->\n  if (!(r instanceof Map)) return\n  def id = str(r.id)\n  if (!id || !seen.add(id)) return\n  def f = asMap(r.file) ?: [:]\n  def mime = str(f.mimeType)\n  if (!mime) {\n    def n = str(f.name)\n    def ext = n.contains('.') ? n.substring(n.lastIndexOf('.') + 1).toLowerCase() : ''\n    mime = byExt[ext] ?: ''\n  }\n  def upd = r.updatedAt\n  if (!str(upd).isNumber()) upd = r.modifiedTime\n  def updatedAt = str(upd).isNumber() ? str(upd).toBigDecimal().longValue() : null\n  docs << [id: id, title: str(r.title), description: str(r.description), mimeType: mime, updatedAt: updatedAt]\n}\ndocs.sort { a, b -> (a.title.toLowerCase() <=> b.title.toLowerCase()) ?: (a.id <=> b.id) }\nresult = [documents: docs, count: docs.size()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: everyDocumentTheView.items.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the documents for this view
    return {
      documents: shapeTheListSorted.result.documents.map((v) => ({
        id: v.id,
        title: v.title,
        description: v.description,
        mimeType: v.mimeType,
        updatedAt: v.updatedAt,
      })),
      viewingAs: theSignedInUser.result.target,
      isAdmin: whetherTheCallerIs.isAdmin,
    };
  },
);
