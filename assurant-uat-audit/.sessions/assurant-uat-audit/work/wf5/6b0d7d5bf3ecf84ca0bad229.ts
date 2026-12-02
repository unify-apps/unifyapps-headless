import { automation, callable, op, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Ask Astra",
    description: "Answers an employee's question in the Astra chat with no AI model: classifies the text by keywords into one ACTIVE intake category (or returns the 8 categories to pick from), and names up to 3 documents from Assurant RBAC | List My Documents that share a word with the question or the category label. Caller must be EMPLOYEE (Assurant Astra | Get My Role). Fails with ERIN_NOT_ALLOWED or ERIN_INVALID_INPUT.",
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
          categoryKey: {
            type: "string",
            title: "Category Key",
          },
          categoryLabel: {
            type: "string",
            title: "Category Label",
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
              },
            },
          },
          answer: {
            type: "string",
            title: "Answer",
          },
          sources: {
            type: "array",
            title: "Sources",
            items: {
              type: "object",
              properties: {
                documentId: {
                  type: "string",
                },
                title: {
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
          text: {
            type: "string",
            title: "Text",
          },
        },
        required: [
          "text",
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
    // Allow employees only, and check the question
    const allowEmployeesOnlyAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          text: {
            type: "string",
          },
        },
        required: [
          "text",
        ],
      },
      input: {
        type: "object",
        properties: {
          role: {
            type: "string",
          },
          text: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString()\nif (role != 'EMPLOYEE') throw new IllegalStateException('ERIN_NOT_ALLOWED: You don\\'t have access to this.')\ndef text = (v('text') ?: '').toString().replaceAll('\\\\s+', ' ').trim()\nif (!text) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Type a question first.')\nif (text.length() > 2000) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the question under 2000 characters.')\nresult = [text: text]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        text: t.text,
      },
    }, { disableLogging: false });
    // Read the active intake categories
    const readTheActiveIntake = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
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
        limit: 50,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.categoryKey",
        "properties.label",
      ],
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the documents the caller may see
    const readTheDocumentsThe = op("callables", "callables_call_automation", {
      automationId: "6b0abbe5e70017387a98fe1a",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Classify the question and pick up to 3 documents
    const classifyTheQuestionAnd = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          categoryKey: {
            type: "string",
          },
          categoryLabel: {
            type: "string",
          },
          categories: {
            type: "array",
            items: {
              type: "object",
            },
          },
          answer: {
            type: "string",
          },
          sources: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
        required: [
          "categoryKey",
          "categoryLabel",
          "categories",
          "answer",
          "sources",
        ],
      },
      input: {
        type: "object",
        properties: {
          text: {
            type: "string",
          },
          cats: {
            type: "array",
            items: {
              type: "object",
            },
          },
          docs: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef text = (v('text') ?: '').toString().toLowerCase()\ndef cats = (v('cats') instanceof List ? v('cats') : []).findAll { it instanceof Map && it.properties instanceof Map }.collect { [categoryKey: (it.properties.categoryKey ?: it.id).toString(), label: (it.properties.label ?: '').toString()] }\ndef keywords = [\n  payroll: ['pay', 'payslip', 'salary', 'overtime', 'tax', 'deduction'],\n  benefits: ['benefit', 'dental', 'medical', 'vision', 'commuter', '401k'],\n  leave: ['leave', 'vacation', 'sick', 'parental', 'holiday', 'licencia'],\n  documents: ['letter', 'certificate', 'proof of income', 'document'],\n  employee_relations: ['harass', 'complaint', 'concern', 'unsafe', 'discriminat'],\n  job_changes: ['transfer', 'new manager', 'promotion', 'location change'],\n  leaving: ['resign', 'last day', 'leaving', 'final pay'],\n  onboarding: ['start date', 'onboarding', 'laptop', 'access']\n]\ndef active = cats.collectEntries { [(it.categoryKey): it.label] }\ndef best = ''\ndef bestScore = 0\nkeywords.each { key, kws ->\n  if (!active.containsKey(key)) return\n  def score = kws.count { w -> java.util.regex.Pattern.compile('(?<![a-z0-9])' + java.util.regex.Pattern.quote(w)).matcher(text).find() }\n  if (score > bestScore) { best = key; bestScore = score }\n}\ndef label = best ? active[best] : ''\ndef stop = ['the', 'and', 'for', 'with', 'my', 'your', 'our', 'you', 'are', 'was', 'not', 'how', 'what', 'why', 'when', 'can', 'does', 'this', 'that', 'from', 'about', 'have', 'has', 'looks', 'look', 'wrong', 'need', 'help'] as Set\ndef tokens = { String s -> (s ?: '').toLowerCase().split('[^a-z0-9]+').findAll { it.length() >= 3 && !stop.contains(it) } as Set }\ndef asked = tokens(text) + tokens(label)\ndef docs = (v('docs') instanceof List ? v('docs') : []).findAll { it instanceof Map }\ndef sources = []\ndocs.each { d ->\n  if (sources.size() >= 3) return\n  def dw = tokens((d.title ?: '').toString() + ' ' + (d.description ?: '').toString())\n  if (dw.any { asked.contains(it) }) sources << [documentId: (d.id ?: '').toString(), title: (d.title ?: '').toString()]\n}\ndef answer\nif (sources.isEmpty()) {\n  answer = 'I couldn\\'t find a document that answers this.'\n} else {\n  def titles = sources.collect { it.title }\n  def joined = titles.size() == 1 ? titles[0] : titles[0..-2].join(', ') + ' and ' + titles[-1]\n  answer = ('These documents may answer this: ' + joined + '.').toString()\n}\nresult = [categoryKey: best, categoryLabel: label, categories: best ? [] : cats, answer: answer, sources: sources]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        text: allowEmployeesOnlyAnd.result.text,
        cats: readTheActiveIntake.objects.map((v) => v),
        docs: readTheDocumentsThe.documents.map((v) => v),
      },
    }, { disableLogging: false });
    // Return Astra's answer
    return {
      categoryKey: classifyTheQuestionAnd.result.categoryKey,
      categoryLabel: classifyTheQuestionAnd.result.categoryLabel,
      categories: classifyTheQuestionAnd.result.categories.map((v) => ({
        categoryKey: v.categoryKey,
        label: v.label,
      })),
      answer: classifyTheQuestionAnd.result.answer,
      sources: classifyTheQuestionAnd.result.sources.map((v) => ({
        documentId: v.documentId,
        title: v.title,
      })),
    };
  },
);
