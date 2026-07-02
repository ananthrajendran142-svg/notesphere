import React, { createContext, useContext, useState, useEffect } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [stompClient, setStompClient] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [typingUsers, setTypingUsers] = useState({}); // Key: noteId, Value: list of usernames typing

  useEffect(() => {
    if (!user) {
      if (stompClient) {
        stompClient.deactivate();
      }
      setConnected(false);
      return;
    }

    const socketUrl = 'http://localhost:8080/ws';
    const client = new Client({
      webSocketFactory: () => new SockJS(socketUrl, null, { withCredentials: true }),
      connectHeaders: {},
      debug: (str) => {
        // console.log('STOMP: ' + str);
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000
    });

    client.onConnect = (frame) => {
      setConnected(true);
      setStompClient(client);

      // Subscribe to user-specific real-time notifications
      client.subscribe('/user/queue/notifications', (message) => {
        if (message.body) {
          const newNotification = JSON.parse(message.body);
          setNotifications(prev => [newNotification, ...prev]);
        }
      });
    };

    client.onDisconnect = () => {
      setConnected(false);
      setStompClient(null);
    };

    client.activate();

    return () => {
      client.deactivate();
    };
  }, [user]);

  // Subscribe to a specific note's live changes and typing indicators
  const subscribeToNote = (noteId, onNoteUpdate, onTypingUpdate) => {
    if (!stompClient || !connected) return null;

    const noteSubscription = stompClient.subscribe(`/topic/notes/${noteId}`, (message) => {
      if (message.body) {
        const updatedNote = JSON.parse(message.body);
        onNoteUpdate(updatedNote);
      }
    });

    const typingSubscription = stompClient.subscribe(`/topic/notes/${noteId}/typing`, (message) => {
      if (message.body) {
        const payload = JSON.parse(message.body); // { userName: "...", isTyping: true/false }
        onTypingUpdate(payload);
      }
    });

    return () => {
      noteSubscription.unsubscribe();
      typingSubscription.unsubscribe();
    };
  };

  // Broadcast typing indicator
  const sendTypingStatus = (noteId, isTyping) => {
    if (!stompClient || !connected || !user) return;
    stompClient.publish({
      destination: `/topic/notes/${noteId}/typing`, // Can broadcast directly to topic for simplicity
      body: JSON.stringify({ userName: user.name, isTyping }),
    });
  };

  return (
    <SocketContext.Provider value={{
      stompClient,
      connected,
      notifications,
      setNotifications,
      subscribeToNote,
      sendTypingStatus
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
