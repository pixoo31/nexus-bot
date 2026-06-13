import i18next from 'i18next';
import path from 'path';
import { readdirSync, existsSync } from 'fs';

export class I18nManager {
  async init(): Promise<void> {
    const localesPath = path.join(__dirname, '../../locales');
    const resources: Record<string, any> = {};

    if (existsSync(localesPath)) {
      for (const lang of readdirSync(localesPath)) {
        const filePath = path.join(localesPath, lang, 'translation.json');
        if (existsSync(filePath)) {
          resources[lang] = { translation: require(filePath) };
        }
      }
    }

    // Default English fallback
    if (!resources.en) {
      resources.en = {
        translation: {
          errors: { noPermission: 'You do not have permission.', generic: 'An error occurred.' },
          moderation: { banned: '{{user}} has been banned.', kicked: '{{user}} has been kicked.' },
          economy: { insufficient: 'Insufficient balance.' },
          success: 'Success!',
        },
      };
    }

    await i18next.init({
      lng: 'en',
      fallbackLng: 'en',
      resources,
      interpolation: { escapeValue: false },
    });
  }

  t(key: string, lang = 'en', options?: Record<string, any>): string {
    return i18next.t(key, { lng: lang, ...options }) as string;
  }
}
