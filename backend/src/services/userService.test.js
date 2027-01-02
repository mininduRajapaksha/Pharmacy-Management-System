import assert from "node:assert/strict";
import { test } from "node:test";

import { createUserService, getCalendarDayBounds } from "./userService.js";

const makeAdmin = (overrides = {}) => ({
  id: 12n,
  isActive: true,
  userRoles: [{ role: { code: "ADMIN", isActive: true } }],
  ...overrides,
});

function makeService({ user = makeAdmin(), blockers = [], admins = 2 } = {}) {
  const calls = [];
  const repository = {
    findById: async () => user,
    countActiveAdministrators: async () => admins,
    findDeletionBlockers: async () => blockers,
    deleteUser: async (id) => calls.push(["delete", String(id)]),
    countUsersLoggedInBetween: async (start, end) => {
      calls.push(["count", start, end]);
      return 0;
    },
  };
  const db = {
    $transaction: async (callback, options) => {
      calls.push(["transaction", options]);
      return callback(db);
    },
  };

  return { service: createUserService(repository, db), calls };
}

test("Colombo calendar-day bounds use a half-open local day", () => {
  const { start, end } = getCalendarDayBounds(
    new Date("2026-06-10T20:00:00.000Z"),
    "Asia/Colombo",
  );

  assert.equal(start.toISOString(), "2026-06-10T18:30:00.000Z");
  assert.equal(end.toISOString(), "2026-06-11T18:30:00.000Z");
});

test("signed-in-today count queries the full calendar day", async () => {
  const { service, calls } = makeService();
  const result = await service.getStatistics(new Date("2026-06-10T20:00:00.000Z"));

  assert.deepEqual(result, { signedInToday: 0 });
  assert.deepEqual(calls[0], [
    "count",
    new Date("2026-06-10T18:30:00.000Z"),
    new Date("2026-06-11T18:30:00.000Z"),
  ]);
});

test("permanent deletion rejects self-deletion", async () => {
  const { service, calls } = makeService();

  await assert.rejects(
    service.permanentlyDeleteUser("12", 12n),
    { statusCode: 403 },
  );
  assert.equal(calls.length, 0);
});

test("permanent deletion returns not found for a missing user", async () => {
  const { service } = makeService({ user: null });

  await assert.rejects(
    service.permanentlyDeleteUser("88", 99n),
    { statusCode: 404 },
  );
});

test("permanent deletion blocks protected historical references", async () => {
  const { service, calls } = makeService({ blockers: ["audit logs", "sales records"] });

  await assert.rejects(
    service.permanentlyDeleteUser("12", 99n),
    (error) => error.statusCode === 409 && /audit logs, sales records/.test(error.message),
  );
  assert.equal(calls.some(([type]) => type === "delete"), false);
});

test("permanent deletion blocks the last active administrator", async () => {
  const { service, calls } = makeService({ admins: 1 });

  await assert.rejects(
    service.permanentlyDeleteUser("12", 99n),
    (error) => error.statusCode === 409 && /last active administrator/.test(error.message),
  );
  assert.equal(calls.some(([type]) => type === "delete"), false);
});

test("unreferenced eligible account is deleted inside a serializable transaction", async () => {
  const { service, calls } = makeService({
    user: makeAdmin({ id: 12n, userRoles: [{ role: { code: "CASHIER", isActive: true } }] }),
  });

  assert.deepEqual(await service.permanentlyDeleteUser("12", 99n), { id: "12" });
  assert.deepEqual(calls[0], ["transaction", { isolationLevel: "Serializable" }]);
  assert.deepEqual(calls[1], ["delete", "12"]);
});
