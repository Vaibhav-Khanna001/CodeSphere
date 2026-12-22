import { createContext, useContext } from 'react';

export const UserContext = createContext({ userRole: null, isAdmin: false, signOut: () => {} });

export const useUser = () => useContext(UserContext);
