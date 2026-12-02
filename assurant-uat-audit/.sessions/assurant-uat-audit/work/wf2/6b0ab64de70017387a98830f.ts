import { automation, callable, op, TRIGGER, USER } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Assert Admin",
    description: "Called first by every admin automation. Passes only when the signed-in user's own team list (USER.userGroups, from the server session) contains the Knowledge Managers team 6b0d9cced9cc1076e6f8fd12, the team that mirrors the Knowledge Manager app role, and returns {email, isAdmin: true}. The email input must still be given. Any other caller, an empty email or an error fails the run with RBAC_NOT_ADMIN (fail closed). It no longer reads RBAC_ADMIN_EMAILS.",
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
          email: {
            type: "string",
            title: "Email",
          },
          isAdmin: {
            type: "boolean",
            title: "Is Admin",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          email: {
            type: "string",
            title: "Email",
          },
        },
        required: [
          "email",
        ],
      },
    }),
  },
  (t) => {
    // Check the session's teams for Knowledge Managers; fails RBAC_NOT_ADMIN unless the caller is in it
    const checkTheSessionS = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          isAdmin: {
            type: "boolean",
          },
        },
        required: [
          "email",
          "isAdmin",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          userGroups: {
            type: "array",
          },
        },
      },
      code: "def pick = { String n -> binding.hasVariable(n) ? binding.getVariable(n) : null }\ndef e = pick('email')\ndef key = e == null ? '' : e.toString().trim().toLowerCase()\nif (!key) throw new IllegalArgumentException('RBAC_NOT_ADMIN: an email is required')\n// Knowledge Managers team on assurant-uat; exact id only\ndef KM = '6b0d9cced9cc1076e6f8fd12'\ndef raw = pick('userGroups')\ndef groups = (raw instanceof List ? raw : (raw == null || raw.toString().trim() == '' ? [] : [raw]))\ndef ids = groups.collect { g -> g instanceof Map ? (g.id ?: g._id ?: g.groupId ?: '').toString().trim() : (g == null ? '' : g.toString().trim()) }\nif (!ids.contains(KM)) throw new IllegalStateException('RBAC_NOT_ADMIN: this user is not a Knowledge Manager')\nresult = [email: key, isAdmin: true]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: t.email,
        userGroups: USER.userGroups.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the admin email
    return {
      email: checkTheSessionS.result.email,
      isAdmin: checkTheSessionS.result.isAdmin,
    };
  },
);
