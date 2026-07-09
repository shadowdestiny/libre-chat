import type { ReactNode } from 'react';
import { ThemeSelector } from '@librechat/client';
import { TStartupConfig } from 'librechat-data-provider';
import { ErrorMessage } from '~/components/Auth/ErrorMessage';
import { TranslationKeys, useLocalize } from '~/hooks';
import SocialLoginRender from './SocialLoginRender';
import { BlinkAnimation } from './BlinkAnimation';
import { Banner } from '../Banners';
import Footer from './Footer';

function getCardHeaderTitle(
  pathname: string,
  header: ReactNode,
  localize: (key: TranslationKeys) => string,
): string {
  if (pathname === '/login') {
    return localize('com_auth_login').toUpperCase();
  }
  if (pathname === '/register') {
    return localize('com_auth_create_account').toUpperCase();
  }
  if (pathname === '/forgot-password' || pathname === '/reset-password') {
    return localize('com_auth_reset_password').toUpperCase();
  }
  if (pathname.includes('2fa')) {
    return localize('com_auth_verify_your_identity').toUpperCase();
  }
  return typeof header === 'string' ? header.toUpperCase() : '';
}

function AuthLayout({
  children,
  header,
  isFetching,
  startupConfig,
  startupConfigError,
  pathname,
  error,
}: {
  children: ReactNode;
  header: ReactNode;
  isFetching: boolean;
  startupConfig: TStartupConfig | null | undefined;
  startupConfigError: unknown | null | undefined;
  pathname: string;
  error: TranslationKeys | null;
}) {
  const localize = useLocalize();

  const hasStartupConfigError = startupConfigError !== null && startupConfigError !== undefined;
  const cardTitle = getCardHeaderTitle(pathname, header, localize);

  const DisplayError = () => {
    if (hasStartupConfigError) {
      return (
        <div className="mx-auto sm:max-w-sm">
          <ErrorMessage>{localize('com_auth_error_login_server')}</ErrorMessage>
        </div>
      );
    } else if (error === 'com_auth_error_invalid_reset_token') {
      return (
        <div className="mx-auto sm:max-w-sm">
          <ErrorMessage>
            {localize('com_auth_error_invalid_reset_token')}{' '}
            <a className="v10-auth-link font-semibold" href="/forgot-password">
              {localize('com_auth_click_here')}
            </a>{' '}
            {localize('com_auth_to_try_again')}
          </ErrorMessage>
        </div>
      );
    } else if (error != null && error) {
      return (
        <div className="mx-auto sm:max-w-sm">
          <ErrorMessage>{localize(error)}</ErrorMessage>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="v10-auth-page relative flex min-h-screen flex-col">
      <Banner />
      <header className="v10-auth-topbar">
        <BlinkAnimation active={isFetching}>
          <img
            src="assets/logo.svg"
            alt={localize('com_ui_logo', { 0: startupConfig?.appTitle ?? 'V10 Assistant' })}
          />
        </BlinkAnimation>
      </header>

      <DisplayError />

      <main className="v10-auth-main flex flex-grow flex-col items-center">
        <div className="v10-auth-card">
          {!hasStartupConfigError && !isFetching && cardTitle && (
            <div className="v10-auth-card-header">{cardTitle}</div>
          )}
          <div className="v10-auth-card-body">
            {children}
            {!pathname.includes('2fa') &&
              (pathname.includes('login') || pathname.includes('register')) && (
                <SocialLoginRender startupConfig={startupConfig} />
              )}
          </div>
        </div>
      </main>

      <div className="absolute bottom-0 left-0 md:m-4">
        <ThemeSelector />
      </div>

      <Footer startupConfig={startupConfig} />
    </div>
  );
}

export default AuthLayout;
