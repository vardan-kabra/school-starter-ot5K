// Staff: who could sit on an interview panel, and how many free periods they have.
App.register({
  id: "staff",
  title: "Staff",
  icon: "🧑‍🏫",
  render(root, data) {
    const free = (s) => Object.values(s.timetable).flat().filter((x) => x === null).length;
    root.append(
      App.header("Staff", "Possible interview panel members"),
      App.h("div", { class: "card" },
        App.table(
          [
            { label: "Name", value: (s) => s.name },
            { label: "Role", value: (s) => s.role },
            { label: "Subject", value: (s) => s.subject || "—" },
            { label: "Free periods / week", value: (s) => free(s), align: "right" },
            { label: "Email", value: (s) => s.email },
          ],
          data.staff
        ),
        App.h("p", { class: "muted", style: { marginTop: "10px" } },
          "Each person's weekly timetable is in data/staff.js (", App.h("code", {}, "timetable.Mon[0]"), " = period 1 on Monday; null means free).")
      )
    );
  },
});
