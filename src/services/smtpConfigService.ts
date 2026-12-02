import fs from 'fs';
import path from 'path';

export interface SmtpConfig {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpSecure: boolean;
  fromAddress: string;
  fromName: string;
  adminEmail: string;
  updatedAt?: string;
}

const SMTP_CONFIG_FILE = path.join(process.cwd(), 'docs', 'smtp-credentials.json');

export function loadSmtpConfig(): SmtpConfig {
  try {
    if (fs.existsSync(SMTP_CONFIG_FILE)) {
      const data = JSON.parse(fs.readFileSync(SMTP_CONFIG_FILE, 'utf-8'));
      if (data && data.smtpUser && data.smtpPass && String(data.smtpPass).trim().length >= 8) {
        return {
          smtpHost: data.smtpHost || 'smtp.gmail.com',
          smtpPort: Number(data.smtpPort) || 587,
          smtpUser: String(data.smtpUser).trim(),
          smtpPass: String(data.smtpPass).replace(/\s+/g, ''),
          smtpSecure: Boolean(data.smtpSecure),
          fromAddress: data.fromAddress || data.smtpUser,
          fromName: data.fromName || 'SAARTHI Master System',
          adminEmail: data.adminEmail || 'sudipadhikari8107@gmail.com',
          updatedAt: data.updatedAt,
        };
      }
    }
  } catch (e) {
    console.warn('[SMTP Config] Failed to load custom SMTP config file:', e);
  }

  return {
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    smtpUser: '',
    smtpPass: '',
    smtpSecure: false,
    fromAddress: 'no-reply@saarthi.dpdns.org',
    fromName: 'SAARTHI Platform',
    adminEmail: 'sudipadhikari8107@gmail.com',
  };
}

export function saveSmtpConfig(config: Partial<SmtpConfig>): SmtpConfig {
  const current = loadSmtpConfig();
  const updated: SmtpConfig = {
    ...current,
    ...config,
    smtpUser: (config.smtpUser || current.smtpUser).trim(),
    smtpPass: (config.smtpPass || current.smtpPass).replace(/\s+/g, ''),
    updatedAt: new Date().toISOString(),
  };

  try {
    const docsDir = path.dirname(SMTP_CONFIG_FILE);
    if (!fs.existsSync(docsDir)) {
      fs.mkdirSync(docsDir, { recursive: true });
    }
    fs.writeFileSync(SMTP_CONFIG_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  } catch (e) {
    console.error('[SMTP Config] Failed to save SMTP config file:', e);
  }

  return updated;
}

export function getMaskedSmtpConfig() {
  const config = loadSmtpConfig();
  return {
    smtpHost: config.smtpHost,
    smtpPort: config.smtpPort,
    smtpUser: config.smtpUser ? `${config.smtpUser.slice(0, 3)}***@${config.smtpUser.split('@')[1] || 'gmail.com'}` : '',
    smtpPassMasked: config.smtpPass ? '••••••••••••••••' : '',
    hasPassword: !!(config.smtpPass && config.smtpPass.length >= 8),
    adminEmail: config.adminEmail,
    fromName: config.fromName,
    updatedAt: config.updatedAt,
  };
}
