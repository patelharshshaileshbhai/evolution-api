import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  MoreVertical,
  Paperclip,
  Phone,
  Plus,
  Search,
  Send,
  Smile,
  UserRound,
  Video,
  Volume2,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { useConfig } from '../context/ConfigContext';
import { useSocket } from '../context/SocketContext';
import { chatService } from '../services/api';
import { leadService } from '../services/leads';
import type { Chat, Contact, InstanceParams, LeadProfile, Message } from '../types';

interface ChatWindowProps {
  chat: Chat;
  contact?: Contact;
  activeInstance?: InstanceParams;
  onBack?: () => void;
}

const leadStages: LeadProfile['stage'][] = ['new', 'qualified', 'proposal', 'won', 'lost'];

const detectMediaType = (file: File): 'image' | 'video' | 'audio' | 'document' => {
  if (file.type.startsWith('image/')) {
    return 'image';
  }
  if (file.type.startsWith('video/')) {
    return 'video';
  }
  if (file.type.startsWith('audio/')) {
    return 'audio';
  }
  return 'document';
};

const getMessagePreview = (message: Message['message']) => {
  return (
    message?.conversation ||
    message?.extendedTextMessage?.text ||
    message?.imageMessage?.caption ||
    message?.videoMessage?.caption ||
    message?.documentMessage?.caption ||
    ''
  );
};

const getMessageKind = (message: Message['message']) => {
  if (message?.imageMessage) return 'image';
  if (message?.videoMessage) return 'video';
  if (message?.audioMessage) return 'audio';
  if (message?.documentMessage) return 'document';
  return 'text';
};

