/**
 * Whether the small line under a way out is worth printing.
 *
 * The note is there to add what the label leaves out: which floor a lift
 * stops at, which street a door opens onto. When it only repeats the label
 * ("Into Number 14" over "Number 14") it is dropped.
 */
export function noteAdds(label: string, note: string): boolean {
  const plain = (text: string): string =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, '')
      .replace(/^(into|out to|to|the|a|an)\s+/, '')
      .trim();
  const a = plain(label);
  const b = plain(note);
  return b !== '' && !a.includes(b) && !b.includes(a);
}
