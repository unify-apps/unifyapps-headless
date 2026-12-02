import { automation, callable, op, RUN, TRIGGER, USER, and, eq, gt, ne } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Discard Intake Changes",
    description: "Admin or PEC expert only (a PEC expert is a member of the PEC Experts team in the session, as Assurant Astra | Get My Role decides; anyone else must pass Assurant RBAC | Assert Admin), called by the Intake questions screen's Discard button. Calls Assurant RBAC | Assert Admin with the signed-in user's email; ACTIVE questions never published get status DELETED, live questions that differ from live get their draft fields set back from live and pendingDelete false. Returns {restored, removed}. Fails with RBAC_NOT_ADMIN, RBAC_INTAKE_READ_FAILED or RBAC_INTAKE_WRITE_FAILED.",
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
          restored: {
            type: "number",
            title: "Restored",
          },
          removed: {
            type: "number",
            title: "Removed",
          },
        },
      },
      setup: {
        type: "object",
        properties: {},
      },
    }),
  },
  () => {
    let assertAdminFirstWith;
    let readTheActiveQuestions;
    let writeEveryPlannedQuestion;

    // Is the caller a PEC expert? Read from the session's own team list
    const isTheCallerA = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          isPec: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
        },
        required: [
          "isPec",
          "email",
        ],
      },
      input: {
        type: "object",
        properties: {
          userGroups: {
            type: "array",
          },
          email: {
            type: "string",
          },
          isAnonymous: {
            type: "boolean",
          },
          userId: {
            type: "string",
          },
        },
      },
      code: "// Prints nothing. A PEC expert is a signed-in caller whose session team list holds the PEC Experts team, the same rule Assurant Astra | Get My Role uses. Fails closed: any doubt answers isPec false.\ndef v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\n// PEC Experts team id on assurant-uat, as in Get My Role. Exact id only\ndef PEC = '6b0d9ccdd9cc1076e6f8fd11'\ndef isPec = false\ndef email = ''\ntry {\n  email = (v('email') ?: '').toString().trim().toLowerCase()\n  def anon = v('isAnonymous')\n  def isAnon = anon instanceof Boolean ? anon : (anon != null && anon.toString().trim().toLowerCase() == 'true')\n  def uid = (v('userId') ?: '').toString().trim()\n  def raw = v('userGroups')\n  def groups = (raw instanceof List ? raw : (raw == null || raw.toString().trim() == '' ? [] : [raw]))\n  def ids = groups.collect { g -> g instanceof Map ? (g.id ?: g._id ?: g.groupId ?: '').toString().trim() : (g == null ? '' : g.toString().trim()) }\n  isPec = (!isAnon && uid != '' && email != '' && ids.contains(PEC)) ? true : false\n} catch (Exception e) {\n  isPec = false\n}\nresult = [isPec: isPec, email: email]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        userGroups: USER.userGroups.map((v) => v),
        email: USER.contactDetails.email,
        isAnonymous: RUN.isAnonymousUser,
        userId: RUN.userId,
      },
    }, { disableLogging: true });
    // Not a PEC expert: the caller must pass Assert Admin
    if (and(
      ne(isTheCallerA.result.isPec, true),
    )) {
      try {
        // Assert Admin first, with the signed-in user's email from the session
        assertAdminFirstWith = op("callables", "callables_call_automation", {
          automationId: "6b0ab64de70017387a98830f",
          inheritParentRuntimeConnections: false,
          synchronous: true,
          version: "-1",
          parameters: {
            email: USER.contactDetails.email,
          },
          executeOnSameVM: false,
        }, { disableLogging: false });
      } catch {
        // Not an admin: end the run with RBAC_NOT_ADMIN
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
              fallbackCode: {
                type: "string",
              },
              detail: {
                type: "string",
              },
              failure: {
                type: "object",
              },
            },
          },
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_NOT_ADMIN",
            detail: "this user is not an admin",
            failure: assertAdminFirstWith,
          },
        }, { disableLogging: false });
      }
    }
    try {
      // Read the ACTIVE questions
      readTheActiveQuestions = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_rbac_intake_question",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        sortBy: [
          {
            field: "properties_categoryKey",
            order: "ASC",
          },
          {
            field: "properties_order",
            order: "ASC",
          },
        ],
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 200,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        includeTotalCount: false,
        readThroughSessionVariables: false,
      }, { disableLogging: false });
    } catch {
      // The read failed: end the run with RBAC_INTAKE_READ_FAILED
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
            fallbackCode: {
              type: "string",
            },
            detail: {
              type: "string",
            },
            failure: {
              type: "object",
            },
          },
        },
        code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          fallbackCode: "RBAC_INTAKE_READ_FAILED",
          detail: "the intake questions could not be read",
        },
      }, { disableLogging: false });
    }
    // Plan the discard: never-published questions leave, changed live questions go back to live
    const planTheDiscardNever = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          updates: {
            type: "array",
          },
          count: {
            type: "number",
          },
          restored: {
            type: "number",
          },
          removed: {
            type: "number",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          questions: {
            type: "array",
          },
          questionsMore: {
            type: "boolean",
          },
          email: {
            type: "string",
          },
          now: {
            type: "number",
          },
        },
      },
      code: "// Prints nothing: no question text or email reaches a log from this script.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fail = { String c, String d -> throw new IllegalArgumentException((c + ': ' + d).toString()) }\ndef str = { v -> (v == null || v instanceof Map || v instanceof Collection) ? '' : v.toString().trim() }\ndef asList = { v ->\n  if (v == null) return []\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String) {\n    def s = v.trim()\n    if (!s) return []\n    if (s.startsWith('[')) {\n      try { def p = new groovy.json.JsonSlurper().parseText(s); if (p instanceof Collection) return (p as List) } catch (Exception e) { }\n    }\n    return null\n  }\n  return null\n}\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try { def p = new groovy.json.JsonSlurper().parseText(v.trim()); if (p instanceof Map) return p } catch (Exception e) { }\n  }\n  return null\n}\ndef bool = { v -> v instanceof Boolean ? v : (v != null && v.toString().trim().toLowerCase() == 'true') }\ndef strList = { v -> def l = asList(v); l == null ? [] : l.collect { x -> (x == null || x instanceof Map || x instanceof Collection) ? '' : x.toString().trim() }.findAll { x -> x } }\ndef num = { v -> try { v == null || str(v) == '' ? BigDecimal.ZERO : new BigDecimal(str(v)) } catch (Exception e) { BigDecimal.ZERO } }\ndef numOut = { v -> def b = num(v); b.stripTrailingZeros().scale() <= 0 ? b.longValue() : b.doubleValue() }\ndef props = { r -> (r instanceof Map && r.properties instanceof Map) ? r.properties : [:] }\ndef isActive = { r -> str(props(r).status) == 'ACTIVE' }\ndef differs = { p ->\n  def live = asMap(p.live) ?: [:]\n  str(p.text) != str(live.text) || str(p.answerType) != str(live.answerType) || strList(p.choices) != strList(live.choices) || str(p.country) != str(live.country) || bool(p.mandatory) != bool(live.mandatory)\n}\ndef stateOf = { p -> !bool(p.isLive) ? 'new' : ((bool(p.pendingDelete) || differs(p)) ? 'changed' : 'unchanged') }\ndef setF = { String f, v -> [fieldName: 'properties.' + f, actionType: 'SET', setValue: v] }\ndef nowMs = { def n = num(pick('now')).longValue(); n > 0 ? n : System.currentTimeMillis() }\ndef who = { def e = str(pick('email')).toLowerCase(); if (!e) fail('RBAC_NOT_ADMIN', 'this user is not an admin'); e }\ndef guardMore = { String n -> if (bool(pick(n))) throw new IllegalStateException('RBAC_INTAKE_READ_FAILED: there are more intake rows than one read returns'.toString()) }\n\nguardMore(\"questionsMore\")\ndef email = who()\ndef now = nowMs()\ndef rows = (asList(pick('questions')) ?: []).findAll { r -> r instanceof Map && isActive(r) && str(r.id) }\ndef updates = []\ndef restored = 0\ndef removed = 0\nrows.each { r ->\n  def p = props(r)\n  if (!bool(p.isLive)) {\n    updates << [id: str(r.id), updateFields: [setF('status', 'DELETED'), setF('updatedBy', email), setF('updatedAt', now)]]\n    removed++\n    return\n  }\n  def live = asMap(p.live) ?: [:]\n  if (!bool(p.pendingDelete) && !differs(p) && num(p.order) == num(live.order)) return\n  updates << [id: str(r.id), updateFields: [setF('text', str(live.text)), setF('answerType', str(live.answerType)), setF('choices', strList(live.choices)), setF('country', str(live.country)), setF('mandatory', bool(live.mandatory)), setF('order', numOut(live.order)), setF('pendingDelete', false), setF('updatedBy', email), setF('updatedAt', now)]]\n  restored++\n}\nresult = [updates: updates, count: updates.size(), restored: restored, removed: removed]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        questions: readTheActiveQuestions.objects.map((v) => v),
        questionsMore: readTheActiveQuestions.hasMore,
        email: isTheCallerA.result.email,
        now: RUN.currentTime,
      },
    }, { disableLogging: false });
    // Write only when there is something to write
    if (and(
      gt(planTheDiscardNever.result.count, 0),
    )) {
      try {
        // Write every planned question in one call
        writeEveryPlannedQuestion = op("storage_by_unifyapps", "storage_by_unifyapps_bulk_upsert_records_by_id", {
          object_type: "OBJ_rbac_intake_question",
          skipIfBlank: false,
          skipSchemaValidation: true,
          updates: planTheDiscardNever.result.updates.map((v) => ({
            id: v.id,
            updateFields: {
              "ua:type": "mappedArray",
              source: v.updateFields,
              items: {
                fieldName: v.updateFields[0].fieldName,
                actionType: v.updateFields[0].actionType,
                setValue: v.updateFields[0].setValue,
              },
            },
          })),
          unsetIfNull: false,
        }, { disableLogging: false });
      } catch {
        // The write failed: end the run with RBAC_INTAKE_WRITE_FAILED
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
              fallbackCode: {
                type: "string",
              },
              detail: {
                type: "string",
              },
              failure: {
                type: "object",
              },
            },
          },
          code: "// Ends the run with an RBAC_ code. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef fallback = (pick('fallbackCode') ?: 'RBAC_INTERNAL_ERROR').toString()\ndef detail = (pick('detail') ?: 'a step failed').toString()\ndef f = pick('failure')\ndef text = f == null ? '' : f.toString()\ndef code = fallback\ndef msg = detail\ndef m = (text =~ /(RBAC_[A-Z_]+): ([^\"\\]\\}\\n]{1,300})/)\nif (m.find()) {\n  code = m.group(1)\n  msg = m.group(2)\n}\nmsg = msg.split(/, errorCode:/)[0].trim()\nthrow new IllegalStateException((code + ': ' + msg).toString())\n",
          compile_static: false,
          captureStdOutput: false,
          parameters: {
            fallbackCode: "RBAC_INTAKE_WRITE_FAILED",
            detail: "the intake questions could not be saved",
            failure: writeEveryPlannedQuestion,
          },
        }, { disableLogging: false });
      }
      // Fail RBAC_INTAKE_WRITE_FAILED unless every planned row was written
      op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            written: {
              type: "number",
            },
          },
        },
        input: {
          type: "object",
          properties: {
            expected: {
              type: "number",
            },
            successCount: {
              type: "number",
            },
            failedCount: {
              type: "number",
            },
          },
        },
        code: "// Fails RBAC_INTAKE_WRITE_FAILED unless every planned row was written. Prints nothing.\ndef pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef num = { v -> try { v == null || v.toString().trim() == '' ? 0L : new BigDecimal(v.toString().trim()).longValue() } catch (Exception e) { 0L } }\ndef expected = num(pick('expected'))\ndef done = num(pick('successCount'))\ndef failed = num(pick('failedCount'))\nif (failed > 0 || done < expected) throw new IllegalStateException(('RBAC_INTAKE_WRITE_FAILED: only ' + done + ' of ' + expected + ' questions were saved; try again').toString())\nresult = [written: done]\n",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          expected: planTheDiscardNever.result.count,
          successCount: writeEveryPlannedQuestion.successCount,
          failedCount: writeEveryPlannedQuestion.failedCount,
        },
      }, { disableLogging: false });
    }
    // Return the counts
    return {
      restored: planTheDiscardNever.result.restored,
      removed: planTheDiscardNever.result.removed,
    };
  },
);
