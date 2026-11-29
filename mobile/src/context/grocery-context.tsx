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

type State = { lists: GroceryList[] };

type Action =
  | { type: 'create_list'; id: string; name: string }
  | { type: 'rename_list'; id: string; name: string }
  | { type: 'delete_list'; id: string };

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
      return {
        lists: state.lists.map((l) => (l.id === action.id ? { ...l, name: action.name } : l)),
      };
    case 'delete_list':
      return { lists: state.lists.filter((l) => l.id !== action.id) };
  }
}

type GroceryContextValue = {
  lists: GroceryList[];
  createList: (name: string) => string;
  renameList: (id: string, name: string) => void;
  deleteList: (id: string) => void;
};

const GroceryContext = createContext<GroceryContextValue | null>(null);

export function GroceryProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { lists: [] });

  const value: GroceryContextValue = {
    lists: state.lists,
    createList: (name) => {
      const id = `list-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      dispatch({ type: 'create_list', id, name });
      return id;
    },
    renameList: (id, name) => dispatch({ type: 'rename_list', id, name }),
    deleteList: (id) => dispatch({ type: 'delete_list', id }),
  };

  return <GroceryContext.Provider value={value}>{children}</GroceryContext.Provider>;
}

export function useGrocery(): GroceryContextValue {
  const ctx = useContext(GroceryContext);
  if (!ctx) throw new Error('useGrocery must be used inside <GroceryProvider>');
  return ctx;
}