export const ChatWindow: React.FC<ChatWindowProps> = ({ chat, contact, activeInstance, onBack }) => {
  const { instanceName } = useConfig();
  const { socket } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentCaption, setAttachmentCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [lead, setLead] = useState<LeadProfile>(() => leadService.get(instanceName, chat.remoteJid, contact));
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isGroup = useMemo(() => chat.remoteJid.endsWith('@g.us') || contact?.isGroup, [chat.remoteJid, contact?.isGroup]);

  useEffect(() => {
    void loadMessages();
    setMessages([]);
  }, [chat.remoteJid, instanceName]);

  useEffect(() => {
    setLead(leadService.get(instanceName, chat.remoteJid, contact));
  }, [chat.remoteJid, contact, instanceName]);

  useEffect(() => {
    if (!socket) return;

    const handleMessageEvent = (event: { instance?: string; data?: { messages?: Message[] } }) => {
      if (event?.instance !== instanceName) return;

      const incomingMessages = event?.data?.messages || [];
      const newMessagesForChat = incomingMessages.filter((message) => message.key.remoteJid === chat.remoteJid);

      if (newMessagesForChat.length === 0) return;

      setMessages((previous) => {
        const existingIds = new Set(previous.map((message) => message.key.id));
        const uniqueNewMessages = newMessagesForChat.filter((message) => !existingIds.has(message.key.id));
        return [...previous, ...uniqueNewMessages].sort(
          (a, b) => Number(a.messageTimestamp) - Number(b.messageTimestamp),
        );
      });

      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    };

    socket.on('messages.upsert', handleMessageEvent);
    socket.on('messages.update', handleMessageEvent);

    return () => {
      socket.off('messages.upsert', handleMessageEvent);
      socket.off('messages.update', handleMessageEvent);
    };
  }, [chat.remoteJid, instanceName, socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const data = await chatService.findMessages(instanceName, chat.remoteJid);

      let incomingMessages: Message[] = [];

      if (Array.isArray(data)) {
        incomingMessages = data;
      } else if (data?.messages?.records && Array.isArray(data.messages.records)) {
        incomingMessages = data.messages.records;
      } else if (data?.messages && Array.isArray(data.messages)) {
        incomingMessages = data.messages;
      } else {
        console.warn('Unexpected message data format:', data);
      }

      setMessages([...incomingMessages].sort((a, b) => Number(a.messageTimestamp) - Number(b.messageTimestamp)));
    } catch (error) {
      console.error('Failed to load messages', error);
      toast.error('Could not load history.');
    } finally {
      setLoading(false);
    }
  };

  const persistLead = (nextLead: LeadProfile) => {
    const savedLead = leadService.upsert(instanceName, chat.remoteJid, nextLead);
    setLead(savedLead);
  };

  const handleSend = async (event?: React.FormEvent) => {
    event?.preventDefault();

    if (attachment) {
      await handleSendAttachment();
      return;
    }

    if (!newMessage.trim()) return;

    const tempId = Date.now().toString();
    const optimisticMessage: Message = {
      key: { id: tempId, remoteJid: chat.remoteJid, fromMe: true },
      message: { extendedTextMessage: { text: newMessage } },
      messageTimestamp: Date.now() / 1000,
      status: 'PENDING',
    };

    setMessages((previous) => [...previous, optimisticMessage]);
    setNewMessage('');

    try {
      await chatService.sendText(instanceName, chat.remoteJid, optimisticMessage.message.extendedTextMessage?.text || '');
    } catch (error) {
      toast.error('Failed to send message.');
      setMessages((previous) => previous.filter((message) => message.key.id !== tempId));
    }
  };

  const handleSendAttachment = async () => {
    if (!attachment) {
      return;
    }

    try {
      await chatService.sendMedia(
        instanceName,
        chat.remoteJid,
        attachment,
        detectMediaType(attachment),
        attachmentCaption.trim() || undefined,
      );
      toast.success('Media sent.');
      setAttachment(null);
      setAttachmentCaption('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Failed to send media', error);
      toast.error('Failed to send media.');
    }
  };

  const handleAttachmentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0];
    if (!nextFile) {
      return;
    }

    setAttachment(nextFile);
    if (!attachmentCaption) {
      setAttachmentCaption(newMessage);
    }
  };

  const renderMessageBody = (message: Message) => {
    const kind = getMessageKind(message.message);
    const text = getMessagePreview(message.message);

    if (kind === 'image') {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs opacity-80">
            <ImageIcon className="h-4 w-4" />
            <span>Image</span>
          </div>
          {text && <p className="whitespace-pre-wrap pb-2">{text}</p>}
        </div>
      );
    }

    if (kind === 'video') {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs opacity-80">
            <Video className="h-4 w-4" />
            <span>Video</span>
          </div>
          {text && <p className="whitespace-pre-wrap pb-2">{text}</p>}
        </div>
      );
    }

    if (kind === 'audio') {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs opacity-80">
            <Volume2 className="h-4 w-4" />
            <span>Voice / Audio message</span>
          </div>
          {message.message.audioMessage?.seconds ? (
            <p className="text-xs opacity-80">{message.message.audioMessage.seconds}s</p>
          ) : null}
        </div>
      );
    }

    if (kind === 'document') {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs opacity-80">
            <FileText className="h-4 w-4" />
            <span>{message.message.documentMessage?.fileName || message.message.documentMessage?.name || 'Document'}</span>
          </div>
          {text && <p className="whitespace-pre-wrap pb-2">{text}</p>}
        </div>
      );
    }

    return <p className="whitespace-pre-wrap pb-2">{text}</p>;
  };

  return (
    <div className="relative flex h-full bg-[#efeae2] dark:bg-gray-950 transition-colors">
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06] dark:opacity-[0.03]"
          style={{
            backgroundImage:
              "url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')",
          }}
        />

        <div className="z-10 flex h-14 items-center justify-between border-b border-gray-200 bg-white/80 px-3 backdrop-blur dark:border-gray-800 dark:bg-gray-900/80 md:h-16 md:px-6">
          <div className="flex items-center gap-2 md:gap-4">
            {onBack && (
              <button
                onClick={onBack}
                className="rounded-lg p-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white md:hidden"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200 ring-2 ring-emerald-500/20 dark:bg-gray-700 md:h-10 md:w-10">
              {chat.profilePicUrl || contact?.profilePicUrl ? (
                <img
                  src={chat.profilePicUrl || contact?.profilePicUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-bold text-gray-500 dark:text-gray-400">
                  {(chat.pushName || contact?.pushName || chat.remoteJid).charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100 md:text-base">
                {chat.pushName || chat.name || contact?.pushName || chat.remoteJid.split('@')[0]}
              </h2>
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {isGroup ? 'Group conversation' : 'Direct conversation'}
                {activeInstance?.integration ? ` | ${activeInstance.integration}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 md:gap-4">
            <button className="hidden transition-colors hover:text-emerald-600 dark:hover:text-emerald-400 sm:block">
              <Search className="h-5 w-5" />
            </button>
            <button className="hidden transition-colors hover:text-emerald-600 dark:hover:text-emerald-400 sm:block">
              <Phone className="h-5 w-5" />
            </button>
            <button className="hidden transition-colors hover:text-emerald-600 dark:hover:text-emerald-400 sm:block">
              <Video className="h-5 w-5" />
            </button>
            <button className="transition-colors hover:text-emerald-600 dark:hover:text-emerald-400">
              <MoreVertical className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="z-10 grid gap-3 border-b border-gray-200 bg-white/70 px-3 py-3 backdrop-blur dark:border-gray-800 dark:bg-gray-900/70 md:grid-cols-[minmax(0,1fr)_280px] md:px-6">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Contact</p>
            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <UserRound className="h-4 w-4 text-emerald-500" />
              <span>{chat.remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '')}</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {contact?.type === 'group_member'
                ? 'Unsaved WhatsApp contact'
                : contact?.isSaved
                  ? 'Saved contact from Evolution'
                  : isGroup
                    ? 'WhatsApp group'
                    : 'New WhatsApp contact'}
            </p>
          </div>

          <div className="grid gap-2 rounded-2xl border border-gray-200 bg-white/90 p-3 shadow-sm dark:border-gray-800 dark:bg-gray-950/80">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-gray-400">Lead</p>
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                {lead.stage}
              </span>
            </div>
            <select
              value={lead.stage}
              onChange={(event) => persistLead({ ...lead, stage: event.target.value as LeadProfile['stage'] })}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {leadStages.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={lead.owner}
              onChange={(event) => setLead((previous) => ({ ...previous, owner: event.target.value }))}
              onBlur={() => persistLead(lead)}
              placeholder="Lead owner"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            <textarea
              value={lead.notes}
              onChange={(event) => setLead((previous) => ({ ...previous, notes: event.target.value }))}
              onBlur={() => persistLead(lead)}
              placeholder="Lead notes"
              className="h-20 resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="custom-scrollbar z-0 flex-1 overflow-y-auto p-3 md:p-6">
          {loading && (
            <div className="flex justify-center py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500" />
            </div>
          )}

          <div className="space-y-3 md:space-y-4">
            {messages.map((message, index) => {
              const isMine = message.key.fromMe;

              return (
                <div key={message.key.id || index} className={clsx('flex', isMine ? 'justify-end' : 'justify-start')}>
                  <div
                    className={clsx(
                      'group relative max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm md:max-w-[70%] md:px-4',
                      isMine
                        ? 'rounded-br-none bg-emerald-600 text-white'
                        : 'rounded-bl-none bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100',
                    )}
                  >
                    {renderMessageBody(message)}
                    <div
                      className={clsx(
                        'absolute bottom-1 right-3 flex items-center gap-1 text-[10px] opacity-70',
                        isMine ? 'text-emerald-100' : 'text-gray-400 dark:text-gray-500',
                      )}
                    >
                      {message.messageTimestamp && format(new Date(Number(message.messageTimestamp) * 1000), 'HH:mm')}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="safe-bottom z-10 border-t border-gray-200 bg-gray-50 p-2 transition-colors dark:border-gray-800 dark:bg-gray-900 md:p-4">
          {attachment && (
            <div className="mx-auto mb-3 max-w-4xl rounded-2xl border border-emerald-200 bg-white p-3 shadow-sm dark:border-emerald-900/40 dark:bg-gray-950">
              <div className="mb-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{attachment.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {detectMediaType(attachment)} | {(attachment.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachment(null);
                    setAttachmentCaption('');
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  className="rounded-lg px-2 py-1 text-xs text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  Remove
                </button>
              </div>
              <input
                type="text"
                value={attachmentCaption}
                onChange={(event) => setAttachmentCaption(event.target.value)}
                placeholder="Add a caption"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:border-emerald-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          )}

          <form onSubmit={handleSend} className="mx-auto flex max-w-4xl items-end gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hidden rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-200 hover:text-emerald-600 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-emerald-400 sm:block md:p-3"
            >
              <Plus className="h-5 w-5 md:h-6 md:w-6" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleAttachmentChange}
              className="hidden"
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
            />

            <div className="flex flex-1 items-center gap-2 rounded-2xl border border-gray-200 bg-white px-3 py-2 shadow-sm transition-all focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-800 dark:focus-within:border-emerald-500 md:px-4">
              <button type="button" className="hidden text-gray-400 transition-colors hover:text-yellow-500 sm:block">
                <Smile className="h-5 w-5" />
              </button>
              <input
                type="text"
                value={newMessage}
                onChange={(event) => setNewMessage(event.target.value)}
                placeholder={attachment ? 'Send selected media' : 'Type a message...'}
                className="max-h-32 flex-1 border-none bg-transparent py-1.5 text-sm text-gray-900 placeholder-gray-400 focus:ring-0 dark:text-white dark:placeholder-gray-500 md:py-2 md:text-base"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-gray-400 transition-colors hover:text-emerald-600 dark:hover:text-emerald-400"
              >
                <Paperclip className="h-5 w-5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={!newMessage.trim() && !attachment}
              className="rounded-full bg-emerald-600 p-2.5 text-white shadow-lg shadow-emerald-600/20 transition-all hover:scale-105 hover:bg-emerald-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 md:p-3"
            >
              <Send className="h-4 w-4 md:h-5 md:w-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
