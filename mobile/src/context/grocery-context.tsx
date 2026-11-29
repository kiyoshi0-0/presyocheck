// src/context/grocery-context.tsx
// Holds the user's grocery lists in memory. Replaced by Supabase in a later phase.
import { createContext, useContext, useReducer, type ReactNode } from 'react';

export type GroceryItem = {
  id: string;
  productId: string | null; // set when the item is a known product
  customName: string | null; // set when the user typed their own item
  quantity: number;
  note: string;
  purchased: boolean;
  actualPrice: number | null; // what the user really paid (optional)
};

export type GroceryList = {
  id: string;
  name: string;
  createdAt: number;
  items: GroceryItem[];
};

export type ItemChanges = Partial<
  Pick<GroceryItem, 'quantity' | 'note' | 'purchased' | 'actualPrice'>
>;

export type NewItemInput = { productId?: string; customName?: string; quantity?: number };

type State = { lists: GroceryList[] };

type Action =
  | { type: 'create_list'; id: string; name: string }
  | { type: 'rename_list'; id: string; name: string }
  | { type: 'delete_list'; id: string }
  | { type: 'add_item'; listId: string; item: GroceryItem }
  | { type: 'update_item'; listId: string; itemId: string; changes: ItemChanges }
  | { type: 'remove_item'; listId: string; itemId: string };

const MAX_QUANTITY = 99;

function clampQuantity(q: number): number {
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(q)));
}

// Applies a change to exactly one list and leaves the others untouched.
function updateList(state: State, listId: string, change: (l: GroceryList) => GroceryList): State {
  return { lists: state.lists.map((l) => (l.id === listId ? change(l) : l)) };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'create_list':
      return {
        lists: [
          { id: action.id, name: action.name, createdAt: Date.now(), items: [] },
          ...state.lists,
        ],
      };
    case 'rename_list':
      return updateList(state, action.id, (l) => ({ ...l, name: action.name }));
    case 'delete_list':
      return { lists: state.lists.filter((l) => l.id !== action.id) };
    case 'add_item':
      return updateList(state, action.listId, (list) => {
        // Adding a product that's already on the list increases its quantity instead.
        const existing = action.item.productId
          ? list.items.find((i) => i.productId === action.item.productId)
          : undefined;
        if (existing) {
          return {
            ...list,
            items: list.items.map((i) =>
              i.id === existing.id
                ? { ...i, quantity: clampQuantity(i.quantity + action.item.quantity) }
                : i,
            ),
          };
        }
        return { ...list, items: [...list.items, action.item] };
      });
    case 'update_item':
      return updateList(state, action.listId, (list) => ({
        ...list,
        items: list.items.map((i) => {
          if (i.id !== action.itemId) return i;
          const next = { ...i, ...action.changes };
          next.quantity = clampQuantity(next.quantity);
          return next;
        }),
      }));
    case 'remove_item':
      return updateList(state, action.listId, (list) => ({
        ...list,
        items: list.items.filter((i) => i.id !== action.itemId),
      }));
  }
}

type GroceryContextValue = {
  lists: GroceryList[];
  createList: (name: string) => string;
  renameList: (id: string, name: string) => void;
  deleteList: (id: string) => void;
  addItem: (listId: string, input: NewItemInput) => void;
  updateItem: (listId: string, itemId: string, changes: ItemChanges) => void;
  removeItem: (listId: string, itemId: string) => void;
};

const GroceryContext = createContext<GroceryContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export function GroceryProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { lists: [] });

  const value: GroceryContextValue = {
    lists: state.lists,
    createList: (name) => {
      const id = makeId('list');
      dispatch({ type: 'create_list', id, name });
      return id;
    },
    renameList: (id, name) => dispatch({ type: 'rename_list', id, name }),
    deleteList: (id) => dispatch({ type: 'delete_list', id }),
    addItem: (listId, input) =>
      dispatch({
        type: 'add_item',
        listId,
        item: {
          id: makeId('item'),
          productId: input.productId ?? null,
          customName: input.customName ?? null,
          quantity: clampQuantity(input.quantity ?? 1),
          note: '',
          purchased: false,
          actualPrice: null,
        },
      }),
    updateItem: (listId, itemId, changes) =>
      dispatch({ type: 'update_item', listId, itemId, changes }),
    removeItem: (listId, itemId) => dispatch({ type: 'remove_item', listId, itemId }),
  };

  return <GroceryContext.Provider value={value}>{children}</GroceryContext.Provider>;
}

export function useGrocery(): GroceryContextValue {
  const ctx = useContext(GroceryContext);
  if (!ctx) throw new Error('useGrocery must be used inside <GroceryProvider>');
  return ctx;
}