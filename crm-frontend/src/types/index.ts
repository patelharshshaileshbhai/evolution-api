export interface ChatMessageContent {
  conversation?: string;
  extendedTextMessage?: {
    text?: string;
  };
  imageMessage?: {
    caption?: string;
    url?: string;
    mimetype?: string;
  };
  videoMessage?: {
    caption?: string;
    url?: string;
    mimetype?: string;
  };
  documentMessage?: {
    caption?: string;
    fileName?: string;
    name?: string;
    mimetype?: string;
    url?: string;
  };
  audioMessage?: {
    seconds?: number;
    mimetype?: string;
    url?: string;
  };
}

export interface LastMessage {
  id?: string;
  message?: ChatMessageContent;
  key?: {
    fromMe: boolean;
    remoteJid: string;
    id: string;
  };
  messageTimestamp?: number | string;
  status?: string;
}

export interface Chat {
  id: string | null;
  remoteJid: string;
  pushName?: string;
  name?: string;
  profilePicUrl?: string;
  unreadCount?: number;
  updatedAt?: string;
  windowStart?: string;
  windowExpires?: string;
  windowActive?: boolean;
  isSaved?: boolean;
  lastMessage?: LastMessage;
}

export interface InstanceParams {
  name: string;
  id: string;
  connectionStatus: string;
  integration: string;
  number: string;
  profileName: string;
  profilePicUrl: string;
  token: string;
  clientName: string;
  businessId?: string;
}

export interface Contact {
  id: string;
  remoteJid: string;
  pushName?: string;
  profilePicUrl?: string;
  isGroup?: boolean;
  isSaved?: boolean;
  type?: 'contact' | 'group' | 'group_member';
}

export interface Message {
  id?: string;
  key: {
    id: string;
    remoteJid: string;
    fromMe: boolean;
  };
  pushName?: string;
  participant?: string;
  messageType?: string;
  message: ChatMessageContent;
  messageTimestamp: number | string;
  source?: string;
  status?: string;
  MessageUpdate?: Array<{
    status: string;
  }>;
}

export interface TemplateComponent {
  type: string;
  format?: string;
  text?: string;
  parameters?: unknown[];
}

export interface Template {
  id: string;
  templateId?: string;
  name: string;
  category: string;
  language: string;
  components: TemplateComponent[];
  body?: string;
}

export interface LeadProfile {
  stage: 'new' | 'qualified' | 'proposal' | 'won' | 'lost';
  owner: string;
  notes: string;
  tags: string[];
  updatedAt: string;
}
