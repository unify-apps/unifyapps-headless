import { automation, callable, op, TRIGGER } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Match Rules",
    description: "Pure matcher: for each user email, returns the groupIds whose rule it satisfies (AND across attributes, OR within one; public groups match all; empty non-public rules match nobody). Inputs must already be normalised by Assurant RBAC | Normalize Attributes. Fails with RBAC_INVALID_INPUT or RBAC_MATCH_FAILED.",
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
          matches: {
            type: "object",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          users: {
            type: "array",
            items: {
              type: "object",
              properties: {
                email: {
                  type: "string",
                },
                attributes: {
                  type: "object",
                },
              },
            },
          },
          groups: {
            type: "array",
            items: {
              type: "object",
              properties: {
                groupId: {
                  type: "string",
                },
                rule: {
                  type: "object",
                },
                isPublic: {
                  type: "boolean",
                },
              },
            },
          },
        },
        required: [
          "users",
          "groups",
        ],
      },
    }),
  },
  (t) => {
    // Match every user against every group rule in one pass
    const matchEveryUserAgainst = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          matches: {
            type: "object",
          },
        },
        required: [
          "matches",
        ],
      },
      input: {
        type: "object",
        properties: {
          users: {
            type: "array",
            items: {
              type: "object",
            },
          },
          groups: {
            type: "array",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "def readVar = { String name -> binding.hasVariable(name) ? binding.getVariable(name) : null }\ndef invalid = { String msg -> new IllegalArgumentException('RBAC_INVALID_INPUT: ' + msg) }\ndef asStrings = { v ->\n  def items = (v instanceof Collection) ? v : (v == null ? [] : [v])\n  def out = new HashSet()\n  items.each { x -> if (x != null) out.add(x.toString()) }\n  out\n}\ndef outMatches = new LinkedHashMap()\ntry {\n  def usersIn = readVar('users')\n  def groupsIn = readVar('groups')\n  if (!(usersIn instanceof List)) throw invalid('users must be an array')\n  if (usersIn.isEmpty()) throw invalid('users must hold at least one user')\n  if (!(groupsIn instanceof List)) throw invalid('groups must be an array')\n  def compiled = []\n  for (int i = 0; i < groupsIn.size(); i++) {\n    def g = groupsIn[i]\n    if (!(g instanceof Map)) throw invalid('groups[' + i + '] must be an object')\n    def gid = g.groupId == null ? '' : g.groupId.toString().trim()\n    if (!gid) throw invalid('groups[' + i + '].groupId is required')\n    def rule = g.rule\n    if (rule != null && !(rule instanceof Map)) throw invalid('groups[' + i + '].rule must be an object')\n    def conds = []\n    if (rule != null) {\n      rule.each { k, v -> conds << [k.toString(), asStrings(v)] }\n    }\n    compiled << [id: gid, pub: (g.isPublic == true), conds: conds]\n  }\n  for (int i = 0; i < usersIn.size(); i++) {\n    def u = usersIn[i]\n    if (!(u instanceof Map)) throw invalid('users[' + i + '] must be an object')\n    def email = u.email == null ? '' : u.email.toString()\n    if (!email.trim()) throw invalid('users[' + i + '].email is required')\n    def attrs = u.attributes\n    if (attrs != null && !(attrs instanceof Map)) throw invalid('users[' + i + '].attributes must be an object')\n    def ua = new HashMap()\n    if (attrs != null) {\n      attrs.each { k, v -> if (v != null) ua.put(k.toString(), asStrings(v)) }\n    }\n    def hits = outMatches.containsKey(email) ? outMatches.get(email) : new LinkedHashSet()\n    for (cg in compiled) {\n      boolean ok\n      if (cg.pub) {\n        ok = true\n      } else if (cg.conds.isEmpty()) {\n        ok = false\n      } else {\n        ok = true\n        for (c in cg.conds) {\n          def uv = ua.get(c[0])\n          if (uv == null || uv.isEmpty() || !uv.any { c[1].contains(it) }) { ok = false; break }\n        }\n      }\n      if (ok) hits.add(cg.id)\n    }\n    outMatches.put(email, hits)\n  }\n} catch (IllegalArgumentException e) {\n  throw e\n} catch (Exception e) {\n  throw new IllegalStateException('RBAC_MATCH_FAILED: ' + e.getClass().getSimpleName())\n}\ndef finalMatches = new LinkedHashMap()\noutMatches.each { k, v -> finalMatches.put(k, new ArrayList(v)) }\nresult = [matches: finalMatches]",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        users: t.users.map((v) => v),
        groups: t.groups.map((v) => v),
      },
    }, { disableLogging: false });
    // Return the result
    return {
      matches: matchEveryUserAgainst.result.matches,
    };
  },
);
