/**
 * The group palette every illustrated generator shares (people, buildings, ...), so a group
 * has one colour on its building and on its members.
 *
 * Six colours in prefix order, chosen so the first k stay apart for colour-blind viewers
 * (worst-case ΔEOK 0.145 across normal, deutan and protan vision). The identity tools give
 * them first seen first, so a new group never recolours an earlier one. Frozen: generators
 * hash other names onto this table and draw one `all` arc per entry, so it never changes
 * within their majors.
 */
export const GROUPS = { blue: '#4A4AE0', gold: '#DCA828', green: '#009059', pink: '#F45FBA', yellow: '#FBE000', purple: '#633086' } as const;
export type Group = keyof typeof GROUPS;
