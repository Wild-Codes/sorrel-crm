// The <option> elements of a <select> that lists records by name.
export function Options({ items }: { items: { id: number; name: string }[] }) {
  return items.map((item) => (
    <option key={item.id} value={item.id}>
      {item.name}
    </option>
  ));
}
