export const SLIM_MEMBER_SELECT = {
  id: true,
  memberId: true,
  firstName: true,
  lastName: true,
  mobile: true,
  altMobile: true,
  email: true,
  status: true,
} as const;

export const SLIM_EMPLOYEE_SELECT = {
  id: true,
  employeeId: true,
  firstName: true,
  lastName: true,
  email: true,
  mobile: true,
  status: true,
  userId: true,
} as const;
