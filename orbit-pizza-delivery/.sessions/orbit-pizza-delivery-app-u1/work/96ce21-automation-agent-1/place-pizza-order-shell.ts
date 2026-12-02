import { automation, callable } from "@ua/automations";

// Contract shell for Place Pizza Order.
// A caller (the Orbit Pizza Delivery app) sends the cart and the delivery details and
// expects the order code, the order status, the order total and how many items were ordered.
// The body is a typed stub: every result key is returned with a value of its declared type.
// The logic task replaces this body with the real pricing, order and order-item writes.
export default automation(
  {
    name: "Place Pizza Order",
    description:
      "Places a pizza order: prices each cart line from the menu, writes the order and its order items and returns the order code, status, total and item count.",
    trigger: callable({
      setup: {
        type: "object",
        properties: {
          customerName: { type: "string", title: "Customer Name" },
          phone: { type: "string", title: "Phone" },
          address: { type: "string", title: "Address" },
          notes: { type: "string", title: "Notes" },
          items: {
            type: "array",
            title: "Items",
            items: {
              type: "object",
              properties: {
                itemId: { type: "string", title: "Item Id" },
                quantity: { type: "integer", title: "Quantity" },
              },
              required: ["itemId", "quantity"],
            },
          },
        },
        required: ["customerName", "phone", "address", "items"],
      },
      result: {
        type: "object",
        properties: {
          orderCode: { type: "string", title: "Order Code" },
          status: { type: "string", title: "Status" },
          total: { type: "number", title: "Total" },
          itemCount: { type: "integer", title: "Item Count" },
        },
        required: ["orderCode", "status", "total", "itemCount"],
      },
    }),
  },
  (t) => {
    // Stub: no reads and no writes yet. Returns one typed value per declared result.
    // `status` is the order status code the Pizza Order object stores.
    return {
      orderCode: "",
      status: "placed",
      total: 0,
      itemCount: 0,
    };
  },
);
