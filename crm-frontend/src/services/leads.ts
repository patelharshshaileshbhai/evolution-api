import type { Contact, LeadProfile } from '../types';

const LEADS_STORAGE_KEY = 'crm_frontend_leads';

type LeadMap = Record<string, LeadProfile>;

const buildLeadKey = (instanceName: string, remoteJid: string) => `${instanceName}:${remoteJid}`;

const readLeadMap = (): LeadMap => {
  try {
    const raw = localStorage.getItem(LEADS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LeadMap) : {};
  } catch {
    return {};
  }
};

const saveLeadMap = (map: LeadMap) => {
  localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(map));
};

const buildDefaultLead = (contact?: Contact): LeadProfile => {
  const defaultTag = contact?.isGroup ? 'group' : contact?.isSaved ? 'customer' : 'new-contact';

  return {
    stage: 'new',
    owner: '',
    notes: '',
    tags: [defaultTag],
    updatedAt: new Date().toISOString(),
  };
};

export const leadService = {
  get(instanceName: string, remoteJid: string, contact?: Contact) {
    const map = readLeadMap();
    return map[buildLeadKey(instanceName, remoteJid)] ?? buildDefaultLead(contact);
  },

  upsert(instanceName: string, remoteJid: string, nextLead: LeadProfile) {
    const map = readLeadMap();
    map[buildLeadKey(instanceName, remoteJid)] = {
      ...nextLead,
      updatedAt: new Date().toISOString(),
    };
    saveLeadMap(map);
    return map[buildLeadKey(instanceName, remoteJid)];
  },
};
