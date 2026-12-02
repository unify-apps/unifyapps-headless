import { automation, callable, op, TRIGGER } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Retry Document Sync",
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
          ok: {
            type: "boolean",
            title: "Ok",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          documentId: {
            type: "string",
            title: "Document Id",
            description: "OBJ_rbac_document record id",
          },
          nextCount: {
            type: "integer",
            title: "Next Count",
            description: "The retry number to record",
          },
        },
        required: [
          "documentId",
        ],
      },
    }),
  },
  (t) => {
    // Mark the user DELETED
    op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
      recordId: t.documentId,
      writeThroughSessionVariables: false,
      object_type: "OBJ_rbac_document",
      skipIfBlank: false,
      skipPermissionCheck: false,
      updateFields: [
        {
          fieldName: "properties.knowledgeSyncStatus",
          actionType: "SET",
          setValue: "PENDING",
        },
        {
          fieldName: "properties.indexedFileSource",
          actionType: "SET",
          setValue: "RETRY",
        },
        {
          fieldName: "properties.knowledgeRetryCount",
          actionType: "SET",
          setValue: t.nextCount,
        },
      ],
      skipSchemaValidation: false,
      unsetIfNull: false,
    }, { disableLogging: false });
    // Return the allowed chunks with their document titles
    return {
      ok: true,
    };
  },
);
