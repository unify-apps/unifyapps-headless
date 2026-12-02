import { automation, callable, op, TRIGGER, and, each, eq } from "@ua/automations";

export default automation(
  {
    name: "Assurant RBAC | Normalize Attributes",
    description: "Normalizes an access rule (RULE mode: canonical rule, groupKey and groupId) or a user's attributes (USER mode) against the attribute list read from every Assurant RBAC | Field Catalogue record. Reads the catalogue only; writes nothing. Fails with an RBAC_* code.",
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
          rule: {
            type: "object",
            title: "Rule",
          },
          groupKey: {
            type: "string",
            title: "Group Key",
          },
          groupId: {
            type: "string",
            title: "Group Id",
          },
          attributeCount: {
            type: "number",
            title: "Attribute Count",
          },
          attributes: {
            type: "object",
            title: "Attributes",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          mode: {
            type: "string",
            enum: [
              "RULE",
              "USER",
            ],
            title: "Mode",
          },
          data: {
            type: "object",
            title: "Data",
          },
          public: {
            type: "boolean",
            title: "Public",
          },
        },
        required: [
          "mode",
          "data",
        ],
      },
    }),
  },
  (t) => {
    let fetchOnePageOf;

    // Paging state for the Field Catalogue read; an empty cursor asks for the first page
    const pagingStateForThe = op("variable_by_unifyapps", "variable_by_unifyapps_create_variables", {
      cursor: "",
      hasMore: true,
    }, { disableLogging: false });
    // Every Field Catalogue record, collected across pages
    const everyFieldCatalogueRecord = op("variable_by_unifyapps", "variable_by_unifyapps_create_list", {
      createList: {
        "ua:type": "mappedArray",
      },
      "ua:title": "catalogue",
      "ua:list_type": "OBJECT",
    }, { disableLogging: false });
    // While the Field Catalogue has more pages
    while (each(and(
      eq(pagingStateForThe.hasMore, true),
    ), {
      captureIterations: true,
    })) {
      try {
        // Fetch one page of Field Catalogue records, only the fields the normalizer reads
        fetchOnePageOf = op("storage_by_unifyapps", "storage_by_unifyapps_fetch_records", {
          shouldSearchInAnalyticsStore: false,
          object_type: "OBJ_rbac_field_catalogue",
          includeRoleMappings: false,
          includeCurrentUserPermissions: false,
          sortBy: [
            {
              field: "id",
              order: "ASC",
            },
          ],
          translationsOption: "DEFAULT",
          page: {
            paginateBy: "CURSOR",
            limit: 500,
            cursor: pagingStateForThe.cursor,
          },
          numberOfRecordsToFetch: "MULTIPLE",
          readThroughSessionVariables: false,
          fields: [
            "properties.fieldKey",
            "properties.aliases",
            "properties.derivedFrom",
            "properties.bands",
          ],
        }, { disableLogging: false });
        // Append the page's records
        op("variable_by_unifyapps", "variable_by_unifyapps_add_items_to_list", {
          captureAddedItems: false,
          insertLocation: "END",
          itemsToAdd: fetchOnePageOf.objects.map((v) => ({
            fieldKey: v.properties.fieldKey,
            aliases: v.properties.aliases,
            derivedFrom: v.properties.derivedFrom,
            bands: v.properties.bands,
          })),
          listName: everyFieldCatalogueRecord.items[0],
        }, { disableLogging: false });
        // Move the cursor forward
        op("variable_by_unifyapps", "variable_by_unifyapps_update_variables", {
          variables: [
            {
              source: pagingStateForThe.cursor,
              value: fetchOnePageOf.cursor.next,
            },
            {
              source: pagingStateForThe.hasMore,
              value: fetchOnePageOf.hasMore,
            },
          ],
        }, { disableLogging: false });
      } catch {
        // The Field Catalogue could not be read: fail the run with RBAC_CONFIG_INVALID
        op("code_by_unifyapps", "code_by_unifyapps_groovy", {
          output: {
            type: "object",
            properties: {},
          },
          input: {
            type: "object",
            properties: {},
          },
          code: "throw new IllegalStateException('RBAC_CONFIG_INVALID: the Field Catalogue could not be read')",
          compile_static: false,
          captureStdOutput: false,
          parameters: {},
        }, { disableLogging: false });
      }
    }
    // Normalize the input against the Field Catalogue attribute list; any failure throws an RBAC_* code and fails the run
    const normalizeTheInputAgainst = op("code_by_unifyapps", "code_by_unifyapps_groovy", {
      output: {
        type: "object",
        properties: {
          mode: {
            type: "string",
            title: "Mode",
          },
          rule: {
            type: "object",
            title: "Rule",
          },
          groupKey: {
            type: "string",
            title: "Group Key",
          },
          groupId: {
            type: "string",
            title: "Group Id",
          },
          attributeCount: {
            type: "number",
            title: "Attribute Count",
          },
          attributes: {
            type: "object",
            title: "Attributes",
          },
        },
      },
      input: {
        type: "object",
        properties: {
          modeIn: {
            type: "string",
            title: "Mode",
          },
          dataIn: {
            type: "object",
            title: "Data",
          },
          isPublic: {
            type: "boolean",
            title: "Public",
          },
          catalogue: {
            type: "array",
            title: "Field Catalogue records",
            items: {
              type: "object",
            },
          },
        },
      },
      code: "import groovy.json.JsonSlurper\nimport java.security.MessageDigest\nimport java.time.LocalDate\nimport java.time.LocalDateTime\nimport java.time.OffsetDateTime\nimport java.time.Period\nimport java.time.ZoneOffset\n\n// Never print attribute values: this script writes nothing to stdout.\ndef value = { String name -> binding.hasVariable(name) ? binding.getVariable(name) : null }\ndef fail = { String code, String detail -> throw new IllegalArgumentException((code + ': ' + detail).toString()) }\ndef norm = { v -> v == null ? '' : v.toString().trim().toLowerCase() }\ndef sha = { String s -> MessageDigest.getInstance('SHA-256').digest(s.getBytes('UTF-8')).collect { b -> String.format('%02x', (b as int) & 0xff) }.join('') }\n\n// 1. The mode\ndef mode = value('modeIn')?.toString()?.trim()?.toUpperCase() ?: ''\nif (!(mode in ['RULE', 'USER'])) fail('RBAC_INVALID_INPUT', 'mode must be RULE or USER')\n\n// 2. The attribute list, from every Field Catalogue record\ndef bad = { String detail -> fail('RBAC_CONFIG_INVALID', detail) }\ndef asMap = { v ->\n  if (v instanceof Map) return v\n  if (v instanceof String && v.trim().startsWith('{')) {\n    try {\n      def p = new JsonSlurper().parseText(v)\n      if (p instanceof Map) return p\n    } catch (Exception e) { }\n  }\n  return null\n}\ndef asList = { v ->\n  if (v instanceof Collection) return (v as List)\n  if (v instanceof String && v.trim().startsWith('[')) {\n    try {\n      def p = new JsonSlurper().parseText(v)\n      if (p instanceof Collection) return (p as List)\n    } catch (Exception e) { }\n  }\n  return null\n}\ndef isBlank = { v -> v == null || (v instanceof String && v.trim().isEmpty()) }\ndef records = value('catalogue')\nif (isBlank(records)) fail('RBAC_CONFIG_MISSING', 'the Field Catalogue has no records')\nrecords = asList(records)\nif (records == null) bad('the Field Catalogue records could not be read')\nif (records.isEmpty()) fail('RBAC_CONFIG_MISSING', 'the Field Catalogue has no records')\ndef attrs = [:]\ndef position = 0\nrecords.each { rec ->\n  position++\n  def r = asMap(rec)\n  def props = (r != null && r.properties instanceof Map) ? r.properties : r\n  if (props == null) bad(('Field Catalogue record ' + position + ' could not be read').toString())\n  def name = (props.fieldKey instanceof Map || props.fieldKey instanceof Collection) ? '' : norm(props.fieldKey)\n  if (!name) bad(('Field Catalogue record ' + position + ' has no fieldKey').toString())\n  if (attrs.containsKey(name)) bad(('Field Catalogue attribute \"' + name + '\" appears in more than one record').toString())\n  def aliases = [:]\n  if (!isBlank(props.aliases)) {\n    def am = asMap(props.aliases)\n    if (am == null) bad(('Field Catalogue record \"' + name + '\" has aliases that are not an object').toString())\n    am.each { ak, av -> aliases[norm(ak)] = norm(av) }\n  }\n  def derived = null\n  if (!isBlank(props.derivedFrom)) {\n    if (props.derivedFrom instanceof Map || props.derivedFrom instanceof Collection) bad(('Field Catalogue record \"' + name + '\" has a derivedFrom that is not text').toString())\n    derived = props.derivedFrom.toString().trim()\n  }\n  def bands = []\n  if (!isBlank(props.bands)) {\n    def bl = asList(props.bands)\n    if (bl == null) bad(('Field Catalogue record \"' + name + '\" has bands that are not a list').toString())\n    bands = bl\n  }\n  attrs[name] = [aliases: aliases, derivedFrom: derived ?: null, bands: bands]\n}\nif (attrs.isEmpty()) fail('RBAC_CONFIG_MISSING', 'the Field Catalogue has no records')\n\ndef normValue = { String attr, v ->\n  def s = norm(v)\n  if (!s) return ''\n  def a = attrs[attr].aliases\n  return a.containsKey(s) ? a[s] : s\n}\ndef readData = {\n  def d = value('dataIn')\n  if (d instanceof Map) return d\n  if (d instanceof String && d.trim().startsWith('{')) {\n    try {\n      def p = new JsonSlurper().parseText(d)\n      if (p instanceof Map) return p\n    } catch (Exception e) {\n      return null\n    }\n  }\n  return null\n}\ndef parseIsoDate = { v ->\n  if (v == null || v instanceof Map || v instanceof Collection) return null\n  def s = v.toString().trim()\n  if (!s) return null\n  try { return LocalDate.parse(s) } catch (Exception e) { }\n  try { return OffsetDateTime.parse(s).atZoneSameInstant(ZoneOffset.UTC).toLocalDate() } catch (Exception e) { }\n  try { return LocalDateTime.parse(s).toLocalDate() } catch (Exception e) { }\n  return null\n}\ndef pub = value('isPublic')\ndef isPublic = (pub instanceof Boolean) ? pub : (norm(pub) == 'true')\n\ndef answer = [mode: mode, rule: [:], groupKey: '', groupId: '', attributeCount: 0, attributes: [:]]\n\nif (mode == 'RULE') {\n  if (isPublic) {\n    answer.groupKey = '__public__'\n    answer.groupId = ('g_' + sha('__public__').substring(0, 16)).toString()\n  } else {\n    def data = readData()\n    if (data == null) fail('RBAC_INVALID_INPUT', 'data must be an object')\n    def rule = new TreeMap()\n    data.each { k, v ->\n      def name = norm(k)\n      if (!attrs.containsKey(name)) fail('RBAC_UNKNOWN_ATTRIBUTE', ('attribute \"' + name + '\" is not in the Field Catalogue').toString())\n      def items = (v instanceof Collection) ? (v as List) : [v]\n      def set = rule.containsKey(name) ? rule[name] : new TreeSet()\n      items.each { item ->\n        if (item instanceof Map || item instanceof Collection) fail('RBAC_INVALID_INPUT', ('attribute \"' + name + '\" has a value that is not text').toString())\n        def s = normValue(name, item)\n        if (s) set << s\n      }\n      rule[name] = set\n    }\n    def cleaned = new TreeMap()\n    rule.each { n, s ->\n      if (!s.isEmpty()) cleaned[n] = new ArrayList(s)\n    }\n    if (cleaned.isEmpty()) fail('RBAC_EMPTY_RULE', 'the rule has no attribute with a value')\n    def key = cleaned.collect { n, l -> n + '=[' + l.join(',') + ']' }.join('|').toString()\n    answer.rule = new LinkedHashMap(cleaned)\n    answer.groupKey = key\n    answer.groupId = ('g_' + sha(key).substring(0, 16)).toString()\n    answer.attributeCount = cleaned.size()\n  }\n} else {\n  def data = readData()\n  if (data == null) fail('RBAC_INVALID_INPUT', 'data must be an object')\n  def lowered = [:]\n  data.each { k, v -> lowered[norm(k)] = v }\n  def userAttrs = new TreeMap()\n  lowered.each { name, v ->\n    if (!attrs.containsKey(name)) return\n    if (v == null || v instanceof Map) return\n    if (v instanceof Collection) {\n      def set = new TreeSet()\n      v.each { i ->\n        if (!(i instanceof Map) && !(i instanceof Collection)) {\n          def s = normValue(name, i)\n          if (s) set << s\n        }\n      }\n      if (!set.isEmpty()) userAttrs[name] = new ArrayList(set)\n      return\n    }\n    def s = normValue(name, v)\n    if (s) userAttrs[name] = s\n  }\n  def today = LocalDate.now(ZoneOffset.UTC)\n  def sources = [] as Set\n  attrs.each { name, spec ->\n    if (!spec.derivedFrom) return\n    def src = norm(spec.derivedFrom)\n    sources << src\n    def dob = parseIsoDate(lowered[src])\n    if (dob == null || dob.isAfter(today)) return\n    def age = Period.between(dob, today).getYears()\n    def label = null\n    for (b in spec.bands) {\n      if (!(b instanceof Map)) continue\n      def okMin = (b.minAge == null) || (age >= (b.minAge as BigDecimal))\n      def okMax = (b.maxAge == null) || (age <= (b.maxAge as BigDecimal))\n      if (okMin && okMax) {\n        label = b.label\n        break\n      }\n    }\n    if (norm(label)) {\n      userAttrs[name] = norm(label)\n    } else {\n      userAttrs.remove(name)\n    }\n  }\n  sources.each { s -> userAttrs.remove(s) }\n  answer.attributes = new LinkedHashMap(userAttrs)\n}\n\nresult = answer",
      compile_static: false,
      captureStdOutput: false,
      parameters: {
        modeIn: t.mode,
        dataIn: t.data,
        isPublic: t.public,
        catalogue: everyFieldCatalogueRecord.items.map((v) => v),
      },
    }, { disableLogging: false });
    // USER mode answers the user's normalized attributes
    if (and(
      eq(normalizeTheInputAgainst.result.mode, "USER"),
    )) {
      // Callable
      return {
        attributes: normalizeTheInputAgainst.result.attributes,
      };
    }
    // RULE mode answers the canonical rule and its group
    return {
      rule: normalizeTheInputAgainst.result.rule,
      groupKey: normalizeTheInputAgainst.result.groupKey,
      groupId: normalizeTheInputAgainst.result.groupId,
      attributeCount: normalizeTheInputAgainst.result.attributeCount,
    };
  },
);
