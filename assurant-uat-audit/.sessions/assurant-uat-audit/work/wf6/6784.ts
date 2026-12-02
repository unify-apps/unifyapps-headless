import { automation, callable, op, ENV, RUN, TRIGGER, and, branch, each, eq, exists, missing, ne, or, raw } from "@ua/automations";

export default automation(
  {
    name: "Fetch Relevant Knowledge Chunks",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: true,
      route: {
        default: false,
        headerValueTierMap: {},
        tierName: "global",
      },
    },
    trigger: callable({
      result: {
        additionalProperties: false,
        properties: {
          aggregationRespnse: {
            items: {
              additionalProperties: false,
              properties: {},
              type: "object",
            },
            title: "Aggregation Respnse",
            type: "array",
          },
          errorList: {
            items: {
              type: "string",
            },
            title: "Error List",
            type: "array",
          },
          relevantContent: {
            items: {
              additionalProperties: false,
              properties: {
                chunkId: {
                  title: "Chunk Id",
                  type: "string",
                },
                chunkMetadata: {
                  additionalProperties: false,
                  properties: {},
                  title: "Chunk Metadata",
                  type: "object",
                },
                content: {
                  title: "Content",
                  type: "string",
                },
                knowledgeId: {
                  title: "Knowledge Id",
                  type: "string",
                },
                knowledgeSetId: {
                  title: "Knowledge Set Id",
                  type: "string",
                },
                knowledgeType: {
                  title: "Knowledge Type",
                  type: "string",
                },
                score: {
                  title: "Score",
                  type: "number",
                },
                uniqueEntityId: {
                  title: "Unique Entity Id",
                  type: "string",
                },
              },
              required: [],
              type: "object",
            },
            required: [],
            title: "Relevant Content",
            type: "array",
          },
        },
        required: [],
        type: "object",
      },
      setup: {
        additionalProperties: false,
        properties: {
          aiAgentId: {
            title: "Ai Agent Id",
            type: "string",
          },
          caseId: {
            title: "Case Id",
            type: "string",
          },
          collapse: {
            additionalProperties: false,
            properties: {},
            title: "Collapse",
            type: "object",
          },
          currentTaskId: {
            title: "Current Task Id",
            type: "string",
          },
          enableGranularReranking: {
            title: "Enable Granular Reranking",
            type: "boolean",
          },
          errorStrings: {
            items: {
              type: "string",
            },
            title: "Error Strings",
            type: "array",
          },
          filter: {
            additionalProperties: false,
            properties: {},
            title: "Filter",
            type: "object",
          },
          filterByLLM: {
            additionalProperties: false,
            properties: {
              knowledgeSetTags: {
                items: {
                  type: "string",
                },
                title: "Knowledge Set Tags",
                type: "array",
              },
              knowledgeTags: {
                items: {
                  type: "string",
                },
                title: "Knowledge Tags",
                type: "array",
              },
            },
            required: [],
            title: "Filter By LLM",
            type: "object",
          },
          getFullContent: {
            title: "Get Full Content",
            type: "boolean",
          },
          hybridSearch: {
            title: "Hybrid Search",
            type: "boolean",
          },
          isSemanticSearchQuery: {
            title: "Is Semantic Search Query",
            type: "boolean",
          },
          knowledgeIds: {
            items: {
              additionalProperties: false,
              properties: {
                id: {
                  title: "Id",
                  type: "string",
                },
                properties: {
                  additionalProperties: false,
                  properties: {},
                  title: "Properties",
                  type: "object",
                },
              },
              required: [],
              type: "object",
            },
            title: "Knowledge Ids",
            type: "array",
          },
          knowledgeSetIds: {
            items: {
              additionalProperties: false,
              properties: {},
              type: "object",
            },
            title: "Knowledge Set Ids",
            type: "array",
          },
          limit: {
            title: "Limit",
            type: "integer",
          },
          offset: {
            title: "Offset",
            type: "integer",
          },
          onlyPeople: {
            title: "Only People",
            type: "boolean",
          },
          projections: {
            items: {
              additionalProperties: false,
              properties: {
                fieldName: {
                  title: "Field Name",
                  type: "string",
                },
                function: {
                  title: "Function",
                  type: "string",
                },
                outputAlias: {
                  title: "Output Alias",
                  type: "string",
                },
              },
              required: [],
              type: "object",
            },
            title: "Projections",
            type: "array",
          },
          searchProjectOnly: {
            title: "Search Project Only",
            type: "boolean",
          },
          skipSourceRBAC: {
            title: "Skip Source RBAC",
            type: "boolean",
          },
          sort: {
            items: {
              additionalProperties: false,
              properties: {},
              type: "object",
            },
            title: "Sort",
            type: "array",
          },
          takeFilterFromReferfromKnowledgeTool: {
            title: "Take Filter From Referfrom Knowledge Tool",
            type: "boolean",
          },
          userEmail: {
            title: "User Email",
            type: "string",
          },
          userQuery: {
            title: "User Query",
            type: "string",
          },
        },
        required: [],
        type: "object",
      },
    }),
  },
  (t) => {
    let customMetadata;
    let utility;
    let callable;
    let reranker;

    // Fetch currentMessageId
    const fetchCurrentmessageid = op("variable_by_unifyapps", "variable_by_unifyapps_get_session_variables", {
      variableSchema: {
        additionalProperties: false,
        properties: {
          explicitRbac: {
            title: "Explicit Rbac",
            type: "boolean",
          },
          messageId: {
            title: "Message Id",
            type: "string",
          },
        },
        required: [],
        type: "object",
      },
    });
    // Variable by UnifyApps
    op("variable_by_unifyapps", "variable_by_unifyapps_set_session_variable", {
      caseId: t.caseId,
      triggeredFromProject: t.searchProjectOnly,
      aiAgentId: t.aiAgentId,
      onlyPeople: t.onlyPeople,
    });
    // embedding Models
    op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "knowledgeIds",
      "ua:list_type": "STRING",
    });
    // Variable by UnifyApps
    const variableByUnifyapps = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      hybridSearch: t.hybridSearch,
    });
    // Condition
    if (and(
      missing(variableByUnifyapps.hybridSearch),
    )) {
      // Variable by UnifyApps
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: variableByUnifyapps.hybridSearch,
            value: false,
          },
        ],
      });
    }
    // Fetch applicable knowledges
    op("callables", "callables_call_automation", {
      automationId: "679c6123a6583456a71988d2",
      runtimeConnections: {},
      synchronous: true,
      parameters: {
        aiAgentId: t.aiAgentId,
        caseId: t.caseId,
        filter: t.filter,
        filterByLLM: {
          knowledgeSetTags: t.filterByLLM.knowledgeSetTags.map((v) => v),
          knowledgeTags: t.filterByLLM.knowledgeTags.map((v) => v),
        },
        includeKnowledgesFromKnowledgeSet: false,
      },
      version: "-1",
      executeOnSameVM: false,
    });
    // Variable by UnifyApps
    const variableByUnifyapps2 = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        items: "{{ 2t2pg.outputs.knowledgeSets[0].id }}",
        source: "{{ 2t2pg.outputs.knowledgeSets }}",
        "ua:type": "mappedArray",
      },
      "ua:title": "knowledgeSets",
      "ua:list_type": "STRING",
    });
    // Variable
    const variable = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "errorList",
      "ua:list_type": "STRING",
    });
    // Variable by UnifyApps
    op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
      captureAddedItems: false,
      insertLocation: "END",
      itemsToAdd: {
        items: "{{ 2t2pg.outputs.partialKnowledgeSetList.id }}",
        source: "{{ 2t2pg.outputs.partialKnowledgeSetList }}",
        "ua:type": "mappedArray",
      },
      listName: variableByUnifyapps2.items[0],
    });
    // Condition
    if (or(
      exists(t.knowledgeIds),
    )) {
      // Code by UnifyApps
      const codeByUnifyapps = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          additionalProperties: false,
          properties: {
            knowledgeIdsApplicableFinal: {
              items: {
                additionalProperties: false,
                properties: {},
                type: "object",
              },
              title: "Knowledge Ids Applicable Final",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        input: {
          additionalProperties: false,
          properties: {
            knowledgeIdsApplicable1: {
              items: {
                additionalProperties: false,
                properties: {},
                type: "object",
              },
              title: "Knowledge Ids Applicable 1",
              type: "array",
            },
            knowledgeIdsApplicable2: {
              items: {
                additionalProperties: false,
                properties: {},
                type: "object",
              },
              title: "Knowledge Ids Applicable 2",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        code: "def intersectKnowledge = { List<Map> list1, List<Map> list2, boolean preferSecond = true ->\ndef byId1 = (list1 ?: []).collectEntries { [(it.id): it] }\ndef byId2 = (list2 ?: []).collectEntries { [(it.id): it] }\ndef commonIds = byId1.keySet().intersect(byId2.keySet())\n\ncommonIds.collect { id ->\n    def chosen = preferSecond ? byId2[id] : byId1[id]\n    [id: id, properties: chosen.properties]\n}\n}\n\nif(!binding.hasVariable('knowledgeIdsApplicable1'))return [\"knowledgeIdsApplicableFinal\":knowledgeIdsApplicable2]\ndef intersection = intersectKnowledge(knowledgeIdsApplicable1, knowledgeIdsApplicable2, true)\nreturn [\"knowledgeIdsApplicableFinal\":intersection]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          knowledgeIdsApplicable1: t.knowledgeIds.map((v) => v),
          knowledgeIdsApplicable2: {
            items: "{{ 2t2pg.outputs.knowledges[0] }}",
            source: "{{ 2t2pg.outputs.knowledges }}",
            "ua:type": "mappedArray",
          },
        },
      });
      // Variable by UnifyApps
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: variableByUnifyapps.knowledgeIds,
            value: codeByUnifyapps.result.knowledgeIdsApplicableFinal.map((v) => v),
          },
        ],
      });
    } else {
      // Variable by UnifyApps
      op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
        variables: [
          {
            source: variableByUnifyapps.knowledgeIds,
            value: {
              items: "{{ 2t2pg.outputs.knowledges[0] }}",
              source: "{{ 2t2pg.outputs.knowledges }}",
              "ua:type": "mappedArray",
            },
          },
        ],
      });
    }
    // Variable by UnifyApps
    const variableByUnifyapps3 = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "sharedWithIds",
      "ua:list_type": "STRING",
    });
    // Skip Source RBAC
    if (and(
      eq(t.skipSourceRBAC, "true"),
    )) {
      // Condition
      if (and(
        eq(fetchCurrentmessageid.explicitRbac, "true"),
      )) {
        // rbac for explicit knowledges
        const rbacForExplicitKnowledges = op("callables", "callables_call_automation", {
          automationId: "6a3bac7bda08420139aa53b5",
          runtimeConnections: {},
          synchronous: true,
          parameters: {
            agentId: t.aiAgentId,
            knowledgeSetIds: variableByUnifyapps2.items.map((v) => v),
            userEmailAddress: t.userEmail,
          },
          version: "-1",
          executeOnSameVM: false,
        });
        // Variable by UnifyApps
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: rbacForExplicitKnowledges.sharedWithIds.map((v) => v),
          listName: variableByUnifyapps3.items[0],
        });
      }
    } else {
      // Condition
      if (and(
        eq(ENV.USER_RBAC_SEMANTIC_SEARCH_LOOKUP_ENABLED, "true"),
      )) {
      } else {
        // rbac Details
        const rbacDetails = op("callables", "callables_call_automation", {
          automationId: "6704f23182227947dd32e79c",
          runtimeConnections: {},
          synchronous: true,
          parameters: {
            currentTaskId: t.currentTaskId,
            knowledgeIds: {
              items: `=MAPGET(${variableByUnifyapps.knowledgeIds},"id")`,
              source: variableByUnifyapps.knowledgeIds,
              "ua:type": "mappedArray",
            },
            knowledgeSetId: variableByUnifyapps2.items.map((v) => v),
            parentType: "Retrieval",
            userEmailAddress: t.userEmail,
          },
          version: "-1",
        });
        // Variable by UnifyApps
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: rbacDetails.sharedWithIds.map((v) => v),
          listName: variableByUnifyapps3.items[0],
        });
      }
    }
    // archived rawDataIds
    const archivedRawdataids = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("id", "raw_data_archives"),
      ),
      object_type: "knowledge_archive_store",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      page: {
        limit: 20,
        paginateBy: "OFFSET",
      },
      includeTotalCount: false,
      numberOfRecordsToFetch: "SINGLE",
      readThroughSessionVariables: false,
    });
    // Deleted / disabled knowledgeIds
    const deletedDisabledKnowledgeids = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        items: "{{ 2t2pg.outputs.disabledKnowledgeIds[0] }}",
        source: "{{ 2t2pg.outputs.disabledKnowledgeIds }}",
        "ua:type": "mappedArray",
      },
      "ua:title": "Deleted/disabled knowledgeIds",
      "ua:list_type": "STRING",
    });
    // deleted knowledgeIds
    const deletedKnowledgeids = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      shouldSearchInAnalyticsStore: false,
      object_type: "knowledge_delete_store",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      sortBy: [],
      translationsOption: "DEFAULT",
      page: {
        limit: 100,
        paginateBy: "OFFSET",
      },
      includeTotalCount: false,
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
    });
    // Variable by UnifyApps
    op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
      captureAddedItems: false,
      insertLocation: "END",
      itemsToAdd: deletedKnowledgeids.objects.map((v) => v.properties.knowledgeIds[0]),
      listName: deletedDisabledKnowledgeids.items[0],
    });
    // relevant chunks
    const relevantChunks = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "relevantContent",
      "ua:list_type": "OBJECT",
    });
    // customMetaMatched
    const custommetamatched = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {});
    // Branch
    branch([
      {
        name: "custom metadata filter",
        when: or(
          missing(t.takeFilterFromReferfromKnowledgeTool),
          ne(t.takeFilterFromReferfromKnowledgeTool, "true"),
        ),
        then: () => {
          // Branch Condition
          op("branch_condition", "branch_condition", {
            name: "custom metadata filter",
            conditions: or(
              missing(t.takeFilterFromReferfromKnowledgeTool),
              ne(t.takeFilterFromReferfromKnowledgeTool, "true"),
            ),
          }, { nodeType: "BRANCH_CONDITION" });
          // custom metadata
          customMetadata = op("callables", "callables_call_automation", {
            automationId: "679b7fdad2256d4d7f3277fe",
            runtimeConnections: {},
            synchronous: true,
            parameters: {
              archivedRawDataIds: archivedRawdataids.properties.rawDataIds.map((v) => v),
              caseId: t.caseId,
              currentTaskId: t.currentTaskId,
              deletedKnowledges: deletedDisabledKnowledgeids.items.map((v) => v),
              filter: t.filter,
              hybridSearch: variableByUnifyapps.hybridSearch,
              includeCustomMetadataFilter: true,
              knowledgeSets: {
                items: "{{ 2t2pg.outputs.knowledgeSets[0] }}",
                source: "{{ 2t2pg.outputs.knowledgeSets }}",
                "ua:type": "mappedArray",
              },
              knowledges: variableByUnifyapps.knowledgeIds.map((v) => v),
              partialKnowledgeSetList: {
                items: "{{ 2t2pg.outputs.partialKnowledgeSetList[0] }}",
                source: "{{ 2t2pg.outputs.partialKnowledgeSetList }}",
                "ua:type": "mappedArray",
              },
              sharedWithIds: variableByUnifyapps3.items.map((v) => v),
              skipSourceRBAC: t.skipSourceRBAC,
              userQuery: t.userQuery,
            },
            version: "-1",
            executeOnSameVM: false,
          });
          // Variable
          op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
            captureAddedItems: false,
            insertLocation: "END",
            itemsToAdd: customMetadata.errors.map((v) => v),
            listName: variable.items[0],
          });
          // Condition
          if (and(
            exists(customMetadata.relevantContent[0].score),
          )) {
            // customMetadata
            op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
              variables: [
                {
                  source: custommetamatched.customMetadataMatched,
                  value: true,
                },
              ],
            });
          }
        },
      },
      {
        name: "normal",
        then: () => {
          // Branch Condition
          op("branch_condition", "branch_condition", {
            name: "normal",
          }, { nodeType: "BRANCH_CONDITION" });
          // Variable
          const variable2 = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
            createList: utility.result.variations.map((v) => v),
            "ua:title": "variations",
            "ua:list_type": "STRING",
          });
          // Condition
          if (and(
            eq("{{ WTBLy.outputs.properties.preProcessingSettings.disableKnowledgeQueryGeneration }}", "true"),
          )) {
            // Template
            const template = op("template_by_unifyapps", "template_by_unifyapps_compile_template", {
              input_schema: {
                user_query: t.userQuery,
              },
              template_id: "e_683bec7871694a4135c448ac",
              nested_eval: true,
            });
            // GetTaskExecutionModel
            const gettaskexecutionmodel = op("variable_by_unifyapps", "variable_by_unifyapps_get_session_variables", {
              variableSchema: {
                additionalProperties: false,
                properties: {
                  ua_taskExecutionModel: {
                    title: "Ua Task Execution Model",
                    type: "string",
                  },
                },
                required: [],
                type: "object",
              },
            });
            // Simple Call LLM
            const simpleCallLlm = op("callables", "callables_call_automation", {
              automationId: "66dfd76eb70dad256986b784",
              runtimeConnections: {},
              synchronous: true,
              parameters: {
                aiAgentId: t.aiAgentId,
                caseId: t.caseId,
                content: template.output,
                modelId: gettaskexecutionmodel.ua_taskExecutionModel,
                response_format: "json_object",
                type: "text",
              },
              version: "-1",
              executeOnSameVM: false,
            });
            // clean LLM response
            op("code_by_unifyapps", "code_by_unifyapps_groovy", {
              output: {
                additionalProperties: false,
                properties: {
                  jsonInput: {
                    title: "Json Input",
                    type: "string",
                  },
                },
                required: [],
                type: "object",
              },
              input: {
                additionalProperties: false,
                properties: {
                  jsonInput: {
                    title: "Json Input",
                    type: "string",
                  },
                },
                required: [],
                type: "object",
              },
              code: "def jsonInput = binding.hasVariable('jsonInput') ? jsonInput : \"\"\n\ndef startIndex = jsonInput.indexOf('{')\ndef endIndex = jsonInput.lastIndexOf('}')\n\nif (startIndex != -1 && endIndex != -1 && endIndex > startIndex) {\n    jsonInput = jsonInput.substring(startIndex, endIndex + 1).trim()\n} else {\n    jsonInput = \"\"\n}\nreturn [\"jsonInput\":jsonInput]",
              compile_static: false,
              isAsync: false,
              captureStdOutput: false,
              parameters: {
                jsonInput: simpleCallLlm.llmResponse,
              },
            });
            // Utility
            utility = op("utility_by_unifyapps", "utility_by_unifyapps_to_json_object", {
              jsonSchema: {
                additionalProperties: false,
                properties: {
                  action: {
                    title: "action",
                    type: "string",
                  },
                  entities: {
                    items: {
                      type: "string",
                    },
                    title: "entities",
                    type: "array",
                  },
                  keywords: {
                    items: {
                      type: "string",
                    },
                    title: "keywords",
                    type: "array",
                  },
                  original_query: {
                    title: "original_query",
                    type: "string",
                  },
                  sample_answers: {
                    items: {
                      type: "string",
                    },
                    title: "sample_answers",
                    type: "array",
                  },
                  topic: {
                    title: "topic",
                    type: "string",
                  },
                  variations: {
                    items: {
                      type: "string",
                    },
                    title: "variations",
                    type: "array",
                  },
                },
                required: [],
                type: "object",
              },
              jsonString: "{{ 95uWL.outputs.result.jsonInput }}",
            });
            // Code
            op("code_by_unifyapps", "code_by_unifyapps_groovy", {
              output: {
                additionalProperties: false,
                properties: {
                  keywords: {
                    title: "Keywords",
                    type: "string",
                  },
                },
                required: [
                  "keywords",
                ],
                type: "object",
              },
              input: {
                additionalProperties: false,
                properties: {
                  action: {
                    title: "action",
                    type: "string",
                  },
                  entities: {
                    items: {
                      type: "string",
                    },
                    title: "entities",
                    type: "array",
                  },
                  keywords: {
                    items: {
                      type: "string",
                    },
                    title: "keywords",
                    type: "array",
                  },
                  topic: {
                    title: "topic",
                    type: "string",
                  },
                },
                required: [],
                type: "object",
              },
              code: "def keywordsStr = '';\nif(binding.hasVariable('keywords')) {\n    keywords.each { keyword ->\n        if (keywordsStr) {\n            keywordsStr += ', ';\n        }\n        keywordsStr += keyword;\n    }\n}\n\nif(binding.hasVariable('entities')) {\n    def entitiesStr = '';\n    entities.each { entity ->\n        if (entitiesStr) {\n            entitiesStr += ', ';\n        }\n        entitiesStr += entity;\n    }\n    keywordsStr += ' ' + entitiesStr;\n}\n\nif(binding.hasVariable('action')) {\n    keywordsStr += ' ' + action;\n}\n\nif(binding.hasVariable('topic')) {\n    keywordsStr += ' ' + topic;\n}\n\nreturn ['keywords': keywordsStr]",
              compile_static: false,
              captureStdOutput: false,
              parameters: {
                action: utility.result.action,
                entities: utility.result.entities.map((v) => v),
                keywords: utility.result.keywords.map((v) => v),
                topic: utility.result.topic,
              },
            });
            // Variable by UnifyApps
            op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
              insertLocation: "END",
              itemsToAdd: utility.result.variations.map((v) => v),
              listName: variable2.items[0],
            });
          }
          // Condition
          if (and(
            exists(t.userQuery),
          )) {
            // Variable
            op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
              itemToAdd: t.userQuery,
              insertLocation: "START",
              listName: variable2.items[0],
            });
          } else {
            // Variable
            op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
              itemToAdd: "Sample User Query",
              insertLocation: "START",
              listName: variable2.items[0],
            });
          }
          // Branch
          branch([
            {
              name: "Branch 1",
              when: and(
                eq("1", "1"),
              ),
              then: () => {
                // Branch Condition
                op("branch_condition", "branch_condition", {
                  name: "Branch 1",
                  conditions: and(
                    eq("1", "1"),
                  ),
                }, { nodeType: "BRANCH_CONDITION" });
                // Callable
                op("callables", "callables_call_automation_batch", {
                  automationId: "679b7fdad2256d4d7f3277fe",
                  runtimeConnections: {},
                  synchronous: true,
                  triggerWorkflowWithRuntimeType: "DEFAULT",
                  distributeWorkflowLoad: false,
                  parametersList: {
                    items: {
                      archivedRawDataIds: archivedRawdataids.properties.rawDataIds.map((v) => v),
                      caseId: t.caseId,
                      collapse: t.collapse,
                      deletedKnowledges: deletedDisabledKnowledgeids.items.map((v) => v),
                      filter: t.filter,
                      getFullContent: t.getFullContent,
                      hybridSearch: variableByUnifyapps.hybridSearch,
                      includeCustomMetadataFilter: false,
                      isSemanticSearchQuery: t.isSemanticSearchQuery,
                      knowledgeSets: {
                        items: "{{ 2t2pg.outputs.knowledgeSets[0] }}",
                        source: "{{ 2t2pg.outputs.knowledgeSets }}",
                        "ua:type": "mappedArray",
                      },
                      knowledges: variableByUnifyapps.knowledgeIds.map((v) => v),
                      limit: t.limit,
                      metadataFilterFromRFKtool: t.takeFilterFromReferfromKnowledgeTool,
                      offset: t.offset,
                      partialKnowledgeSetList: {
                        items: "{{ 2t2pg.outputs.partialKnowledgeSetList[0] }}",
                        source: "{{ 2t2pg.outputs.partialKnowledgeSetList }}",
                        "ua:type": "mappedArray",
                      },
                      sharedWithIds: variableByUnifyapps3.items.map((v) => v),
                      skipSourceRBAC: t.skipSourceRBAC,
                      sort: t.sort.map((v) => v),
                      userQuery: variable2.items[0],
                    },
                    source: variable2.items,
                    "ua:type": "mappedArray",
                  },
                  parameters: {
                    currentTaskId: t.currentTaskId,
                  },
                  version: "-1",
                });
                // Loop
                for (const loop of each(raw({
                  repeatMode: "SINGLE",
                  listSource: "{{ 6dnmo.outputs.result }}",
                  captureIterations: false,
                }))) {
                  // Variable
                  op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
                    captureAddedItems: false,
                    insertLocation: "END",
                    itemsToAdd: loop.errors.map((v) => v),
                    listName: variable.items[0],
                  });
                }
              },
            },
            {
              name: "Branch 2",
              when: and(
                eq("{{ WTBLy.outputs.properties.preProcessingSettings.disableKnowledgeQueryGeneration }}", "true"),
              ),
              then: () => {
                // Branch Condition
                op("branch_condition", "branch_condition", {
                  name: "Branch 2",
                  conditions: and(
                    eq("{{ WTBLy.outputs.properties.preProcessingSettings.disableKnowledgeQueryGeneration }}", "true"),
                  ),
                }, { nodeType: "BRANCH_CONDITION" });
                // Callable
                callable = op("callables", "callables_call_automation_batch", {
                  automationId: "679b7fdad2256d4d7f3277fe",
                  runtimeConnections: {},
                  synchronous: true,
                  triggerWorkflowWithRuntimeType: "DEFAULT",
                  distributeWorkflowLoad: false,
                  parametersList: {
                    items: {
                      archivedRawDataIds: archivedRawdataids.properties.rawDataIds.map((v) => v),
                      caseId: t.caseId,
                      deletedKnowledges: deletedDisabledKnowledgeids.items.map((v) => v),
                      filter: t.filter,
                      hybridSearch: variableByUnifyapps.hybridSearch,
                      includeCustomMetadataFilter: false,
                      knowledges: variableByUnifyapps.knowledgeIds.map((v) => v),
                      sharedWithIds: variableByUnifyapps3.items.map((v) => v),
                      skipSourceRBAC: t.skipSourceRBAC,
                      userQuery: utility.result.sample_answers[0],
                    },
                    source: utility.result.sample_answers,
                    "ua:type": "mappedArray",
                  },
                  parameters: {
                    currentTaskId: t.currentTaskId,
                  },
                  version: "-1",
                });
                // Loop
                for (const loop2 of each(callable.result, {
                  repeatMode: "SINGLE",
                  captureIterations: false,
                })) {
                  // Variable
                  op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
                    captureAddedItems: false,
                    insertLocation: "END",
                    itemsToAdd: loop2.errors.map((v) => v),
                    listName: variable.items[0],
                  });
                }
              },
            },
          ], () => {
            // Code by UnifyApps
            op("code_by_unifyapps", "code_by_unifyapps_groovy", {
              code: "return true",
              compile_static: false,
            });
          });
        },
      },
    ], () => {
      // Code by UnifyApps
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        code: "return true",
        compile_static: false,
      });
    });
    // customMetaMatched
    if (and(
      eq(custommetamatched.customMetadataMatched, "true"),
    )) {
      // chunks
      op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
        insertLocation: "END",
        itemsToAdd: customMetadata.relevantContent.map((v) => ({
          document: v.document,
          score: v.score,
        })),
        listName: relevantChunks.items[0],
      });
    } else {
      // Loop
      for (const loop3 of each(raw({
        repeatMode: "SINGLE",
        listSource: "{{ 6dnmo.outputs.result }}",
        captureIterations: false,
      }))) {
        // chunks
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          insertLocation: "END",
          itemsToAdd: {
            items: {
              document: "{{ 15max.outputs.item.relevantContent[0].document }}",
              score: "{{ 15max.outputs.item.relevantContent[0].score }}",
            },
            source: "{{ 15max.outputs.item.relevantContent }}",
            "ua:type": "mappedArray",
          },
          listName: relevantChunks.items[0],
        });
      }
      // Loop
      for (const loop4 of each(callable.result, {
        repeatMode: "SINGLE",
        captureIterations: false,
      })) {
        // chunks
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          insertLocation: "END",
          itemsToAdd: loop4.relevantContent.map((v) => ({
            document: v.document,
            score: v.score,
          })),
          listName: relevantChunks.items[0],
        });
      }
      // Code
      const code = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          additionalProperties: false,
          properties: {
            relevantContent: {
              items: {
                additionalProperties: false,
                properties: {
                  document: {
                    additionalProperties: false,
                    properties: {},
                    title: "Document",
                    type: "object",
                  },
                  score: {
                    title: "Score",
                    type: "number",
                  },
                },
                required: [
                  "score",
                  "document",
                ],
                type: "object",
              },
              title: "Relevant Content",
              type: "array",
            },
          },
          required: [
            "relevantContent",
          ],
          type: "object",
        },
        input: {
          additionalProperties: false,
          properties: {
            relevantContent: {
              items: {
                additionalProperties: false,
                properties: {
                  document: {
                    additionalProperties: false,
                    properties: {},
                    title: "Document",
                    type: "object",
                  },
                  score: {
                    title: "Score",
                    type: "number",
                  },
                },
                required: [
                  "score",
                  "document",
                ],
                type: "object",
              },
              title: "Relevant Content",
              type: "array",
            },
          },
          required: [
            "relevantContent",
          ],
          type: "object",
        },
        code: "if(!binding.hasVariable('relevantContent')){\n return ['relevantcontent' : []]\n}\n\ndef relevantContent = relevantContent.groupBy { it.document.properties.text }.collect { key, value ->\n    value[0] // take the first object for each unique text\n}\nreturn ['relevantContent' : relevantContent]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          relevantContent: relevantChunks.items.map((v) => ({
            document: v.document,
            score: v.score,
          })),
        },
      });
      // Variable
      op("variable_by_unifyapps", "variable_by_unifyapps_clear_list", {
        listName: relevantChunks.items[0],
      });
      // Variable
      op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
        insertLocation: "END",
        itemsToAdd: code.result.relevantContent.map((v) => ({
          document: v.document,
          score: v.score,
        })),
        listName: relevantChunks.items[0],
      });
    }
    // aggregationResponse present?
    if (and(
      exists("{{ 6dnmo.outputs.result[0].aggregationResponse[0] }}"),
    )) {
      // aggregationRespnse
      const aggregationrespnse = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
        createList: {
          "ua:type": "mappedArray",
        },
        "ua:title": "aggregationRespnse",
        "ua:list_type": "OBJECT",
      });
      // Loop
      for (const loop5 of each(raw({
        repeatMode: "SINGLE",
        listSource: "{{ 6dnmo.outputs.result }}",
        captureIterations: false,
      }))) {
        // Variable by UnifyApps
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: loop5.aggregationResponse.map((v) => ({
            response: v,
          })),
          listName: aggregationrespnse.items[0],
        });
      }
      // Callable
      return {
        aggregationRespnse: aggregationrespnse.items.map((v) => v.response),
        errorList: variable.items.map((v) => v),
      };
    }
    // empty ?
    if (and(
      exists(relevantChunks.items[0].score),
    )) {
    } else {
      // relevant content
      const relevantContent = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          additionalProperties: false,
          properties: {
            relevantcontent: {
              items: {
                additionalProperties: false,
                properties: {
                  chunkId: {
                    title: "chunkId",
                    type: "string",
                  },
                  properties: {
                    additionalProperties: false,
                    properties: {
                      chunkMetadata: {
                        additionalProperties: false,
                        properties: {},
                        required: [],
                        title: "chunkMetadata",
                        type: "object",
                      },
                      knowledgeId: {
                        title: "knowledgeId",
                        type: "string",
                      },
                      knowledgeSetId: {
                        title: "Knowledge Set Id",
                        type: "string",
                      },
                      sharedWithIds: {
                        items: {
                          type: "string",
                        },
                        title: "sharedWithIds",
                        type: "array",
                      },
                      text: {
                        title: "text",
                        type: "string",
                      },
                      uniqueEntityId: {
                        title: "uniqueEntityId",
                        type: "string",
                      },
                    },
                    required: [],
                    title: "properties",
                    type: "object",
                  },
                },
                type: "object",
              },
              title: "Relevantcontent",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        input: {
          additionalProperties: false,
          properties: {
            relevantContent: {
              items: {
                additionalProperties: false,
                properties: {
                  document: {
                    additionalProperties: false,
                    properties: {},
                    title: "Document",
                    type: "object",
                  },
                  score: {
                    title: "Score",
                    type: "number",
                  },
                },
                required: [],
                type: "object",
              },
              title: "Relevant Content",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        code: "if (!binding.hasVariable('relevantContent') || !relevantContent) {\n    return ['relevantcontent': []]\n}\n\ndef updatedContent = relevantContent.collect { item ->\n    def doc = item?.document\n    if (doc?.properties?.chunkMetadata) {\n        doc.properties.chunkMetadata.uniqueEntityId = doc?.properties?.uniqueEntityId\n    }\n    return doc\n}\n\nreturn ['relevantcontent': updatedContent]",
        compile_static: false,
        isAsync: false,
        captureStdOutput: false,
        parameters: {
          relevantContent: relevantChunks.items.map((v) => ({
            document: v.document,
            score: v.score,
          })),
        },
      });
      // Callable
      return {
        errorList: variable.items.map((v) => v),
        relevantContent: relevantContent.result.relevantcontent.map((v) => ({
          chunkId: v.chunkId,
          chunkMetadata: v.properties.chunkMetadata,
          content: v.properties.text,
          knowledgeId: v.properties.knowledgeId,
          knowledgeSetId: v.properties.knowledgeSetId,
        })),
      };
    }
    // preprocess for citation
    const preprocessForCitation = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        additionalProperties: false,
        properties: {
          chunks: {
            items: {
              additionalProperties: false,
              properties: {
                chunkId: {
                  title: "Chunk Id",
                  type: "string",
                },
                chunkMetadata: {
                  additionalProperties: false,
                  properties: {},
                  title: "Chunk Metadata",
                  type: "object",
                },
                knowledgeId: {
                  title: "Knowledge Id",
                  type: "string",
                },
                knowledgeSetId: {
                  title: "Knowledge Set Id",
                  type: "string",
                },
                score: {
                  title: "Score",
                  type: "number",
                },
                text: {
                  title: "Text",
                  type: "string",
                },
              },
              required: [
                "chunkId",
              ],
              type: "object",
            },
            required: [],
            title: "Chunks",
            type: "array",
          },
        },
        required: [],
        type: "object",
      },
      input: {
        additionalProperties: false,
        properties: {
          enableGranularReranking: {
            title: "Enable Granular Reranking",
            type: "boolean",
          },
          relevantContent: {
            items: {
              additionalProperties: false,
              properties: {},
              type: "object",
            },
            title: "Relevant Content",
            type: "array",
          },
        },
        required: [],
        type: "object",
      },
      code: "static Map<String, Object> safeMap(Object obj) {\n    return (obj instanceof Map) ? (Map<String, Object>) obj : Collections.emptyMap()\n}\nstatic List<String> splitIntoWindows(String body, int maxChars) {\n    List<String> out = []\n    if (body == null || body.isEmpty()) return out\n    int idx = 0\n    while (idx < body.length()) {\n        int end = Math.min(idx + maxChars, body.length())\n        out.add(body.substring(idx, end))\n        idx = end\n    }\n    return out\n}\nint TOKEN_SIZE = 500\nint maxChars = TOKEN_SIZE * 3\nboolean enableGranularReranking = binding.hasVariable(\"enableGranularReranking\") ?\n        (binding.getVariable(\"enableGranularReranking\") as Boolean) : false\nList<Map<String, Object>> uniqueChunks = []\nSet<Object> seenChunkKeys = new HashSet<>()\nObject rc = binding.hasVariable(\"relevantContent\") ? binding.getVariable(\"relevantContent\") : null\nList<Object> relevantContent = (rc instanceof List) ? (List<Object>) rc : []\nfor (Object rawText : relevantContent) {\n    Map<String, Object> text = safeMap(rawText)\n    Map<String, Object> chunkMap = [:]\n    Map<String, Object> document = safeMap(text[\"document\"])\n    Map<String, Object> properties = safeMap(document[\"properties\"])\n    if (properties[\"text\"] != null) chunkMap[\"text\"] = properties[\"text\"]\n    if (document[\"chunkId\"] != null) chunkMap[\"chunkId\"] = document[\"chunkId\"]\n    if (properties[\"knowledgeId\"] != null) chunkMap[\"knowledgeId\"] = properties[\"knowledgeId\"]\n    if (properties[\"knowledgeSetId\"] != null) chunkMap[\"knowledgeSetId\"] = properties[\"knowledgeSetId\"]\n    if (text[\"score\"] != null) chunkMap[\"score\"] = text[\"score\"]\n    Map<String, Object> chunkMetadata = new LinkedHashMap<>(safeMap(properties[\"chunkMetadata\"]))\n    if (document[\"id\"] != null) chunkMetadata[\"id\"] = document[\"id\"]\n    Object uid = chunkMetadata[\"uniqueEntityId\"] ?: properties[\"uniqueEntityId\"]\n    if (uid != null) chunkMetadata[\"uniqueEntityId\"] = uid\n    if (chunkMetadata[\"contentForGeneration\"] != null) chunkMap[\"text\"] = chunkMetadata[\"contentForGeneration\"]\n    if (properties[\"knowledgeType\"] != null) chunkMetadata[\"knowledgeType\"] = properties[\"knowledgeType\"]\n    if (!chunkMetadata.isEmpty()) chunkMap[\"chunkMetadata\"] = chunkMetadata\n    Object dedupKey = chunkMetadata[\"chunkUUID\"] ?: document[\"chunkId\"]\n    if (dedupKey != null) {\n        if (seenChunkKeys.add(dedupKey)) uniqueChunks.add(chunkMap)\n    } else {\n        uniqueChunks.add(chunkMap)\n    }\n}\nif (!enableGranularReranking) {\n    return [\"chunks\": uniqueChunks]\n}\nMap<String, List<Map<String, Object>>> grouped = new LinkedHashMap<>()\nList<Map<String, Object>> ungrouped = []\nfor (Map<String, Object> c : uniqueChunks) {\n    Object cid = c[\"chunkId\"]\n    if (cid == null) { ungrouped.add(c); continue }\n    grouped.computeIfAbsent(cid.toString(), { k -> [] }).add(c)\n}\nList<Map<String, Object>> windows = []\ngrouped.each { String cid, List<Map<String, Object>> members ->\n    Map<String, Object> base = members[0]\n    List<String> pieces = []\n    for (Map<String, Object> m : members) {\n        if (m[\"text\"] != null) pieces.add(m[\"text\"] as String)\n    }\n    String merged = pieces.join(\"\\n\")\n    if (merged.isEmpty()) return\n    List<String> parts = splitIntoWindows(merged, maxChars)\n    parts.eachWithIndex { String part, int i ->\n        Map<String, Object> meta = new LinkedHashMap<>(safeMap(base[\"chunkMetadata\"]))\n        meta[\"parentChunkId\"] = cid\n        meta[\"windowIndex\"] = i\n        meta[\"windowCount\"] = parts.size()\n        Map<String, Object> w = [:]\n        w[\"text\"] = part\n        w[\"chunkId\"] = \"${cid}::w${i}\".toString()\n        w[\"chunkMetadata\"] = meta\n        if (base[\"knowledgeId\"] != null) w[\"knowledgeId\"] = base[\"knowledgeId\"]\n        if (base[\"knowledgeSetId\"] != null) w[\"knowledgeSetId\"] = base[\"knowledgeSetId\"]\n        windows.add(w)\n    }\n}\nwindows.addAll(ungrouped)\nreturn [\"chunks\": windows]",
      compile_static: true,
      isAsync: false,
      captureStdOutput: false,
      parameters: {
        enableGranularReranking: t.enableGranularReranking,
        relevantContent: relevantChunks.items.map((v) => v),
      },
    });
    // Chunks
    const chunks = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "chunks",
      "ua:list_type": "OBJECT",
    });
    // Reranker Start Time
    const rerankerStartTime = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      rerankerStartTime: "=INT((NOW() - DATE(1970,1,1)) * 86400000)",
    });
    try {
      // reranker
      reranker = op("callables", "callables_call_automation", {
        automationId: "66ae2f6e381d8834cd6742de",
        runtimeConnections: {},
        synchronous: true,
        parameters: {
          aiAgentId: t.aiAgentId,
          caseId: t.caseId,
          chunks: preprocessForCitation.result.chunks.map((v) => ({
            chunkId: v.chunkId,
            chunkMetadata: v.chunkMetadata,
            knowledgeId: v.knowledgeId,
            knowledgeSetId: v.knowledgeSetId,
            score: v.score,
            text: v.text,
          })),
          userQuery: t.userQuery,
        },
        version: "-1",
      }, { cacheConfig: {
        enabled: false,
      }, retryConfig: {
        enabled: false,
      }, circuitBreakerConfig: {
        enabled: false,
      }, telemetryConfig: {
        enableTelemetry: false,
      }, rateLimitConfig: {
        enabled: false,
      }, disableLogging: false, businessHoursConfig: {
        enabled: false,
      }, logConfig: {
        enabled: false,
      }, hookConfig: {
        enabled: false,
      } });
      // content
      const content = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          additionalProperties: false,
          properties: {
            chunksReversed: {
              items: {
                additionalProperties: false,
                properties: {
                  chunkId: {
                    title: "Chunk Id",
                    type: "string",
                  },
                  chunkMetadata: {
                    additionalProperties: false,
                    properties: {},
                    title: "Chunk Metadata",
                    type: "object",
                  },
                  content: {
                    title: "Content",
                    type: "string",
                  },
                  knowledgeId: {
                    title: "Knowledge Id",
                    type: "string",
                  },
                  knowledgeSetId: {
                    title: "Knowledge Set Id",
                    type: "string",
                  },
                  knowledgeType: {
                    title: "Knowledge Type",
                    type: "string",
                  },
                  score: {
                    title: "Score",
                    type: "number",
                  },
                  uniqueEntityId: {
                    title: "Unique Entity Id",
                    type: "string",
                  },
                },
                required: [
                  "chunkId",
                ],
                type: "object",
              },
              required: [],
              title: "Chunks Reversed",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        input: {
          additionalProperties: false,
          properties: {
            chunks: {
              items: {
                additionalProperties: false,
                properties: {},
                type: "object",
              },
              title: "Chunks",
              type: "array",
            },
            enableGranularReranking: {
              title: "Enable Granular Reranking",
              type: "boolean",
            },
            explicitLimit: {
              title: "Explicit Limit",
              type: "integer",
            },
          },
          required: [],
          type: "object",
        },
        code: "if(!binding.hasVariable('chunks')) {\n  return ['chunksReversed': []]\n}\n\nint effectiveLimit = 40\nif (binding.hasVariable('explicitLimit') && explicitLimit != null) {\n    try {\n        int parsed = explicitLimit as Integer\n        if (parsed > 0) {\n            effectiveLimit = parsed\n        }\n    } catch (Exception e) {\n    }\n}\n\nboolean enableGranularReranking = binding.hasVariable('enableGranularReranking') ?\n        (binding.getVariable('enableGranularReranking') as Boolean) : false\n\ndef copyChunk = { c ->\n  def nc = [:]\n  nc.putAll(c)\n  if(c.chunkMetadata instanceof Map) {\n    nc[\"chunkMetadata\"] = new LinkedHashMap(c.chunkMetadata)\n  }\n  return nc\n}\n\ndef chunksReversed = new ArrayList(chunks).take(effectiveLimit)\n\nif(enableGranularReranking) {\n  def grouped = new LinkedHashMap()\n  def ungrouped = []\n\n  chunksReversed.eachWithIndex { c, rank ->\n    def meta = c.chunkMetadata\n    def uid = meta?.parentChunkId ?: meta?.uniqueEnittyId ?: meta?.uniqueEntityId\n    if(uid == null) { ungrouped.add(copyChunk(c)); return }\n\n    if(!grouped.containsKey(uid.toString())) {\n      grouped[uid.toString()] = [best: rank, members: []]\n    }\n    grouped[uid.toString()].members.add([chunk: c, rank: rank])\n  }\n\n  def merged = []\n\n  grouped.each { uid, entry ->\n    def members = new ArrayList(entry.members)\n    members = members.sort(false) { it.chunk.chunkMetadata?.windowIndex ?: 0 }\n\n    def base = members[0].chunk\n    def texts = members.collect { it.chunk.content ?: it.chunk.text }.findAll { it != null }\n\n    def out = copyChunk(base)\n    out[\"content\"] = texts.join(\"\\n\")\n    out.chunkMetadata?.remove(\"windowIndex\")\n    out.chunkMetadata?.remove(\"windowCount\")\n    out.chunkMetadata?.remove(\"parentChunkId\")\n    out[\"chunkId\"] = uid.toString()\n    out[\"_bestRank\"] = entry.best\n\n    merged.add(out)\n  }\n\n  merged = merged.sort(false) { it._bestRank }\n  merged.each { it.remove(\"_bestRank\") }\n  merged.addAll(ungrouped)\n\n  chunksReversed = merged\n} else {\n  chunksReversed = chunksReversed.collect { copyChunk(it) }\n}\n\nfor(chunk in chunksReversed) {\n  if(chunk.chunkMetadata) {\n    chunk.chunkMetadata[\"chunkContents\"] = [chunk.content]\n    chunk[\"uniqueEntityId\"] = chunk.chunkMetadata?.uniqueEnittyId ?: chunk.chunkMetadata?.uniqueEntityId\n    chunk[\"knowledgeType\"] = chunk.chunkMetadata['knowledgeType']\n  }\n}\n\nreturn [\"chunksReversed\": chunksReversed]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          chunks: reranker.chunks.map((v) => v),
          enableGranularReranking: t.enableGranularReranking,
          explicitLimit: 20,
        },
      });
      // Variable by UnifyApps
      op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
        captureAddedItems: false,
        insertLocation: "END",
        itemsToAdd: content.result.chunksReversed.map((v) => ({
          chunkId: v.chunkId,
          chunkMetadata: v.chunkMetadata,
          content: v.content,
          knowledgeId: v.knowledgeId,
          knowledgeSetId: v.knowledgeSetId,
          knowledgeType: v.knowledgeType,
          score: v.score,
          uniqueEntityId: v.uniqueEntityId,
        })),
        listName: chunks.items[0],
      }, { cacheConfig: {
        enabled: false,
      }, retryConfig: {
        enabled: false,
      }, circuitBreakerConfig: {
        enabled: false,
      }, telemetryConfig: {
        enableTelemetry: false,
      }, rateLimitConfig: {
        enabled: false,
      }, disableLogging: false, businessHoursConfig: {
        enabled: false,
      }, logConfig: {
        enabled: false,
      }, hookConfig: {
        enabled: false,
      }, bulkheadConfig: {
        enabled: false,
      } });
      // Capture Trace
      op("callables", "callables_call_automation", {
        automationId: "68c51597269ad81cc750a3ca",
        distributeLoad: false,
        runtimeConnections: {},
        synchronous: false,
        triggerWorkflowWithRuntimeType: "IN_MEMORY",
        parameters: {
          aiAgentId: t.aiAgentId,
          caseId: t.caseId,
          cost: `=SUM(${reranker.usage.inputTokenCost},${reranker.usage.outputTokenCost})`,
          currentType: "Reranker",
          executionInstanceId: reranker.executionInstanceId,
          fromAutomationId: "66ae2f6e381d8834cd6742de",
          input: preprocessForCitation.result,
          inputToken: reranker.usage.inputTokens,
          inputTokenCost: reranker.usage.inputTokenCost,
          llmTimeTaken: `=INT((NOW() - DATE(1970,1,1)) * 86400000)-${rerankerStartTime.rerankerStartTime}`,
          messageId: fetchCurrentmessageid.messageId,
          modelId: reranker.usedRankingModel,
          outputObject: reranker,
          outputToken: reranker.usage.outputTokens,
          outputTokenCost: reranker.usage.outputTokenCost,
          parent: "Retrieval",
          parentExecutionId: RUN.executionId,
          rootExecutionId: RUN.rootExecutionId,
          startTime: rerankerStartTime.rerankerStartTime,
          success: true,
          taskId: t.currentTaskId,
          userId: `=IF(ISNUMBER(${RUN.userId}), ${RUN.userId}, 0)`,
        },
        version: "-1",
      }, { onError: "CONTINUE", cacheConfig: {
        enabled: false,
      }, retryConfig: {
        enabled: false,
      }, circuitBreakerConfig: {
        enabled: false,
      }, telemetryConfig: {
        enableTelemetry: false,
      }, rateLimitConfig: {
        enabled: false,
      }, disableLogging: false, businessHoursConfig: {
        enabled: false,
      }, logConfig: {
        enabled: false,
      }, hookConfig: {
        enabled: false,
      }, bulkheadConfig: {
        enabled: false,
      } });
    } catch {
      // Code by UnifyApps
      const codeByUnifyapps2 = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          additionalProperties: false,
          properties: {
            chunksReversed: {
              items: {
                additionalProperties: false,
                properties: {
                  chunkId: {
                    title: "Chunk Id",
                    type: "string",
                  },
                  chunkMetadata: {
                    additionalProperties: false,
                    properties: {},
                    title: "Chunk Metadata",
                    type: "object",
                  },
                  content: {
                    title: "Content",
                    type: "string",
                  },
                  knowledgeId: {
                    title: "Knowledge Id",
                    type: "string",
                  },
                  knowledgeSetId: {
                    title: "Knowledge Set Id",
                    type: "string",
                  },
                  knowledgeType: {
                    title: "Knowledge Type",
                    type: "string",
                  },
                  uniqueEntityId: {
                    title: "Unique Entity Id",
                    type: "string",
                  },
                },
                required: [],
                type: "object",
              },
              title: "Chunks Reversed",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        input: {
          additionalProperties: false,
          properties: {
            chunks: {
              items: {
                additionalProperties: false,
                properties: {},
                type: "object",
              },
              title: "Chunks",
              type: "array",
            },
          },
          required: [],
          type: "object",
        },
        code: "def chunksReversed = chunks;\nfor(chunk in chunksReversed) {\n  if(chunk.containsKey('chunkMetadata')){\n     chunk.chunkMetadata['chunkContents'] = [chunk.text]\n     chunk[\"knowledgeType\"] = chunk.chunkMetadata.knowledgeType\n     chunk[\"uniqueEntityId\"] = chunk.chunkMetadata?.uniqueEntityId\n  }\n  chunk.put(\"content\", chunk.text)\n}\nreturn ['chunksReversed': chunksReversed?.take(30)]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          chunks: preprocessForCitation.result.chunks.map((v) => v),
        },
      });
      // Capture Trace
      op("callables", "callables_call_automation", {
        automationId: "68c51597269ad81cc750a3ca",
        runtimeConnections: {},
        synchronous: false,
        triggerWorkflowWithRuntimeType: "IN_MEMORY",
        parameters: {
          aiAgentId: t.aiAgentId,
          caseId: t.caseId,
          currentType: "Reranker",
          executionInstanceId: RUN.executionId,
          fromAutomationId: "66ae2f6e381d8834cd6742de",
          input: reranker,
          llmTimeTaken: `=INT((NOW() - DATE(1970,1,1)) * 86400000)-${rerankerStartTime.rerankerStartTime}`,
          messageId: fetchCurrentmessageid.messageId,
          modelId: reranker.usedRankingModel,
          parent: "Retrieval",
          parentExecutionId: RUN.parentExecutionId,
          rootExecutionId: RUN.rootExecutionId,
          startTime: rerankerStartTime.rerankerStartTime,
          success: false,
          taskId: t.currentTaskId,
          userId: `=IF(ISNUMBER(${RUN.userId}), ${RUN.userId}, 0)`,
        },
        version: "-1",
      }, { onError: "CONTINUE", cacheConfig: {
        enabled: false,
      }, retryConfig: {
        enabled: false,
      }, circuitBreakerConfig: {
        enabled: false,
      }, telemetryConfig: {
        enableTelemetry: false,
      }, rateLimitConfig: {
        enabled: false,
      }, disableLogging: false, businessHoursConfig: {
        enabled: false,
      }, logConfig: {
        enabled: false,
      }, hookConfig: {
        enabled: false,
      }, bulkheadConfig: {
        enabled: false,
      } });
      // Variable by UnifyApps
      op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
        captureAddedItems: false,
        insertLocation: "END",
        itemsToAdd: codeByUnifyapps2.result.chunksReversed.map((v) => ({
          chunkId: v.chunkId,
          chunkMetadata: v.chunkMetadata,
          content: v.content,
          knowledgeId: v.knowledgeId,
          knowledgeSetId: v.knowledgeSetId,
          knowledgeType: v.knowledgeType,
          uniqueEntityId: v.uniqueEntityId,
        })),
        listName: chunks.items[0],
      });
    }
    // Callable
    return {
      errorList: variable.items.map((v) => v),
      relevantContent: chunks.items.map((v) => ({
        chunkId: v.chunkId,
        chunkMetadata: v.chunkMetadata,
        content: v.content,
        knowledgeId: v.knowledgeId,
        knowledgeSetId: v.knowledgeSetId,
        knowledgeType: v.knowledgeType,
        score: v.score,
        uniqueEntityId: v.uniqueEntityId,
      })),
    };
  },
);
