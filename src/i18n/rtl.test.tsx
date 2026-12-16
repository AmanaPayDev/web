import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';
import i18n, { setLanguage } from './index';

describe('RTL', () => {
  it('sets dir="rtl" and lang="ar" on <html> for Arabic, and back to LTR', async () => {
    await setLanguage('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');

    await setLanguage('fr');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('fr');
  });

  it('switches to Arabic from Settings, mirrors the layout and remembers the choice', async () => {
    const { user } = renderApp('/settings');
    await user.click(await screen.findByRole('radio', { name: 'العربية' }));

    await waitFor(() => expect(document.documentElement.dir).toBe('rtl'));
    expect(i18n.language).toBe('ar');
    expect(localStorage.getItem('amanapay.language')).toBe('ar');
    expect(await screen.findByRole('heading', { level: 1, name: 'الإعدادات' })).toBeInTheDocument();
  });

  it('keeps amounts and phone numbers in an isolate with Western digits in Arabic', async () => {
    await setLanguage('ar');
    renderApp('/home');
    const balance = await screen.findByTestId('balance');
    const bdi = balance.querySelector('bdi');
    expect(bdi).not.toBeNull();
    expect(bdi?.textContent).toBe('45\u202F120,50\u00A0د.ج');
  });
});
