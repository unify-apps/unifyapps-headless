import { automation, callable, op, TRIGGER, USER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Get Document",
    description: "Admin read of one document's audience for the Edit screen: its title, description, file type and name, status, updatedAt, selected User Groups (each with its name and conditions; a missing or DELETED group is listed as (deleted group) with no conditions), custom conditions and access group ids. The caller's email comes from the signed-in session and must pass the deployed Assurant RBAC | Assert Admin. Never returns the file content or a file link. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_UNKNOWN_DOCUMENT or RBAC_READ_FAILED.",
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
          fileName: {
            type: "string",
          },
          status: {
            type: "string",
          },
          updatedAt: {
            type: "number",
          },
          userGroupIds: {
            type: "array",
            items: {
              type: "string",
            },
          },
          userGroups: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                name: {
                  type: "string",
                },
                conditions: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
              },
            },
          },
          customConditions: {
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
        },
      },
      setup: {
        type: "object",
        properties: {
          id: {
            type: "string",
            title: "Document ID",
          },
        },
        required: [
          "id",
        ],
      },
    }),
  },
  (t) => {
    let assertTheCallerIs;
    let readTheDocumentBy;
    let readTheSelectedUser;

    // Check the caller and the input: the signed-in email from the session, lowercased, and a document id
    const checkTheCallerAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          id: {
            type: "string",
          },
        },
        required: [
          "email",
          "id",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          id: {
            type: "string",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef e = pick('email')\ndef email = e == null ? '' : e.toString().trim().toLowerCase()\nif (!email || !email.contains('@')) throw new IllegalStateException('RBAC_NOT_ADMIN: no signed-in user on this session')\ndef i = pick('id')\ndef id = i == null ? '' : i.toString().trim()\nif (!id) throw new IllegalArgumentException('RBAC_INVALID_INPUT: id is required')\nresult = [email: email, id: id]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: USER.contactDetails.email,
        id: t.id,
      },
    }, { disableLogging: false });
    try {
      // Assert the caller is an admin through the deployed Assurant RBAC | Assert Admin
      assertTheCallerIs = op("callables", "callables_call_automation", {
        automationId: "6b0ab64de70017387a98830f",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          email: checkTheCallerAnd.result.email,
        },
        executeOnSameVM: false,
      }, { disableLogging: false });
    } catch {
      // Fail with the code Assert Admin failed with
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
        code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_GROUP_WRITE_FAILED').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          failure: assertTheCallerIs,
          fallbackCode: "RBAC_NOT_ADMIN",
          detail: "the signed-in user is not an admin",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the document by id
      readTheDocumentBy = op("storage_by_unifyapps", "storage_by_unifyapps_get_record_by_id", {
        object_type: "OBJ_rbac_document",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        id: checkTheCallerAnd.result.id,
        readThroughSessionVariables: false,
      }, { disableLogging: true });
    } catch {
      // Fail RBAC_UNKNOWN_DOCUMENT when the document cannot be read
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
        code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_GROUP_WRITE_FAILED').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          failure: readTheDocumentBy,
          fallbackCode: "RBAC_UNKNOWN_DOCUMENT",
          detail: "no such document",
        },
      }, { disableLogging: false });
    }
    // Confirm the admin answer and refuse a missing or DELETED document (ids and status only, no attribute values)
    const confirmTheAdminAnswer = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          userGroupIds: {
            type: "array",
            items: {
              type: "string",
            },
          },
          hasGroups: {
            type: "boolean",
          },
        },
        required: [
          "id",
          "userGroupIds",
          "hasGroups",
        ],
      },
      input: {
        type: "object",
        properties: {
          isAdmin: {
            type: "boolean",
          },
          requestedId: {
            type: "string",
          },
          docId: {
            type: "string",
          },
          status: {
            type: "string",
          },
          userGroupIds: {
            type: "array",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> v == null ? '' : v.toString() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof String) {\n    def s = v.trim()\n    return s.startsWith('[') ? new groovy.json.JsonSlurper().parseText(s) : []\n  }\n  return v instanceof Collection ? new ArrayList(v) : []\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) return new groovy.json.JsonSlurper().parseText(v.trim())\n  return [:]\n}\ndef a = pick('isAdmin')\nif (!(a == true || str(a).trim() == 'true')) throw new IllegalStateException('RBAC_NOT_ADMIN: the signed-in user is not an admin')\ndef id = str(pick('docId')).trim()\ndef status = str(pick('status')).trim()\nif (!id || id != str(pick('requestedId')).trim() || status == 'DELETED') throw new IllegalArgumentException('RBAC_UNKNOWN_DOCUMENT: no such document')\ndef ugs = asList(pick('userGroupIds')).collect { str(it).trim() }.findAll { it }\nresult = [id: id, userGroupIds: ugs, hasGroups: !ugs.isEmpty()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        isAdmin: assertTheCallerIs.isAdmin,
        requestedId: checkTheCallerAnd.result.id,
        docId: readTheDocumentBy.id,
        status: readTheDocumentBy.properties.status,
        userGroupIds: readTheDocumentBy.properties.userGroupIds.map((v) => v),
      },
    }, { disableLogging: false });
    // Any selected User Groups?
    if (and(
      eq(confirmTheAdminAnswer.result.hasGroups, true),
    )) {
      try {
        // Read the selected User Groups by id in one read
        readTheSelectedUser = op("storage_by_unifyapps", "storage_by_unifyapps_get_records_by_ids", {
          object_type: "OBJ_rbac_user_group",
          includeRoleMappings: false,
          includeCurrentUserPermissions: false,
          ids: confirmTheAdminAnswer.result.userGroupIds.map((v) => v),
          translationsOption: "DEFAULT",
          readThroughSessionVariables: false,
        }, { disableLogging: true });
      } catch {
        // Fail RBAC_READ_FAILED when the User Groups cannot be read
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
          code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_GROUP_WRITE_FAILED').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            failure: readTheSelectedUser,
            fallbackCode: "RBAC_READ_FAILED",
            detail: "the selected user groups could not be read",
          },
        }, { disableLogging: false });
      }
    }
    // Build the answer from the fields the editor shows (never the file link): each selected group in order, a missing or DELETED one as (deleted group) with no conditions
    const buildTheAnswerFrom = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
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
          fileName: {
            type: "string",
          },
          status: {
            type: "string",
          },
          updatedAt: {
            type: "number",
          },
          userGroupIds: {
            type: "array",
            items: {
              type: "string",
            },
          },
          userGroups: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                name: {
                  type: "string",
                },
                conditions: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
              },
            },
          },
          customConditions: {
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
        },
        required: [
          "id",
          "userGroupIds",
          "userGroups",
          "customConditions",
          "accessGroupIds",
        ],
      },
      input: {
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
          status: {
            type: "string",
          },
          file: {
            type: "object",
          },
          modifiedTime: {
            type: "number",
          },
          userGroupIds: {
            type: "array",
          },
          customConditions: {
            type: "array",
          },
          accessGroupIds: {
            type: "array",
          },
          groups: {
            type: "array",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> v == null ? '' : v.toString() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof String) {\n    def s = v.trim()\n    return s.startsWith('[') ? new groovy.json.JsonSlurper().parseText(s) : []\n  }\n  return v instanceof Collection ? new ArrayList(v) : []\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) return new groovy.json.JsonSlurper().parseText(v.trim())\n  return [:]\n}\ndef file = asMap(pick('file'))\ndef mt = pick('modifiedTime')\nlong updatedAt = 0L\ntry {\n  updatedAt = mt == null ? 0L : (mt instanceof Number ? ((Number) mt).longValue() : Long.parseLong(str(mt).trim()))\n} catch (Exception ignored) {\n  updatedAt = 0L\n}\ndef ids = asList(pick('userGroupIds')).collect { str(it) }\ndef byId = [:]\nasList(pick('groups')).each { r -> if (r instanceof Map && str(r.id)) byId[str(r.id)] = r }\ndef groups = ids.collect { gid ->\n  def r = byId[gid]\n  def p = r == null ? null : asMap(r.properties)\n  if (p == null || r.deleted == true || str(p.status) == 'DELETED' || !str(p.name)) return [id: gid, name: '(deleted group)', conditions: []]\n  return [id: gid, name: str(p.name), conditions: asList(p.conditions).findAll { it instanceof Map }]\n}\nresult = [id: str(pick('id')), title: str(pick('title')), description: str(pick('description')), mimeType: str(file.mimeType), fileName: str(file.name), status: str(pick('status')), updatedAt: updatedAt, userGroupIds: ids, userGroups: groups, customConditions: asList(pick('customConditions')).findAll { it instanceof Map }, accessGroupIds: asList(pick('accessGroupIds')).collect { str(it).trim() }.findAll { it }]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: confirmTheAdminAnswer.result.id,
        title: readTheDocumentBy.properties.title,
        description: readTheDocumentBy.properties.description,
        status: readTheDocumentBy.properties.status,
        file: readTheDocumentBy.properties.file,
        modifiedTime: readTheDocumentBy.modifiedTime,
        userGroupIds: confirmTheAdminAnswer.result.userGroupIds.map((v) => v),
        customConditions: readTheDocumentBy.properties.customConditions.map((v) => v),
        accessGroupIds: readTheDocumentBy.properties.accessGroupIds.map((v) => v),
        groups: readTheSelectedUser.objects.map((v) => v),
      },
    }, { disableLogging: true });
    // Return the document's audience
    return {
      id: buildTheAnswerFrom.result.id,
      title: buildTheAnswerFrom.result.title,
      description: buildTheAnswerFrom.result.description,
      mimeType: buildTheAnswerFrom.result.mimeType,
      fileName: buildTheAnswerFrom.result.fileName,
      status: buildTheAnswerFrom.result.status,
      updatedAt: buildTheAnswerFrom.result.updatedAt,
      userGroupIds: buildTheAnswerFrom.result.userGroupIds.map((v) => v),
      userGroups: buildTheAnswerFrom.result.userGroups.map((v) => ({
        id: v.id,
        name: v.name,
        conditions: {
          "ua:type": "mappedArray",
          source: v.conditions,
          items: v.conditions[0],
        },
      })),
      customConditions: buildTheAnswerFrom.result.customConditions.map((v) => v),
      accessGroupIds: buildTheAnswerFrom.result.accessGroupIds.map((v) => v),
    };
  },
);
