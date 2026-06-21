import React, { useState } from 'react';
import type { Chat } from '../types';
import { Search, MessageSquare, FileText, Settings, Users, User } from 'lucide-react';
import { TemplateManager } from './TemplateManager';
import { format } from 'date-fns';
import clsx from 'clsx';

interface SidebarProps {
  chats: Chat[];
  selectedChatId?: string;
  onSelectChat: (chat: Chat) => void;
  onOpenSettings: () => void;
  view: 'chats' | 'templates';
  setView: (view: 'chats' | 'templates') => void;
  onSendTemplate: (template: any) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  chats,
  selectedChatId,
  onSelectChat,
  onOpenSettings,
  view,
  setView,
  onSendTemplate
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'personal' | 'groups'>('all');

  const filteredChats = chats.filter(chat => {
    const matchesSearch = (chat.pushName || chat.name || chat.remoteJid).toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    const isGroup = chat.remoteJid.endsWith('@g.us');

    if (filter === 'groups') return isGroup;
    if (filter === 'personal') return !isGroup && !chat.remoteJid.endsWith('@broadcast');

    return true;
  });

  return (
    <div className="w-full h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-colors">
      {/* Header */}
      <div className="p-3 md:p-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-white/50 dark:bg-gray-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20 transform rotate-3">
            NC
          </div>
          <div>
            <h1 className="font-bold text-gray-900 dark:text-white text-lg tracking-tight leading-none">NexusChat</h1>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium uppercase tracking-widest">Business Suite</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onOpenSettings}
            className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-all"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs (Main Views) */}
      <div className="flex p-2 gap-2 bg-gray-50 dark:bg-gray-900">
        <button
          onClick={() => setView('chats')}
          className={clsx(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all duration-200",
            view === 'chats'
              ? "bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-800"
          )}
        >
          <MessageSquare className="w-4 h-4" />
          Chats
        </button>
        <button
          onClick={() => setView('templates')}
          className={clsx(
            "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all duration-200",
            view === 'templates'
              ? "bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm ring-1 ring-gray-200 dark:ring-gray-700"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-800"
          )}
        >
          <FileText className="w-4 h-4" />
          Templates
        </button>
      </div>

      {view === 'chats' && (
        <>
          {/* Chat Filters */}
          <div className="flex px-3 md:px-4 pt-2 gap-2 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => setFilter('all')}
              className={clsx(
                "px-3 py-1.5 rounded-full text-xs font-semibold transition-all border",
                filter === 'all'
                  ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-gray-900 dark:border-white"
                  : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              )}
            >
              All
            </button>
            <button
              onClick={() => setFilter('personal')}
              className={clsx(
                "px-3 py-1.5 rounded-full text-xs font-semibold transition-all border flex items-center gap-1",
                filter === 'personal'
                  ? "bg-emerald-500 text-white border-emerald-500 shadow-sm shadow-emerald-500/20"
                  : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              )}
            >
              <User className="w-3 h-3" />
              Personal
            </button>
            <button
              onClick={() => setFilter('groups')}
              className={clsx(
                "px-3 py-1.5 rounded-full text-xs font-semibold transition-all border flex items-center gap-1",
                filter === 'groups'
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20"
                  : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              )}
            >
              <Users className="w-3 h-3" />
              Groups
            </button>
          </div>

          {/* Search */}
          <div className="px-3 md:px-4 py-2 md:py-3">
            <div className="relative group">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm rounded-xl pl-10 pr-4 py-2 md:py-2.5 border border-transparent focus:bg-white dark:focus:bg-gray-900 focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/10 transition-all outline-none"
              />
            </div>
          </div>
        </>
      )}

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {view === 'chats' ? (
          <div className="space-y-1 px-2 pb-2 safe-bottom">
            {filteredChats.map(chat => (
              <button
                key={chat.remoteJid}
                onClick={() => onSelectChat(chat)}
                className={clsx(
                  "w-full text-left p-2.5 md:p-3 rounded-xl flex gap-2 md:gap-3 transition-all duration-200 group relative border",
                  selectedChatId === chat.remoteJid
                    ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-500/20 shadow-sm"
                    : "hover:bg-gray-50 dark:hover:bg-gray-800/50 border-transparent active:bg-gray-100 dark:active:bg-gray-800"
                )}
              >
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center overflow-hidden ring-2 ring-white dark:ring-gray-800">
                    {chat.profilePictureUrl ? (
                      <img src={chat.profilePictureUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-gray-500 dark:text-gray-400 font-bold text-lg">
                        {(chat.pushName || chat.name || chat.remoteJid).charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <h3 className={clsx(
                      "font-semibold truncate text-sm",
                      selectedChatId === chat.remoteJid ? "text-emerald-700 dark:text-emerald-400" : "text-gray-900 dark:text-gray-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
                    )}>
                      {chat.pushName || chat.name || chat.remoteJid.split('@')[0]}
                    </h3>
                    {chat.lastMessage?.messageTimestamp && (
                      <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap ml-2">
                        {format(new Date(Number(chat.lastMessage.messageTimestamp) * 1000), 'HH:mm')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate pr-4">
                    {chat.lastMessage?.message?.conversation ||
                      chat.lastMessage?.message?.extendedTextMessage?.text ||
                      chat.lastMessage?.message?.imageMessage?.caption ||
                      'Image'}
                  </p>
                </div>

                {/* Unread Badge */}
                {chat.unreadCount && chat.unreadCount > 0 ? (
                  <div className="absolute right-3 bottom-3 min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-pulse">
                    <span className="text-[10px] font-bold text-white">{chat.unreadCount}</span>
                  </div>
                ) : null}
              </button>
            ))}
            {filteredChats.length === 0 && (
              <div className="text-center py-12">
                <div className="bg-gray-100 dark:bg-gray-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-gray-900 dark:text-white font-medium">No chats found</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Try adjusting your filters</p>
              </div>
            )}
          </div>
        ) : (
          <TemplateManager onSelect={onSendTemplate} />
        )}
      </div>
    </div>
  );
};
