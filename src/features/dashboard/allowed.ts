/** Whether someone with these platform permissions may see something that requires `permission`. */
export const allowed = (permission: string | undefined, permissions: readonly string[]) =>
  !permission || permissions.includes(permission);
