import { automation, appEvent, op, ENV, TRIGGER, and, eq, exists, missing, ne, or, scope, stop } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Sync Document Knowledge",
    description: "When a Document record is created or changed, creates the knowledge for its file, granted to the RBAC retriever agent and not to any knowledge set (once per file), disables the old one on file replace, and disables the knowledge when the Document is deleted. Never blocks the Document save.",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: true,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: appEvent("storage_by_unifyapps", "storage_by_unifyapps_on_any_change", {
      triggerInputCondition: and(
        ne(TRIGGER.change_type, "DELETED"),
      ),
      object_type: "OBJ_rbac_document",
    }),
  },
  (t) => {
    // New or replaced file on an ACTIVE document (own write-back exits here: file.source == indexedFileSource)
    if (and(
      eq(t.object.properties.status, "ACTIVE"),
      exists(t.object.properties.file.source),
      or(
        missing(t.object.properties.indexedFileSource),
        ne(t.object.properties.file.source, t.object.properties.indexedFileSource),
      ),
    )) {
      try {
        // Scope
        scope(op("scope", "scope_trigger_scope", {}, { disableLogging: false }), () => {
          // Read the knowledge set for its embedding model
          const readTheKnowledgeSet = op("storage_by_unifyapps", "storage_by_unifyapps_get_record_by_id", {
            object_type: "knowledge_set",
            includeRoleMappings: false,
            includeCurrentUserPermissions: false,
            translationsOption: "DEFAULT",
            id: ENV.RBAC_KNOWLEDGE_SET_ID,
            readThroughSessionVariables: false,
          }, { disableLogging: false });
          // Build the file name: title plus the extension of the uploaded file
          const buildTheFileName = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
            output: {
              additionalProperties: false,
              properties: {
                name: {
                  title: "Name",
                  type: "string",
                },
              },
              required: [
                "name",
              ],
              type: "object",
            },
            input: {
              additionalProperties: false,
              properties: {
                title: {
                  title: "Title",
                  type: "string",
                },
                fileName: {
                  title: "File Name",
                  type: "string",
                },
              },
              required: [],
              type: "object",
            },
            code: "def t = binding.hasVariable('title') && title != null ? title.toString() : ''\ndef f = binding.hasVariable('fileName') && fileName != null ? fileName.toString() : ''\ndef i = f.lastIndexOf('.')\ndef ext = (i >= 0 && i < f.length() - 1) ? f.substring(i) : ''\nreturn ['name': t + ext]",
            compile_static: false,
            captureStdOutput: false,
            parameters: {
              title: t.object.properties.title,
              fileName: t.object.properties.file.name,
            },
          }, { disableLogging: false });
          // Create the knowledge, granted to the retriever agent only (the Enablement Handler indexes it)
          const createTheKnowledgeGranted = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
            useRawPayload: false,
            writeThroughSessionVariables: false,
            object_type: "knowledge",
            skipIfBlank: false,
            inlineRefresh: false,
            record: {
              accessibleTo: [
                `ai_agent/${ENV.RBAC_RETRIEVER_AGENT_ID}`,
              ],
              additionalDetails: {
                embeddingModel: readTheKnowledgeSet.properties.indexingSettings.embeddingModel,
                excludeFromSharingDetail: false,
                loadTestingEnabled: false,
                metadataFilterEnabled: false,
              },
              enableHighlight: false,
              enabled: true,
              enterpriseSearchKnowledge: false,
              fileDetails: {
                fileType: t.object.properties.file.mimeType,
                name: buildTheFileName.result.name,
                size: t.object.properties.file.size,
                source: t.object.properties.file.source,
                sourceType: "CLOUD_STORAGE",
              },
              forwardGrabberScheduled: false,
              indexingVersion: 1,
              knowledgeScheduleEnabled: false,
              maskFile: false,
              name: t.object.properties.title,
              newIndexingFlowEnabled: false,
              realtimeIndexingEnabled: false,
              retentionConfig: {
                enabled: false,
              },
              settings: {
                contextualRetrievalSettings: {
                  enable: false,
                },
                enrichment: {
                  enabled: false,
                },
                enrichmentStrategiesEnabled: false,
                indexingStrategySettings: {
                  deepIndexingSettings: {
                    enableDeepIndexing: false,
                  },
                  graphRagSettings: {
                    enable: false,
                  },
                },
                piiMasking: {
                  enabled: false,
                },
              },
              skipIndexRBAC: false,
              skipSourceRBAC: false,
              sourceType: "FILE",
              status: "DRAFT",
              userConnectionEnabled: false,
              websiteImportInfo: {
                html_to_markdown_settings: {
                  enableAgenticProcessing: false,
                },
                includeDocuments: false,
              },
            },
            skipSchemaValidation: false,
            useUuid: false,
            batching: false,
          }, { disableLogging: false });
          // An older knowledge for this document?
          if (and(
            exists(t.object.properties.knowledgeId),
          )) {
            // Disable the old knowledge
            op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
              recordId: t.object.properties.knowledgeId,
              writeThroughSessionVariables: false,
              object_type: "knowledge",
              skipIfBlank: false,
              skipPermissionCheck: false,
              updateFields: [
                {
                  fieldName: "properties.enabled",
                  actionType: "SET",
                  setValue: false,
                },
              ],
              skipSchemaValidation: true,
              unsetIfNull: false,
            }, { disableLogging: false });
          }
          // Write the link back to the Document (SET only these fields)
          op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
            recordId: t.object.id,
            writeThroughSessionVariables: false,
            object_type: "OBJ_rbac_document",
            skipIfBlank: false,
            skipPermissionCheck: false,
            updateFields: [
              {
                fieldName: "properties.knowledgeId",
                actionType: "SET",
                setValue: createTheKnowledgeGranted.id,
              },
              {
                fieldName: "properties.indexedFileSource",
                actionType: "SET",
                setValue: t.object.properties.file.source,
              },
              {
                fieldName: "properties.knowledgeSyncStatus",
                actionType: "SET",
                setValue: "SUBMITTED",
              },
              {
                fieldName: "properties.knowledgeSyncError",
                actionType: "SET",
                setValue: "",
              },
            ],
            skipSchemaValidation: true,
            unsetIfNull: false,
          }, { disableLogging: false });
        });
      } catch {
        // Record the failure without blocking the save; indexedFileSource is set so this write does not retry in a loop
        op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: t.object.id,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_document",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: [
            {
              fieldName: "properties.knowledgeSyncStatus",
              actionType: "SET",
              setValue: "FAILED",
            },
            {
              fieldName: "properties.knowledgeSyncError",
              actionType: "SET",
              setValue: "RBAC_KNOWLEDGE_SYNC_FAILED: could not create or link the knowledge",
            },
            {
              fieldName: "properties.indexedFileSource",
              actionType: "SET",
              setValue: t.object.properties.file.source,
            },
          ],
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: false });
      }
    }
    // Deleted document that still has a live knowledge (own write-back exits on DISABLED or FAILED)
    if (and(
      eq(t.object.properties.status, "DELETED"),
      exists(t.object.properties.knowledgeId),
      ne(t.object.properties.knowledgeSyncStatus, "DISABLED"),
      ne(t.object.properties.knowledgeSyncStatus, "FAILED"),
    )) {
      try {
        // Scope
        scope(op("scope", "scope_trigger_scope", {}, { disableLogging: false }), () => {
          // Disable the knowledge so its chunks stop being offered
          op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
            recordId: t.object.properties.knowledgeId,
            writeThroughSessionVariables: false,
            object_type: "knowledge",
            skipIfBlank: false,
            skipPermissionCheck: false,
            updateFields: [
              {
                fieldName: "properties.enabled",
                actionType: "SET",
                setValue: false,
              },
            ],
            skipSchemaValidation: true,
            unsetIfNull: false,
          }, { disableLogging: false });
          // Mark the Document
          op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
            recordId: t.object.id,
            writeThroughSessionVariables: false,
            object_type: "OBJ_rbac_document",
            skipIfBlank: false,
            skipPermissionCheck: false,
            updateFields: [
              {
                fieldName: "properties.knowledgeSyncStatus",
                actionType: "SET",
                setValue: "DISABLED",
              },
            ],
            skipSchemaValidation: true,
            unsetIfNull: false,
          }, { disableLogging: false });
        });
      } catch {
        // Record the failure without blocking the delete
        op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: t.object.id,
          writeThroughSessionVariables: false,
          object_type: "OBJ_rbac_document",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: [
            {
              fieldName: "properties.knowledgeSyncStatus",
              actionType: "SET",
              setValue: "FAILED",
            },
            {
              fieldName: "properties.knowledgeSyncError",
              actionType: "SET",
              setValue: "RBAC_KNOWLEDGE_SYNC_FAILED: could not disable the knowledge",
            },
          ],
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: false });
      }
    }
    // Done
    stop();
  },
);
