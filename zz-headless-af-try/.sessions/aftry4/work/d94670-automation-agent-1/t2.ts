import { automation, callable, op } from "@ua/automations";

export default automation(
  {
    name: "zz af chat ticket intake",
    description:
      "Callable intake for chat tickets: takes a title, creates exactly one zz_af_chat_ticket record with status new, and returns the created record id.",
    trigger: callable({
      setup: {
        type: "object",
        properties: {
          title: { type: "string", title: "Title" },
        },
        required: ["title"],
      },
      result: {
        type: "object",
        properties: {
          recordId: { type: "string", title: "Record Id" },
        },
        required: ["recordId"],
      },
    }),
  },
  (t) => {
    const ticket = op("storage_by_unifyapps", "storage_by_unifyapps_create_record", {
      object_type: "obj_wdeis",
      record: {
        title: t.title,
        status: "new",
      },
    });

    return { recordId: ticket.id };
  },
);
