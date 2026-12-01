export function parseStudentGroupSearch(query: string): number | null | undefined {
  const shortcut = query.trim().toLowerCase();
  if (shortcut === "sg") return null;

  const groupNumber = /^g([0-9]+)$/.exec(shortcut)?.[1];
  return groupNumber === undefined ? undefined : Number(groupNumber);
}
