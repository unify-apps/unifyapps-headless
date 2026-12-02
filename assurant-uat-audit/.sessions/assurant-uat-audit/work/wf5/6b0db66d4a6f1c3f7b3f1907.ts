import { automation, callable, op, TRIGGER } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Post Case Message With Files",
    description: "Posts a message, with up to 5 attached files, on a case thread for the signed-in user by calling Assurant Astra | Post Case Message (6b0d7d5d1df1be43d0e26a5a) with caseId, text, internal and attachments unchanged, and returns its message and status. Identity, role checks and every validation stay in the called automation; its ERIN_NOT_ALLOWED and ERIN_INVALID_INPUT errors pass through. Used by the Assurant RBAC | Documents code app, whose Post Case Message data source cannot take the new attachments input.",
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
          message: {
            type: "object",
            title: "Message",
            properties: {
              id: {
                type: "string",
              },
              authorType: {
                type: "string",
              },
              createdAt: {
                type: "number",
              },
            },
          },
          status: {
            type: "string",
            title: "Status",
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
          text: {
            type: "string",
            title: "Text",
          },
          internal: {
            type: "boolean",
            title: "Internal",
          },
          attachments: {
            type: "array",
            title: "Attachments",
            description: "Optional. Up to 5 uploaded files: name, url, contentType, size in bytes.",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                },
                url: {
                  type: "string",
                },
                contentType: {
                  type: "string",
                },
                size: {
                  type: "number",
                },
              },
            },
          },
        },
        required: [
          "caseId",
        ],
      },
    }),
  },
  (t) => {
    // Post the message through Post Case Message
    const postTheMessageThrough = op("callables", "callables_call_automation", {
      automationId: "6b0d7d5d1df1be43d0e26a5a",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      version: "-1",
      parameters: {
        caseId: t.caseId,
        text: t.text,
        internal: t.internal,
        attachments: t.attachments.map((v) => ({
          name: v.name,
          url: v.url,
          contentType: v.contentType,
          size: v.size,
        })),
      },
      executeOnSameVM: false,
    }, { disableLogging: false });
    // Return the message and the case status
    return {
      message: {
        id: postTheMessageThrough.message.id,
        authorType: postTheMessageThrough.message.authorType,
        createdAt: postTheMessageThrough.message.createdAt,
      },
      status: postTheMessageThrough.status,
    };
  },
);
