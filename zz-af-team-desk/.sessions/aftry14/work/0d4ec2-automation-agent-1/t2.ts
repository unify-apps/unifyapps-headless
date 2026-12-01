import { automation, callable, op, TRIGGER } from "@ua/automations";

export default automation(
  {
    name: "zz af chat ticket intake",
    description: "Callable intake for chat tickets: takes a title, creates exactly one zz_af_chat_ticket record with status new, and returns the created record id.",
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
          recordId: {
            type: "string",
            title: "Record Id",
          },
        },
        required: [
          "recordId",
        ],
      },
      setup: {
        type: "object",
        properties: {
          title: {
            type: "string",
            title: "Title",
          },
          priority: {
            type: "string",
            title: "Priority",
          },
          assignee: {
            type: "string",
            title: "Assignee",
          },
        },
        required: [
          "title",
        ],
      },
    }),
  },
  (t) => {
    // Storage by UnifyApps
    const storageByUnifyapps = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
      useRawPayload: false,
      writeThroughSessionVariables: false,
      object_type: "obj_wdeis",
      skipIfBlank: false,
      inlineRefresh: false,
      record: {
        title: t.title,
        status: "new",
        priority: `=IF(ISBLANK(${t.priority}), "medium", ${t.priority})`,
        assignee: `=IF(ISBLANK(${t.assignee}), "unassigned", IF(LEN(${t.assignee}) = 0, "unassigned", ${t.assignee}))`,
      },
      skipSchemaValidation: false,
      useUuid: false,
      batching: false,
    }, { disableLogging: false });
    // Callable
    return {
      recordId: storageByUnifyapps.id,
    };
  },
);
