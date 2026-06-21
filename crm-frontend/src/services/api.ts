import axios from 'axios';
import type { Contact, InstanceParams, Template, TemplateComponent } from '../types';

const API_URL_KEY = 'evolution_api_url';
const API_KEY_KEY = 'evolution_api_key';

export const getApiConfig = () => {
  return {
    baseUrl: localStorage.getItem(API_URL_KEY) || 'http://localhost:8080',
    apiKey: localStorage.getItem(API_KEY_KEY) || '',
  };
};

export const setApiConfig = (url: string, key: string) => {
  localStorage.setItem(API_URL_KEY, url);
  localStorage.setItem(API_KEY_KEY, key);
};

const api = axios.create({
  baseURL: getApiConfig().baseUrl,
});

api.interceptors.request.use((config) => {
  const { baseUrl, apiKey } = getApiConfig();
  config.baseURL = baseUrl;

  if (apiKey) {
    config.headers.apikey = apiKey;
  }

  return config;
});

type QueryOptions = {
  limit?: number;
  page?: number;
};

const buildMessageQuery = (remoteJid: string, options: QueryOptions = {}) => {
  const limit = options.limit ?? 50;
  const page = options.page ?? 1;

  return {
    where: {
      key: {
        remoteJid,
      },
    },
    offset: limit,
    page,
  };
};

export const chatService = {
  findChats: async (instanceName: string, query: Record<string, unknown> = {}) => {
    const response = await api.post(`/chat/findChats/${instanceName}`, query);
    return response.data;
  },

  findContacts: async (instanceName: string, query: Record<string, unknown> = {}) => {
    const response = await api.post(`/chat/findContacts/${instanceName}`, query);
    return response.data as Contact[];
  },

  findMessages: async (instanceName: string, remoteJid: string, options?: QueryOptions) => {
    const response = await api.post(`/chat/findMessages/${instanceName}`, buildMessageQuery(remoteJid, options));
    return response.data;
  },

  sendText: async (instanceName: string, remoteJid: string, text: string) => {
    const response = await api.post(`/message/sendText/${instanceName}`, {
      number: remoteJid,
      text,
      delay: 1200,
      linkPreview: true,
    });
    return response.data;
  },

  sendMedia: async (
    instanceName: string,
    remoteJid: string,
    file: File,
    mediatype: 'image' | 'video' | 'audio' | 'document',
    caption?: string,
  ) => {
    const payload = new FormData();
    payload.append('number', remoteJid);
    payload.append('mediatype', mediatype);
    payload.append('file', file);

    if (caption) {
      payload.append('caption', caption);
    }

    if (mediatype === 'document') {
      payload.append('fileName', file.name);
    }

    const response = await api.post(`/message/sendMedia/${instanceName}`, payload, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  sendTemplate: async (
    instanceName: string,
    remoteJid: string,
    name: string,
    language: string,
    components: TemplateComponent[],
  ) => {
    const response = await api.post(`/message/sendTemplate/${instanceName}`, {
      number: remoteJid,
      name,
      language,
      components,
      delay: 1200,
    });
    return response.data;
  },
};

export const templateService = {
  findTemplates: async (instanceName: string) => {
    const response = await api.get(`/template/find/${instanceName}`);
    return response.data as Template[];
  },

  createTemplate: async (
    instanceName: string,
    data: Partial<Template> & { allowCategoryChange?: boolean; webhookUrl?: string },
  ) => {
    const response = await api.post(`/template/create/${instanceName}`, {
      ...data,
      allowCategoryChange: data.allowCategoryChange ?? false,
    });
    return response.data;
  },

  deleteTemplate: async (instanceName: string, template: Pick<Template, 'name' | 'templateId'>) => {
    const response = await api.delete(`/template/delete/${instanceName}`, {
      data: {
        name: template.name,
        hsmId: template.templateId,
      },
    });
    return response.data;
  },
};

export const instanceService = {
  fetchInstances: async () => {
    const response = await api.get('/instance/fetchInstances');
    return response.data as InstanceParams[];
  },

  createInstance: async (instanceName: string) => {
    const response = await api.post('/instance/create', {
      instanceName,
      qrcode: true,
      integration: 'WHATSAPP-BAILEYS',
      websocket: {
        enabled: true,
        events: [
          'CONNECTION_UPDATE',
          'QRCODE_UPDATED',
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
          'CHATS_UPSERT',
          'CHATS_UPDATE',
          'CONTACTS_UPSERT',
          'CONTACTS_UPDATE',
        ],
      },
    });
    return response.data;
  },

  connectInstance: async (instanceName: string) => {
    const response = await api.get(`/instance/connect/${instanceName}`);
    return response.data;
  },

  logoutInstance: async (instanceName: string) => {
    const response = await api.delete(`/instance/logout/${instanceName}`);
    return response.data;
  },

  fetchState: async (instanceName: string) => {
    const response = await api.get(`/instance/connectionState/${instanceName}`);
    return response.data;
  },
};
