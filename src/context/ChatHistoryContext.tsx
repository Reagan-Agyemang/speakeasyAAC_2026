import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { StorageService } from '../services/storage.service';
import { Message } from '../types/history';
import { useUser } from './UserContext';

interface ChatHistoryContextType {
  messages: Message[];
  addMessage: (text: string, sender: 'user' | 'listener', emoji?: string) => void;
  deleteMessage: (id: string) => void;
  clearHistory: () => void;
}

const ChatHistoryContext = createContext<ChatHistoryContextType>({
  messages: [],
  addMessage: () => {},
  deleteMessage: () => {},
  clearHistory: () => {},
});

export const useChatHistory = () => useContext(ChatHistoryContext);

export const ChatHistoryProvider = ({ children }: { children: ReactNode }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const { user } = useUser();

  useEffect(() => {
    const loadHistory = async () => {
      const history = await StorageService.getChatHistory(user?.uid);
      if (history && history.length > 0) {
        setMessages(history);
      }
    };
    loadHistory();
  }, [user?.uid]);

  const addMessage = async (text: string, sender: 'user' | 'listener', emoji?: string) => {
    const newMessage: Message = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      text,
      sender,
      timestamp: Date.now(),
      emoji,
    };
    
    // We add new messages to the end of the array (bottom of the chat)
    const updatedMessages = [...messages, newMessage];
    
    setMessages(updatedMessages);
    await StorageService.saveChatHistory(updatedMessages, user?.uid);
  };

  const deleteMessage = async (id: string) => {
    const updatedMessages = messages.filter(m => m.id !== id);
    setMessages(updatedMessages);
    await StorageService.saveChatHistory(updatedMessages, user?.uid);
  };

  const clearHistory = async () => {
    setMessages([]);
    await StorageService.clearChatHistory(user?.uid);
  };

  return (
    <ChatHistoryContext.Provider value={{ messages, addMessage, deleteMessage, clearHistory }}>
      {children}
    </ChatHistoryContext.Provider>
  );
};
