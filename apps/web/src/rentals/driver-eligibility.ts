// Public, non-identifying business failures. SQL remains the authority.
export const driverSqlFailures = {
  P4L01: "primary-licence-expired", P4L02: "secondary-licence-expired",
  P4L03: "primary-licence-incomplete", P4L04: "secondary-licence-incomplete",
  P4L05: "primary-licence-period", P4L06: "secondary-licence-period",
  P4L07: "primary-licence-extension", P4L08: "secondary-licence-extension",
} as const;
export type DriverFailure = typeof driverSqlFailures[keyof typeof driverSqlFailures];
export function driverFailure(sqlState: string): DriverFailure | undefined {
  return Object.hasOwn(driverSqlFailures, sqlState) ? driverSqlFailures[sqlState as keyof typeof driverSqlFailures] : undefined;
}
export function isDriverFailure(code: string): code is DriverFailure {
  return (Object.values(driverSqlFailures) as string[]).includes(code);
}
