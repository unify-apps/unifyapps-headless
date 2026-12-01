import { automation, callable, op } from "@ua/automations";

export default automation(
  {
    name: "zz af ticket graph search",
    description: "Read-only OpenCypher query over the zz af ticket graph.",
    trigger: callable({
      setup: {
        type: "object",
        properties: {
          cypherQuery: { type: "string" },
        },
        required: ["cypherQuery"],
      },
      result: {
        type: "object",
        properties: {
          objects: { type: "array", items: { type: "object" } },
          success: { type: "boolean" },
          errorMessage: { type: "string" },
        },
      },
    }),
  },
  (t) => {
    const result = op(
      "mdm_by_unifyapps",
      "mdm_by_unifyapps_execute_opencypher_query",
      {
        modelId: "6b0ecea76169ec11745b4a67",
        query: t.cypherQuery,
        skipRBAC: false,
      },
      { connectionId: "6b0ecea79d2d4478ce0a3ccf" },
    );

    return {
      objects: result.objects,
      success: result.success,
      errorMessage: result.errorMessage,
    };
  },
);