import { automation, callable, op, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Raise Knowledge Gap",
    description: "A PEC expert raises a knowledge gap from a case's Documents and articles section. The caller must be a PEC_EXPERT (Assurant Astra | Get My Role) whose case teams (Assurant Astra | Get My Case Teams) hold the case's categoryKey, else ERIN_NOT_ALLOWED. gap is 5-1000 characters after trimming; caseId must name a case and documentId, when given, an ACTIVE document, else ERIN_INVALID_INPUT. Creates one OPEN MISSING_COVERAGE Assurant RBAC | Knowledge Issue raised by PEC_EXPERT, with the caller's name and email from the session, the case's category, country, team and title, and the document's title as articleRefs. Returns {issue: {id, title, status}}.",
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
          issue: {
            type: "object",
            title: "Issue",
            properties: {
              id: {
                type: "string",
              },
              title: {
                type: "string",
              },
              status: {
                type: "string",
              },
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
            title: "Case Id",
          },
          gap: {
            type: "string",
            title: "Knowledge gap",
            description: "What knowledge is missing or wrong, in the expert's words (5-1000 characters)",
          },
          documentId: {
            type: "string",
            title: "Document Id",
            description: "Optional: the document the gap is about",
          },
        },
        required: [
          "caseId",
          "gap",
        ],
      },
    }),
  },
  (t) => {
    // Check the caller's Astra role
    const checkTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0d7d267020df4e2fabbd6e",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Allow PEC experts only, and check the case id, the gap and the document id
    const allowPecExpertsOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          caseId: {
            type: "string",
          },
          gap: {
            type: "string",
          },
          title: {
            type: "string",
          },
          documentId: {
            type: "string",
          },
          documentLookupId: {
            type: "string",
          },
        },
        required: [
          "email",
          "name",
          "caseId",
          "gap",
          "title",
          "documentId",
          "documentLookupId",
        ],
      },
      input: {
        type: "object",
        properties: {
          role: {
            type: "string",
          },
          email: {
            type: "string",
          },
          name: {
            type: "string",
          },
          caseId: {
            type: "string",
          },
          gap: {
            type: "string",
          },
          documentId: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing.\ndef v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null || o instanceof Map || o instanceof Collection) ? '' : o.toString().trim() }\ndef role = s(v('role'))\ndef email = s(v('email')).toLowerCase()\nif (role != 'PEC_EXPERT' || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef caseId = s(v('caseId'))\nif (!caseId) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a case first.')\nif (!(caseId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case id is not valid.')\ndef gap = s(v('gap'))\nif (gap.length() < 5) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Describe the knowledge gap in at least 5 characters.')\nif (gap.length() > 1000) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the knowledge gap to 1000 characters or fewer.')\ndef docId = s(v('documentId'))\nif (docId && !(docId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That document id is not valid.')\ndef flat = gap.replaceAll(/\\s+/, ' ').trim()\ndef m = (flat =~ /^(.+?[.!?])(?:\\s|$)/)\ndef title = m.find() ? m.group(1).trim() : flat\nif (title.length() > 100) {\n  def cut = title.substring(0, 99)\n  def sp = cut.lastIndexOf(' ')\n  if (sp >= 60) cut = cut.substring(0, sp)\n  title = cut.trim() + '\\u2026'\n}\nresult = [email: email, name: s(v('name')), caseId: caseId, gap: gap, title: title, documentId: docId, documentLookupId: docId ?: '__none__']\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        name: checkTheCallerS.name,
        caseId: t.caseId,
        gap: t.gap,
        documentId: t.documentId,
      },
    }, { disableLogging: false });
    // Read the caller's case teams
    const readTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0e6b16d635070c83a2c774",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Read the case
    const readTheCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("id", allowPecExpertsOnly.result.caseId),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case",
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
        "properties.title",
        "properties.categoryKey",
        "properties.country",
        "properties.team",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the document, when one was given
    const readTheDocumentWhen = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("id", allowPecExpertsOnly.result.documentLookupId),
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
        "properties.title",
        "properties.status",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Check the case is in the caller's case teams and the document exists, and build the issue
    const checkTheCaseIs = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          category: {
            type: "string",
          },
          country: {
            type: "string",
          },
          ownerTeam: {
            type: "string",
          },
          question: {
            type: "string",
          },
          caseId: {
            type: "string",
          },
          documentId: {
            type: "string",
          },
          articleRefs: {
            type: "string",
          },
        },
        required: [
          "category",
          "country",
          "ownerTeam",
          "question",
          "caseId",
          "documentId",
          "articleRefs",
        ],
      },
      input: {
        type: "object",
        properties: {
          caseId: {
            type: "string",
          },
          documentId: {
            type: "string",
          },
          teams: {
            type: "array",
            items: {
              type: "string",
            },
          },
          caseRows: {
            type: "array",
            items: {
              type: "object",
            },
          },
          docRows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "// Prints nothing.\ndef v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null || o instanceof Map || o instanceof Collection) ? '' : o.toString().trim() }\ndef list = { Object o -> o instanceof Collection ? (o as List) : [] }\ndef caseId = s(v('caseId'))\ndef row = list(v('caseRows')).find { it instanceof Map && s(it.id) == caseId && it.properties instanceof Map }\nif (row == null) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case does not exist.')\ndef p = row.properties\ndef teams = list(v('teams')).collect { s(it) }.findAll { it } as Set\ndef cat = s(p.categoryKey)\nif (!cat || !(cat in teams)) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef docId = s(v('documentId'))\ndef docTitle = ''\nif (docId) {\n  def d = list(v('docRows')).find { it instanceof Map && s(it.id) == docId && it.properties instanceof Map }\n  if (d == null || s(d.properties.status) == 'DELETED') throw new IllegalArgumentException('ERIN_INVALID_INPUT: That document does not exist.')\n  docTitle = s(d.properties.title)\n}\nresult = [category: cat, country: s(p.country), ownerTeam: s(p.team), question: s(p.title), caseId: caseId, documentId: docId, articleRefs: docTitle]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        caseId: allowPecExpertsOnly.result.caseId,
        documentId: allowPecExpertsOnly.result.documentId,
        teams: readTheCallerS.categoryKeys.map((v) => v),
        caseRows: readTheCase.objects.map((v) => v),
        docRows: readTheDocumentWhen.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Create the knowledge issue
    const createTheKnowledgeIssue = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
      useRawPayload: false,
      writeThroughSessionVariables: false,
      object_type: "OBJ_rbac_knowledge_issue",
      skipIfBlank: false,
      inlineRefresh: false,
      record: {
        title: allowPecExpertsOnly.result.title,
        issueType: "MISSING_COVERAGE",
        detail: allowPecExpertsOnly.result.gap,
        articleRefs: checkTheCaseIs.result.articleRefs,
        documentId: checkTheCaseIs.result.documentId,
        category: checkTheCaseIs.result.category,
        country: checkTheCaseIs.result.country,
        ownerTeam: checkTheCaseIs.result.ownerTeam,
        raisedByType: "PEC_EXPERT",
        raisedByName: allowPecExpertsOnly.result.name,
        raisedByEmail: allowPecExpertsOnly.result.email,
        question: checkTheCaseIs.result.question,
        caseId: checkTheCaseIs.result.caseId,
        status: "OPEN",
      },
      skipSchemaValidation: false,
      useUuid: false,
      batching: false,
    }, { disableLogging: false });
    // Return the new issue
    return {
      issue: {
        id: createTheKnowledgeIssue.id,
        title: allowPecExpertsOnly.result.title,
        status: "OPEN",
      },
    };
  },
);
