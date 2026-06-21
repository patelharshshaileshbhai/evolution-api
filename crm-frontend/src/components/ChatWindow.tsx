import React, { useEffect, useRef, useState } from 'react';
import type { Chat, Message } from '../types';
import { Send, Phone, Video, MoreVertical, Paperclip, Smile, Search, Plus, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { chatService } from '../services/api';
import { useConfig } from '../context/ConfigContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';

interface ChatWindowProps {
  chat: Chat;
  onBack?: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ chat, onBack }) => {
  const { instanceName } = useConfig();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { socket } = useSocket();

  useEffect(() => {
    loadMessages();
    setMessages([]); // Clear previous messages while loading
  }, [chat.remoteJid, instanceName]);

  useEffect(() => {
    if (!socket) return;

    const handleMessageUpsert = (data: any) => {
      // Structure based on Evolution: { instance: "name", data: { messages: [...] } }
      // Or sometimes data is the message object itself depending on version.
      // Let's assume data.data.messages array based on standard Baileys event.

      if (data?.instance !== instanceName) return;

      const incomingMessages = data?.data?.messages || [];
      const newMessagesForChat = incomingMessages.filter((m: any) => m.key.remoteJid === chat.remoteJid);

      if (newMessagesForChat.length > 0) {
        setMessages(prev => {
          // Avoid duplicates
          const existingIds = new Set(prev.map(m => m.key.id));
          const uniqueNew = newMessagesForChat.filter((m: any) => !existingIds.has(m.key.id));
          return [...prev, ...uniqueNew].sort((a, b) => Number(a.messageTimestamp) - Number(b.messageTimestamp));
        });
        // Scroll to bottom
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    };

    socket.on('messages.upsert', handleMessageUpsert);
    socket.on('messages.update', handleMessageUpsert); // Sometimes called update

    return () => {
      socket.off('messages.upsert', handleMessageUpsert);
      socket.off('messages.update', handleMessageUpsert);
    };
  }, [socket, chat.remoteJid, instanceName]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const data = await chatService.findMessages(instanceName, chat.remoteJid);
      // Evolution API returns messages in reverse order usually? Or we need to sort.
      // Assuming data is array of messages.
      // Check response structure. data might be { messages: [...] } or just [...]
      // Based on controller, it calls fetchMessages.
      // Usually it returns an array.
      console.log('fetchMessages response:', data); // Debug log

      let incomingMessages: any[] = [];

      if (Array.isArray(data)) {
        incomingMessages = data;
      } else if (data?.messages?.records && Array.isArray(data.messages.records)) {
        incomingMessages = data.messages.records;
      } else if (data?.messages && Array.isArray(data.messages)) {
        incomingMessages = data.messages;
      } else {
        console.warn('Unexpected message data format:', data);
      }

      const sorted = [...incomingMessages].sort((a, b) => Number(a.messageTimestamp) - Number(b.messageTimestamp));
      setMessages(sorted);
    } catch (error) {
      console.error('Failed to load messages', error);
      toast.error('Could not load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newMessage.trim()) return;

    const tempId = Date.now().toString();
    const optimisticMsg: Message = {
      key: { id: tempId, remoteJid: chat.remoteJid, fromMe: true },
      message: { extendedTextMessage: { text: newMessage } },
      messageTimestamp: Date.now() / 1000,
      status: 'PENDING'
    };

    setMessages(prev => [...prev, optimisticMsg]);
    setNewMessage('');

    try {
      await chatService.sendText(instanceName, chat.remoteJid, optimisticMsg.message.extendedTextMessage!.text);
      // Wait for socket update or refresh? For now, assume success and maybe refresh if needed.
    } catch (error) {
      toast.error('Failed to send message');
      setMessages(prev => prev.filter(m => m.key.id !== tempId)); // Revert
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#efeae2] dark:bg-gray-950 relative overflow-hidden transition-colors">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-[0.06] dark:opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')" }}>
      </div>

      {/* Header */}
      <div className="h-14 md:h-16 px-3 md:px-6 border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80 backdrop-blur flex justify-between items-center z-10 transition-colors">
        <div className="flex items-center gap-2 md:gap-4">
          {/* Mobile Back Button */}
          {onBack && (
            <button
              onClick={onBack}
              className="md:hidden p-2 -ml-1 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden ring-2 ring-emerald-500/20 flex-shrink-0">
            {chat.profilePictureUrl ? (
              <img src={chat.profilePictureUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500 dark:text-gray-400 font-bold text-sm md:text-base">
                {(chat.pushName || chat.remoteJid).charAt(0)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-900 dark:text-gray-100 text-sm md:text-base truncate">
              {chat.pushName || chat.name || chat.remoteJid.split('@')[0]}
            </h2>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Online (Mock)</p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4 text-gray-500 dark:text-gray-400">
          <button className="hidden sm:block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"><Search className="w-5 h-5" /></button>
          <button className="hidden sm:block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"><Phone className="w-5 h-5" /></button>
          <button className="hidden sm:block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"><Video className="w-5 h-5" /></button>
          <button className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"><MoreVertical className="w-5 h-5" /></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 md:p-6 space-y-3 md:space-y-4 custom-scrollbar z-0 scale-100">
        {loading && (
          <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div></div>
        )}

        {messages.map((msg, idx) => {
          const isMe = msg.key.fromMe;
          // Extract text
          const text = msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            msg.message?.imageMessage?.caption ||
            '';

          return (
            <div key={msg.key.id || idx} className={clsx("flex", isMe ? "justify-end" : "justify-start")}>
              <div className={clsx(
                "max-w-[85%] md:max-w-[70%] rounded-2xl px-3 md:px-4 py-2 shadow-sm relative group text-sm leading-relaxed",
                isMe
                  ? "bg-emerald-600 text-white rounded-br-none"
                  : "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-none"
              )}>
                <p className="whitespace-pre-wrap pb-2">{text}</p>
                <div className={clsx(
                  "text-[10px] absolute bottom-1 right-3 flex items-center gap-1 opacity-70",
                  isMe ? "text-emerald-100" : "text-gray-400 dark:text-gray-500"
                )}>
                  {msg.messageTimestamp && format(new Date(Number(msg.messageTimestamp) * 1000), 'HH:mm')}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-2 md:p-4 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 z-10 transition-colors safe-bottom">
        <form onSubmit={handleSend} className="flex items-end gap-2 md:gap-3 max-w-4xl mx-auto">
          <button type="button" className="hidden sm:block p-2 md:p-3 text-gray-500 hover:text-emerald-600 dark:text-gray-400 dark:hover:text-emerald-400 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full transition-colors">
            <Plus className="w-5 md:w-6 h-5 md:h-6" />
          </button>

          <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl flex items-center gap-2 px-3 md:px-4 py-2 border border-gray-200 dark:border-gray-700 focus-within:border-emerald-500 focus-within:dark:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/20 transition-all shadow-sm">
            <button type="button" className="hidden sm:block text-gray-400 hover:text-yellow-500 transition-colors">
              <Smile className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 py-1.5 md:py-2 max-h-32 text-sm md:text-base"
            />
            <button type="button" className="text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
              <Paperclip className="w-5 h-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-2.5 md:p-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full shadow-lg shadow-emerald-600/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"
          >
            <Send className="w-4 md:w-5 h-4 md:h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
