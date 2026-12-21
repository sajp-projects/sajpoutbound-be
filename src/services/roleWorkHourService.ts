import prisma from '../config/prisma';
import {
  buildOutsideWorkHoursMessage,
  isWithinWorkHours,
  sortWorkHours,
  WorkHourWindow,
} from '../lib/workHours';

/**
 * Get a role's work hours ("jam kerja") setting.
 *
 * @param roleId Role ID
 * @returns The setting, or null when the role does not exist
 */
async function getWorkHours(roleId: string) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    select: {
      workHoursEnabled: true,
      workHours: {
        select: { id: true, dayOfWeek: true, startTime: true, endTime: true },
      },
    },
  });

  if (!role) return null;

  return {
    enabled: role.workHoursEnabled,
    windows: sortWorkHours(role.workHours),
  };
}

/**
 * Role work hours persistence and access checks.
 */
const roleWorkHourService = {
  getWorkHours,

  /**
   * Replace a role's work hours setting.
   *
   * @param roleId Role ID
   * @param enabled Whether the restriction is active
   * @param windows The full list of windows (replaces the existing ones)
   */
  async setWorkHours(roleId: string, enabled: boolean, windows: WorkHourWindow[]) {
    const jakartaTime = new Date();
    jakartaTime.setHours(jakartaTime.getHours() + 7);

    await prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id: roleId },
        data: { workHoursEnabled: enabled, updatedAt: jakartaTime },
      });

      await tx.roleWorkHour.deleteMany({ where: { roleId } });

      if (windows.length > 0) {
        await tx.roleWorkHour.createMany({
          data: windows.map((window) => ({
            roleId,
            dayOfWeek: window.dayOfWeek,
            startTime: window.startTime,
            endTime: window.endTime,
          })),
        });
      }
    });

    return getWorkHours(roleId);
  },

  /**
   * Check whether users of a role may use the system right now.
   * Roles without work hours enabled (or users without a role) are always allowed.
   *
   * @param roleId Role ID of the user
   * @returns allowed, plus a user-facing message when not allowed
   */
  async checkAccessNow(
    roleId: string | null | undefined,
  ): Promise<{ allowed: true } | { allowed: false; message: string }> {
    if (!roleId) return { allowed: true };

    const setting = await getWorkHours(roleId);

    if (!setting || !setting.enabled) return { allowed: true };

    const now = new Date();
    if (isWithinWorkHours(setting.windows, now)) return { allowed: true };

    return { allowed: false, message: buildOutsideWorkHoursMessage(setting.windows, now) };
  },
};

export default roleWorkHourService;
