import { automation, appEvent, op, RUN, TRIGGER, USER } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Spike Chunk Filter",
    description: "Spike for the agent-chat design. Implements the Chunk Post Retrieval Filtering interface (69b010bf): records only who is asking (email, user id, chunk count, knowledge ids, any View-as value, context key names) and passes every chunk through unchanged.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: true,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: appEvent("callables", "callables_from_interface", {
      callableInterfaceId: "69b010bfbfbae7087f011979",
    }),
  },
  (t) => {
    // Read any View-as value the session exposes
    const readAnyViewAs = op("variable_by_unifyapps", "variable_by_unifyapps_get_session_variables", {
      variableSchema: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          viewAs: {
            title: "View As",
            type: "string",
          },
          viewAsEmail: {
            title: "View As Email",
            type: "string",
          },
          aiAgentId: {
            title: "Ai Agent Id",
            type: "string",
          },
          caseId: {
            title: "Case Id",
            type: "string",
          },
          messageId: {
            title: "Message Id",
            type: "string",
          },
        },
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Record who is asking
    op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          askerEmail: {
            title: "Asker Email",
            type: "string",
          },
          askerUserId: {
            title: "Asker User Id",
            type: "string",
          },
          chunkCount: {
            title: "Chunk Count",
            type: "integer",
          },
          sourceKnowledgeIds: {
            title: "Source Knowledge Ids",
            type: "array",
            items: {
              type: "string",
            },
          },
          viewAs: {
            title: "View As",
            type: "string",
          },
          contextKeys: {
            title: "Context Keys",
            type: "array",
            items: {
              type: "string",
            },
          },
        },
      },
      input: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          userEmail: {
            title: "User Email",
            type: "string",
          },
          userId: {
            title: "User Id",
            type: "string",
          },
          runUserId: {
            title: "Run User Id",
            type: "string",
          },
          knowledgeRefs: {
            title: "Knowledge Refs",
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                knowledgeId: {
                  title: "Knowledge Id",
                  type: "string",
                },
                propertiesKnowledgeId: {
                  title: "Properties Knowledge Id",
                  type: "string",
                },
              },
            },
          },
          sessionVars: {
            title: "Session Vars",
            type: "object",
            additionalProperties: false,
            properties: {
              viewAs: {
                title: "View As",
                type: "string",
              },
              viewAsEmail: {
                title: "View As Email",
                type: "string",
              },
              aiAgentId: {
                title: "Ai Agent Id",
                type: "string",
              },
              caseId: {
                title: "Case Id",
                type: "string",
              },
              messageId: {
                title: "Message Id",
                type: "string",
              },
            },
          },
          runContext: {
            title: "Run Context",
            type: "object",
            additionalProperties: false,
            properties: {
              sessionId: {
                title: "Session Id",
                type: "string",
              },
              origin: {
                title: "Origin",
                type: "string",
              },
              applicationId: {
                title: "Application Id",
                type: "string",
              },
              parentWorkflowId: {
                title: "Parent Workflow Id",
                type: "string",
              },
              rootExecutionId: {
                title: "Root Execution Id",
                type: "string",
              },
              workflowRunTimeType: {
                title: "Workflow Run Time Type",
                type: "string",
              },
            },
          },
        },
      },
      code: "def s = { v -> v == null ? \"\" : String.valueOf(v).trim() }\ndef email = \"\"\ntry {\n    email = s(binding.hasVariable('userEmail') ? userEmail : null).toLowerCase()\n} catch (ignored) {\n    email = \"\"\n}\ndef uid = s(binding.hasVariable('userId') ? userId : null)\nif (!uid) {\n    uid = s(binding.hasVariable('runUserId') ? runUserId : null)\n}\ndef refs = (binding.hasVariable('knowledgeRefs') && knowledgeRefs instanceof List) ? knowledgeRefs : []\ndef ids = new LinkedHashSet()\nrefs.each { r ->\n    if (r instanceof Map) {\n        [r.knowledgeId, r.propertiesKnowledgeId].each { k ->\n            def x = s(k)\n            if (x) { ids.add(x) }\n        }\n    }\n}\ndef sv = (binding.hasVariable('sessionVars') && sessionVars instanceof Map) ? sessionVars : [:]\ndef viewAs = null\n['viewAsEmail', 'viewAs'].each { k ->\n    if (viewAs == null && s(sv[k])) { viewAs = s(sv[k]) }\n}\ndef ctx = (binding.hasVariable('runContext') && runContext instanceof Map) ? runContext : [:]\ndef keys = []\nsv.each { k, v -> if (s(v)) { keys.add('session.' + k) } }\nctx.each { k, v -> if (s(v)) { keys.add('run.' + k) } }\nreturn [\n    askerEmail: email,\n    askerUserId: uid,\n    chunkCount: refs.size(),\n    sourceKnowledgeIds: ids as List,\n    viewAs: viewAs,\n    contextKeys: keys\n]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        userEmail: USER.contactDetails.email,
        userId: USER.id,
        runUserId: RUN.userId,
        knowledgeRefs: t.relevantContent.map((v) => ({
          knowledgeId: v.document.knowledgeId,
          propertiesKnowledgeId: v.document.properties.knowledgeId,
        })),
        sessionVars: {
          viewAs: readAnyViewAs.viewAs,
          viewAsEmail: readAnyViewAs.viewAsEmail,
          aiAgentId: readAnyViewAs.aiAgentId,
          caseId: readAnyViewAs.caseId,
          messageId: readAnyViewAs.messageId,
        },
        runContext: {
          sessionId: RUN.sessionId,
          origin: RUN.origin,
          applicationId: RUN.applicationId,
          parentWorkflowId: RUN.parentWorkflowId,
          rootExecutionId: RUN.rootExecutionId,
          workflowRunTimeType: RUN.workflowRunTimeType,
        },
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // Pass every chunk through unchanged, under both output spellings
    return {
      filteredContent: t.relevantContent.map((v) => ({
        document: v.document,
        score: v.score,
      })),
      filterdRelevantContent: t.relevantContent.map((v) => ({
        document: v.document,
        score: v.score,
      })),
    };
  },
);
