import { automation, callable, op, TRIGGER, each } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Resolve Conditions",
    description: "Turns a list of access conditions into Access Group ids, one per condition in the same order, by calling the deployed Assurant RBAC | Resolve Document Group once per condition (documentId = contextId#index). A condition that is exactly {\"__allEmployees__\": true} means every employee and resolves to the shared public group (public true); any other use of that key fails RBAC_INVALID_INPUT. Any failure fails the whole call with its RBAC_ code, so callers never write partial access. Fails with RBAC_INVALID_INPUT, RBAC_EMPTY_AUDIENCE, the Resolve Document Group code, or RBAC_GROUP_WRITE_FAILED.",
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
          accessGroupIds: {
            type: "array",
            title: "Access Group IDs",
            items: {
              type: "string",
            },
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          conditions: {
            type: "array",
            title: "Conditions",
            items: {
              type: "object",
            },
          },
          contextId: {
            type: "string",
            title: "Context ID",
          },
        },
        required: [
          "conditions",
          "contextId",
        ],
      },
    }),
  },
  (t) => {
    let resolveThisConditionThrough;

    // Check the inputs: contextId present, at least one condition, each an object; plan each one (the all-employees marker resolves to the public group)
    const checkTheInputsContextid = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          count: {
            type: "integer",
          },
          plan: {
            type: "array",
            items: {
              type: "object",
              properties: {
                attributes: {
                  type: "object",
                },
                public: {
                  type: "boolean",
                },
              },
            },
          },
        },
        required: [
          "count",
          "plan",
        ],
      },
      input: {
        type: "object",
        properties: {
          conditions: {
            type: "array",
          },
          contextId: {
            type: "string",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef ctx = pick('contextId')\ndef contextId = ctx == null ? '' : ctx.toString().trim()\nif (!contextId) throw new IllegalArgumentException('RBAC_INVALID_INPUT: contextId is required')\ndef c = pick('conditions')\nif (c instanceof String) {\n  def s = c.trim()\n  c = s.startsWith('[') ? new groovy.json.JsonSlurper().parseText(s) : null\n}\nif (c == null || !(c instanceof Collection) || c.isEmpty()) throw new IllegalArgumentException('RBAC_EMPTY_AUDIENCE: at least one condition is required')\ndef MARK = '__allEmployees__'\ndef plan = []\ndef i = 0\nfor (x in c) {\n  if (!(x instanceof Map)) throw new IllegalArgumentException('RBAC_INVALID_INPUT: condition ' + i + ' is not an object')\n  if (x.containsKey(MARK)) {\n    def v = x.get(MARK)\n    if (x.size() != 1 || !(v instanceof Boolean) || v != true) throw new IllegalArgumentException('RBAC_INVALID_INPUT: condition ' + i + ' uses ' + MARK + ' wrongly; it must be the only key and set to true')\n    plan << [attributes: [:], public: true]\n  } else {\n    plan << [attributes: x, public: false]\n  }\n  i++\n}\nresult = [count: c.size(), plan: plan]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        conditions: t.conditions.map((v) => v),
        contextId: t.contextId,
      },
    }, { disableLogging: false });
    // Start the ordered list of access group ids
    const startTheOrderedList = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "groupIds",
      "ua:list_type": "STRING",
    }, { disableLogging: false });
    // For each condition, in order
    const forEachConditionInLoop = each(checkTheInputsContextid.result.plan, {
      captureIterations: true,
    });
    for (const forEachConditionIn of forEachConditionInLoop) {
      try {
        // Resolve this condition through the deployed Assurant RBAC | Resolve Document Group
        resolveThisConditionThrough = op("callables", "callables_call_automation", {
          automationId: "6b09ea65a37eb04e26647d31",
          inheritParentRuntimeConnections: false,
          synchronous: true,
          version: "-1",
          parameters: {
            documentId: `${t.contextId}#${forEachConditionInLoop.index}`,
            attributes: forEachConditionIn.attributes,
            public: forEachConditionIn.public,
          },
          executeOnSameVM: false,
        }, { disableLogging: false });
        // Keep its groupId in position
        op("variable_by_unifyapps", "variable_by_unifyapps_add_item_to_list", {
          itemToAdd: resolveThisConditionThrough.groupId,
          insertLocation: "END",
          captureAddedItem: false,
          listName: startTheOrderedList.items[0],
        }, { disableLogging: false });
      } catch {
        // Fail the whole call with the code Resolve Document Group failed with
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
          code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_GROUP_WRITE_FAILED').toString()\ndef detail = (pick('detail') ?: 'step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nthrow new IllegalStateException((code + ': ' + msg).toString())",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            failure: resolveThisConditionThrough,
            fallbackCode: "RBAC_GROUP_WRITE_FAILED",
            detail: "Assurant RBAC | Resolve Document Group failed",
          },
        }, { disableLogging: false });
      }
    }
    // Never answer without one groupId per condition
    const neverAnswerWithoutOne = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          accessGroupIds: {
            type: "array",
            items: {
              type: "string",
            },
          },
        },
        required: [
          "accessGroupIds",
        ],
      },
      input: {
        type: "object",
        properties: {
          ids: {
            type: "array",
          },
          expected: {
            type: "integer",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef ids = pick('ids')\nif (ids instanceof String) {\n  def s = ids.trim()\n  ids = s.startsWith('[') ? new groovy.json.JsonSlurper().parseText(s) : []\n}\ndef list = ids instanceof Collection ? ids.collect { it == null ? '' : it.toString().trim() } : []\ndef expected = pick('expected')\ndef n = expected == null ? -1 : (expected.toString().trim().isInteger() ? expected.toString().trim().toInteger() : -1)\nif (n < 1 || list.size() != n || list.any { !it }) throw new IllegalStateException('RBAC_GROUP_WRITE_FAILED: expected ' + n + ' access groups, resolved ' + list.findAll { it }.size())\nresult = [accessGroupIds: list]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        ids: startTheOrderedList.items.map((v) => v),
        expected: checkTheInputsContextid.result.count,
      },
    }, { disableLogging: false });
    // Return the access group ids in condition order
    return {
      accessGroupIds: neverAnswerWithoutOne.result.accessGroupIds.map((v) => v),
    };
  },
);
