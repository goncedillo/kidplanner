interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }): void;
  renderButton(
    element: HTMLElement,
    options: {
      theme: 'outline';
      size: 'large';
      width: number;
      locale: string;
    },
  ): void;
  prompt(): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

export function mountGoogleButton(
  element: HTMLElement,
  clientId: string,
  callback: (token: string) => void,
): () => void {
  let cancelled = false;
  const mount = () => {
    if (cancelled) return;
    const googleIdentity = window.google?.accounts.id;
    if (!googleIdentity) return;
    googleIdentity.initialize({
      client_id: clientId,
      callback: ({ credential }) => callback(credential),
    });
    googleIdentity.renderButton(element, {
      theme: 'outline',
      size: 'large',
      width: 320,
      locale: 'es',
    });
  };

  if (window.google?.accounts.id) {
    mount();
  } else {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', mount, { once: true });
    document.head.append(script);
  }

  return () => {
    cancelled = true;
  };
}
