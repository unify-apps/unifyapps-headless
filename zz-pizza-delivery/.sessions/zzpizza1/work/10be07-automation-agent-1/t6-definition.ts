import { automation, callable, op, TRIGGER, and, eq, missing, or } from "@ua/automations";

export default automation(
  {
    name: "zz-pizza-order-status",
    description: "Moves one zz-pizza order forward through placed -> preparing -> out_for_delivery -> delivered. Refuses a backwards or repeated move, and any status outside those four, with a clear message.",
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
          ok: {
            type: "boolean",
            description: "True only when the order was moved.",
          },
          orderId: {
            type: "string",
          },
          previousStatus: {
            type: "string",
            description: "Status the order held before this call.",
          },
          status: {
            type: "string",
            description: "Status on the order after this call.",
          },
          message: {
            type: "string",
            description: "Plain-language outcome.",
          },
        },
      },
      setup: {
        type: "object",
        properties: {
          orderId: {
            type: "string",
            description: "Id of the zz-pizza-orders record to move.",
          },
          targetStatus: {
            type: "string",
            description: "One of placed, preparing, out_for_delivery, delivered.",
          },
        },
        required: [
          "orderId",
          "targetStatus",
        ],
      },
    }),
  },
  (t) => {
    // Read the order the caller named
    const readTheOrderThe = op("storage_by_unifyapps", "storage_by_unifyapps_get_record_by_id", {
      object_type: "obj_4dia4",
      includeRoleMappings: false,
      includeCurrentUserPermissions: false,
      translationsOption: "DEFAULT",
      id: t.orderId,
      readThroughSessionVariables: false,
    }, { disableLogging: false });
    // Nothing to move when the order does not exist.
    if (and(
      missing(readTheOrderThe.id),
    )) {
      // Callable
      return {
        ok: false,
        orderId: t.orderId,
        previousStatus: "",
        status: "",
        message: "Order not found.",
      };
    } else {
      // Condition
      if (and(
        or(
          or(
            eq(t.targetStatus, "placed"),
            eq(t.targetStatus, "preparing"),
          ),
          or(
            eq(t.targetStatus, "out_for_delivery"),
            eq(t.targetStatus, "delivered"),
          ),
        ),
        and(
          or(
            or(
              eq(readTheOrderThe.properties.status, "placed"),
              eq(readTheOrderThe.properties.status, "preparing"),
            ),
            or(
              eq(readTheOrderThe.properties.status, "out_for_delivery"),
              eq(readTheOrderThe.properties.status, "delivered"),
            ),
          ),
          or(
            and(
              eq(readTheOrderThe.properties.status, "placed"),
              or(
                or(
                  eq(t.targetStatus, "preparing"),
                  eq(t.targetStatus, "out_for_delivery"),
                ),
                eq(t.targetStatus, "delivered"),
              ),
            ),
            or(
              and(
                eq(readTheOrderThe.properties.status, "preparing"),
                or(
                  eq(t.targetStatus, "out_for_delivery"),
                  eq(t.targetStatus, "delivered"),
                ),
              ),
              and(
                eq(readTheOrderThe.properties.status, "out_for_delivery"),
                eq(t.targetStatus, "delivered"),
              ),
            ),
          ),
        ),
      )) {
        // Set the order's new status
        op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
          recordId: t.orderId,
          writeThroughSessionVariables: false,
          object_type: "obj_4dia4",
          skipIfBlank: false,
          skipPermissionCheck: false,
          updateFields: [
            {
              fieldName: "properties.status",
              actionType: "SET",
              setValue: t.targetStatus,
            },
          ],
          skipSchemaValidation: true,
          unsetIfNull: false,
        }, { disableLogging: false });
        // Callable
        return {
          ok: true,
          orderId: t.orderId,
          previousStatus: readTheOrderThe.properties.status,
          status: t.targetStatus,
          message: "Order status updated.",
        };
      } else {
        // Condition
        if (or(
          or(
            eq(t.targetStatus, "placed"),
            eq(t.targetStatus, "preparing"),
          ),
          or(
            eq(t.targetStatus, "out_for_delivery"),
            eq(t.targetStatus, "delivered"),
          ),
        )) {
          // The target was one of the four, so the refusal is about the move itself.
          return {
            ok: false,
            orderId: t.orderId,
            previousStatus: readTheOrderThe.properties.status,
            status: readTheOrderThe.properties.status,
            message: "Refused: an order only moves forward through placed, preparing, out_for_delivery, delivered.",
          };
        } else {
          // The target is not one of the four statuses.
          return {
            ok: false,
            orderId: t.orderId,
            previousStatus: readTheOrderThe.properties.status,
            status: readTheOrderThe.properties.status,
            message: "Refused: target status must be one of placed, preparing, out_for_delivery, delivered.",
          };
        }
      }
    }
  },
);
