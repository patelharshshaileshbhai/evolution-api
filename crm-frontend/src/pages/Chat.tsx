import React, { useEffect, useState } from 'react';
import { Sidebar } from '../components/Sidebar';
import { ChatWindow } from '../components/ChatWindow';
import { SettingsModal } from '../components/SettingsModal';
import { useConfig } from '../context/ConfigContext';
import { chatService } from '../services/api';
import type { Chat as ChatType } from '../types';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export const ChatPage: React.FC = () => {
  const { isConfigured, instanceName } = useConfig();
  const [chats, setChats] = useState<ChatType[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatType | undefined>();
  const [isSettingsOpen, setIsSettingsOpen] = useState(!isConfigured);
  const [view, setView] = useState<'chats' | 'templates'>('chats');
  const [, setLoading] = useState(false);
  // Mobile: toggle between sidebar and chat view
  const [showSidebar, setShowSidebar] = useState(true);

  useEffect(() => {
    if (isConfigured) {
      loadChats();
    } else {
      setIsSettingsOpen(true);
    }
  }, [isConfigured, instanceName]);

  const loadChats = async () => {
    try {
      setLoading(true);
      // Fetch 100 chats. Using both typical pagination params to be safe.
      const data = await chatService.findChats(instanceName, {
        limit: 100,
        take: 100,
        options: {
          limit: 100
        }
      });
      if (Array.isArray(data)) {
        setChats(data);
      } else {
        // Fallback or error handling
        console.warn('Unexpected chat data format', data);
      }
    } catch (error) {
      console.error('Failed to load chats', error);
      toast.error('Failed to connect to Evolution API. Check your settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendTemplate = async (template: any) => {
    if (!selectedChat) {
      toast.error('Select a conversation first');
      return;
    }

    // Extract text from template components (Body)
    const bodyComponent = template.components?.find((c: any) => c.type === 'BODY');
    const text = bodyComponent?.text || template.body || '';

    if (!text) {
      toast.error('Template has no body text');
      return;
    }

    try {
      await chatService.sendText(instanceName, selectedChat.remoteJid, text);
      toast.success('Template sent!');
    } catch (error) {
      console.error('Failed to send template', error);
      toast.error('Failed to send template');
    }
  };

  const handleSelectChat = (chat: ChatType) => {
    setSelectedChat(chat);
    setShowSidebar(false); // Hide sidebar on mobile when chat selected
  };

  const handleBackToSidebar = () => {
    setShowSidebar(true);
  };

  return (
    <div className="flex h-screen bg-gray-950 text-white font-sans overflow-hidden selection:bg-emerald-500/30">
      {/* Sidebar - Full width on mobile, fixed 320px on desktop */}
      <div className={clsx(
        "h-full transition-all duration-300 md:block md:w-80 flex-shrink-0",
        showSidebar ? "w-full" : "hidden"
      )}>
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

      {/* Chat Window - Full width on mobile when shown, flex-1 on desktop */}
      <div className={clsx(
        "h-full flex-1 md:block",
        !showSidebar ? "w-full" : "hidden md:block"
      )}>
        {selectedChat ? (
          <ChatWindow chat={selectedChat} onBack={handleBackToSidebar} />
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-gray-950 text-gray-500 p-4 md:p-8 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-5 pointer-events-none"
              style={{ backgroundImage: "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')" }}>
            </div>
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gray-900 border border-gray-800 flex items-center justify-center mb-4 md:mb-6 shadow-2xl shadow-emerald-900/10">
              <span className="text-3xl md:text-4xl">👋</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-gray-200 mb-2">Welcome to Evolution CRM</h2>
            <p className="max-w-md text-sm md:text-base text-gray-400">
              Select a conversation from the sidebar to start messaging.
              Connect with your customers efficiently using WhatsApp.
            </p>
            {!isConfigured && (
              <button
                onClick={() => setIsSettingsOpen(true)}
                className="mt-6 md:mt-8 px-5 md:px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all text-sm md:text-base"
              >
                Configure Connection
              </button>
            )}
          </div>
        )}
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};
