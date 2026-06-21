import React, { createContext, useContext, useEffect, useState } from 'react';
import { getApiConfig, setApiConfig as saveApiConfig } from '../services/api';

interface ConfigContextType {
  baseUrl: string;
  apiKey: string;
  instanceName: string;
  setConfig: (url: string, key: string, instance: string) => void;
  isConfigured: boolean;
}

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [instanceName, setInstanceName] = useState('');

  useEffect(() => {
    const { baseUrl: savedUrl, apiKey: savedKey } = getApiConfig();
    const savedInstance = localStorage.getItem('evolution_instance_name') || '';

    setBaseUrl(savedUrl);
    setApiKey(savedKey);
    setInstanceName(savedInstance);
  }, []);

  const setConfig = (url: string, key: string, instance: string) => {
    saveApiConfig(url, key);
    localStorage.setItem('evolution_instance_name', instance);
    setBaseUrl(url);
    setApiKey(key);
    setInstanceName(instance);
  };

  const isConfigured = !!baseUrl && !!apiKey && !!instanceName;

  return (
    <ConfigContext.Provider value={{ baseUrl, apiKey, instanceName, setConfig, isConfigured }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within a ConfigProvider');
  }
  return context;
};
