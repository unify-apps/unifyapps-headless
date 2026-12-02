import { automation, callable, op, TRIGGER, USER, and, eq, isIn, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Save Document",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first. Creates or updates an Assurant RBAC | Document. The system group Everyone (e_6b0fd6acf778261c39010f96) in userGroupIds means For all employees: it is taken out of userGroupIds and {__allEmployees__: true} is added to customConditions (once), so it stores exactly what customConditions [{__allEmployees__: true}] stores (the shared public access group). Checks the inputs (no userGroupIds and no customConditions fails RBAC_EMPTY_AUDIENCE; a file other than PDF, DOCX, PPTX, XLSX or an image fails RBAC_FILE_TYPE), checks every selected User Group is ACTIVE, resolves custom conditions through the deployed Assurant RBAC | Resolve Conditions (contextId document:<id or new>, or usergroup:<nameKey> when saveCustomAsGroup creates a User Group from them), and only then writes: source UPLOAD, status ACTIVE, accessGroupIds the union of the selected groups' accessGroupIds and customAccessGroupIds, uploadedBy or updatedBy the session email. Returns {id, userGroupIds, accessGroupIds}. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_EMPTY_AUDIENCE, RBAC_FILE_TYPE, RBAC_UNKNOWN_DOCUMENT, RBAC_UNKNOWN_GROUP, RBAC_GROUP_NAME_TAKEN, a Resolve Conditions code, RBAC_GROUP_READ_FAILED, RBAC_DOCUMENT_READ_FAILED, RBAC_GROUP_WRITE_FAILED or RBAC_DOCUMENT_WRITE_FAILED.",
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
            title: "Id",
          },
          userGroupIds: {
            type: "array",
            title: "User Group Ids",
            items: {
              type: "string",
            },
          },
          accessGroupIds: {
            type: "array",
            title: "Access Group Ids",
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
            title: "Id",
          },
          title: {
            type: "string",
            title: "Title",
          },
          description: {
            type: "string",
            title: "Description",
          },
          file: {
            type: "object",
            title: "File",
          },
          userGroupIds: {
            type: "array",
            title: "User Group Ids",
            items: {
              type: "string",
            },
          },
          customConditions: {
            type: "array",
            title: "Custom Conditions",
            items: {
              type: "object",
            },
          },
          saveCustomAsGroup: {
            type: "object",
            title: "Save Custom As Group",
            properties: {
              name: {
                type: "string",
                title: "Name",
              },
              description: {
                type: "string",
                title: "Description",
              },
            },
          },
        },
        required: [
          "title",
        ],
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let readTheSelectedUser;
    let readTheDocumentBeing;
    let resolveTheCustomConditions;
    let createTheUserGroup;
    let updateTheDocumentS;
    let createTheDocumentSource;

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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_NOT_ADMIN",
          detail: "this user is not an admin",
          failure: assertAdminFirstWith,
        },
      }, { disableLogging: false });
    }
    // Check the inputs: title, an audience (RBAC_EMPTY_AUDIENCE), a file on create, the file type (RBAC_FILE_TYPE)
    const checkTheInputsTitle = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          id: {
            type: "string",
          },
          hasId: {
            type: "boolean",
          },
          idLookup: {
            type: "string",
          },
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          file: {
            type: "object",
          },
          hasFile: {
            type: "boolean",
          },
          userGroupIds: {
            type: "array",
          },
          groupLookup: {
            type: "array",
          },
          customConditions: {
            type: "array",
          },
          hasCustom: {
            type: "boolean",
          },
          saveAsGroup: {
            type: "boolean",
          },
          groupName: {
            type: "string",
          },
          groupNameKey: {
            type: "string",
          },
          nameLookup: {
            type: "string",
          },
          groupDescription: {
            type: "string",
          },
          resolveContextId: {
            type: "string",
          },
        },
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
          file: {
            type: "object",
          },
          userGroupIds: {
            type: "array",
          },
          customConditions: {
            type: "array",
          },
          saveCustomAsGroup: {
            type: "object",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef title = str(pick('title'))\nif (!title) fail('RBAC_INVALID_INPUT', 'title is required')\nif (title.length() > 300) fail('RBAC_INVALID_INPUT', 'title is longer than 300 characters')\ndef desc = str(pick('description'))\nif (desc.length() > 4000) fail('RBAC_INVALID_INPUT', 'description is longer than 4000 characters')\ndef id = str(pick('id'))\ndef gl = asList(pick('userGroupIds'))\nif (gl == null) fail('RBAC_INVALID_INPUT', 'userGroupIds must be a list')\ndef groups = new LinkedHashSet(strList(gl))\ndef pickedEveryone = groups.remove('e_6b0fd6acf778261c39010f96')\nif (groups.size() > 200) fail('RBAC_INVALID_INPUT', 'at most 200 User Groups are allowed')\ndef custom = asList(pick('customConditions'))\nif (custom == null) fail('RBAC_INVALID_INPUT', 'customConditions must be a list')\nif (custom.size() > 50) fail('RBAC_INVALID_INPUT', 'at most 50 custom conditions are allowed')\ndef i = 0\nfor (x in custom) {\n  if (!(x instanceof Map) || x.isEmpty()) fail('RBAC_INVALID_INPUT', 'custom condition ' + i + ' is not a non-empty object')\n  i++\n}\nif (pickedEveryone && !custom.any { c -> c instanceof Map && str(c.get('__allEmployees__')).toLowerCase() == 'true' }) { custom = new ArrayList(custom); custom << [__allEmployees__: true] }\nif (groups.isEmpty() && custom.isEmpty()) fail('RBAC_EMPTY_AUDIENCE', 'choose at least one User Group or add a custom condition')\ndef sag = asMap(pick('saveCustomAsGroup'))\ndef groupName = sag == null ? '' : str(sag.name)\nif (sag != null && !sag.isEmpty() && !groupName) fail('RBAC_INVALID_INPUT', 'saveCustomAsGroup needs a name')\nif (groupName.length() > 120) fail('RBAC_INVALID_INPUT', 'the group name is longer than 120 characters')\ndef saveAs = groupName ? true : false\nif (saveAs && custom.isEmpty()) fail('RBAC_INVALID_INPUT', 'saveCustomAsGroup needs custom conditions')\ndef f = asMap(pick('file'))\ndef hasFile = f != null && !f.isEmpty()\nif (!id && !hasFile) fail('RBAC_INVALID_INPUT', 'a file is required for a new document')\nif (hasFile) {\n  def fname = str(f.name)\n  if (!fname || !str(f.source)) fail('RBAC_INVALID_INPUT', 'file must be a platform file')\n  def ext = fname.contains('.') ? fname.substring(fname.lastIndexOf('.') + 1).toLowerCase() : ''\n  def okExt = ['pdf', 'docx', 'pptx', 'xlsx', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tif', 'tiff']\n  def okMime = ['application/pdf',\n    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',\n    'application/vnd.openxmlformats-officedocument.presentationml.presentation',\n    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',\n    'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp', 'image/tiff']\n  def mime = str(f.mimeType).toLowerCase()\n  def generic = !mime || mime in ['application/octet-stream', 'binary/octet-stream']\n  if (!(ext in okExt) || !(generic || mime in okMime)) fail('RBAC_FILE_TYPE', 'only PDF, DOCX, PPTX, XLSX and image files (PNG, JPEG, GIF, WEBP, BMP, TIFF) are allowed')\n}\ndef groupNameKey = groupName.toLowerCase()\ndef groupList = new ArrayList(groups)\nresult = [\n  id: id, hasId: id ? true : false, idLookup: id ?: '__none__',\n  title: title, description: desc,\n  file: hasFile ? f : [:], hasFile: hasFile,\n  userGroupIds: groupList, groupLookup: groupList.isEmpty() ? ['__none__'] : groupList,\n  customConditions: custom, hasCustom: !custom.isEmpty(),\n  saveAsGroup: saveAs, groupName: groupName, groupNameKey: groupNameKey, nameLookup: groupNameKey ?: '__none__',\n  groupDescription: sag == null ? '' : str(sag.description),\n  resolveContextId: saveAs ? ('usergroup:' + groupNameKey) : ('document:' + (id ?: 'new'))\n]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        id: t.id,
        title: t.title,
        description: t.description,
        file: t.file,
        userGroupIds: t.userGroupIds.map((v) => v),
        customConditions: t.customConditions.map((v) => v),
        saveCustomAsGroup: t.saveCustomAsGroup,
      },
    }, { disableLogging: false });
    try {
      // Read the selected User Groups and any group already holding the new group's name, in one read
      readTheSelectedUser = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: or(
          isIn("id", checkTheInputsTitle.result.groupLookup),
          eq("properties_nameKey", checkTheInputsTitle.result.nameLookup),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_user_group",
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
          "properties.nameKey",
          "properties.status",
          "properties.accessGroupIds",
        ],
        includeTotalCount: false,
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_GROUP_READ_FAILED",
          detail: "the User Groups could not be read",
        },
      }, { disableLogging: false });
    }
    try {
      // Read the document being edited, by id
      readTheDocumentBeing = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("id", checkTheInputsTitle.result.idLookup),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_document",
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
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The document could not be read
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
          detail: "the document could not be read",
        },
      }, { disableLogging: false });
    }
    // A missing or DELETED document fails RBAC_UNKNOWN_DOCUMENT; every selected group must be ACTIVE (RBAC_UNKNOWN_GROUP); a taken new group name fails RBAC_GROUP_NAME_TAKEN
    const aMissingOrDeleted = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          selectedAccess: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          groupRows: {
            type: "array",
          },
          docRows: {
            type: "array",
          },
          hasId: {
            type: "boolean",
          },
          id: {
            type: "string",
          },
          userGroupIds: {
            type: "array",
          },
          saveAsGroup: {
            type: "boolean",
          },
          groupNameKey: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef groupRows = asList(pick('groupRows')) ?: []\ndef docRows = asList(pick('docRows')) ?: []\nif (bool(pick('hasId'))) {\n  def id = str(pick('id'))\n  def d = docRows.find { r -> r instanceof Map && str(r.id) == id }\n  def st = (d != null && d.properties instanceof Map) ? str(d.properties.status) : ''\n  if (d == null || st == 'DELETED') fail('RBAC_UNKNOWN_DOCUMENT', 'that document does not exist')\n}\ndef byId = [:]\ngroupRows.each { g -> if (g instanceof Map && str(g.id)) byId[str(g.id)] = g }\ndef access = new LinkedHashSet()\nstrList(pick('userGroupIds')).each { gid ->\n  def g = byId[gid]\n  def st = (g != null && g.properties instanceof Map) ? str(g.properties.status) : ''\n  if (g == null || (st && st != 'ACTIVE')) fail('RBAC_UNKNOWN_GROUP', 'a selected User Group does not exist or is not ACTIVE')\n  access.addAll(strList(g.properties.accessGroupIds))\n}\nif (bool(pick('saveAsGroup'))) {\n  def key = str(pick('groupNameKey'))\n  def clash = groupRows.find { g -> g instanceof Map && g.properties instanceof Map && str(g.properties.nameKey).toLowerCase() == key }\n  if (clash != null) fail('RBAC_GROUP_NAME_TAKEN', 'that name is already used by another group')\n}\nresult = [selectedAccess: new ArrayList(access)]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        groupRows: readTheSelectedUser.objects.map((v) => v),
        docRows: readTheDocumentBeing.objects.map((v) => v),
        hasId: checkTheInputsTitle.result.hasId,
        id: checkTheInputsTitle.result.id,
        userGroupIds: checkTheInputsTitle.result.userGroupIds.map((v) => v),
        saveAsGroup: checkTheInputsTitle.result.saveAsGroup,
        groupNameKey: checkTheInputsTitle.result.groupNameKey,
      },
    }, { disableLogging: false });
    // Custom conditions to resolve?
    if (and(
      eq(checkTheInputsTitle.result.hasCustom, true),
    )) {
      try {
        // Resolve the custom conditions through the deployed Resolve Conditions; nothing is saved if this fails
        resolveTheCustomConditions = op("callables", "callables_call_automation", {
          automationId: "6b0ab64ea37eb04e2687fb8b",
          inheritParentRuntimeConnections: false,
          synchronous: true,
          version: "-1",
          parameters: {
            conditions: checkTheInputsTitle.result.customConditions.map((v) => v),
            contextId: checkTheInputsTitle.result.resolveContextId,
          },
          executeOnSameVM: false,
        }, { disableLogging: true });
      } catch {
        // Fail with the code Resolve Conditions failed with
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
            fallbackCode: "RBAC_GROUP_WRITE_FAILED",
            detail: "the custom conditions could not be resolved",
            failure: resolveTheCustomConditions,
          },
        }, { disableLogging: false });
      }
    }
    // The new group's id and the document's id, from whichever path runs
    const theNewGroupS = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      docId: "",
      newGroupId: "",
    }, { disableLogging: false });
    // Save the custom conditions as a new User Group?
    if (and(
      eq(checkTheInputsTitle.result.saveAsGroup, true),
    )) {
      try {
        // Create the User Group from the custom conditions, ACTIVE, created by the session email
        createTheUserGroup = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
          useRawPayload: false,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_user_group",
          skipIfBlank: false,
          inlineRefresh: false,
          record: {
            name: checkTheInputsTitle.result.groupName,
            nameKey: checkTheInputsTitle.result.groupNameKey,
            description: checkTheInputsTitle.result.groupDescription,
            conditions: checkTheInputsTitle.result.customConditions.map((v) => v),
            accessGroupIds: resolveTheCustomConditions.accessGroupIds.map((v) => v),
            status: "ACTIVE",
            createdBy: assertAdminFirstWith.email,
            updatedBy: assertAdminFirstWith.email,
          },
          skipSchemaValidation: false,
          useUuid: false,
          batching: false,
        }, { disableLogging: true });
      } catch {
        // The User Group could not be created; a taken name fails RBAC_GROUP_NAME_TAKEN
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
              duplicateCode: {
                type: "string",
              },
            },
          },
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nif (code) {\n  throw new IllegalStateException((code + ': ' + msg).toString())\n}\nresult = [code: code]",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_GROUP_WRITE_FAILED",
            detail: "the User Group could not be saved",
            failure: createTheUserGroup,
            duplicateCode: "RBAC_GROUP_NAME_TAKEN",
          },
        }, { disableLogging: false });
      }
      // Keep the new group's id
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theNewGroupS.newGroupId,
            value: createTheUserGroup.id,
          },
        ],
      }, { disableLogging: false });
    }
    // Assemble the audience: accessGroupIds is the union of the selected groups' accessGroupIds and customAccessGroupIds
    const assembleTheAudienceAccessgroupids = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          userGroupIds: {
            type: "array",
          },
          customConditions: {
            type: "array",
          },
          customAccessGroupIds: {
            type: "array",
          },
          accessGroupIds: {
            type: "array",
          },
          updateFields: {
            type: "array",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          hasCustom: {
            type: "boolean",
          },
          saveAsGroup: {
            type: "boolean",
          },
          resolved: {
            type: "array",
          },
          userGroupIds: {
            type: "array",
          },
          selectedAccess: {
            type: "array",
          },
          newGroupId: {
            type: "string",
          },
          customConditions: {
            type: "array",
          },
          title: {
            type: "string",
          },
          description: {
            type: "string",
          },
          hasFile: {
            type: "boolean",
          },
          file: {
            type: "object",
          },
          email: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef hasCustom = bool(pick('hasCustom'))\ndef saveAs = bool(pick('saveAsGroup'))\ndef resolved = strList(pick('resolved'))\nif (hasCustom && resolved.isEmpty()) fail('RBAC_GROUP_WRITE_FAILED', 'the custom conditions resolved to no access groups')\ndef groups = new LinkedHashSet(strList(pick('userGroupIds')))\ndef access = new LinkedHashSet(strList(pick('selectedAccess')))\ndef customOut = []\ndef customAccess = []\nif (saveAs) {\n  def ng = str(pick('newGroupId'))\n  if (!ng) fail('RBAC_GROUP_WRITE_FAILED', 'the new User Group was not saved')\n  groups << ng\n  access.addAll(resolved)\n} else if (hasCustom) {\n  customOut = asList(pick('customConditions')) ?: []\n  customAccess = resolved\n  access.addAll(resolved)\n}\nif (access.isEmpty()) fail('RBAC_EMPTY_AUDIENCE', 'the audience resolved to no access groups')\ndef email = str(pick('email')).toLowerCase()\ndef fields = [\n  [fieldName: 'properties.title', actionType: 'SET', setValue: str(pick('title'))],\n  [fieldName: 'properties.description', actionType: 'SET', setValue: str(pick('description'))],\n  [fieldName: 'properties.userGroupIds', actionType: 'SET', setValue: new ArrayList(groups)],\n  [fieldName: 'properties.customConditions', actionType: 'SET', setValue: customOut],\n  [fieldName: 'properties.customAccessGroupIds', actionType: 'SET', setValue: customAccess],\n  [fieldName: 'properties.accessGroupIds', actionType: 'SET', setValue: new ArrayList(access)],\n  [fieldName: 'properties.status', actionType: 'SET', setValue: 'ACTIVE'],\n  [fieldName: 'properties.updatedBy', actionType: 'SET', setValue: email]\n]\nif (bool(pick('hasFile'))) {\n  def f = asMap(pick('file'))\n  if (f == null) fail('RBAC_INVALID_INPUT', 'file must be a platform file')\n  fields << [fieldName: 'properties.file', actionType: 'SET', setValue: f]\n  fields << [fieldName: 'properties.source', actionType: 'SET', setValue: 'UPLOAD']\n}\nresult = [userGroupIds: new ArrayList(groups), customConditions: customOut, customAccessGroupIds: customAccess, accessGroupIds: new ArrayList(access), updateFields: fields]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        hasCustom: checkTheInputsTitle.result.hasCustom,
        saveAsGroup: checkTheInputsTitle.result.saveAsGroup,
        resolved: resolveTheCustomConditions.accessGroupIds.map((v) => v),
        userGroupIds: checkTheInputsTitle.result.userGroupIds.map((v) => v),
        selectedAccess: aMissingOrDeleted.result.selectedAccess.map((v) => v),
        newGroupId: theNewGroupS.newGroupId,
        customConditions: checkTheInputsTitle.result.customConditions.map((v) => v),
        title: checkTheInputsTitle.result.title,
        description: checkTheInputsTitle.result.description,
        hasFile: checkTheInputsTitle.result.hasFile,
        file: checkTheInputsTitle.result.file,
        email: assertAdminFirstWith.email,
      },
    }, { disableLogging: false });
    // Editing an existing document?
    if (and(
      eq(checkTheInputsTitle.result.hasId, true),
    )) {
      try {
        // Update the document's fields, updatedBy the session email
        updateTheDocumentS = op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: checkTheInputsTitle.result.id,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_document",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: assembleTheAudienceAccessgroupids.result.updateFields.map((v) => ({
            fieldName: v.fieldName,
            actionType: v.actionType,
            setValue: v.setValue,
          })),
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: true });
      } catch {
        // The document could not be updated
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
            fallbackCode: "RBAC_DOCUMENT_WRITE_FAILED",
            detail: "the document could not be saved",
            failure: updateTheDocumentS,
          },
        }, { disableLogging: false });
      }
      // Keep the id
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theNewGroupS.docId,
            value: checkTheInputsTitle.result.id,
          },
        ],
      }, { disableLogging: false });
    } else {
      try {
        // Create the document: source UPLOAD, status ACTIVE, uploaded by the session email
        createTheDocumentSource = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
          useRawPayload: false,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_document",
          skipIfBlank: false,
          inlineRefresh: false,
          record: {
            title: checkTheInputsTitle.result.title,
            description: checkTheInputsTitle.result.description,
            file: checkTheInputsTitle.result.file,
            source: "UPLOAD",
            userGroupIds: assembleTheAudienceAccessgroupids.result.userGroupIds.map((v) => v),
            customConditions: assembleTheAudienceAccessgroupids.result.customConditions.map((v) => v),
            customAccessGroupIds: assembleTheAudienceAccessgroupids.result.customAccessGroupIds.map((v) => v),
            accessGroupIds: assembleTheAudienceAccessgroupids.result.accessGroupIds.map((v) => v),
            status: "ACTIVE",
            uploadedBy: assertAdminFirstWith.email,
            updatedBy: assertAdminFirstWith.email,
          },
          skipSchemaValidation: false,
          useUuid: false,
          batching: false,
        }, { disableLogging: true });
      } catch {
        // The document could not be created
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
            fallbackCode: "RBAC_DOCUMENT_WRITE_FAILED",
            detail: "the document could not be saved",
            failure: createTheDocumentSource,
          },
        }, { disableLogging: false });
      }
      // Keep the new id
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: theNewGroupS.docId,
            value: createTheDocumentSource.id,
          },
        ],
      }, { disableLogging: false });
    }
    // Return the saved document's audience
    return {
      id: theNewGroupS.docId,
      userGroupIds: assembleTheAudienceAccessgroupids.result.userGroupIds.map((v) => v),
      accessGroupIds: assembleTheAudienceAccessgroupids.result.accessGroupIds.map((v) => v),
    };
  },
);
