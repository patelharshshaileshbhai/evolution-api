import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { ChatWindow } from '../components/ChatWindow';
import { SettingsModal } from '../components/SettingsModal';
import { Sidebar } from '../components/Sidebar';
import { useConfig } from '../context/ConfigContext';
import { useSocket } from '../context/SocketContext';
import { chatService, instanceService } from '../services/api';
import type { Chat as ChatType, Contact, InstanceParams, Template } from '../types';

export const ChatPage: React.FC = () => {
  const { isConfigured, instanceName } = useConfig();
  const { socket } = useSocket();
  const [chats, setChats] = useState<ChatType[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [instances, setInstances] = useState<InstanceParams[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatType | undefined>();
  const [isSettingsOpen, setIsSettingsOpen] = useState(!isConfigured);
  const [view, setView] = useState<'chats' | 'templates'>('chats');
  const [, setLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  const activeInstance = useMemo(() => {
    return instances.find((item) => item.name === instanceName);
  }, [instanceName, instances]);

  const selectedContact = useMemo(() => {
    if (!selectedChat) {
      return undefined;
    }

    return contacts.find((contact) => contact.remoteJid === selectedChat.remoteJid);
  }, [contacts, selectedChat]);

  const templatesSupported = activeInstance ? activeInstance.integration !== 'WHATSAPP-BAILEYS' : false;

  useEffect(() => {
    if (isConfigured) {
      void initializePage();
    } else {
      setIsSettingsOpen(true);
    }
  }, [isConfigured, instanceName]);

  useEffect(() => {
    if (!selectedChat) {
      return;
    }

    const refreshedSelection = chats.find((chat) => chat.remoteJid === selectedChat.remoteJid);
    if (refreshedSelection) {
      setSelectedChat(refreshedSelection);
    }
  }, [chats, selectedChat]);

  useEffect(() => {
    if (!socket || !instanceName) {
      return;
    }

    const refreshFromSocket = (event: { instance?: string }) => {
      if (event?.instance && event.instance !== instanceName) {
        return;
      }

      void loadChats();
      void loadContacts();
    };

    socket.on('messages.upsert', refreshFromSocket);
    socket.on('messages.update', refreshFromSocket);
    socket.on('chats.upsert', refreshFromSocket);
    socket.on('chats.update', refreshFromSocket);
    socket.on('contacts.upsert', refreshFromSocket);
    socket.on('contacts.update', refreshFromSocket);

    return () => {
      socket.off('messages.upsert', refreshFromSocket);
      socket.off('messages.update', refreshFromSocket);
      socket.off('chats.upsert', refreshFromSocket);
      socket.off('chats.update', refreshFromSocket);
      socket.off('contacts.upsert', refreshFromSocket);
      socket.off('contacts.update', refreshFromSocket);
    };
  }, [instanceName, socket]);

  const initializePage = async () => {
    await Promise.all([loadInstances(), loadChats(), loadContacts()]);
  };

  const loadInstances = async () => {
    try {
      const data = await instanceService.fetchInstances();
      setInstances(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load instances', error);
    }
  };

  const loadContacts = async () => {
    try {
      const data = await chatService.findContacts(instanceName, {
        offset: 200,
        page: 1,
      });
      setContacts(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load contacts', error);
    }
  };

  const loadChats = async () => {
    try {
      setLoading(true);
      const data = await chatService.findChats(instanceName, {
        take: 100,
      });

      if (Array.isArray(data)) {
        setChats(data);
      } else {
        console.warn('Unexpected chat data format', data);
      }
    } catch (error) {
      console.error('Failed to load chats', error);
      toast.error('Failed to connect to Evolution API. Check your settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendTemplate = async (template: Template) => {
    if (!selectedChat) {
      toast.error('Select a conversation first.');
      return;
    }

    if (!templatesSupported) {
      toast.error('Official templates require a Meta/Business instance. Baileys supports text and media only.');
      return;
    }

    try {
      await chatService.sendTemplate(
        instanceName,
        selectedChat.remoteJid,
        template.name,
        template.language,
        template.components ?? [],
      );
      toast.success('Template sent.');
    } catch (error) {
      console.error('Failed to send template', error);
      toast.error('Failed to send template.');
    }
  };

  const handleSelectChat = (chat: ChatType) => {
    setSelectedChat(chat);
    setShowSidebar(false);
  };

  const handleBackToSidebar = () => {
    setShowSidebar(true);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950 font-sans text-white selection:bg-emerald-500/30">
      <div
        className={clsx(
          'h-full flex-shrink-0 transition-all duration-300 md:block md:w-80',
          showSidebar ? 'w-full' : 'hidden',
        )}
      >
        <Sidebar
          chats={chats}
          selectedChatId={selectedChat?.remoteJid}
          onSelectChat={handleSelectChat}
          onOpenSettings={() => setIsSettingsOpen(true)}
          view={view}
          setView={setView}
          onSendTemplate={handleSendTemplate}
        />
      </div>

      <div className={clsx('h-full flex-1 md:block', !showSidebar ? 'w-full' : 'hidden md:block')}>
        {selectedChat ? (
          <ChatWindow
            chat={selectedChat}
            contact={selectedContact}
            activeInstance={activeInstance}
            onBack={handleBackToSidebar}
          />
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center overflow-hidden bg-gray-950 p-4 text-center text-gray-500 md:p-8">
            <div
              className="pointer-events-none absolute inset-0 opacity-5"
              style={{
                backgroundImage:
                  "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')",
              }}
            />
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-gray-800 bg-gray-900 shadow-2xl shadow-emerald-900/10 md:mb-6 md:h-24 md:w-24">
              <span className="text-3xl md:text-4xl">W</span>
            </div>
            <h2 className="mb-2 text-xl font-bold text-gray-200 md:text-2xl">Welcome to Evolution CRM</h2>
            <p className="max-w-md text-sm text-gray-400 md:text-base">
              Select a conversation from the sidebar to start messaging customers and managing the conversation flow.
            </p>
            {!isConfigured && (
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="mt-6 rounded-lg bg-emerald-600 px-5 py-2 text-sm text-white transition-all hover:bg-emerald-500 md:mt-8 md:px-6 md:text-base"
              >
                Configure Connection
              </button>
            )}
          </div>
        )}
      </div>

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
};
