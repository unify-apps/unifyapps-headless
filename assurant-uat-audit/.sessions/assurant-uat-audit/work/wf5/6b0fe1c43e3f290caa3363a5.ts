import { automation, callable, op, TRIGGER, and, eq, isIn } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | List Similar Resolved Cases",
    description: "For a PEC expert on one case: lists up to 5 RESOLVED cases (any employee, never this one) in the caller's case teams that are most like this case: same category first, then keyword overlap of title, description and intake answers, newest resolution first on ties; when no case shares a word, the 3 newest resolved cases of the same category. Each has id, caseNumber, title, categoryKey, resolvedAt and resolution, the last expert reply at or before resolution (else the last internal note), trimmed to 400 characters with employee names and emails hidden. Caller must be a PEC_EXPERT whose case teams (Assurant Astra | Get My Case Teams) hold the case's category, else ERIN_NOT_ALLOWED; a bad or unknown case id is ERIN_INVALID_INPUT. Writes nothing.",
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
          cases: {
            type: "array",
            title: "Cases",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                caseNumber: {
                  type: "string",
                },
                title: {
                  type: "string",
                },
                categoryKey: {
                  type: "string",
                },
                resolvedAt: {
                  type: "number",
                },
                resolution: {
                  type: "string",
                },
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
            description: "The case's record id.",
          },
        },
        required: [
          "caseId",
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
    // Allow PEC experts only, and check the case id
    const allowPecExpertsOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          caseId: {
            type: "string",
          },
        },
        required: [
          "email",
          "caseId",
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
          caseId: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (role != 'PEC_EXPERT' || !email) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef caseId = (v('caseId') ?: '').toString().trim()\nif (!caseId) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a case first.')\nif (!(caseId ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case id is not valid.')\nresult = [email: email, caseId: caseId]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        caseId: t.caseId,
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
        "properties.description",
        "properties.categoryKey",
        "properties.intakeAnswers",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Check the case exists and is in the caller's case teams
    const checkTheCaseExists = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          caseData: {
            type: "object",
          },
          categoryKey: {
            type: "string",
          },
        },
        required: [
          "caseData",
          "categoryKey",
        ],
      },
      input: {
        type: "object",
        properties: {
          teams: {
            type: "array",
            items: {
              type: "string",
            },
          },
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef row = (v('rows') instanceof List ? v('rows') : []).find { it instanceof Map && it.properties instanceof Map }\nif (row == null) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That case does not exist.')\ndef p = row.properties\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it } as Set\nif (!(s(p.categoryKey) in teams)) throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef answers = (p.intakeAnswers instanceof List ? p.intakeAnswers.findAll { it instanceof Map }.collect { [question: s(it.question), answer: s(it.answer)] } : [])\nresult = [caseData: [id: s(row.id), title: s(p.title), description: s(p.description), categoryKey: s(p.categoryKey), intakeAnswers: answers], categoryKey: s(p.categoryKey)]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        teams: readTheCallerS.categoryKeys.map((v) => v),
        rows: readTheCase.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the newest 200 resolved cases in the caller's case teams
    const readTheNewest200 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_status", "RESOLVED"),
        isIn("properties_categoryKey", readTheCallerS.categoryKeys),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [
        {
          field: "properties_updatedAt",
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
        "properties.caseNumber",
        "properties.title",
        "properties.description",
        "properties.categoryKey",
        "properties.intakeAnswers",
        "properties.status",
        "properties.resolvedAt",
        "properties.updatedAt",
        "properties.employeeName",
        "properties.raisedByName",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Rank the resolved cases by likeness to this case
    const rankTheResolvedCases = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          cases: {
            type: "array",
            items: {
              type: "object",
            },
          },
          ids: {
            type: "array",
            items: {
              type: "string",
            },
          },
          authorTypes: {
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
          "cases",
          "ids",
          "authorTypes",
          "count",
        ],
      },
      input: {
        type: "object",
        properties: {
          caseData: {
            type: "object",
          },
          teams: {
            type: "array",
            items: {
              type: "string",
            },
          },
          rows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef num = { Object o -> o instanceof Number ? (o as Number).doubleValue() : 0d }\ndef c = v('caseData') instanceof Map ? v('caseData') : [:]\ndef stop = ['the','and','for','are','was','were','but','not','you','all','any','can','had','has','have','her','his','him','she','how','our','out','who','why','its','did','get','got','too','use','way','may','one','per','off','own','yet','let','see','now','from','this','that','with','what','when','where','which','will','would','about','there','their','they','them','been','your','into','also','only','other','than','then','some','more','does','dont','cant','just','like','need','want','know','please','thanks','thank','after','before','because','could','should','still','being','over','under','very','much','many','each','every','here','hello','help','issue','issues','question','case','employee','yes','none','these','those','while','again','since','until','didn','doesn','isnt','arent','wasnt','havent','make','made','sure','tell','said','says','okay','wanna','hey','hii','having','relates','related','regarding','getting','im'] as Set\ndef words = { String txt -> (txt.toLowerCase().findAll(/[a-z0-9]+/) as List).findAll { it.length() >= 3 && !(it ==~ /[0-9]+/) && !stop.contains(it) } as Set }\ndef textOf = { Map p ->\n  def parts = [s(p.title), s(p.description)]\n  if (p.intakeAnswers instanceof List) p.intakeAnswers.each { if (it instanceof Map) parts << s(it.answer) }\n  parts.join(' ')\n}\ndef caseId = s(c.id)\ndef cat = s(c.categoryKey)\ndef mine = words(textOf(c))\ndef teams = (v('teams') instanceof List ? v('teams') : []).collect { s(it) }.findAll { it } as Set\ndef cands = []\n(v('rows') instanceof List ? v('rows') : []).each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  def p = r.properties\n  def id = s(r.id)\n  if (!id || id == caseId || s(p.status) != 'RESOLVED' || !(s(p.categoryKey) in teams)) return\n  def sc = words(textOf(p)).count { mine.contains(it) }\n  def at = p.resolvedAt instanceof Number ? p.resolvedAt : null\n  cands << [id: id, caseNumber: s(p.caseNumber), title: s(p.title), categoryKey: s(p.categoryKey), resolvedAt: at,\n    sortAt: (at != null ? num(at) : num(p.updatedAt)), score: sc, same: s(p.categoryKey) == cat,\n    names: [s(p.employeeName), s(p.raisedByName)].findAll { it }]\n}\ndef top = cands.findAll { it.score > 0 }.sort { a, b -> (b.same <=> a.same) ?: (b.score <=> a.score) ?: (b.sortAt <=> a.sortAt) }.take(5)\nif (top.isEmpty()) top = cands.findAll { it.same }.sort { a, b -> b.sortAt <=> a.sortAt }.take(3)\nresult = [cases: top, ids: (top.isEmpty() ? ['__none__'] : top.collect { it.id }), authorTypes: ['EXPERT', 'INTERNAL_NOTE'], count: top.size()]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        caseData: checkTheCaseExists.result.caseData,
        teams: readTheCallerS.categoryKeys.map((v) => v),
        rows: readTheNewest200.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the expert replies and internal notes of the chosen cases
    const readTheExpertReplies = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        isIn("properties_caseId", rankTheResolvedCases.result.ids),
        isIn("properties_authorType", rankTheResolvedCases.result.authorTypes),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case_message",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [
        {
          field: "properties_createdAt",
          order: "DESC",
        },
      ],
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 300,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.caseId",
        "properties.authorType",
        "properties.text",
        "properties.createdAt",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Take each case's resolution from its messages
    const takeEachCaseS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          cases: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "cases",
        ],
      },
      input: {
        type: "object",
        properties: {
          cases: {
            type: "array",
            items: {
              type: "object",
            },
          },
          msgRows: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef norm = { Object o -> s(o).replaceAll(/\\s+/, ' ') }\ndef num = { Object o -> o instanceof Number ? (o as Number).doubleValue() : 0d }\ndef byCase = [:]\n(v('msgRows') instanceof List ? v('msgRows') : []).each { r ->\n  if (!(r instanceof Map) || !(r.properties instanceof Map)) return\n  def p = r.properties\n  def t = s(p.authorType)\n  if (!(t in ['EXPERT', 'INTERNAL_NOTE']) || !norm(p.text)) return\n  def k = s(p.caseId)\n  if (!byCase.containsKey(k)) byCase[k] = []\n  byCase[k] << [type: t, text: norm(p.text), at: num(p.createdAt)]\n}\n// Hide employee names and emails in the resolution text\ndef redact = { String txt, List names ->\n  def out = txt.replaceAll(/[^@\\s]+@[^@\\s]+\\.[^@\\s]+/, '[email]')\n  def parts = [] as LinkedHashSet\n  (names instanceof List ? names : []).each { n ->\n    def full = s(n)\n    if (full.length() >= 3) parts << full\n    full.split(/\\s+/).each { w -> if (w.length() >= 3) parts << w }\n  }\n  parts.sort { a, b -> b.length() <=> a.length() }.each { w ->\n    out = out.replaceAll('(?i)(?<![A-Za-z])' + java.util.regex.Pattern.quote(w) + '(?![A-Za-z])', '[name]')\n  }\n  out\n}\ndef out = []\n(v('cases') instanceof List ? v('cases') : []).each { c ->\n  if (!(c instanceof Map)) return\n  def id = s(c.id)\n  def at = c.resolvedAt instanceof Number ? (c.resolvedAt as Number).doubleValue() : null\n  def ms = (byCase[id] ?: []).findAll { at == null || it.at <= at }.sort { a, b -> a.at <=> b.at }\n  def experts = ms.findAll { it.type == 'EXPERT' }\n  def m = experts ? experts[-1] : null\n  if (m == null) {\n    def notes = ms.findAll { it.type == 'INTERNAL_NOTE' }\n    m = notes ? notes[-1] : null\n  }\n  def text = m == null ? '' : redact(m.text, c.names instanceof List ? c.names : [])\n  if (text.length() > 400) text = text.substring(0, 400).trim()\n  out << [id: id, caseNumber: s(c.caseNumber), title: s(c.title), categoryKey: s(c.categoryKey), resolvedAt: c.resolvedAt, resolution: text, fromNote: (m != null && m.type == 'INTERNAL_NOTE')]\n}\nresult = [cases: out]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        cases: rankTheResolvedCases.result.cases.map((v) => v),
        msgRows: readTheExpertReplies.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the similar resolved cases
    return {
      cases: takeEachCaseS.result.cases.map((v) => ({
        id: v.id,
        caseNumber: v.caseNumber,
        title: v.title,
        categoryKey: v.categoryKey,
        resolvedAt: v.resolvedAt,
        resolution: v.resolution,
      })),
    };
  },
);
