import { automation, schedule, op, ENV, TRIGGER, and, each, eq, exists, isIn, stop } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Sharing Sync",
    settings: {
      enableNodeLevelLogging: true,
      enableRunLogging: true,
      enableVariableLogging: true,
      route: {
        default: false,
        tierName: "global",
      },
    },
    trigger: schedule({
      cron: "EXPRESSION",
      expression: "*/5 * * * *",
      sequential: true,
      timezone: "UTC",
    }),
  },
  () => {
    // Fetch one page of Access Groups
    const fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_knowledgeSyncStatus", "FAILED"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_document",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      sortBy: [
        {
          field: "id",
          order: "ASC",
        },
      ],
      page: {
        paginateBy: "OFFSET",
        limit: 200,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.status",
        "properties.knowledgeId",
        "properties.file",
        "properties.knowledgeRetryCount",
      ],
    }, { onError: "CONTINUE", disableLogging: false });
    // Keep the rows the asker may see; drop test knowledge ids by prefix
    const keepTheRowsThe = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          retry: {
            type: "array",
            title: "retry",
            items: {
              type: "object",
            },
          },
          retryCount: {
            type: "integer",
            title: "retryCount",
          },
          capped: {
            type: "integer",
            title: "capped",
          },
          error: {
            type: "string",
            title: "error",
          },
        },
      },
      input: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          docs: {
            type: "array",
            title: "docs",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "\n// Picks failed knowledge syncs to re-run as the system user, at most 3 tries each and 20 per run. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ntry {\n  def docs = pick('docs') instanceof List ? pick('docs') : []\n  def retry = []\n  def capped = 0\n  docs.each { r ->\n    if (!(r instanceof Map) || retry.size() >= 20) { return }\n    def raw = str(r.retryCount)\n    def tries = (r.retryCount instanceof Number) ? r.retryCount.intValue() : ((raw ==~ /\\d+/) ? raw.toInteger() : 0)\n    if (tries >= 3) { capped++; return }\n    def st = str(r.status)\n    def eligible = (st == 'ACTIVE' && str(r.fileSource)) || (st == 'DELETED' && str(r.knowledgeId))\n    if (eligible && str(r.id)) { retry << [id: str(r.id), nextCount: tries + 1] }\n  }\n  result = [retry: retry, retryCount: retry.size(), capped: capped, error: '']\n} catch (Throwable t) {\n  result = [retry: [], retryCount: 0, capped: 0, error: t.getClass().getSimpleName()]\n}\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        docs: fetchOnePageOf.objects.map((v) => ({
          id: v.id,
          status: v.properties.status,
          knowledgeId: v.properties.knowledgeId,
          fileSource: v.properties.file.source,
          retryCount: v.properties.knowledgeRetryCount,
        })),
      },
    }, { onError: "CONTINUE", disableLogging: false });
    // For each user on the page
    for (const forEachUserOn of each(keepTheRowsThe.result.retry, {
      captureIterations: false,
    })) {
      // Get fresh attributes through the deployed Assurant RBAC | Get User Attributes
      op("callables", "callables_call_automation", {
        automationId: "6b0fdcf02d96403e19d61226",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        runInUserContext: ENV.RBAC_KNOWLEDGE_OWNER_USER_ID,
        version: "-1",
        parameters: {
          documentId: forEachUserOn.id,
          nextCount: forEachUserOn.nextCount,
        },
        executeOnSameVM: false,
      }, { onError: "CONTINUE", disableLogging: false });
    }
    // Condition lists
    const conditionLists = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      accessibleToValues: [
        `ai_agent/${ENV.RBAC_RETRIEVER_AGENT_ID}`,
      ],
    });
    // Storage by UnifyApps
    op("storage_by_unifyapps", "storage_by_unifyapps_share_records", {
      principal: "USER_GROUPS",
      filter: and(
        isIn("properties_accessibleTo", conditionLists.accessibleToValues),
      ),
      shareWithUserGroups: [
        "6b0abf41fc0d3b7d9ef11670",
      ],
      object_type: "knowledge",
      roles: [
        "6a9b1a748dbbbbedc308cbaa",
      ],
      operationType: "ADD",
    }, { onError: "CONTINUE", retryConfig: {
      enabled: false,
    }, circuitBreakerConfig: {
      enabled: false,
    }, telemetryConfig: {
      enableTelemetry: false,
    }, rateLimitConfig: {
      enabled: false,
    }, timeoutConfig: {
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
    // Fetch one page of Access Groups
    const fetchOnePageOf2 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        eq("properties_status", "ACTIVE"),
        eq("properties_knowledgeSyncStatus", "SUBMITTED"),
        exists("properties_knowledgeId"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_document",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      sortBy: [
        {
          field: "id",
          order: "ASC",
        },
      ],
      page: {
        paginateBy: "OFFSET",
        limit: 1000,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.knowledgeId",
        "properties.accessGroupIds",
      ],
    }, { disableLogging: false });
    // Fetch one page of Access Groups
    const fetchOnePageOf3 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      triggerInputCondition: and(
        exists("properties_knowledgeId"),
      ),
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_document",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      sortBy: [
        {
          field: "id",
          order: "ASC",
        },
      ],
      page: {
        paginateBy: "OFFSET",
        limit: 1000,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.knowledgeId",
      ],
    }, { disableLogging: false });
    // Fetch one page of Access Groups
    const fetchOnePageOf4 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      shouldSearchInAnalyticsStore: false,
      object_type: "OBJ_rbac_user_access",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      sortBy: [
        {
          field: "id",
          order: "ASC",
        },
      ],
      page: {
        paginateBy: "OFFSET",
        limit: 1000,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
      fields: [
        "id",
        "properties.email",
        "properties.platformUserId",
        "properties.groupIds",
        "properties.status",
      ],
    }, { disableLogging: false });
    // Get fresh attributes through the deployed Assurant RBAC | Get User Attributes
    const getFreshAttributesThrough = op("callables", "callables_call_automation", {
      automationId: "6b10028cd405d842d976f5ce",
      inheritParentRuntimeConnections: false,
      synchronous: true,
      runInUserContext: ENV.RBAC_KNOWLEDGE_OWNER_USER_ID,
      version: "-1",
      parameters: {},
      executeOnSameVM: false,
    }, { disableLogging: true });
    // Fetch one page of Access Groups
    const fetchOnePageOf5 = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
      shouldSearchInAnalyticsStore: false,
      object_type: "knowledge_sharing_detail",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      page: {
        paginateBy: "OFFSET",
        limit: 1000,
        offset: 0,
      },
      numberOfRecordsToFetch: "MULTIPLE",
      readThroughSessionVariables: false,
    }, { disableLogging: false });
    // Keep the rows the asker may see; drop test knowledge ids by prefix
    const keepTheRowsThe2 = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          writes: {
            type: "array",
            title: "writes",
            items: {
              type: "object",
            },
          },
          writeCount: {
            type: "integer",
            title: "writeCount",
          },
          unchanged: {
            type: "integer",
            title: "unchanged",
          },
          skipped: {
            type: "integer",
            title: "skipped",
          },
          userCount: {
            type: "integer",
            title: "userCount",
          },
          docCount: {
            type: "integer",
            title: "docCount",
          },
          directoryCount: {
            type: "integer",
            title: "directoryCount",
          },
          error: {
            type: "string",
            title: "error",
          },
        },
      },
      input: {
        type: "object",
        additionalProperties: false,
        required: [],
        properties: {
          docs: {
            type: "array",
            title: "docs",
            items: {
              type: "object",
            },
          },
          allKnowledgeIds: {
            type: "array",
            title: "allKnowledgeIds",
            items: {
              type: "string",
            },
          },
          users: {
            type: "array",
            title: "users",
            items: {
              type: "object",
            },
          },
          rows: {
            type: "array",
            title: "rows",
            items: {
              type: "object",
            },
          },
          appRaw: {
            type: "object",
            title: "appRaw",
          },
          platformRaw: {
            type: "object",
            title: "platformRaw",
          },
        },
      },
      code: "\n// Plans the knowledge_sharing_detail rows. Prints nothing. Writes nothing when the inputs look incomplete.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef strList = { v -> (v instanceof Collection) ? (v as List).collect { e -> str(e) }.findAll { e -> e } : [] }\ndef asList = { v -> v instanceof List ? v : [] }\ntry {\n  def docs = asList(pick('docs'))\n  def allKnowledge = strList(pick('allKnowledgeIds')) as Set\n  def users = asList(pick('users'))\n  def rows = asList(pick('rows'))\n  def people = { raw ->\n    def m = raw\n    if (m instanceof String && m.trim().startsWith('{')) { try { m = new groovy.json.JsonSlurper().parseText(m.trim()) } catch (Exception e) { m = [:] } }\n    def resp = (m instanceof Map && m.response instanceof Map) ? m.response : (m instanceof Map ? m : [:])\n    def objs = resp.objects instanceof List ? resp.objects : []\n    objs.findAll { o -> o instanceof Map }.collect { o ->\n      [id: str(o.id), email: str(o.email ?: ((o.contactDetails instanceof Map) ? o.contactDetails.email : ''))] }\n  }\n  def appPeople = people(pick('appRaw'))\n  def platformPeople = people(pick('platformRaw'))\n  def directory = appPeople + platformPeople\n  def limit = 1000\n  if (docs.isEmpty() || docs.size() >= limit || users.size() >= limit || rows.size() >= limit\n      || appPeople.size() >= limit || platformPeople.size() >= limit) {\n    result = [writes: [], writeCount: 0, unchanged: 0, skipped: 0, userCount: users.size(), docCount: docs.size(),\n              error: docs.isEmpty() ? 'no indexed documents read; nothing written' : 'a read hit the page limit; nothing written']\n    return result\n  }\n  def idsByEmail = [:]\n  directory.each { p ->\n    if (p instanceof Map) {\n      def em = str(p.email).toLowerCase()\n      def pid = str(p.id)\n      if (em && (pid ==~ /\\d+/)) {\n        if (!idsByEmail.containsKey(em)) { idsByEmail[em] = [] as Set }\n        idsByEmail[em] << pid\n      }\n    }\n  }\n  def rowBy = [:]\n  rows.each { r -> if (r instanceof Map) { def rid = str(r.id); if (rid) { rowBy[rid] = r } } }\n  def writes = []\n  def unchanged = 0\n  def skipped = 0\n  def seenIds = [] as Set\n  def targets = []\n  users.each { u ->\n    if (!(u instanceof Map)) { return }\n    def ids = ([] as Set) + (idsByEmail[str(u.email).toLowerCase()] ?: [])\n    if (str(u.platformUserId) ==~ /\\d+/) { ids << str(u.platformUserId) }\n    ids.each { pid -> targets << [uid: pid, u: u] }\n  }\n  targets.each { tg ->\n    def uid = tg.uid\n    def u = tg.u\n    if (seenIds.contains(uid)) { skipped++; return }\n    seenIds << uid\n    def active = str(u.status) == 'ACTIVE'\n    def groups = active ? (strList(u.groupIds) as Set) : ([] as Set)\n    def mine = [] as Set\n    if (!groups.isEmpty()) {\n      docs.each { d ->\n        if (d instanceof Map) {\n          def kid = str(d.knowledgeId)\n          if (kid && !kid.startsWith('ZZ_TEST_KNOW_') && strList(d.accessGroupIds).any { g -> groups.contains(g) }) { mine << kid }\n        }\n      }\n    }\n    def existing = rowBy[uid]\n    def ep = (existing instanceof Map && existing.properties instanceof Map) ? existing.properties : [:]\n    def oldIds = strList(ep.sharedKnowledgeIds).unique().sort()\n    def kept = oldIds.findAll { oid -> !allKnowledge.contains(oid) }\n    def newIds = ((mine as List) + kept).unique().sort()\n    if (existing != null && oldIds == newIds) {\n      unchanged++\n    } else {\n      writes << [userId: uid, knowledgeIds: newIds,\n                 knowledgeSetIds: strList(ep.sharedKnowledgeSetIds).unique().sort(),\n                 extraKnowledgeSetIds: strList(ep.sharedExtraKnowledgeSetIds).unique().sort()]\n    }\n  }\n  result = [writes: writes, writeCount: writes.size(), unchanged: unchanged, skipped: skipped,\n            userCount: users.size(), docCount: docs.size(), directoryCount: directory.size(), error: '']\n} catch (Throwable t) {\n  result = [writes: [], writeCount: 0, unchanged: 0, skipped: 0, userCount: 0, docCount: 0, error: t.getClass().getSimpleName()]\n}\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        docs: fetchOnePageOf2.objects.map((v) => ({
          knowledgeId: v.properties.knowledgeId,
          accessGroupIds: v.properties.accessGroupIds,
        })),
        allKnowledgeIds: fetchOnePageOf3.objects.map((v) => v.properties.knowledgeId),
        appRaw: getFreshAttributesThrough.appRaw,
        platformRaw: getFreshAttributesThrough.platformRaw,
        users: fetchOnePageOf4.objects.map((v) => ({
          email: v.properties.email,
          platformUserId: v.properties.platformUserId,
          groupIds: v.properties.groupIds,
          status: v.properties.status,
        })),
        rows: fetchOnePageOf5.objects.map((v) => v),
      },
    }, { disableLogging: false });
    // For each user on the page
    for (const forEachUserOn2 of each(keepTheRowsThe2.result.writes, {
      captureIterations: false,
    })) {
      // Get fresh attributes through the deployed Assurant RBAC | Get User Attributes
      op("callables", "callables_call_automation", {
        automationId: "6946654b10550e38e7a808cd",
        inheritParentRuntimeConnections: false,
        synchronous: true,
        version: "-1",
        parameters: {
          userId: forEachUserOn2.userId,
          knowledgeIds: forEachUserOn2.knowledgeIds.map((v) => v),
          knowledgeSetIds: forEachUserOn2.knowledgeSetIds.map((v) => v),
          extraKnowledgeSetIds: forEachUserOn2.extraKnowledgeSetIds.map((v) => v),
        },
        executeOnSameVM: false,
      }, { onError: "CONTINUE", disableLogging: false });
    }
    // Done
    stop();
  },
);
