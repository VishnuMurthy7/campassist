import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetDb } = vi.hoisted(() => ({ mockGetDb: vi.fn() }));

vi.mock("./db", async importOriginal => ({
  ...(await importOriginal<typeof import("./db")>()),
  getDb: mockGetDb,
}));

import { appRouter } from "./routers";

function caller(admin = { id: 7, email: "admin@example.test", collegeId: 71, collegeName: "Scoped College", collegeCode: "Ab12Cd34Ef" }) {
  return appRouter.createCaller({
    admin,
    req: { protocol: "https", headers: {}, get: () => "localhost" },
    res: { clearCookie: vi.fn(), cookie: vi.fn() },
    user: null,
  } as any);
}

describe("administrator registration and request procedure integration", () => {
  beforeEach(() => mockGetDb.mockReset());

  it("rejects an existing college name before it can create an account for a different email", async () => {
    const limit = vi.fn().mockResolvedValue([{ id: 19 }]);
    const db = { select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit })) })) })) };
    mockGetDb.mockResolvedValue(db);

    await expect(caller().adminAuth.register({ collegeName: "Existing College", email: "different@example.test", password: "Validation1" })).rejects.toMatchObject({
      code: "CONFLICT",
      message: "College name already exists",
    });
    expect(db.select).toHaveBeenCalledTimes(1);
  });

  it("blocks a delete when the selected request is outside the signed-in administrator's college", async () => {
    const limit = vi.fn().mockResolvedValue([]);
    const deleteWhere = vi.fn();
    const db = {
      select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit })) })) })),
      delete: vi.fn(() => ({ where: deleteWhere })),
    };
    mockGetDb.mockResolvedValue(db);

    await expect(caller().admin.complaints.delete({ id: 884 })).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "This request does not belong to your college.",
    });
    expect(db.delete).not.toHaveBeenCalled();
  });

  it("blocks a rejected-status update when the selected request is outside the signed-in administrator's college", async () => {
    const limit = vi.fn().mockResolvedValue([]);
    const updateWhere = vi.fn();
    const db = {
      select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit })) })) })),
      update: vi.fn(() => ({ set: vi.fn(() => ({ where: updateWhere })) })),
    };
    mockGetDb.mockResolvedValue(db);

    await expect(caller().admin.complaints.update({ id: 886, status: "rejected", adminNotes: "Outside college" })).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "This request does not belong to your college.",
    });
    expect(db.update).not.toHaveBeenCalled();
  });

  it("stores a rejected status only after confirming the request belongs to the signed-in administrator's college", async () => {
    const limit = vi.fn().mockResolvedValue([{ id: 887 }]);
    const updateWhere = vi.fn().mockResolvedValue(undefined);
    const set = vi.fn(() => ({ where: updateWhere }));
    const db = {
      select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit })) })) })),
      update: vi.fn(() => ({ set })),
    };
    mockGetDb.mockResolvedValue(db);

    await expect(caller().admin.complaints.update({ id: 887, status: "rejected", adminNotes: "Not eligible" })).resolves.toEqual({ success: true });
    expect(set).toHaveBeenCalledWith({ status: "rejected", adminNotes: "Not eligible" });
    expect(updateWhere).toHaveBeenCalledTimes(1);
  });

  it("deletes only a request confirmed as belonging to the signed-in administrator's college", async () => {
    const limit = vi.fn().mockResolvedValue([{ id: 885 }]);
    const deleteWhere = vi.fn().mockResolvedValue(undefined);
    const db = {
      select: vi.fn(() => ({ from: vi.fn(() => ({ where: vi.fn(() => ({ limit })) })) })),
      delete: vi.fn(() => ({ where: deleteWhere })),
    };
    mockGetDb.mockResolvedValue(db);

    await expect(caller().admin.complaints.delete({ id: 885 })).resolves.toEqual({ success: true });
    expect(db.delete).toHaveBeenCalledTimes(1);
    expect(deleteWhere).toHaveBeenCalledTimes(1);
  });
});
