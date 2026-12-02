import { automation, callable, op, RUN, TRIGGER, USER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Get Document Preview",
    description: "Returns a short-lived preview link for one Assurant RBAC | Document the signed-in user may see; never a download link. The email comes from the signed-in session on the server, lowercased, and admin status from Assurant RBAC | Assert Admin. Access is decided as Assurant RBAC | List My Documents decides it: with viewAsEmail the caller must be an admin (else RBAC_NOT_ADMIN) and the target's User Access row decides; an admin without viewAsEmail may see every ACTIVE document; otherwise the user's ACTIVE User Access row must share an access group with the document. A missing, DELETED or not-allowed document fails RBAC_NO_ACCESS. The link is the platform's shortest (1 hour, served inline). Returns {documentId, previewUrl, expiresAt, mimeType}. Fails with RBAC_NOT_SIGNED_IN, RBAC_INVALID_INPUT, RBAC_NOT_ADMIN, RBAC_NO_ACCESS, RBAC_FILE_MISSING, RBAC_DOCUMENT_READ_FAILED, RBAC_USER_READ_FAILED or RBAC_PREVIEW_FAILED.",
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
          documentId: {
            type: "string",
            title: "Document Id",
          },
          previewUrl: {
            type: "string",
            title: "Preview URL",
          },
          expiresAt: {
            type: "number",
            title: "Expires At",
          },
          mimeType: {
            type: "string",
            title: "Mime Type",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
            title: "Document Id",
          },
          viewAsEmail: {
            type: "string",
            title: "View As Email",
          },
        },
        required: [
          "documentId",
        ],
      },
    }),
  },
  (t) => {
    let askAssertAdminWhether;
    let readTheDocumentBy;
    let readTheViewedUser;
    let theShortestLivedLink;

    // The signed-in user's email from the session, lowercased; check viewAsEmail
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
          documentId: {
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
        documentId: t.documentId,
      },
    }, { disableLogging: false });
    // Check the input: documentId required
    const checkTheInputDocumentid = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef d = str(pick('documentId'))\nif (!d) fail('RBAC_INVALID_INPUT', 'documentId is required')\nresult = [documentId: d]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        documentId: theSignedInUser.result.documentId,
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
            value: true,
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
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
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
    try {
      // Read the document by id
      readTheDocumentBy = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("id", checkTheInputDocumentid.result.documentId),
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
          "properties.accessGroupIds",
          "properties.file",
        ],
        includeTotalCount: false,
      }, { disableLogging: true });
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_DOCUMENT_READ_FAILED",
          detail: "the document could not be read",
        },
      }, { disableLogging: false });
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
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef dup = pick('duplicateCode')\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n} else if (dup && (text.contains('E11000') || text.toLowerCase().contains('duplicate key'))) {\n  code = dup.toString()\n  msg = 'that name is already used by another group'\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_USER_READ_FAILED",
          detail: "the user's access could not be read",
        },
      }, { disableLogging: false });
    }
    // Decide access as List My Documents does; a missing, DELETED or not-allowed document fails RBAC_NO_ACCESS
    const decideAccessAsList = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
          },
          mimeType: {
            type: "string",
          },
          expiresAt: {
            type: "number",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          docRows: {
            type: "array",
          },
          uaRows: {
            type: "array",
          },
          isAdmin: {
            type: "boolean",
          },
          hasViewAs: {
            type: "boolean",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\n// The same rules as Assurant RBAC | List My Documents. Every denial is RBAC_NO_ACCESS, so nothing leaks.\ndef deny = { -> throw new IllegalStateException('RBAC_NO_ACCESS: this document is not available to you') }\ndef docRows = asList(pick('docRows')) ?: []\ndef d = docRows.isEmpty() ? null : docRows[0]\nif (!(d instanceof Map) || !str(d.id) || !(d.properties instanceof Map)) deny()\ndef p = d.properties\nif (str(p.status) != 'ACTIVE') deny()\ndef everything = bool(pick('isAdmin')) && !bool(pick('hasViewAs'))\nif (!everything) {\n  def uaRows = asList(pick('uaRows')) ?: []\n  def u = uaRows.isEmpty() ? null : uaRows[0]\n  def up = (u instanceof Map && u.properties instanceof Map) ? u.properties : [:]\n  if (str(up.status) != 'ACTIVE') deny()\n  def mine = new HashSet(strList(up.groupIds))\n  def docGroups = strList(p.accessGroupIds)\n  if (mine.isEmpty() || !docGroups.any { g -> mine.contains(g) }) deny()\n}\ndef f = asMap(p.file)\nif (f == null || !str(f.source)) fail('RBAC_FILE_MISSING', 'this document has no file')\ndef byExt = [pdf: 'application/pdf',\n  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',\n  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',\n  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',\n  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff']\ndef mime = str(f.mimeType)\nif (!mime) {\n  def n = str(f.name)\n  def ext = n.contains('.') ? n.substring(n.lastIndexOf('.') + 1).toLowerCase() : ''\n  mime = byExt[ext] ?: ''\n}\nresult = [documentId: str(d.id), mimeType: mime, expiresAt: System.currentTimeMillis() + 3600000L]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        docRows: readTheDocumentBy.objects.map((v) => v),
        uaRows: readTheViewedUser.objects.map((v) => v),
        isAdmin: whetherTheCallerIs.isAdmin,
        hasViewAs: theSignedInUser.result.hasViewAs,
      },
    }, { disableLogging: false });
    try {
      // The shortest-lived link the platform signs: 1 hour, served inline for preview
      theShortestLivedLink = op("utility_by_unifyapps", "utility_by_unifyapps_generate_public_url", {
        preview: true,
        file: readTheDocumentBy.objects[0].properties.file,
        expiryTime: 1,
      }, { disableLogging: true });
    } catch {
      // The preview link could not be made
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
          fallbackCode: "RBAC_PREVIEW_FAILED",
          detail: "a preview link could not be made",
        },
      }, { disableLogging: false });
    }
    // Never answer success without a link
    const neverAnswerSuccessWithout = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          previewUrl: {
            type: "string",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          url: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing: no attribute value reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef url = str(pick('url'))\nif (!url || !url.toLowerCase().startsWith('https://')) fail('RBAC_PREVIEW_FAILED', 'a preview link could not be made')\nresult = [previewUrl: url]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        url: theShortestLivedLink.url,
      },
    }, { disableLogging: true });
    // Return the preview link
    return {
      documentId: decideAccessAsList.result.documentId,
      previewUrl: neverAnswerSuccessWithout.result.previewUrl,
      expiresAt: decideAccessAsList.result.expiresAt,
      mimeType: decideAccessAsList.result.mimeType,
    };
  },
);
