import axios from 'axios';
import type { Template } from '../types';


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
    config.headers['apikey'] = apiKey;
  }
  return config;
});

export const chatService = {
  findChats: async (instanceName: string, query: any = {}) => {
    const response = await api.post(`/chat/findChats/${instanceName}`, query);
    return response.data;
  },

  findMessages: async (instanceName: string, remoteJid: string) => {
    const response = await api.post(`/chat/findMessages/${instanceName}`, {
      where: {
        key: {
          remoteJid: remoteJid
        }
      },
      options: {
        limit: 50,
        sort: "DESC"
      }
    });
    return response.data;
  },

  sendText: async (instanceName: string, remoteJid: string, text: string) => {
    const response = await api.post(`/message/sendText/${instanceName}`, {
      number: remoteJid,
      text: text,
      options: {
        delay: 1200
      }
    });
    return response.data;
  }
};

export const templateService = {
  findTemplates: async (instanceName: string) => {
    // Assuming template router follows similar pattern or is global?
    // /template/find/:instance?
    const response = await api.get(`/template/find/${instanceName}`);
    return response.data;
  },

  createTemplate: async (instanceName: string, data: Partial<Template>) => {
    const response = await api.post(`/template/create/${instanceName}`, data);
    return response.data;
  },

  deleteTemplate: async (instanceName: string, templateId: string) => {
    const response = await api.delete(`/template/delete/${instanceName}`, {
      data: { id: templateId }
    });
    return response.data;
  }
};

export const instanceService = {
  fetchInstances: async () => {
    const response = await api.get('/instance/fetchInstances');
    // Evolution API v2 usually returns an array of instances
    return response.data;
  },

  createInstance: async (instanceName: string) => {
    const response = await api.post('/instance/create', {
      instanceName: instanceName,
      qrcode: true,
      integration: "WHATSAPP-BAILEYS",
      websocket: {
        enabled: true,
        events: [
          "CONNECTION_UPDATE",
          "QRCODE_UPDATED",
          "MESSAGES_UPSERT",
          "MESSAGES_UPDATE"
        ]
      }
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
  }
};
