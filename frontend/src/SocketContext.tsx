import React, { createContext, useContext } from 'react';

export type SocketProviderProps = {
  children: React.ReactNode;
};

type SocketContextValueType = {
  onlineFriends: Set<string>;
  friendsVersion: number;
  activeConversation: string | null;
  setActiveConversation: (username: string | null) => void;
};

export const SocketContext = createContext<SocketContextValueType | null>(null);

export function useSocket() {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error('useSocket not inside SocketProvider tags');
  }
  return context;
}
