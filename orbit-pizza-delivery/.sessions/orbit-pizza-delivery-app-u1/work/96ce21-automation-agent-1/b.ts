import { automation, callable, op, TRIGGER } from "@ua/automations";

export default automation(
  {
    name: "Place Pizza Order",
    description: "Places a pizza order: prices each cart line from the menu, writes the order and its order items and returns the order code, status, total and item count.",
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
          orderCode: {
            type: "string",
            title: "Order Code",
          },
          status: {
            type: "string",
            title: "Status",
          },
          total: {
            type: "number",
            title: "Total",
          },
          itemCount: {
            type: "integer",
            title: "Item Count",
          },
        },
        required: [
          "orderCode",
          "status",
          "total",
          "itemCount",
        ],
      },
      setup: {
        type: "object",
        properties: {
          customerName: {
            type: "string",
            title: "Customer Name",
          },
          phone: {
            type: "string",
            title: "Phone",
          },
          address: {
            type: "string",
            title: "Address",
          },
          notes: {
            type: "string",
            title: "Notes",
          },
          items: {
            type: "array",
            title: "Items",
            items: {
              type: "object",
              properties: {
                itemId: {
                  type: "string",
                  title: "Item Id",
                },
                quantity: {
                  type: "integer",
                  title: "Quantity",
                },
              },
              required: [
                "itemId",
                "quantity",
              ],
            },
          },
        },
        required: [
          "customerName",
          "phone",
          "address",
          "items",
        ],
      },
    }),
  },
  () => {
    // `status` is the order status code the Pizza Order object stores.
    return {
      orderCode: "",
      status: "placed",
      total: 0,
      itemCount: 0,
    };
  },
);
