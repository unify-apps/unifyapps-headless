import { automation, callable, op, TRIGGER, and, eq, gt } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Resolve Document Group",
    description: "Called by the indexing pipeline once per document. Normalises the document's access rule through the deployed Assurant RBAC | Normalize Attributes, then finds the Assurant RBAC | Access Group by groupKey or creates it (idempotent, re-reads on a concurrent create). Returns {groupId, groupKey, created}. Fails with RBAC_INVALID_INPUT, RBAC_EMPTY_RULE, the Normalize Attributes code, or RBAC_GROUP_WRITE_FAILED.",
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
          groupId: {
            type: "string",
            title: "Group ID",
          },
          groupKey: {
            type: "string",
            title: "Group Key",
          },
          created: {
            type: "boolean",
            title: "Created",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
            title: "Document ID",
          },
          attributes: {
            type: "object",
            title: "Attributes",
          },
          public: {
            type: "boolean",
            title: "Public",
          },
        },
        required: [
          "documentId",
        ],
      },
    }),
  },
  (t) => {
    let callable;

    // (1) Check the document id and that the rule is not empty
    const n1CheckTheDocument = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          isPublic: {
            type: "boolean",
          },
        },
        required: [
          "isPublic",
        ],
      },
      input: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
          },
          attributes: {
            type: "object",
          },
          isPublicIn: {
            type: "boolean",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef doc = pick('documentId')\ndef docId = doc == null ? '' : doc.toString().trim()\nif (!docId) throw new IllegalArgumentException('RBAC_INVALID_INPUT: documentId is required')\ndef pub = pick('isPublicIn')\ndef isPublic = (pub instanceof Boolean) ? pub : (pub != null && pub.toString().trim().equalsIgnoreCase('true'))\ndef a = pick('attributes')\ndef hasAttrs = (a instanceof Map && !a.isEmpty()) || (a instanceof String && a.trim().startsWith('{') && a.trim().length() > 2)\nif (!hasAttrs && !isPublic) throw new IllegalArgumentException('RBAC_EMPTY_RULE: the document has no access attributes and is not public')\nresult = [isPublic: isPublic]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        documentId: t.documentId,
        attributes: t.attributes,
        isPublicIn: t.public,
      },
    }, { disableLogging: false });
    try {
      // Callable
      callable = op("callables", "callables_call_automation", {
        automationId: "6b09e7e4529db658ae9b7064",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          mode: "RULE",
          data: t.attributes,
          public: n1CheckTheDocument.result.isPublic,
        },
        executeOnSameVM: false,
      }, { disableLogging: false });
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
        code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INVALID_INPUT').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          failure: callable,
          fallbackCode: "RBAC_INVALID_INPUT",
          detail: "Assurant RBAC | Normalize Attributes failed",
        },
      }, { disableLogging: false });
    }
    // Never answer without a groupId
    if (and(
      eq(`=LEN(${callable.groupId})`, 0),
    )) {
      // Fail: no groupId came back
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
          fallbackCode: "RBAC_GROUP_WRITE_FAILED",
          detail: "Normalize Attributes returned no groupId",
        },
      }, { disableLogging: false });
    }
    // (3) Find the Access Group by its exact groupKey (unique index ux_groupKey)
    const n3FindTheAccess = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_groupKey", callable.groupKey),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_access_group",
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
    }, { disableLogging: false });
    // Already there?
    if (and(
      gt(`=LEN(${n3FindTheAccess.objects})`, 0),
    )) {
      // Return the existing group
      return {
        groupId: n3FindTheAccess.objects[0].properties.groupId,
        groupKey: n3FindTheAccess.objects[0].properties.groupKey,
        created: false,
      };
    }
    try {
      // Create the Access Group with groupId as its record key
      op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
        useRawPayload: false,
        writeThroughSessionVariables: false,
        object_type: "OBJ_rbac_access_group",
        skipIfBlank: false,
        inlineRefresh: false,
        record: {
          groupId: callable.groupId,
          groupKey: callable.groupKey,
          rule: callable.rule,
          isPublic: n1CheckTheDocument.result.isPublic,
          attributeCount: callable.attributeCount,
        },
        skipSchemaValidation: false,
        useUuid: false,
        batching: false,
      }, { disableLogging: false });
    } catch {
      // Another run may have created it at the same moment: read it again by groupKey
      const anotherRunMayHave = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_groupKey", callable.groupKey),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_access_group",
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
      }, { disableLogging: false });
      // Found on the re-read?
      if (and(
        gt(`=LEN(${anotherRunMayHave.objects})`, 0),
      )) {
        // Return the group the other run created
        return {
          groupId: anotherRunMayHave.objects[0].properties.groupId,
          groupKey: anotherRunMayHave.objects[0].properties.groupKey,
          created: false,
        };
      }
      // Fail: the create failed and no group exists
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
          fallbackCode: "RBAC_GROUP_WRITE_FAILED",
          detail: "could not create the Access Group and none exists for this groupKey",
        },
      }, { disableLogging: false });
    }
    // Return the new group
    return {
      groupId: callable.groupId,
      groupKey: callable.groupKey,
      created: true,
    };
  },
);
