import { automation, callable, op, RUN, TRIGGER, USER, and, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant Astra | Get My Case Teams",
    description: "Returns the categoryKeys of the ACTIVE Case Teams whose members include the signed-in person's email (from the session, lowercased). Called by the PEC automations. Fails closed: returns [] for no match, no signed-in email, or any read error.",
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
          categoryKeys: {
            type: "array",
            title: "Category Keys",
            items: {
              type: "string",
            },
          },
        },
        required: [
          "categoryKeys",
        ],
      },
      setup: {
        type: "object",
        properties: {},
        required: [],
      },
    }),
  },
  () => {
    let readTheActiveTeams;

    // Take the signed-in person's email from the session
    const takeTheSignedIn = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
        },
        required: [
          "email",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          anonymous: {
            type: "string",
          },
        },
      },
      code: "def v = { String k -> binding.hasVariable(k) ? binding.getVariable(k) : null }\ndef anon = v('anonymous')\ndef email = (v('email') ?: '').toString().trim().toLowerCase()\nif (anon == true || (anon != null && anon.toString().toLowerCase() == 'true')) email = ''\nif (!(email ==~ /[^@\\s]+@[^@\\s]+\\.[^@\\s]+/)) email = ''\nresult = [email: email]\n",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: USER.contactDetails.email,
        anonymous: RUN.isAnonymousUser,
      },
    }, { disableLogging: false });
    // No signed-in email?
    if (and(
      eq(takeTheSignedIn.result.email, ""),
    )) {
      // Fail closed: no teams
      return {
        categoryKeys: [],
      };
    }
    try {
      // Read the ACTIVE teams this person is a member of
      readTheActiveTeams = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
        triggerInputCondition: and(
          eq("properties_members_email", takeTheSignedIn.result.email),
          eq("properties_status", "ACTIVE"),
        ),
        shouldSearchInAnalyticsStore: false,
        object_type: "OBJ_erin_case_team",
        includeRoleMappings: false,
        includeCurrentUserPermissions: false,
        translationsOption: "DEFAULT",
        page: {
          paginateBy: "OFFSET",
          limit: 50,
          offset: 0,
        },
        numberOfRecordsToFetch: "MULTIPLE",
        readThroughSessionVariables: false,
      }, { disableLogging: false });
      // Return their category keys
      return {
        categoryKeys: readTheActiveTeams.objects.map((v) => v.properties.categoryKey),
      };
    } catch {
      // Fail closed on a read error
      return {
        categoryKeys: [],
      };
    }
  },
);
