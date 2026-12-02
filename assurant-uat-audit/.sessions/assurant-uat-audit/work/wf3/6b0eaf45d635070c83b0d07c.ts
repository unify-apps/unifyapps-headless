import { automation, callable, op, TRIGGER, USER, and, eq, isIn, regex } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | List Admin Documents",
    description: "Admin only. Calls Assurant RBAC | Assert Admin with the signed-in user's email first (RBAC_NOT_ADMIN otherwise). Lists the ACTIVE Assurant RBAC | Documents, newest updated first, at most 200, optionally narrowed by search on title (case-insensitive). Each: id, title, mimeType, fileName, updatedAt, category ('' when not set), forAllEmployees (customConditions holds __allEmployees__), userGroups [{id, name}] resolved against Assurant RBAC | User Group (name '' when missing; an all-employees document also lists the system group Everyone (e_6b0fd6acf778261c39010f96) first), customConditions as stored. Also returns categories [{categoryKey, label, order}] from the ACTIVE intake categories, by order. Fails with RBAC_NOT_ADMIN, RBAC_INVALID_INPUT, RBAC_DOCUMENT_READ_FAILED, RBAC_CATEGORY_READ_FAILED or RBAC_GROUP_READ_FAILED.",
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
                mimeType: {
                  type: "string",
                },
                fileName: {
                  type: "string",
                },
                updatedAt: {
                  type: "number",
                },
                category: {
                  type: "string",
                },
                forAllEmployees: {
                  type: "boolean",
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
                    },
                  },
                },
                customConditions: {
                  type: "array",
                  items: {
                    type: "object",
                  },
                },
              },
            },
          },
          categories: {
            type: "array",
            title: "Categories",
            items: {
              type: "object",
              properties: {
                categoryKey: {
                  type: "string",
                },
                label: {
                  type: "string",
                },
                order: {
                  type: "number",
                },
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          search: {
            type: "string",
            title: "Search",
          },
        },
      },
    }),
  },
  (t) => {
    let assertAdminFirstWith;
    let fetchTheNewest200;
    let fetchTheActiveCase;
    let readThoseUserGroups;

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
    // Check the search text and build a case-insensitive title pattern
    const checkTheSearchText = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          pattern: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          search: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef search = str(pick('search'))\nif (search.length() > 200) fail('RBAC_INVALID_INPUT', 'search is longer than 200 characters')\ndef esc = search.collect { ch -> (ch ==~ /[A-Za-z0-9]/) ? ch : ('\\\\' + ch) }.join('')\nresult = [pattern: search ? ('(?i)' + esc) : '.*']",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        search: t.search,
      },
    }, { disableLogging: false });
    try {
      // Fetch the newest 200 ACTIVE documents, narrowed by the title search
      fetchTheNewest200 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
          regex("properties_title", checkTheSearchText.result.pattern),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_document",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "mTm",
            order: "DESC",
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
          "mTm",
          "properties.title",
          "properties.file",
          "properties.category",
          "properties.userGroupIds",
          "properties.customConditions",
        ],
        includeTotalCount: false,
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
    try {
      // Fetch the ACTIVE case categories, by order
      fetchTheActiveCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_intake_category",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "properties_order",
            order: "ASC",
          },
        ],
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 100,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
        fields: [
          "id",
          "properties.categoryKey",
          "properties.label",
          "properties.order",
        ],
        includeTotalCount: false,
      }, { disableLogging: false });
    } catch {
      // The categories could not be read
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
          fallbackCode: "RBAC_CATEGORY_READ_FAILED",
          detail: "the categories could not be read",
        },
      }, { disableLogging: false });
    }
    // Collect the User Group ids the listed documents use
    const collectTheUserGroup = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          groupLookup: {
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
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef rows = asList(pick('rows')) ?: []\ndef ids = new LinkedHashSet()\nrows.each { r -> if (r instanceof Map && r.properties instanceof Map) ids.addAll(strList(r.properties.userGroupIds)) }\ndef l = new ArrayList(ids)\nresult = [groupLookup: l.isEmpty() ? ['__none__'] : l, count: l.size()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        rows: fetchTheNewest200.objects.map((v) => v),
      },
    }, { disableLogging: false });
    try {
      // Read those User Groups by id, ACTIVE or not, for their names
      readThoseUserGroups = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          isIn("id", collectTheUserGroup.result.groupLookup),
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
          "properties.name",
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
    // Shape each document with its access rules, newest first, and the categories by order
    const shapeEachDocumentWith = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          documents: {
            type: "array",
          },
          categories: {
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
          docRows: {
            type: "array",
          },
          groupRows: {
            type: "array",
          },
          catRows: {
            type: "array",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef docRows = asList(pick('docRows'))\nif (docRows == null) fail('RBAC_DOCUMENT_READ_FAILED', 'the documents could not be read')\ndef groupRows = asList(pick('groupRows')) ?: []\ndef catRows = asList(pick('catRows')) ?: []\ndef toNum = { v ->\n  def s = str(v)\n  if (!s.isNumber()) return null\n  def n = s.toBigDecimal()\n  n.stripTrailingZeros().scale() <= 0 ? n.longValue() : n\n}\ndef names = [:]\ngroupRows.each { g -> if (g instanceof Map && str(g.id)) { def gp = g.properties instanceof Map ? g.properties : [:]; names[str(g.id)] = str(gp.name) } }\ndef byExt = [pdf: 'application/pdf',\n  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',\n  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',\n  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',\n  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff']\ndef seen = [] as Set\ndef docs = []\ndocRows.each { r ->\n  if (!(r instanceof Map)) return\n  def id = str(r.id)\n  if (!id || !seen.add(id)) return\n  def p = r.properties instanceof Map ? r.properties : [:]\n  def f = asMap(p.file) ?: [:]\n  def fileName = str(f.name)\n  def mime = str(f.mimeType)\n  if (!mime) {\n    def ext = fileName.contains('.') ? fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase() : ''\n    mime = byExt[ext] ?: ''\n  }\n  def upd = toNum(r.modifiedTime)\n  if (upd == null) upd = toNum(r.mTm)\n  def updatedAt = upd == null ? null : (upd as BigDecimal).longValue()\n  def cc = asList(p.customConditions) ?: []\n  def forAll = cc.any { c -> c instanceof Map && str(c.get('__allEmployees__')).toLowerCase() == 'true' }\n  def ug = new LinkedHashSet(strList(p.userGroupIds)).collect { gid -> [id: gid, name: names[gid] ?: ''] }\nif (forAll && !ug.any { g -> g.id == 'e_6b0fd6acf778261c39010f96' }) ug = [[id: 'e_6b0fd6acf778261c39010f96', name: 'Everyone']] + ug\n  docs << [id: id, title: str(p.title), mimeType: mime, fileName: fileName, updatedAt: updatedAt,\n    category: str(p.category), forAllEmployees: forAll, userGroups: ug, customConditions: cc]\n}\ndocs.sort { a, b -> ((b.updatedAt ?: 0L) <=> (a.updatedAt ?: 0L)) ?: (a.id <=> b.id) }\nif (docs.size() > 200) docs = new ArrayList(docs.subList(0, 200))\ndef cats = []\ndef seenCat = [] as Set\ncatRows.each { c ->\n  if (!(c instanceof Map)) return\n  def cp = c.properties instanceof Map ? c.properties : [:]\n  def key = str(cp.categoryKey)\n  if (!key || !seenCat.add(key)) return\n  cats << [categoryKey: key, label: str(cp.label), order: toNum(cp.order) ?: 0]\n}\ncats.sort { a, b -> ((a.order as BigDecimal) <=> (b.order as BigDecimal)) ?: (a.categoryKey <=> b.categoryKey) }\nresult = [documents: docs, categories: cats, count: docs.size()]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        docRows: fetchTheNewest200.objects.map((v) => v),
        groupRows: readThoseUserGroups.objects.map((v) => v),
        catRows: fetchTheActiveCase.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the documents and the categories
    return {
      documents: shapeEachDocumentWith.result.documents.map((v) => ({
        id: v.id,
        title: v.title,
        mimeType: v.mimeType,
        fileName: v.fileName,
        updatedAt: v.updatedAt,
        category: v.category,
        forAllEmployees: v.forAllEmployees,
        userGroups: {
          "ua:type": "mappedArray",
          source: v.userGroups,
          items: {
            id: v.userGroups[0].id,
            name: v.userGroups[0].name,
          },
        },
        customConditions: {
          "ua:type": "mappedArray",
          source: v.customConditions,
          items: v.customConditions[0],
        },
      })),
      categories: shapeEachDocumentWith.result.categories.map((v) => ({
        categoryKey: v.categoryKey,
        label: v.label,
        order: v.order,
      })),
    };
  },
);
