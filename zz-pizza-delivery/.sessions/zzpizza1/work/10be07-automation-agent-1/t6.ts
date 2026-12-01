import { and, automation, callable, eq, missing, op, or } from "@ua/automations";

// zz-pizza-orders, created by t2. Fields are named `properties.<field>` in a filter.
const ORDERS_OBJECT = "obj_4dia4";

export default automation(
  {
    name: "zz-pizza-order-status",
    description:
      "Moves one zz-pizza order forward through placed -> preparing -> out_for_delivery -> delivered. Refuses a backwards or repeated move, and any status outside those four, with a clear message.",
    trigger: callable({
      setup: {
        type: "object",
        properties: {
          orderId: { type: "string", description: "Id of the zz-pizza-orders record to move." },
          targetStatus: {
            type: "string",
            description: "One of placed, preparing, out_for_delivery, delivered.",
          },
        },
        required: ["orderId", "targetStatus"],
      },
      result: {
        type: "object",
        properties: {
          ok: { type: "boolean", description: "True only when the order was moved." },
          orderId: { type: "string" },
          previousStatus: { type: "string", description: "Status the order held before this call." },
          status: { type: "string", description: "Status on the order after this call." },
          message: { type: "string", description: "Plain-language outcome." },
        },
      },
    }),
  },
  (t) => {
    // Read the order once, by its id. A read by id needs no index.
    // Read the order the caller named
    const order = op("storage_by_unifyapps", "storage_by_unifyapps_get_record_by_id", {
      object_type: ORDERS_OBJECT,
      id: t.orderId,
    });

    // Nothing to move when the order does not exist.
    if (missing(order.id)) {
      return {
        ok: false,
        orderId: t.orderId,
        previousStatus: "",
        status: "",
        message: "Order not found.",
      };
    } else if (
      // The target is valid AND the stored status is valid AND the move is forward.
      and(
        or(
          or(eq(t.targetStatus, "placed"), eq(t.targetStatus, "preparing")),
          or(eq(t.targetStatus, "out_for_delivery"), eq(t.targetStatus, "delivered")),
        ),
        and(
          or(
            or(eq(order.properties.status, "placed"), eq(order.properties.status, "preparing")),
            or(eq(order.properties.status, "out_for_delivery"), eq(order.properties.status, "delivered")),
          ),
          // Forward only: the target sits later in the list than the status held now.
          or(
            and(
              eq(order.properties.status, "placed"),
              or(
                or(eq(t.targetStatus, "preparing"), eq(t.targetStatus, "out_for_delivery")),
                eq(t.targetStatus, "delivered"),
              ),
            ),
            or(
              and(
                eq(order.properties.status, "preparing"),
                or(eq(t.targetStatus, "out_for_delivery"), eq(t.targetStatus, "delivered")),
              ),
              and(eq(order.properties.status, "out_for_delivery"), eq(t.targetStatus, "delivered")),
            ),
          ),
        ),
      )
    ) {
      // Write the new status on the order. Patch only this field.
      // Set the order's new status
      op("storage_by_unifyapps", "storage_by_unifyapps_update_record_fields_by_id", {
        object_type: ORDERS_OBJECT,
        recordId: t.orderId,
        updateFields: [{ fieldName: "properties.status", actionType: "SET", setValue: t.targetStatus }],
      });

      return {
        ok: true,
        orderId: t.orderId,
        previousStatus: order.properties.status,
        status: t.targetStatus,
        message: "Order status updated.",
      };
    } else if (
      or(
        or(eq(t.targetStatus, "placed"), eq(t.targetStatus, "preparing")),
        or(eq(t.targetStatus, "out_for_delivery"), eq(t.targetStatus, "delivered")),
      )
    ) {
      // The target was one of the four, so the refusal is about the move itself.
      return {
        ok: false,
        orderId: t.orderId,
        previousStatus: order.properties.status,
        status: order.properties.status,
        message: "Refused: an order only moves forward through placed, preparing, out_for_delivery, delivered.",
      };
    } else {
      // The target is not one of the four statuses.
      return {
        ok: false,
        orderId: t.orderId,
        previousStatus: order.properties.status,
        status: order.properties.status,
        message: "Refused: target status must be one of placed, preparing, out_for_delivery, delivered.",
      };
    }
  },
);
