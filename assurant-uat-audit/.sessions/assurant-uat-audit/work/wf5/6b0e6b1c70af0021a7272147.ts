import { automation, callable, op, RUN, TRIGGER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Save Case Team",
    description: "Saves one ACTIVE case category's team name and replaces its members (emails lowercased), setting updatedBy and updatedAt; creates the team when the category has none. Knowledge Manager only (Assurant Astra | Get My Role). Fails with ERIN_NOT_ALLOWED, or ERIN_INVALID_INPUT for an unknown category, an empty team name, or an invalid or duplicate email; nothing is saved on failure.",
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
          team: {
            type: "object",
            title: "Team",
            properties: {
              id: {
                type: "string",
              },
              categoryKey: {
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
            },
          },
        },
        required: [
          "team",
        ],
      },
      setup: {
        type: "object",
        properties: {
          categoryKey: {
            type: "string",
            title: "Category Key",
          },
          teamName: {
            type: "string",
            title: "Team Name",
          },
          members: {
            type: "array",
            title: "Members",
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
        },
        required: [
          "categoryKey",
          "teamName",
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
    // Allow Knowledge Managers only, and check the team
    const allowKnowledgeManagersOnly = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          categoryKey: {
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
          updatedBy: {
            type: "string",
          },
        },
        required: [
          "categoryKey",
          "teamName",
          "members",
          "updatedBy",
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
          categoryKey: {
            type: "string",
          },
          teamName: {
            type: "string",
          },
          members: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef role = s(v('role'))\ndef me = s(v('email')).toLowerCase()\nif (role != 'KNOWLEDGE_MANAGER' || !me) throw new IllegalStateException(\"ERIN_NOT_ALLOWED: You don't have access to this.\")\ndef key = s(v('categoryKey'))\nif (!key) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Choose a category first.')\nif (!(key ==~ /[A-Za-z0-9_-]{1,64}/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That category is not valid.')\ndef name = s(v('teamName')).replaceAll(/\\s+/, ' ')\nif (!name) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Give the team a name.')\nif (name.length() > 120) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep the team name to 120 characters.')\ndef raw = v('members')\nif (raw != null && raw != '' && !(raw instanceof List)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Members must be a list.')\ndef list = (raw instanceof List ? raw : [])\nif (list.size() > 200) throw new IllegalArgumentException('ERIN_INVALID_INPUT: A team can have at most 200 members.')\ndef seen = new HashSet()\ndef out = []\nlist.each { m ->\n  if (!(m instanceof Map)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Each member needs a name and an email.')\n  def em = s(m.get('email')).toLowerCase()\n  if (em.length() > 254 || !(em ==~ /[^@\\s]+@[^@\\s]+\\.[^@\\s]+/)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: ' + (em ? em.take(80) : 'A member email') + ' is not a valid email.')\n  if (!seen.add(em)) throw new IllegalArgumentException('ERIN_INVALID_INPUT: ' + em.take(80) + ' is in the team twice.')\n  def nm = s(m.get('name')).replaceAll(/\\s+/, ' ')\n  if (nm.length() > 200) throw new IllegalArgumentException('ERIN_INVALID_INPUT: Keep each member name to 200 characters.')\n  out << [email: em, name: (nm ?: em)]\n}\nresult = [categoryKey: key, teamName: name, members: out, updatedBy: me]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        role: checkTheCallerS.role,
        email: checkTheCallerS.email,
        categoryKey: t.categoryKey,
        teamName: t.teamName,
        members: t.members.map((v) => v),
      },
    }, { disableLogging: false });
    // Read the category
    const readTheCategory = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_categoryKey", allowKnowledgeManagersOnly.result.categoryKey),
        eq("properties_status", "ACTIVE"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_intake_category",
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
      includeTotalCount: false,
    }, { disableLogging: false });
    // Read the category's current team
    const readTheCategoryS = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_categoryKey", allowKnowledgeManagersOnly.result.categoryKey),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_erin_case_team",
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
      includeTotalCount: false,
    }, { disableLogging: false });
    // Refuse an unknown category, and find the team row
    const refuseAnUnknownCategory = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          exists: {
            type: "boolean",
          },
          id: {
            type: "string",
          },
          status: {
            type: "string",
          },
        },
        required: [
          "exists",
          "id",
          "status",
        ],
      },
      input: {
        type: "object",
        properties: {
          categoryKey: {
            type: "string",
          },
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
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef s = { Object o -> (o == null ? '' : o.toString()).trim() }\ndef key = s(v('categoryKey'))\ndef cat = (v('categories') instanceof List ? v('categories') : []).find { it instanceof Map && it.get('properties') instanceof Map && s(it.get('properties').get('categoryKey')) == key && s(it.get('properties').get('status')) == 'ACTIVE' }\nif (cat == null) throw new IllegalArgumentException('ERIN_INVALID_INPUT: That category does not exist.')\ndef row = (v('teams') instanceof List ? v('teams') : []).find { it instanceof Map && it.get('properties') instanceof Map && s(it.get('properties').get('categoryKey')) == key }\ndef status = (row != null ? s(row.get('properties').get('status')) : '')\nresult = [exists: row != null, id: (row != null ? s(row.get('id')) : ''), status: (status ?: 'ACTIVE')]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        categoryKey: allowKnowledgeManagersOnly.result.categoryKey,
        categories: readTheCategory.objects.map((v) => v),
        teams: readTheCategoryS.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // Does the category have a team already?
    if (and(
      eq(refuseAnUnknownCategory.result.exists, true),
    )) {
      // Replace the team's name and members
      op("storage_by_unifyapps", "storage_by_unifyapps_update_record_by_id", {
        recordId: refuseAnUnknownCategory.result.id,
        useRawPayload: false,
        writeThroughSessionVariables: false,
        object_type: "OBJ_erin_case_team",
        retryOnFailure: true,
        skipIfBlank: false,
        record: {
          categoryKey: allowKnowledgeManagersOnly.result.categoryKey,
          teamName: allowKnowledgeManagersOnly.result.teamName,
          status: refuseAnUnknownCategory.result.status,
          updatedBy: allowKnowledgeManagersOnly.result.updatedBy,
          updatedAt: RUN.currentTime,
          members: allowKnowledgeManagersOnly.result.members.map((v) => ({
            email: v.email,
            name: v.name,
          })),
        },
        upsert: false,
        skipSchemaValidation: false,
      }, { disableLogging: false });
      // Return the saved team
      return {
        team: {
          id: refuseAnUnknownCategory.result.id,
          categoryKey: allowKnowledgeManagersOnly.result.categoryKey,
          teamName: allowKnowledgeManagersOnly.result.teamName,
          members: allowKnowledgeManagersOnly.result.members.map((v) => ({
            email: v.email,
            name: v.name,
          })),
        },
      };
    }
    // Create the category's team
    const createTheCategoryS = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
      useRawPayload: false,
      writeThroughSessionVariables: false,
      object_type: "OBJ_erin_case_team",
      skipIfBlank: false,
      inlineRefresh: false,
      record: {
        categoryKey: allowKnowledgeManagersOnly.result.categoryKey,
        teamName: allowKnowledgeManagersOnly.result.teamName,
        status: "ACTIVE",
        updatedBy: allowKnowledgeManagersOnly.result.updatedBy,
        updatedAt: RUN.currentTime,
        members: allowKnowledgeManagersOnly.result.members.map((v) => ({
          email: v.email,
          name: v.name,
        })),
      },
      skipSchemaValidation: false,
      useUuid: false,
      batching: false,
    }, { disableLogging: false });
    // Return the new team
    return {
      team: {
        id: createTheCategoryS.id,
        categoryKey: allowKnowledgeManagersOnly.result.categoryKey,
        teamName: allowKnowledgeManagersOnly.result.teamName,
        members: allowKnowledgeManagersOnly.result.members.map((v) => ({
          email: v.email,
          name: v.name,
        })),
      },
    };
  },
);
