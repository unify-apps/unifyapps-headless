import { automation, callable, op, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | List Case Teams",
    description: "Returns the Case Team of each ACTIVE case category, in category order, for the Case teams screen. A category with no team row returns an empty team. Knowledge Manager only (Assurant Astra | Get My Role); fails with ERIN_NOT_ALLOWED otherwise.",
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
          teams: {
            type: "array",
            title: "Teams",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                categoryKey: {
                  type: "string",
                },
                categoryLabel: {
                  type: "string",
                },
                teamName: {
                  type: "string",
                },
                members: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      email: {
                        type: "string",
                      },
                      name: {
                        type: "string",
                      },
                    },
                  },
                },
                status: {
                  type: "string",
                },
              },
            },
          },
        },
        required: [
          "teams",
        ],
      },
      setup: {
        type: "object",
        properties: {},
        required: [],
      },
    }),
  },
  () => {
    // Check the caller's Astra role
    const checkTheCallerS = op("callables", "callables_call_automation", {
      automationId: "6b0d7d267020df4e2fabbd6e",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Allow Knowledge Managers only
    op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          allowed: {
            type: "boolean",
          },
        },
        required: [
          "allowed",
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
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef role = (v('role') ?: '').toString().trim()\ndef email = (v('email') ?: '').toString().trim()\nif (role != 'KNOWLEDGE_MANAGER' || !email) throw new IllegalStateException(\"ERIN_NOT_ALLOWED: You don't have access to this.\")\nresult = [allowed: true]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
      },
    }, { disableLogging: false });
    // Read the ACTIVE case categories in order
    const readTheActiveCase = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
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
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the case teams
    const readTheCaseTeams = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case_team",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 100,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      includeTotalCount: false,
    }, { disableLogging: false });
    // Give each category its team, or an empty one
    const giveEachCategoryIts = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          teams: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: {
                  type: "string",
                },
                categoryKey: {
                  type: "string",
                },
                categoryLabel: {
                  type: "string",
                },
                teamName: {
                  type: "string",
                },
                members: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      email: {
                        type: "string",
                      },
                      name: {
                        type: "string",
                      },
                    },
                  },
                },
                status: {
                  type: "string",
                },
              },
            },
          },
        },
        required: [
          "teams",
        ],
      },
      input: {
        type: "object",
        properties: {
          categories: {
            type: "array",
            items: {
              type: "object",
            },
          },
          teams: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef byKey = [:]\n(v('teams') instanceof List ? v('teams') : []).each { r ->\n  if (!(r instanceof Map) || !(r.get('properties') instanceof Map)) return\n  def k = s(r.get('properties').get('categoryKey'))\n  if (k && !byKey.containsKey(k)) byKey[k] = r\n}\ndef out = []\n(v('categories') instanceof List ? v('categories') : []).each { c ->\n  if (!(c instanceof Map) || !(c.get('properties') instanceof Map)) return\n  def p = c.get('properties')\n  if (s(p.get('status')) != 'ACTIVE') return\n  def k = s(p.get('categoryKey'))\n  if (!k) return\n  def r = byKey[k]\n  def tp = (r != null ? r.get('properties') : [:])\n  def ms = tp.get('members')\n  def members = (ms instanceof List ? ms.findAll { it instanceof Map }.collect { [email: s(it.get('email')).toLowerCase(), name: s(it.get('name'))] } : [])\n  out << [id: (r != null ? s(r.get('id')) : ''), categoryKey: k, categoryLabel: s(p.get('label')), teamName: s(tp.get('teamName')), members: members, status: (r != null ? s(tp.get('status')) : '')]\n}\nresult = [teams: out]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        categories: readTheActiveCase.objects.map((v) => v),
        teams: readTheCaseTeams.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the teams
    return {
      teams: giveEachCategoryIts.result.teams.map((v) => ({
        id: v.id,
        categoryKey: v.categoryKey,
        categoryLabel: v.categoryLabel,
        teamName: v.teamName,
        members: {
          "ua:type": "mappedArray",
          source: v.members,
          items: {
            email: v.members[0].email,
            name: v.members[0].name,
          },
        },
        status: v.status,
      })),
    };
  },
);
