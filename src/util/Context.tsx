import type { User } from '../type';
import { createContext } from 'react';

export const UserContext = createContext<User | null>(null);
export const SendParameterContext = createContext<string>('');
