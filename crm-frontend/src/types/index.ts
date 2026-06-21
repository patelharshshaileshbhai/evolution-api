export interface Instance {
  instanceName: string;
  status: string;
}

export interface Chat {
  id: string; // remoteJid
  remoteJid: string;
  pushName?: string;
  name?: string;
  profilePictureUrl?: string;
  unreadCount?: number;
  lastMessage?: {
    message?: {
      conversation?: string;
      extendedTextMessage?: {
        text: string;
      };
      imageMessage?: {
        caption?: string;
      };
    };
    key?: {
      fromMe: boolean;
      remoteJid: string;
      id: string;
    };
    messageTimestamp?: number | string;
  };
}

export interface Instance {
  instance: {
    instanceName: string;
    instanceId: string;
    status: string;
  };
}

// Type for the flat structure returned by fetchInstances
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
}

export interface Message {
  key: {
    id: string;
    remoteJid: string;
    fromMe: boolean;
  };
  pushName?: string;
  message: {
    conversation?: string;
    extendedTextMessage?: {
      text: string;
    };
    imageMessage?: {
      caption: string;
      url: string;
    };
  };
  messageTimestamp: number | string;
  status?: string;
}

export interface Template {
  id: string;
  name: string;
  category: string;
  language: string;
  components: any[];
  body?: string;
}
