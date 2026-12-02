import { automation, callable, op, ENV, TRIGGER } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Get User Attributes",
    description: "Looks up a user's raw HR attributes by email (lowercased, trimmed). The lookup step is a MOCK map of 24 test users with all 8 Workday attributes, plus every email in RBAC_ADMIN_EMAILS answering as us.worker; it is to be replaced by a Workday call, which will need a timeout and retries; inputs and outputs stay the same. Fails with RBAC_INVALID_INPUT or RBAC_USER_LOOKUP_FAILED.",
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
          found: {
            type: "boolean",
          },
          attributes: {
            type: "object",
          },
          terminated: {
            type: "boolean",
          },
        },
      },
      setup: {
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
    }),
  },
  (t) => {
    // MOCK user directory lookup - replace with the Workday call (add a timeout and retries); keep the same output
    const mockUserDirectoryLookup = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          found: {
            type: "boolean",
          },
          attributes: {
            type: "object",
          },
          terminated: {
            type: "boolean",
          },
        },
        required: [
          "found",
          "attributes",
          "terminated",
        ],
      },
      input: {
        type: "object",
        properties: {
          email: {
            type: "string",
          },
          adminEmails: {
            type: "string",
          },
        },
      },
      code: "def raw = binding.hasVariable('email') ? binding.getVariable('email') : null\ndef key = raw == null ? '' : raw.toString().trim().toLowerCase()\nif (!key) throw new IllegalArgumentException('RBAC_INVALID_INPUT: email is required')\ndef out\ntry {\n  // MOCK directory: replace this step with the Workday call (timeout plus retries) keeping the same output.\n  // Raw values on purpose (mixed case, spaces); attribute keys in Workday order.\n  def u = { String company, String country, String grade, String leader, String peopleManager, String employeeType, String dept, String union ->\n    [Company: company, Country: country, Grade: grade, MCOM_Leader: leader, PeopleManager: peopleManager, EmployeeType: employeeType, DeptCostCenter: dept, CF_TF_Union_Worker: union]\n  }\n  def usWorker = u('Assurant, Inc.', 'United States of America', '13', 'Priya Raman', 'Yes', 'Regular', 'US-2002 Technology', 'No')\n  def directory = [\n    'ar.manager@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '9', 'Laura Fernandez', 'Yes', 'Regular', 'AR-1001 Customer Care', 'No')],\n    'ar.grade14@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '14', 'Laura Fernandez', 'No', 'Regular', 'AR-1002 Claims', 'No')],\n    'ar.union@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '7', 'Martin Alvarez', 'No', 'Regular', 'AR-1003 Operations', 'Yes')],\n    'ar.ssline@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '6', 'Subhashish Sengupta', 'No', 'Regular', 'AR-1001 Customer Care', 'No')],\n    'twg.us@rbac-test.example': [terminated: false, attributes: u('TWG Warranty Services, Inc.', 'United States of America', '10', 'Priya Raman', 'No', 'Regular', 'US-2001 Finance', 'No')],\n    'ar.grade5@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '5', 'Martin Alvarez', 'No', 'Regular', 'AR-1002 Claims', 'No')],\n    'us.worker@rbac-test.example': [terminated: false, attributes: usWorker],\n    'term@rbac-test.example': [terminated: true, attributes: [:]],\n    'ar.assa@rbac-test.example': [terminated: false, attributes: u('Assurant Argentina Compania de Seguros Sociedad Anonima', 'Argentina', '3', 'Laura Fernandez', 'No', 'Temporary', 'AR-1003 Operations', 'No')],\n    'ar.exec@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', 'Executive', 'Laura Fernandez', 'Yes', 'Regular', 'AR-1001 Customer Care', 'No')],\n    'mx.worker@rbac-test.example': [terminated: false, attributes: u('American Bankers Insurance Company of Florida', 'Mexico', '8', 'Priya Raman', 'No', 'Regular', 'MX-5001 Operations', 'No')],\n    'ca.twg@rbac-test.example': [terminated: false, attributes: u('TWG Warranty Services, Inc.', 'Canada', '11', 'Priya Raman', 'No', 'Fixed Term', 'CA-4001 Claims', 'No')],\n    'in.worker@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'India', '12', 'Priya Raman', 'No', 'Regular', 'IN-3001 Technology', 'No')],\n    'ar.g20union@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '20', 'Martin Alvarez', 'No', 'Regular', 'AR-1002 Claims', 'Yes')],\n    'ar.contractor@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '2', 'Martin Alvarez', 'No', 'Contractor', 'AR-1003 Operations', 'No')],\n    'testuser@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '9', 'Laura Fernandez', 'Yes', 'Regular', 'AR-1001 Customer Care', 'No')],\n    'ar.ssline.contractor@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '4', 'Subhashish Sengupta', 'No', 'Contractor', 'AR-1003 Operations', 'No')],\n    'ar.g12unionpm@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'Argentina', '12', 'Laura Fernandez', 'Yes', 'Regular', 'AR-1002 Claims', 'Yes')],\n    'br.twg@rbac-test.example': [terminated: false, attributes: u('TWG Warranty Services, Inc.', 'Brazil', '8', 'Priya Raman', 'No', 'Regular', 'US-2001 Finance', 'No')],\n    'uk.worker@rbac-test.example': [terminated: false, attributes: u('Assurant, Inc.', 'United Kingdom', '15', 'Priya Raman', 'Yes', 'Regular', 'US-2002 Technology', 'No')],\n    'aditya.deshmukh@unifyapps.com': [terminated: false, attributes: u('Assurant Services Canada Inc.', 'Canada', '6', 'Priya Raman', 'No', 'Regular', 'CA-4001 Claims', 'No')],\n    'chitra.agrawal@unifyapps.com': [terminated: false, attributes: u('American Bankers Insurance Company of Florida', 'Mexico', '11', 'Subhashish Sengupta', 'Yes', 'Fixed Term', 'MX-5001 Operations', 'Yes')],\n    'riyan.shaikh@unifyapps.com': [terminated: false, attributes: u('American Bankers Insurance Company of Florida', 'Brazil', '4', 'Martin Alvarez', 'No', 'Intern', 'IN-3001 Technology', 'No')],\n    'anuj.singh@unifyapps.com': [terminated: false, attributes: u('Assurant, Inc.', 'United States of America', '7', 'Laura Fernandez', 'No', 'Contractor', 'US-2001 Finance', 'No')]\n  ]\n  // Admin emails (environment variable RBAC_ADMIN_EMAILS, comma-separated, read at run time) answer as us.worker,\n  // so an admin testing the app sees no AR document as a regular user.\n  def adminRaw = binding.hasVariable('adminEmails') ? binding.getVariable('adminEmails') : null\n  def admins = (adminRaw == null ? '' : adminRaw.toString()).split(',').collect { it.trim().toLowerCase() }.findAll { it }\n  def hit = admins.contains(key) ? [terminated: false, attributes: usWorker] : directory.get(key)\n  if (hit == null) {\n    out = [found: false, terminated: false, attributes: [:]]\n  } else {\n    out = [found: true, terminated: (hit.terminated == true), attributes: new LinkedHashMap(hit.attributes)]\n  }\n} catch (Exception e) {\n  throw new IllegalStateException('RBAC_USER_LOOKUP_FAILED: ' + e.getClass().getSimpleName())\n}\nresult = out",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        email: t.email,
        adminEmails: ENV.RBAC_ADMIN_EMAILS,
      },
    }, { disableLogging: false });
    // Return the result
    return {
      found: mockUserDirectoryLookup.result.found,
      attributes: mockUserDirectoryLookup.result.attributes,
      terminated: mockUserDirectoryLookup.result.terminated,
    };
  },
);
