import { automation, callable, op, RUN, TRIGGER, USER, eq, missing, or } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Get My Role",
    description: "Returns the signed-in user's highest Astra role for Assurant RBAC | Documents (app-c8c2b6752bc4), decided from the server session's own team list (USER.userGroups): Knowledge Managers > PEC Experts > Employees, matched by exact team id, else NONE. The All Application Users teams never grant a role; anonymous callers, an empty email and any error answer NONE (fail closed). Takes no inputs. Called first by every other Astra automation as its role check.",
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
          role: {
            type: "string",
            title: "Role",
            enum: [
              "KNOWLEDGE_MANAGER",
              "PEC_EXPERT",
              "EMPLOYEE",
              "NONE",
            ],
          },
          email: {
            type: "string",
            title: "Email",
          },
          name: {
            type: "string",
            title: "Name",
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
    let pickTheHighestAstra;

    // No signed-in caller
    if (or(
      eq(RUN.isAnonymousUser, true),
      missing(RUN.userId),
    )) {
      // Fail closed for anonymous callers
      return {
        role: "NONE",
        email: "",
        name: "",
      };
    }
    try {
      // Pick the highest Astra role from the caller's teams
      pickTheHighestAstra = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
        output: {
          type: "object",
          properties: {
            role: {
              type: "string",
            },
            email: {
              type: "string",
            },
            name: {
              type: "string",
            },
          },
          required: [
            "role",
            "email",
            "name",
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
            name: {
              type: "string",
            },
          },
        },
        code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\n// Astra team ids on assurant-uat, read from the tenant on 2026-11-30. Exact ids only: the All Application Users teams never grant a role\ndef KM = '6b0d9cced9cc1076e6f8fd12'\ndef PEC = '6b0d9ccdd9cc1076e6f8fd11'\ndef EMP = '6b0d9cccd9cc1076e6f8fd10'\ndef raw = v('userGroups')\ndef groups = (raw instanceof List ? raw : (raw == null || raw.toString().trim() == '' ? [] : [raw]))\ndef ids = groups.collect { g -> g instanceof Map ? (g.id ?: g._id ?: g.groupId ?: '').toString().trim() : (g == null ? '' : g.toString().trim()) }\ndef role = ids.contains(KM) ? 'KNOWLEDGE_MANAGER' : (ids.contains(PEC) ? 'PEC_EXPERT' : (ids.contains(EMP) ? 'EMPLOYEE' : 'NONE'))\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\ndef nm = (v('name') ?: '').toString().trim()\nif (!email) role = 'NONE'\nresult = [role: role, email: email, name: nm]",
        compile_static: false,
        captureStdOutput: false,
        parameters: {
          userGroups: USER.userGroups.map((v) => v),
          email: USER.contactDetails.email,
          name: USER.name,
        },
      }, { disableLogging: false });
      // Return the caller's role
      return {
        role: pickTheHighestAstra.result.role,
        email: pickTheHighestAstra.result.email,
        name: pickTheHighestAstra.result.name,
      };
    } catch {
      // Fail closed when the role cannot be decided
      return {
        role: "NONE",
        email: "",
        name: "",
      };
    }
  },
);
