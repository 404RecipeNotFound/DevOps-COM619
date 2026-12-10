import type { Ref } from 'vue'

export interface EditableListItem {
  id: string
}

//add, update, reorder and remove for any list of items with an id (ingredients, instructions, gallery images...)
//every change swaps in a new array instead of mutating the old one, so it works with defineModel and with props
export const useEditableList = <T extends EditableListItem>(items: Ref<T[]>) => {
  //takes several at once in one change: with defineModel the list only catches up once the parent re-renders,
  //so calling add for each one in a row would lose all but the last
  const add = (...added: T[]) => {
    items.value = [...items.value, ...added]
  }

  const update = (index: number, changes: Partial<T>) => {
    items.value = items.value.map((item, i) => (i === index ? { ...item, ...changes } : item))
  }

  const remove = (index: number) => {
    items.value = items.value.filter((_, i) => i !== index)
  }

  //moves the item at `from` so it ends up at `to`, anything out of range is ignored
  const move = (from: number, to: number) => {
    const length = items.value.length
    if (from === to || from < 0 || to < 0 || from >= length || to >= length) return

    const next = [...items.value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item as T)
    items.value = next
  }

  const moveUp = (index: number) => move(index, index - 1)
  const moveDown = (index: number) => move(index, index + 1)

  return { add, update, remove, move, moveUp, moveDown }
}
